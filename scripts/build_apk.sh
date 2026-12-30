#!/usr/bin/env bash
# Menyusun APK Teman SKD tanpa Gradle.
#   ANDROID_HOME=... KUNCI=teman-skd.jks KUNCI_SANDI=... scripts/build_apk.sh keluaran.apk
# Butuh JDK 17+, build-tools 35.0.0, dan platforms;android-35.
# KUNCI wajib selalu berkas yang sama: Android menolak pembaruan yang ditandatangani kunci lain. Jangan simpan di repo.
# Naikkan KODE dan NAMA setiap kali membagikan APK baru.
set -euo pipefail
KODE=1
NAMA=1.0.0

cd "$(dirname "$0")/.."
KELUAR=$(realpath -m "${1:?tulis nama berkas keluaran}")
: "${ANDROID_HOME:?}" "${KUNCI:?}" "${KUNCI_SANDI:?}"
export KUNCI_SANDI
ALAT=$ANDROID_HOME/build-tools/35.0.0
JAR=$ANDROID_HOME/platforms/android-35/android.jar
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT

mkdir -p "$T/aset/www" "$T/kelas" "$T/dex"
cp -r index.html manifest.webmanifest sw.js assets data buku "$T/aset/www/"
"$ALAT/aapt2" compile --dir android/res -o "$T/res.zip"
"$ALAT/aapt2" link -o "$T/a.apk" -I "$JAR" --manifest android/AndroidManifest.xml -A "$T/aset" --java "$T/gen" \
  --min-sdk-version 24 --target-sdk-version 35 --version-code "$KODE" --version-name "$NAMA" "$T/res.zip"
javac -nowarn -Xlint:-options -source 11 -target 11 -classpath "$JAR" -d "$T/kelas" $(find android/src "$T/gen" -name '*.java')
"$ALAT/d8" --release --min-api 24 --lib "$JAR" --output "$T/dex" $(find "$T/kelas" -name '*.class')
(cd "$T/dex" && zip -q "$T/a.apk" classes.dex)
"$ALAT/zipalign" -f -p 4 "$T/a.apk" "$T/b.apk"
mkdir -p "$(dirname "$KELUAR")"
"$ALAT/apksigner" sign --ks "$KUNCI" --ks-pass env:KUNCI_SANDI --out "$KELUAR" "$T/b.apk"
rm -f "$KELUAR.idsig"
"$ALAT/apksigner" verify "$KELUAR"
echo "OK: $KELUAR, versi $NAMA ($KODE), $(($(stat -c %s "$KELUAR") / 1024)) KB"
