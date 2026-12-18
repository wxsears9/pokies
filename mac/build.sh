#!/bin/zsh
# Builds mac/build/Pokies.app from the game in app/. Run it again after changing the game.
set -e
cd "${0:A:h}"
APP=build/Pokies.app
VER=$(sed -n "s/^const VERSION = 'v\([0-9]*\)'.*/\1/p" ../app/sw.js)
mkdir -p $APP/Contents/MacOS $APP/Contents/Resources/game build/Pokies.iconset

swiftc -O -swift-version 5 -target "$(uname -m)-apple-macosx14.0" main.swift -o $APP/Contents/MacOS/Pokies
# the offline worker and the creations launcher are only for the website
rsync -a --delete --exclude .DS_Store --exclude sw.js --exclude creations ../app/ $APP/Contents/Resources/game/
# macOS draws the 7s' white outline over the red (it ignores paint-order), so the icon leaves the outline out
sed 's/stroke="#fff" stroke-width="6" paint-order="stroke"//' ../app/icons/icon.svg > build/icon.svg
swift icon.swift build/icon.svg build/Pokies.iconset
iconutil -c icns build/Pokies.iconset -o $APP/Contents/Resources/Pokies.icns

cat > $APP/Contents/Info.plist <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Pokies</string>
  <key>CFBundleIdentifier</key><string>local.pokies.mac</string>
  <key>CFBundleExecutable</key><string>Pokies</string>
  <key>CFBundleIconFile</key><string>Pokies</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VER</string>
  <key>CFBundleVersion</key><string>$VER</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.casino-games</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSHumanReadableCopyright</key><string>Free play. No real money.</string>
</dict></plist>
PLIST

codesign --force --sign - $APP
echo "Built mac/$APP (version $VER, $(du -sh $APP | cut -f1 | tr -d ' '))"
