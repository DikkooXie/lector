#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG="${1:-release}"
APP_NAME="Lector"
APP_VERSION="0.3.0"
BUILD_DIR="${ROOT_DIR}/.build/${CONFIG}"
APP_BUNDLE="${ROOT_DIR}/dist/${APP_NAME}.app"
BIN_PATH="${BUILD_DIR}/${APP_NAME}"

cd "${ROOT_DIR}"
mkdir -p "${BUILD_DIR}" "${ROOT_DIR}/dist"

SDK_PATH="$(xcrun --show-sdk-path)"
OPT_FLAG="-O"
if [[ "${CONFIG}" == "debug" ]]; then
    OPT_FLAG="-Onone"
fi

SWIFT_FILES=()
while IFS= read -r -d '' file; do
    SWIFT_FILES+=("${file}")
done < <(find "${ROOT_DIR}/Sources/Lector" -name '*.swift' -print0 | sort -z)

echo "==> Compiling ${APP_NAME} (${CONFIG}, ${#SWIFT_FILES[@]} Swift files)..."
swiftc \
    -swift-version 5 \
    -target arm64-apple-macosx14.0 \
    -sdk "${SDK_PATH}" \
    ${OPT_FLAG} \
    -parse-as-library \
    -framework AppKit \
    -framework SwiftUI \
    -framework PDFKit \
    -framework Network \
    -lsqlite3 \
    -o "${BIN_PATH}" \
    "${SWIFT_FILES[@]}"

echo "==> Packaging ${APP_BUNDLE}..."
rm -rf "${APP_BUNDLE}"
mkdir -p "${APP_BUNDLE}/Contents/MacOS" "${APP_BUNDLE}/Contents/Resources"

cp "${BIN_PATH}" "${APP_BUNDLE}/Contents/MacOS/${APP_NAME}"
chmod +x "${APP_BUNDLE}/Contents/MacOS/${APP_NAME}"

cat > "${APP_BUNDLE}/Contents/Info.plist" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>zh_CN</string>
    <key>CFBundleDisplayName</key>
    <string>Lector</string>
    <key>CFBundleExecutable</key>
    <string>Lector</string>
    <key>CFBundleIdentifier</key>
    <string>com.dikkoo.lector</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>Lector</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleShortVersionString</key>
    <string>${APP_VERSION}</string>
    <key>CFBundleVersion</key>
    <string>3</string>
    <key>LSMinimumSystemVersion</key>
    <string>14.0</string>
    <key>LSUIElement</key>
    <true/>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSSupportsAutomaticTermination</key>
    <false/>
</dict>
EOF

echo "==> Ad-hoc signing ${APP_BUNDLE}..."
codesign --force --deep --sign - "${APP_BUNDLE}" >/dev/null 2>&1 || true

echo "==> Done: ${APP_BUNDLE}"
