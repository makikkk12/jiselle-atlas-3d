#!/usr/bin/env bash
# Builds downloads/Jiselle-Atlas-3D.apk. Needs: aapt, dalvik-exchange (dx), zipalign, apksigner,
# android-sdk-platform-23 (Debian/Ubuntu packages), JDK, Node.js, and the release keystore.
# Usage: KEYSTORE=/path/release.jks KS_PASS=... ./android/build-apk.sh
set -euo pipefail
cd "$(dirname "$0")"; ROOT=..; AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build && mkdir -p build/obj build/assets
# 1. Offline fallback copy: bundle the site into one HTML file (used only when the live site can't load).
mkdir -p build/nm/three && cp -r "$ROOT/vendor/three/." build/nm/three/
echo '{"name":"three","exports":{".":"./three.module.min.js","./addons/*":"./addons/*"}}' > build/nm/three/package.json
NODE_PATH="$PWD/build/nm" npx --yes esbuild@0.24.0 "$ROOT/js/app.js" --bundle --minify --format=iife --target=chrome80 \
  --outfile=build/app.bundle.js --log-level=warning
python3 bundle-offline.py "$ROOT" build/app.bundle.js build/assets/index.html
# 2. Compile, dex, package, align, sign.
javac -source 8 -target 8 -bootclasspath "$AJ" -classpath "$AJ" -d build/obj src/com/maki/medtechatlas/MainActivity.java
dalvik-exchange --dex --output=build/classes.dex build/obj
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I "$AJ" -F build/u.apk
(cd build && aapt add u.apk classes.dex >/dev/null)
zipalign -f -p 4 build/u.apk build/a.apk
apksigner sign --ks "$KEYSTORE" --ks-key-alias medtechatlas --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out "$ROOT/downloads/Jiselle-Atlas-3D.apk" build/a.apk
echo "Built $ROOT/downloads/Jiselle-Atlas-3D.apk"
