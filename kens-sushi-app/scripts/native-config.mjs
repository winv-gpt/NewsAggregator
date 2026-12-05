// Store-ready settings for the generated android/ and ios/ projects. Safe to run again: each change is applied once.
// Run it after `npx cap add android` / `npx cap add ios` (for example after changing the app ID).
//   - iPhone: portrait only. iPad: a full iPad app in every orientation, so it also works in Split View, Slide Over and
//     Stage Manager windows (the game's layout fits any window size). App Store Connect then asks for iPad screenshots.
//   - AdMob app IDs (edit ADMOB below)
//   - light mode only (dark status bar text on the cream background)
//   - Apple's tracking prompt text, the ad networks list Apple asks for, and the export-compliance answer
//   - no exact-alarm permission on Android (Google Play only allows it for alarm and calendar apps)
//   - the app's privacy manifest (PrivacyInfo.xcprivacy): add it to the App target in Xcode once (see README)
//   - Japanese as a second language: listed in Info.plist (so the game sees ja on Japanese iPhones and the App Store
//     lists it), with the tracking prompt in Japanese (ja.lproj/InfoPlist.strings, added to the Xcode project here)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Ken's Sushi's AdMob app IDs (AdMob › Apps › App ID). Google's test app IDs, for reference:
// Android ca-app-pub-3940256099942544~3347511713, iOS ca-app-pub-3940256099942544~1458002511.
const ADMOB = {
  android: process.env.ADMOB_ANDROID_APP_ID || 'ca-app-pub-7799816604410900~7854126510',
  ios: process.env.ADMOB_IOS_APP_ID || 'ca-app-pub-7799816604410900~1611443954'
};
const TRACKING_TEXT = 'Ken’s Sushi uses this to show ads that suit you better. The game plays the same either way.';
const TRACKING_TEXT_JA = 'ケンズ寿司は、あなたに合った広告を表示するためにこれを使います。ゲームの内容はどちらでも変わりません。';
const edit = (rel, fn) => { const p = join(ROOT, rel); if (!existsSync(p)) { console.log('skip (not found):', rel); return; } const a = readFileSync(p, 'utf8'), b = fn(a); if (a !== b) { writeFileSync(p, b); console.log('updated', rel); } else console.log('ok     ', rel); };

