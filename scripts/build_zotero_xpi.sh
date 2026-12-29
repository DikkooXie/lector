#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_DIR="${ROOT_DIR}/zotero-plugin"
OUT_XPI="${ROOT_DIR}/dist/lector-zotero.xpi"
PLUGIN_ID="lector@dikkoo.local"
AUTO_INSTALL="${1:-install}"

mkdir -p "${ROOT_DIR}/dist"
rm -f "${OUT_XPI}"

if [[ -f "${ROOT_DIR}/package.json" && -x "${ROOT_DIR}/node_modules/.bin/tailwindcss" ]]; then
    echo "==> Compiling Tailwind CSS -> zotero-plugin/lector-ui.css..."
    (cd "${ROOT_DIR}" && npm run -s build:css)
fi

echo "==> Packaging Zotero plugin -> ${OUT_XPI}..."
(
    cd "${SRC_DIR}"
    zip -r -q "${OUT_XPI}" manifest.json bootstrap.js lector-ui.css
)
ls -lh "${OUT_XPI}"

if [[ "${AUTO_INSTALL}" == "no-install" ]]; then
    exit 0
fi

# Locate active Zotero profile extensions directory
PROFILE_DIR="$(find "${HOME}/Library/Application Support/Zotero/Profiles" -maxdepth 1 -type d -name '*.default*' 2>/dev/null | head -n 1 || true)"
if [[ -z "${PROFILE_DIR}" ]]; then
    echo "==> Zotero profile not found; skipped auto-install."
    exit 0
fi

EXT_DIR="${PROFILE_DIR}/extensions"
mkdir -p "${EXT_DIR}"
TARGET_XPI="${EXT_DIR}/${PLUGIN_ID}.xpi"

ZOTERO_WAS_RUNNING=false
if pgrep -x zotero >/dev/null 2>&1 || pgrep -f "/Applications/Zotero.app/Contents/MacOS/zotero" >/dev/null 2>&1; then
    ZOTERO_WAS_RUNNING=true
    echo "==> Gracefully quitting Zotero to reload plugin cleanly..."
    osascript -e 'tell application "Zotero" to quit' >/dev/null 2>&1 || true
    for _ in $(seq 1 20); do
        if ! pgrep -f "/Applications/Zotero.app/Contents/MacOS/zotero" >/dev/null 2>&1; then
            break
        fi
        sleep 0.25
    done
fi

echo "==> Installing ${OUT_XPI} -> ${TARGET_XPI}..."
cp -f "${OUT_XPI}" "${TARGET_XPI}"

if [[ "${ZOTERO_WAS_RUNNING}" == "true" ]]; then
    echo "==> Relaunching Zotero with -purgecaches..."
    open -a Zotero --args -purgecaches
fi

echo "==> Auto-install complete."
