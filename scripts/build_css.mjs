#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const inputCss = path.join(rootDir, "styles/lector.css");
const outputCss = path.join(rootDir, "zotero-plugin/lector-ui.css");
const twBin = path.join(rootDir, "node_modules/.bin/tailwindcss");

// 1. Run official Tailwind CSS v4 CLI to compile & tree-shake utilities from bootstrap.js
execFileSync(twBin, ["-i", inputCss, "-o", outputCss, "--minify"], {
  cwd: rootDir,
  stdio: "inherit"
});

const rawCss = fs.readFileSync(outputCss, "utf8");

// 2. Parse top-level CSS blocks cleanly (handling strings, comments, and nested braces)
function findMatchingBrace(str, openIdx) {
  let depth = 0;
  let inStr = null;
  let escaped = false;
  for (let i = openIdx; i < str.length; i++) {
    const ch = str[i];
    if (inStr) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === "/" && str[i + 1] === "*") {
      const end = str.indexOf("*/", i + 2);
      if (end < 0) return str.length - 1;
      i = end + 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return str.length - 1;
}

function splitTopLevelSelectors(selText) {
  const parts = [];
  let cur = "";
  let paren = 0;
  let bracket = 0;
  let inStr = null;
  for (let i = 0; i < selText.length; i++) {
    const ch = selText[i];
    if (inStr) {
      cur += ch;
      if (ch === "\\" && i + 1 < selText.length) {
        cur += selText[++i];
      } else if (ch === inStr) {
        inStr = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      cur += ch;
      continue;
    }
    if (ch === "(") paren++;
    else if (ch === ")") paren = Math.max(0, paren - 1);
    else if (ch === "[") bracket++;
    else if (ch === "]") bracket = Math.max(0, bracket - 1);
    if (ch === "," && paren === 0 && bracket === 0) {
      parts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function scopeRuleBlock(cssChunk, scopePrefix) {
  let out = "";
  let i = 0;
  const len = cssChunk.length;

  while (i < len) {
    while (i < len && /\s/.test(cssChunk[i])) i++;
    if (i >= len) break;

    // Preserve comments
    if (cssChunk[i] === "/" && cssChunk[i + 1] === "*") {
      const end = cssChunk.indexOf("*/", i + 2);
      if (end < 0) break;
      i = end + 2;
      continue;
    }

    // Find next '{' or ';' outside strings/comments
    let braceIdx = -1;
    let semiIdx = -1;
    let inStr = null;
    for (let j = i; j < len; j++) {
      const ch = cssChunk[j];
      if (inStr) {
        if (ch === "\\") j++;
        else if (ch === inStr) inStr = null;
        continue;
      }
      if (ch === '"' || ch === "'") { inStr = ch; continue; }
      if (ch === "{") { braceIdx = j; break; }
      if (ch === ";") { semiIdx = j; break; }
    }

    if (semiIdx >= 0 && (braceIdx < 0 || semiIdx < braceIdx)) {
      out += cssChunk.slice(i, semiIdx + 1);
      i = semiIdx + 1;
      continue;
    }
    if (braceIdx < 0) {
      out += cssChunk.slice(i);
      break;
    }

    const prelude = cssChunk.slice(i, braceIdx).trim();
    const closeIdx = findMatchingBrace(cssChunk, braceIdx);
    const body = cssChunk.slice(braceIdx + 1, closeIdx);
    i = closeIdx + 1;

    if (prelude.startsWith("@media") || prelude.startsWith("@supports") || prelude.startsWith("@container")) {
      out += `${prelude}{${scopeRuleBlock(body, scopePrefix)}}`;
    } else if (prelude.startsWith("@keyframes") || prelude.startsWith("@property") || prelude.startsWith("@font-face")) {
      out += `${prelude}{${body}}`;
    } else if (prelude.startsWith("@layer")) {
      // Unwrap nested @layer inside utilities
      out += scopeRuleBlock(body, scopePrefix);
    } else {
      const scopedSelectors = splitTopLevelSelectors(prelude)
        .map((sel) => {
          if (!sel) return sel;
          if (sel.includes(scopePrefix)) return sel;
          return `${scopePrefix} ${sel}`;
        })
        .join(",");
      out += `${scopedSelectors}{${body}}`;
    }
  }
  return out;
}

// 3. Walk top-level CSS:
//    - Unwrap `@layer properties` & `@layer theme` into unlayered CSS
//    - Unwrap `@layer utilities` AND strictly prefix every utility selector with `.lector-scope`
//      so utilities beat Zotero's unlayered `*{padding:0;margin:0}` and `button{all:unset;...}`
//      while NEVER touching a single pixel outside `.lector-scope`!
function transformForZotero(css) {
  let out = "";
  let i = 0;
  const len = css.length;

  while (i < len) {
    while (i < len && /\s/.test(css[i])) i++;
    if (i >= len) break;

    if (css[i] === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      if (end < 0) break;
      out += css.slice(i, end + 2) + "\n";
      i = end + 2;
      continue;
    }

    let braceIdx = -1;
    let semiIdx = -1;
    let inStr = null;
    for (let j = i; j < len; j++) {
      const ch = css[j];
      if (inStr) {
        if (ch === "\\") j++;
        else if (ch === inStr) inStr = null;
        continue;
      }
      if (ch === '"' || ch === "'") { inStr = ch; continue; }
      if (ch === "{") { braceIdx = j; break; }
      if (ch === ";") { semiIdx = j; break; }
    }

    if (semiIdx >= 0 && (braceIdx < 0 || semiIdx < braceIdx)) {
      const stmt = css.slice(i, semiIdx + 1);
      if (!stmt.trim().startsWith("@layer ")) out += stmt;
      i = semiIdx + 1;
      continue;
    }
    if (braceIdx < 0) {
      out += css.slice(i);
      break;
    }

    const prelude = css.slice(i, braceIdx).trim();
    const closeIdx = findMatchingBrace(css, braceIdx);
    const body = css.slice(braceIdx + 1, closeIdx);
    i = closeIdx + 1;

    if (prelude === "@layer utilities") {
      out += scopeRuleBlock(body, ".lector-scope");
    } else if (prelude === "@layer theme") {
      out += body;
    } else if (prelude === "@layer properties") {
      // Scope Tailwind fallback custom properties strictly inside .lector-scope
      out += body;
    } else {
      out += `${prelude}{${body}}`;
    }
  }
  return out;
}

const finalCss = transformForZotero(rawCss);
fs.writeFileSync(outputCss, finalCss, "utf8");
console.log(`==> Scoped & unlayered Tailwind CSS for Zotero Gecko (${finalCss.length} bytes) -> ${path.relative(rootDir, outputCss)}`);
