#!/bin/bash
# npm run release: builds the app and signs it with BuzingBee's own key, ready for
# `npm run app:upload` in Backend. The key and its password live outside git. Keep a
# backup: without that key, phones can't update the app, only uninstall and reinstall it.
set -euo pipefail
cd "$(dirname "$0")"

KEY_DIR="${BUZINGBEE_KEY_DIR:-$HOME/.buzingbee}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
[ -f "$KEY_DIR/app-release.jks" ] || { echo "Signing key not found in $KEY_DIR. Restore it from your backup."; exit 1; }

CI=1 NODE_ENV=production npx expo prebuild --platform android --clean --no-install
(cd android && NODE_ENV=production ./gradlew assembleRelease --console=plain -q)

OUT=android/app/build/outputs/apk/release
APKSIGNER="$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | sort -V | tail -1)/apksigner"
# gradle signs with the public test key; this replaces that signature
"$APKSIGNER" sign --ks "$KEY_DIR/app-release.jks" --ks-pass "file:$KEY_DIR/app-release.password" \
  --out "$OUT/BuzingBee.apk" "$OUT/app-release.apk"
"$APKSIGNER" verify --print-certs "$OUT/BuzingBee.apk" | grep "certificate DN"
echo "Ready: BuzingBeeApp/$OUT/BuzingBee.apk"
