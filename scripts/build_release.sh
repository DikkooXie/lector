#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(node -e 'console.log(require(process.argv[1]).version)' "${ROOT_DIR}/zotero-plugin/manifest.json")"
TAG="v${VERSION}"
DIST_DIR="${ROOT_DIR}/dist"
RELEASE_BASE_URL="${UPDATE_RELEASE_BASE_URL:-https://github.com/DikkooXie/lector/releases/download/${TAG}}"

echo "==> Building Lector pure Zotero plugin release ${TAG}..."

echo "==> 1/3 Compiling Tailwind CSS & checking Zotero plugin syntax..."
if [[ -f "${ROOT_DIR}/package.json" && -x "${ROOT_DIR}/node_modules/.bin/tailwindcss" ]]; then
  (cd "${ROOT_DIR}" && npm run -s build:css)
fi
node --check "${ROOT_DIR}/zotero-plugin/bootstrap.js"

echo "==> 2/3 Packaging cross-platform Zotero plugin (.xpi)..."
"${ROOT_DIR}/scripts/build_zotero_xpi.sh" no-install

echo "==> 3/3 Updating update.json (with sha256) & generating checksums..."
XPI_SHA256="$(shasum -a 256 "${DIST_DIR}/lector-zotero.xpi" | awk '{print $1}')"

cat > "${ROOT_DIR}/update.json" << EOF
{
  "addons": {
    "lector@dikkoo.local": {
      "updates": [
        {
          "version": "${VERSION}",
          "update_link": "${RELEASE_BASE_URL}/lector-zotero.xpi",
          "update_hash": "sha256:${XPI_SHA256}",
          "applications": {
            "zotero": {
              "strict_min_version": "7.0",
              "strict_max_version": "10.*"
            }
          }
        }
      ]
    }
  }
}
EOF

(
  cd "${DIST_DIR}"
  shasum -a 256 lector-zotero.xpi > checksums.txt
)

echo "==> Release artifacts ready in ${DIST_DIR}:"
ls -lh "${DIST_DIR}/lector-zotero.xpi" "${DIST_DIR}/checksums.txt"
cat "${DIST_DIR}/checksums.txt"
