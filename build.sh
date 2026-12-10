#!/usr/bin/env bash
# Builds RePlay.app as a universal (Apple Silicon + Intel) binary, ad-hoc signs it,
# and zips it to dist/RePlay.zip. Needs only the Xcode Command Line Tools:
#   xcode-select --install
set -euo pipefail
cd "$(dirname "$0")"

APP_NAME="RePlay"
BUNDLE_ID="ca.intelligentautomations.replay"
VERSION="1.0.0"
BUILD_NUMBER="${BUILD_NUMBER:-1}"
MIN_MACOS="13.0"

DIST="dist"
APP="$DIST/$APP_NAME.app"
ZIP="$DIST/$APP_NAME.zip"

if [[ "$(uname)" != "Darwin" ]]; then
    echo "error: RePlay is a macOS app. Run this on a Mac." >&2
    exit 1
fi
if ! command -v swift >/dev/null 2>&1; then
    echo "error: Swift not found. Install the Command Line Tools: xcode-select --install" >&2
    exit 1
fi

echo "==> Swift: $(swift --version 2>&1 | head -n 1)"

# 1. Build a release binary for each architecture, then join them with lipo.
binaries=()
for arch in arm64 x86_64; do
    triple="$arch-apple-macosx$MIN_MACOS"
    echo "==> Building for $arch"
    swift build -c release --triple "$triple"
    bin_dir="$(swift build -c release --triple "$triple" --show-bin-path)"
    binaries+=("$bin_dir/$APP_NAME")
done

echo "==> Creating $APP"
rm -rf "$APP" "$ZIP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
lipo -create "${binaries[@]}" -output "$APP/Contents/MacOS/$APP_NAME"
lipo -info "$APP/Contents/MacOS/$APP_NAME"

# 2. Info.plist. LSUIElement hides the Dock icon (menu bar app).
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>en</string>
    <key>CFBundleExecutable</key>
    <string>$APP_NAME</string>
    <key>CFBundleIdentifier</key>
    <string>$BUNDLE_ID</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>$APP_NAME</string>
    <key>CFBundleDisplayName</key>
    <string>$APP_NAME</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleShortVersionString</key>
    <string>$VERSION</string>
    <key>CFBundleVersion</key>
    <string>$BUILD_NUMBER</string>
    <key>LSMinimumSystemVersion</key>
    <string>$MIN_MACOS</string>
    <key>LSUIElement</key>
    <true/>
    <key>LSApplicationCategoryType</key>
    <string>public.app-category.utilities</string>
    <key>NSPrincipalClass</key>
    <string>NSApplication</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSHumanReadableCopyright</key>
    <string>Copyright © 2026 Intelligent Automations. MIT License.</string>
    <key>NSAccessibilityUsageDescription</key>
    <string>RePlay needs Accessibility access to replay your recorded clicks and keystrokes, and to use the F8, F9 and F10 hotkeys.</string>
    <key>NSInputMonitoringUsageDescription</key>
    <string>RePlay needs Input Monitoring access to record your mouse and keyboard actions.</string>
</dict>
</plist>
PLIST
printf 'APPL????' > "$APP/Contents/PkgInfo"
plutil -lint "$APP/Contents/Info.plist"

# 3. Ad-hoc sign (no Apple Developer account needed). Required to run on Apple Silicon.
echo "==> Signing (ad-hoc)"
codesign --force --deep -s - "$APP"
codesign --verify --verbose "$APP"

# 4. Zip with ditto, which keeps the signature and permissions intact.
echo "==> Zipping"
ditto -c -k --keepParent "$APP" "$ZIP"

echo
echo "Done: $APP"
echo "      $ZIP ($(du -h "$ZIP" | cut -f1))"
