#!/usr/bin/env node
/**
 * Offline replay & regression evaluator for Lector PDF sentence segmentation.
 * Loads the live heuristic functions directly from zotero-plugin/bootstrap.js
 * and replays every recorded real-world case from:
 *   ~/Library/Application Support/Lector/segmentation-feedback.jsonl
 *
 * Usage:
 *   node scripts/eval_segmentation.mjs [optional-path-to-jsonl]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BOOTSTRAP_PATH = path.resolve(__dirname, "../zotero-plugin/bootstrap.js");
const ZOTERO_JSONL = path.join(os.homedir(), "Zotero/lector-data/segmentation-feedback.jsonl");
const LEGACY_JSONL = path.join(os.homedir(), "Library/Application Support/Lector/segmentation-feedback.jsonl");
const DEFAULT_JSONL = fs.existsSync(ZOTERO_JSONL) ? ZOTERO_JSONL : LEGACY_JSONL;

function loadBootstrapHelpers() {
  const code = fs.readFileSync(BOOTSTRAP_PATH, "utf8");
  const sandbox = {
    Zotero: {},
    Services: {},
    Components: {},
    console,
    setTimeout,
    clearTimeout,
    URL,
    Map,
    Set,
    WeakMap,
    Math
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: "bootstrap.js" });
  return {
    normalizeLigatures: sandbox.normalizeLigatures,
    isLikelyBodySentence: sandbox.isLikelyBodySentence,
    isCaptionStartLine: sandbox.isCaptionStartLine,
    classifyPageLines: sandbox.classifyPageLines
  };
}

function replayLines(helpers, diag, pageNumber) {
  const lines = (diag?.nearbyLines || []).map((l) => ({
    text: helpers.normalizeLigatures(l.text || "").trim(),
    left: Number(l.left) || 0,
    right: Number(l.right) || 0,
    top: Number(l.top) || 0,
    bottom: Number(l.bottom) || 0,
    height: Number(l.height) || 12,
    wideGapCount: Number(l.wideGapCount) || 0
  }));
  const lineTexts = lines.map((l) => l.text);
  const medianBodyHeight = Number(diag?.medianBodyHeight) || 12;
  const pageWidth = Number(diag?.pageWidth) || 800;

  const { skipFlags, lineReasons } = helpers.classifyPageLines(lines, lineTexts, medianBodyHeight, pageWidth);

  const chars = [];
  const forcedBreakIndices = new Set();
  const hardDiscardBeforeIndices = new Set();
  let prevLineBottom = null;
  let prevLineHeight = medianBodyHeight;
  let skippedSinceLast = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = lineTexts[i];
    if (skipFlags[i]) {
      skippedSinceLast = true;
      continue;
    }
    const isCapStart = helpers.isCaptionStartLine(t);
    const gap = prevLineBottom !== null ? line.top - prevLineBottom : 0;
    const isLargeGap = gap > prevLineHeight * 1.15;
    if ((skippedSinceLast || isLargeGap || isCapStart) && chars.length > 0) {
      forcedBreakIndices.add(chars.length);
      if (isCapStart) hardDiscardBeforeIndices.add(chars.length);
    }
    skippedSinceLast = false;

    if (chars.length > 0) {
      const prev = chars[chars.length - 1];
      if (prev === "-" && /^[a-z]/.test(t) && !forcedBreakIndices.has(chars.length)) {
        chars.pop();
      } else if (!/\s/.test(prev) && !/^\s/.test(t)) {
        chars.push(" ");
      }
    }
    for (const ch of t) {
      if (/\s/.test(ch)) {
        if (chars.length > 0 && chars[chars.length - 1] !== " ") chars.push(" ");
      } else {
        chars.push(ch);
      }
    }
    prevLineBottom = line.bottom;
    prevLineHeight = line.height;
  }

  const fullText = chars.join("");
  const abbrevRe = /(?:e\.g|i\.e|et\s+al|Fig|Figs|Eq|Eqs|Sec|Secs|Tab|vs|Dr|Prof|Ref|No|Vol|pp|cf|etc|al|resp|App)\.$/i;
  const sentences = [];
  let segStart = 0;
  while (segStart < fullText.length && /\s/.test(fullText[segStart])) segStart++;

  const pushCand = (s, e) => {
    const cand = fullText.slice(s, e).trim();
    if (helpers.isLikelyBodySentence(cand)) sentences.push(cand);
  };

  for (let i = segStart; i < fullText.length; i++) {
    if (forcedBreakIndices.has(i) && i > segStart) {
      const before = fullText.slice(segStart, i).trim();
      const forceBeforeCap = hardDiscardBeforeIndices.has(i);
      if (/[.?!:]$/.test(before)) {
        pushCand(segStart, i);
        segStart = i;
        while (segStart < fullText.length && /\s/.test(fullText[segStart])) segStart++;
        continue;
      } else if (forceBeforeCap || before.length < 90) {
        segStart = i;
        while (segStart < fullText.length && /\s/.test(fullText[segStart])) segStart++;
        continue;
      }
    }
    const ch = fullText[i];
    if (ch !== "." && ch !== "?" && ch !== "!") continue;
    const next = fullText[i + 1] || "";
    if (ch === "." && i > 0 && /\d/.test(fullText[i - 1]) && /\d/.test(next)) continue;
    let endIdx = i + 1;
    while (endIdx < fullText.length && /["')\]\d,]/.test(fullText[endIdx])) endIdx++;
    const boundary = fullText[endIdx] || "";
    if (boundary && !/\s/.test(boundary)) continue;
    if (ch === "." && abbrevRe.test(fullText.slice(Math.max(0, i - 10), i + 1))) continue;
    const lookahead = fullText.slice(endIdx).trimStart();
    if (lookahead.length > 0 && !/^[A-Z0-9"(\[]/.test(lookahead) && ch === ".") continue;

    pushCand(segStart, endIdx);
    segStart = endIdx;
    while (segStart < fullText.length && /\s/.test(fullText[segStart])) segStart++;
  }
  if (segStart < fullText.length) pushCand(segStart, fullText.length);

  return { sentences, lines, skipFlags, lineReasons, pageNumber };
}

function norm(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const targetPath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_JSONL;
if (!fs.existsSync(targetPath)) {
  console.log(`No feedback cases yet at: ${targetPath}`);
  process.exit(0);
}

const helpers = loadBootstrapHelpers();
const rawLines = fs.readFileSync(targetPath, "utf8").split("\n").filter((l) => l.trim());
let passed = 0;
let failed = 0;

console.log(`Evaluating ${rawLines.length} recorded segmentation case(s) from ${targetPath}\n`);

rawLines.forEach((raw, idx) => {
  let rec;
  try {
    rec = JSON.parse(raw);
  } catch (e) {
    console.log(`[#${idx + 1}] INVALID JSON: ${e.message}`);
    failed++;
    return;
  }

  const res = replayLines(helpers, rec.diagnostics || {}, rec.pageNumber || 1);
  const expNorm = norm(rec.expectedText);
  const exactHit = res.sentences.some((s) => norm(s) === expNorm);

  if (exactHit) {
    passed++;
    console.log(`PASS [#${idx + 1}] (${rec.issueType}) p.${rec.pageNumber} — "${rec.expectedText.slice(0, 72)}"`);
  } else {
    failed++;
    console.log(`FAIL [#${idx + 1}] (${rec.issueType}) p.${rec.pageNumber} ${rec.paperTitle || ""}`);
    console.log(`  Expected: ${rec.expectedText}`);
    console.log(`  Produced (${res.sentences.length}):`);
    res.sentences.forEach((s, si) => console.log(`    [${si}] ${s}`));
    console.log(`  Line decisions:`);
    res.lines.forEach((l, li) => {
      const flag = res.skipFlags[li] ? `SKIP(${res.lineReasons[li].join(",")})` : "KEEP";
      console.log(`    L${li} [${flag}] h=${l.height} w=${Math.round(l.right - l.left)} gaps=${l.wideGapCount} | ${l.text}`);
    });
    console.log("");
  }
});

console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${rawLines.length})`);
process.exit(failed > 0 ? 1 : 0);
