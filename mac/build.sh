#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
app="$out/Macro Desk Terminal.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" public/downloads
cp mac/Info.plist "$app/Contents/Info.plist"
clang -fobjc-arc -Os -arch arm64 -arch x86_64 -mmacosx-version-min=12 -framework Cocoa -framework WebKit mac/Terminal.m -o "$app/Contents/MacOS/Terminal"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
ditto -c -k --keepParent "$app" public/downloads/Macro-Desk-Terminal.zip
