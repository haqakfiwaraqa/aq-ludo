#!/bin/bash
# بناء APK للتجربة (debug) من غير Gradle: aapt2 + javac + d8 + apksigner
set -e
SDK=${ANDROID_HOME:-/tmp/asdk2}
BT=$SDK/build-tools/35.0.0
PLAT=$SDK/platforms/android-36/android.jar
ROOT="$(cd "$(dirname "$0")" && pwd)"
APP=$ROOT/app
OUT=$ROOT/build
JAVA=${JAVA_HOME:-/tmp/jdk-17.0.9+9}/bin
mkdir -p "$OUT/classes" "$OUT/dex"

# ١) الأصول: نحط نسخة من الويب جوه الـAPK
rm -rf "$APP/assets/www"
mkdir -p "$APP/assets/www"
cp -r "$ROOT/../public/." "$APP/assets/www/"
[ -f "$ROOT/../assets/avatars.json" ] && mkdir -p "$APP/assets/www/assets" && cp "$ROOT/../assets/avatars.json" "$APP/assets/www/assets/"

# ٢) مانيفست + موارد → APK أساسي
"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$PLAT" --manifest "$APP/AndroidManifest.xml" \
  -A "$APP/assets" --auto-add-overlay -R "$OUT/res.zip" --min-sdk-version 23 --target-sdk-version 36 --version-code 1 --version-name 0.1 || \
"$BT/aapt" package -f -M "$APP/AndroidManifest.xml" -A "$APP/assets" -I "$PLAT" -F "$OUT/base.apk"

# ٣) جافا → dex
"$JAVA/javac" -source 8 -target 8 -bootclasspath "$PLAT" -classpath "$PLAT" -d "$OUT/classes" \
  $(find "$APP/src" -name '*.java')
"$BT/d8" --lib "$PLAT" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')

# ٤) حط الـdex جوه الـAPK
cd "$OUT/dex" && zip -q -j "$OUT/base.apk" classes.dex && cd "$ROOT"

# ٥) توقيع debug + zipalign
[ -f "$OUT/debug.keystore" ] || "$JAVA/keytool" -genkeypair -keystore "$OUT/debug.keystore" -storepass android \
  -keypass android -alias androiddebugkey -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -keysize 2048 -validity 10000 >/dev/null 2>&1
"$BT/zipalign" -f 4 "$OUT/base.apk" "$OUT/aq-unsigned.apk"
"$BT/apksigner" sign --ks "$OUT/debug.keystore" --ks-pass pass:android --key-pass pass:android \
  --out "$OUT/aq-debug.apk" "$OUT/aq-unsigned.apk"
"$BT/apksigner" verify "$OUT/aq-debug.apk"
echo "APK: $OUT/aq-debug.apk"
