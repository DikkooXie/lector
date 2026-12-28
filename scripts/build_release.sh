#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(node -e 'console.log(require(process.argv[1]).version)' "${ROOT_DIR}/zotero-plugin/manifest.json")"
TAG="v${VERSION}"
DIST_DIR="${ROOT_DIR}/dist"

echo "==> Building Lector release ${TAG}..."

echo "==> 1/4 Checking Zotero plugin syntax..."
node --check "${ROOT_DIR}/zotero-plugin/bootstrap.js"

echo "==> 2/4 Packaging cross-platform Zotero plugin (.xpi)..."
"${ROOT_DIR}/scripts/build_zotero_xpi.sh" no-install

echo "==> 3/4 Building macOS optional companion daemon (Lector.app)..."
"${ROOT_DIR}/scripts/build_app.sh" release
MAC_ZIP="${DIST_DIR}/Lector-macOS-arm64.zip"
rm -f "${MAC_ZIP}"
ditto -c -k --sequesterRsrc --keepParent "${DIST_DIR}/Lector.app" "${MAC_ZIP}"

echo "==> 4/4 Updating update.json & generating SHA-256 checksums..."
cat > "${ROOT_DIR}/update.json" << EOF
{
  "addons": {
    "lector@dikkoo.local": {
      "updates": [
        {
          "version": "${VERSION}",
          "update_link": "https://github.com/DikkooXie/lector/releases/download/${TAG}/lector-zotero.xpi",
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
  shasum -a 256 lector-zotero.xpi Lector-macOS-arm64.zip > checksums.txt
)

echo "==> Release artifacts ready in ${DIST_DIR}:"
ls -lh "${DIST_DIR}/lector-zotero.xpi" "${MAC_ZIP}" "${DIST_DIR}/checksums.txt"
cat "${DIST_DIR}/checksums.txt"
