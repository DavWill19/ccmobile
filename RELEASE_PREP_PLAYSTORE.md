# Crew Coin – Play Store Release Prep (Production)

Use this checklist before cutting a production Play Store build.

## 1) Lock local fixes first

- [ ] Confirm `patches/react-native-spinkit+0.1.5.patch` exists
- [ ] Confirm `package.json` has:
  - `"postinstall": "patch-package"`
- [ ] Run a clean install and verify patch applies:
  - `npm install`
  - Check console for patch-package success

## 2) Clean build environment

- [ ] Stop Metro
- [ ] Clear Expo cache:
  - `npx expo start --dev-client --tunnel -c`
- [ ] In `android/` run clean:
  - `./gradlew clean` (Windows: `gradlew.bat clean`)

## 3) Build release artifact (AAB)

- [ ] Build release bundle:
  - `cd android`
  - `./gradlew bundleRelease` (Windows: `gradlew.bat bundleRelease`)
- [ ] Verify output exists:
  - `android/app/build/outputs/bundle/release/app-release.aab`

## 4) Release smoke test (must-pass)

- [ ] Login + logout
- [ ] Send Crew Coins + comments textboxes
- [ ] Earn screen create form textboxes
- [ ] Settings search + admin amount textboxes
- [ ] Announcements post (with image)
- [ ] Store post (with image)
- [ ] Purchase flow
- [ ] Tap announcement image -> fullscreen opens
- [ ] Background app and resume
- [ ] Force close app and reopen

## 5) Play Console preflight

- [ ] Upload AAB to Internal testing first
- [ ] Resolve any Pre-launch report crashes/warnings
- [ ] Confirm target SDK and versionCode/versionName
- [ ] Confirm Data safety + permissions reflect current app behavior
- [ ] Promote only after internal pass

## 6) Rollback safety

- [ ] Tag git commit used for release
- [ ] Keep previous known-good AAB archived with version notes

---

## Recommended commands (Windows quick run)

```powershell
npm install
npx expo start --dev-client --tunnel -c
cd android
gradlew.bat clean
gradlew.bat bundleRelease
```
