#!/usr/bin/env bash
set -euo pipefail

previous_apk=$1
candidate_apk=$2
expected_package=$3
expected_version=$4
expected_code=$5

apksigner=$(find "${ANDROID_HOME:?}/build-tools" -name apksigner -type f | sort -V | tail -n 1)
if [[ -z "$apksigner" ]]; then
  echo 'Android SDK build-tools are required to verify the release.' >&2
  exit 1
fi
aapt="$(dirname "$apksigner")/aapt"

package_info() {
  "$aapt" dump badging "$1" | sed -n '/^package: /p'
}

certificate_digests() {
  "$apksigner" verify --print-certs "$1" |
    sed -nE 's/^(V[0-9.]+ )?Signer( #[0-9]+)?:? certificate SHA-256 digest: ([[:xdigit:]]{64})[[:space:]]*$/\3/p' |
    sort -u
}

previous=$(package_info "$previous_apk")
candidate=$(package_info "$candidate_apk")
if [[ "$previous" != *"name='$expected_package'"* || "$candidate" != *"name='$expected_package'"* ||
      "$candidate" != *"versionName='$expected_version'"* || "$candidate" != *"versionCode='$expected_code'"* ]]; then
  echo 'The Android APK metadata does not match the project or the release version.' >&2
  exit 1
fi

previous_code=$(sed -n "s/.*versionCode='\([0-9][0-9]*\)'.*/\1/p" <<< "$previous")
if [[ ! "$previous_code" =~ ^[1-9][0-9]*$ || ! "$expected_code" =~ ^[1-9][0-9]*$ ]] ||
   (( expected_code <= previous_code )); then
  echo 'The Android versionCode must be newer than the last published APK.' >&2
  exit 1
fi

previous_certificates=$(certificate_digests "$previous_apk")
candidate_certificates=$(certificate_digests "$candidate_apk")
if [[ -z "$previous_certificates" || "$previous_certificates" != "$candidate_certificates" ]]; then
  echo 'The Android signing certificate changed. Configure EAS with the existing release keystore.' >&2
  exit 1
fi

echo 'Android package, version, and signing certificate are compatible with the published APK.'