// ---------- Android ----------
edit('android/app/src/main/AndroidManifest.xml', s => {
  if (!/xmlns:tools=/.test(s)) s = s.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android"', '<manifest xmlns:android="http://schemas.android.com/apk/res/android"\n    xmlns:tools="http://schemas.android.com/tools"');
  if (!/android:screenOrientation=/.test(s)) s = s.replace(/android:name="\.MainActivity"/, 'android:name=".MainActivity"\n            android:screenOrientation="portrait"');
  s = s.replace(/(<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]*(")/, '$1' + ADMOB.android + '$2');
  if (!/gms\.ads\.APPLICATION_ID/.test(s)) s = s.replace('</application>', '        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="' + ADMOB.android + '"/>\n    </application>');
  if (!/SCHEDULE_EXACT_ALARM/.test(s)) s = s.replace('</manifest>', '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />\n</manifest>');
  return s;
});

// ---------- iOS ----------
const plistSet = (s, key, xml) => {
  const re = new RegExp('\\t<key>' + key + '</key>\\n\\t(<(string|true|false)\\s*/?>[^\\n]*|<array>[\\s\\S]*?\\n\\t</array>)\\n');
  return re.test(s) ? s.replace(re, '\t<key>' + key + '</key>\n\t' + xml + '\n') : s.replace(/\n<\/dict>\n<\/plist>/, '\n\t<key>' + key + '</key>\n\t' + xml + '\n</dict>\n</plist>');
};
edit('ios/App/App/Info.plist', s => {
  s = plistSet(s, 'UISupportedInterfaceOrientations', '<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>');
  s = plistSet(s, 'UISupportedInterfaceOrientations~ipad', '<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t\t<string>UIInterfaceOrientationPortraitUpsideDown</string>\n\t\t<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>\n\t</array>');
  // iPad multitasking needs every orientation and no full-screen lock
  s = s.replace(/\t<key>UIRequiresFullScreen<\/key>\n\t<(true|false)\/>\n/, '');
  s = plistSet(s, 'GADApplicationIdentifier', '<string>' + ADMOB.ios + '</string>');
  s = plistSet(s, 'NSUserTrackingUsageDescription', '<string>' + TRACKING_TEXT + '</string>');
  s = plistSet(s, 'ITSAppUsesNonExemptEncryption', '<false/>');
  // The game is drawn in light colours only: keep iOS in light mode so the status bar text (time, battery) stays dark.
  s = plistSet(s, 'UIUserInterfaceStyle', '<string>Light</string>');
  s = plistSet(s, 'CFBundleLocalizations', '<array>\n\t\t<string>en</string>\n\t\t<string>ja</string>\n\t</array>');
  // Google's own network ID; add the full list from Google's AdMob iOS guide if you use mediation partners.
  s = plistSet(s, 'SKAdNetworkItems', '<array>\n\t\t<dict>\n\t\t\t<key>SKAdNetworkIdentifier</key>\n\t\t\t<string>cstr6suwn9.skadnetwork</string>\n\t\t</dict>\n\t</array>');
  return s;
});
// iPhone and iPad (1 = iPhone, 2 = iPad)
edit('ios/App/App.xcodeproj/project.pbxproj', s => s.replace(/TARGETED_DEVICE_FAMILY = (1|"1");/g, 'TARGETED_DEVICE_FAMILY = "1,2";'));

// Japanese: the tracking prompt's text, as a localized InfoPlist.strings the App target copies into the app.
if (existsSync(join(ROOT, 'ios/App/App'))) {
  const rel = 'ios/App/App/ja.lproj/InfoPlist.strings', p = join(ROOT, rel), body = '"NSUserTrackingUsageDescription" = "' + TRACKING_TEXT_JA + '";\n';
  if (existsSync(p) && readFileSync(p, 'utf8') === body) console.log('ok     ', rel);
  else { mkdirSync(dirname(p), {recursive: true}); writeFileSync(p, body); console.log('updated', rel); }
}
edit('ios/App/App.xcodeproj/project.pbxproj', s => {
  if (s.includes('/* InfoPlist.strings */')) return s;
  const BF = '4B5E0A1F2C3D4E5F60718291', VG = '4B5E0A1F2C3D4E5F60718292', FR = '4B5E0A1F2C3D4E5F60718293';
  s = s.replace('/* End PBXBuildFile section */', '\t\t' + BF + ' /* InfoPlist.strings in Resources */ = {isa = PBXBuildFile; fileRef = ' + VG + ' /* InfoPlist.strings */; };\n/* End PBXBuildFile section */');
  s = s.replace('/* End PBXFileReference section */', '\t\t' + FR + ' /* ja */ = {isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = ja; path = ja.lproj/InfoPlist.strings; sourceTree = "<group>"; };\n/* End PBXFileReference section */');
  s = s.replace('/* End PBXVariantGroup section */', '\t\t' + VG + ' /* InfoPlist.strings */ = {\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = (\n\t\t\t\t' + FR + ' /* ja */,\n\t\t\t);\n\t\t\tname = InfoPlist.strings;\n\t\t\tsourceTree = "<group>";\n\t\t};\n/* End PBXVariantGroup section */');
  s = s.replace(/(\t\t\t\t504EC3131FED79650016851F \/\* Info\.plist \*\/,\n)/, '$1\t\t\t\t' + VG + ' /* InfoPlist.strings */,\n');
  s = s.replace(/(isa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = \d+;\n\t\t\tfiles = \(\n)/, '$1\t\t\t\t' + BF + ' /* InfoPlist.strings in Resources */,\n');
  s = s.replace(/(knownRegions = \(\n(?:\t\t\t\t[^\n]*\n)*?)(\t\t\t\);)/, (m, a, b) => (/\bja,/.test(a) ? a : a + '\t\t\t\tja,\n') + b);
  return s;
});

// The app's privacy manifest. Capacitor, Cordova, AdMob and RevenueCat bring their own; this one covers the plugins
// compiled into the app: Preferences reads and writes UserDefaults (CA92.1: the app's own settings) and Filesystem
// reads file dates (C617.1: files inside the app's container). It also lists what the app itself collects for the
// rankings (an anonymous player ID and the chef name and scores), matching the App Privacy answers.
const dataType = (type) => '\t\t<dict>\n\t\t\t<key>NSPrivacyCollectedDataType</key>\n\t\t\t<string>' + type + '</string>\n' +
  '\t\t\t<key>NSPrivacyCollectedDataTypeLinked</key>\n\t\t\t<true/>\n\t\t\t<key>NSPrivacyCollectedDataTypeTracking</key>\n\t\t\t<false/>\n' +
  '\t\t\t<key>NSPrivacyCollectedDataTypePurposes</key>\n\t\t\t<array>\n\t\t\t\t<string>NSPrivacyCollectedDataTypePurposeAppFunctionality</string>\n\t\t\t</array>\n\t\t</dict>\n';
const apiType = (type, reason) => '\t\t<dict>\n\t\t\t<key>NSPrivacyAccessedAPIType</key>\n\t\t\t<string>' + type + '</string>\n' +
  '\t\t\t<key>NSPrivacyAccessedAPITypeReasons</key>\n\t\t\t<array>\n\t\t\t\t<string>' + reason + '</string>\n\t\t\t</array>\n\t\t</dict>\n';
const PRIVACY = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
  '<plist version="1.0">\n<dict>\n\t<key>NSPrivacyTracking</key>\n\t<false/>\n\t<key>NSPrivacyTrackingDomains</key>\n\t<array/>\n' +
  '\t<key>NSPrivacyCollectedDataTypes</key>\n\t<array>\n' + dataType('NSPrivacyCollectedDataTypeUserID') + dataType('NSPrivacyCollectedDataTypeGameplayContent') + '\t</array>\n' +
  '\t<key>NSPrivacyAccessedAPITypes</key>\n\t<array>\n' + apiType('NSPrivacyAccessedAPICategoryUserDefaults', 'CA92.1') + apiType('NSPrivacyAccessedAPICategoryFileTimestamp', 'C617.1') + '\t</array>\n' +
  '</dict>\n</plist>\n';
{
  const rel = 'ios/App/App/PrivacyInfo.xcprivacy', p = join(ROOT, rel);
  if (!existsSync(join(ROOT, 'ios/App/App'))) console.log('skip (not found):', rel);
  else if (existsSync(p) && readFileSync(p, 'utf8') === PRIVACY) console.log('ok     ', rel);
  else { writeFileSync(p, PRIVACY); console.log('updated', rel); }
}
