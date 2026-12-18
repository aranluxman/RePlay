# Sourced by build.sh. Makes (once) a self-signed code-signing certificate for local
# builds, so every build of RePlay has the same signature and macOS keeps its
# Accessibility and Input Monitoring permissions between builds.
#
# The certificate lives in its own keychain, not your login keychain, so building never
# asks for your password. To start over, delete the keychain:
#   security delete-keychain ~/Library/Keychains/replay-signing.keychain-db

REPLAY_SIGN_NAME="RePlay Self-Signed"
REPLAY_SIGN_KEYCHAIN="$HOME/Library/Keychains/replay-signing.keychain-db"
# This keychain only holds a key that signs RePlay on this Mac, so a fixed password is fine.
REPLAY_SIGN_PASSWORD="replay-local-signing"

ensure_local_signing_identity() {
    if [[ ! -f "$REPLAY_SIGN_KEYCHAIN" ]]; then
        echo "==> Making a signing certificate for local builds (one time only)"
        local tmp
        tmp="$(mktemp -d)"
        cat > "$tmp/cfg" <<EOF
[req]
distinguished_name=dn
prompt=no
[dn]
CN=$REPLAY_SIGN_NAME
[ext]
basicConstraints=critical,CA:false
keyUsage=critical,digitalSignature
extendedKeyUsage=critical,codeSigning
EOF
        if ! openssl req -x509 -newkey rsa:2048 -nodes -days 3650 \
                -keyout "$tmp/key.pem" -out "$tmp/cert.pem" \
                -config "$tmp/cfg" -extensions ext >/dev/null 2>&1; then
            echo "warning: could not make a signing certificate; using ad-hoc signing" >&2
            rm -rf "$tmp"
            return 1
        fi
        # -legacy is needed by OpenSSL 3 so macOS can read the file; LibreSSL lacks it.
        openssl pkcs12 -export -legacy -inkey "$tmp/key.pem" -in "$tmp/cert.pem" \
                -out "$tmp/id.p12" -passout pass:x >/dev/null 2>&1 ||
            openssl pkcs12 -export -inkey "$tmp/key.pem" -in "$tmp/cert.pem" \
                -out "$tmp/id.p12" -passout pass:x >/dev/null 2>&1

        local ok=0
        security create-keychain -p "$REPLAY_SIGN_PASSWORD" "$REPLAY_SIGN_KEYCHAIN" &&
        security set-keychain-settings "$REPLAY_SIGN_KEYCHAIN" &&
        security unlock-keychain -p "$REPLAY_SIGN_PASSWORD" "$REPLAY_SIGN_KEYCHAIN" &&
        security import "$tmp/id.p12" -k "$REPLAY_SIGN_KEYCHAIN" -P x -T /usr/bin/codesign >/dev/null &&
        security set-key-partition-list -S apple-tool:,apple: -s \
                -k "$REPLAY_SIGN_PASSWORD" "$REPLAY_SIGN_KEYCHAIN" >/dev/null || ok=1
        rm -rf "$tmp"
        if [[ $ok -ne 0 ]]; then
            echo "warning: could not store the signing certificate; using ad-hoc signing" >&2
            security delete-keychain "$REPLAY_SIGN_KEYCHAIN" 2>/dev/null
            return 1
        fi
    fi

    security unlock-keychain -p "$REPLAY_SIGN_PASSWORD" "$REPLAY_SIGN_KEYCHAIN" || return 1
    SIGN_IDENTITY="$REPLAY_SIGN_NAME"
    SIGN_KEYCHAIN="$REPLAY_SIGN_KEYCHAIN"
}
