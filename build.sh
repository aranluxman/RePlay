#!/usr/bin/env bash
# Builds RePlay.app as a universal (Apple Silicon + Intel) binary, signs it,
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

# Never leave a half-built app behind: if any step fails, remove it.
rm -rf "$APP" "$ZIP"
build_ok=0
cleanup() {
    if [[ $build_ok -ne 1 ]]; then
        rm -rf "$APP" "$ZIP"
        echo "error: build failed, so no RePlay.app was made. See the messages above." >&2
    fi
}
trap cleanup EXIT

# 1. Build a release binary for each architecture, then join them with lipo.
#    Each architecture gets its own scratch folder: newer SwiftPM versions use the same
#    output folder for every triple, so one build would overwrite the other.
STAGE=".build/universal"
rm -rf "$STAGE"
mkdir -p "$STAGE"
binaries=()
for arch in arm64 x86_64; do
    triple="$arch-apple-macosx$MIN_MACOS"
    scratch=".build/$arch"
    echo "==> Building for $arch"
    swift build -c release --triple "$triple" --scratch-path "$scratch"
    bin_dir="$(swift build -c release --triple "$triple" --scratch-path "$scratch" --show-bin-path)"

    # Copy the binary out straight away, then make sure it really is this architecture.
    out="$STAGE/$APP_NAME-$arch"
    cp "$bin_dir/$APP_NAME" "$out"
    built_archs="$(lipo -archs "$out")"
    if [[ "$built_archs" != "$arch" ]]; then
        echo "error: expected an $arch binary but got: $built_archs ($bin_dir/$APP_NAME)" >&2
        exit 1
    fi
    binaries+=("$out")
done

echo "==> Creating $APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
lipo -create "${binaries[@]}" -output "$APP/Contents/MacOS/$APP_NAME"
lipo -info "$APP/Contents/MacOS/$APP_NAME"
cp Resources/AppIcon.icns "$APP/Contents/Resources/AppIcon.icns"

# 2. Info.plist. LSUIElement hides the Dock icon (menu bar app).
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>en</string>
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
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
    <string>RePlay needs Accessibility access to replay your recorded clicks and keystrokes, and to use the F8, F9 and F10 hotkeys (and Esc 3 times to stop).</string>
    <key>NSInputMonitoringUsageDescription</key>
    <string>RePlay needs Input Monitoring access to record your mouse and keyboard actions.</string>
</dict>
</plist>
PLIST
printf 'APPL????' > "$APP/Contents/PkgInfo"
plutil -lint "$APP/Contents/Info.plist"

# 3. Sign. macOS remembers Accessibility and Input Monitoring by the app's signature.
#    A plain ad-hoc signature changes on every build, so macOS treats each build as a
#    new app and the permission switches stop working. To keep them working, sign with
#    the same identity every time:
#      - SIGN_IDENTITY, if set (for example a "Developer ID Application" certificate);
#      - otherwise a self-signed "RePlay Self-Signed" certificate made once on this Mac
#        (scripts/signing_identity.sh) and kept in its own keychain;
#      - otherwise (CI, or if that fails) ad-hoc, with a requirement that names only
#        the bundle ID, so it does not depend on this exact build.
if [[ -z "${SIGN_IDENTITY:-}" && -z "${CI:-}" ]]; then
    # shellcheck source=scripts/signing_identity.sh
    source scripts/signing_identity.sh
    ensure_local_signing_identity || true
fi
if [[ -n "${SIGN_IDENTITY:-}" ]]; then
    echo "==> Signing as \"$SIGN_IDENTITY\""
    codesign --force --deep ${SIGN_KEYCHAIN:+--keychain "$SIGN_KEYCHAIN"} -s "$SIGN_IDENTITY" "$APP"
else
    echo "==> Signing (ad-hoc)"
    codesign --force --deep -s - -r="designated => identifier \"$BUNDLE_ID\"" "$APP"
fi
codesign --verify --verbose "$APP"
codesign -d -r- "$APP" 2>&1 | grep designated

# 4. Zip with ditto, which keeps the signature and permissions intact.
echo "==> Zipping"
ditto -c -k --keepParent "$APP" "$ZIP"

build_ok=1
echo
echo "Done: $APP"
echo "      $ZIP ($(du -h "$ZIP" | cut -f1))"
echo
echo "To install, run:"
echo "  rm -rf /Applications/$APP_NAME.app && ditto \"$APP\" /Applications/$APP_NAME.app && open /Applications/$APP_NAME.app"
