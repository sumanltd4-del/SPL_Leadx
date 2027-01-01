# SPL LEADX Android (preview)
This app opens the existing production HTTPS website in the user's supported Android browser using Google's Android Browser Helper (Trusted Web Activity with Custom Tabs fallback). It reuses the existing website, brand asset, authentication, Supabase backend and Vercel deployment. No native access to SMS, contacts, storage, location, camera, passwords, or identity documents is requested; website permissions are mediated by the browser when needed. The app does not bypass certificate validation or store session tokens independently.

## Build
Use JDK 17, Gradle 8.13, Android SDK platform 36 and Build Tools 36.0.0. Run `gradle -p android :app:assembleRelease` from the repository root. The GitHub Actions workflow builds, zip-aligns, signs a **non-debuggable preview APK** with a temporary CI-only test signing key, verifies its package/signature, and uploads it plus checksum. The runner's temporary key is never committed or uploaded.

The preview package is `app.splleadx.android.preview`; the label is SPL LEADX Preview. Install for personal device testing, not public distribution. Each new preview may require uninstalling the older preview because the temporary key changes. It is separate from the future permanent release package. As no Digital Asset Links association is published for the preview certificate, browsers may show their secure address bar. This is intentional; do not disable origin verification. Website must be reachable online.

## Production release prerequisites
- Agree the permanent package identifier and version policy.
- Create/securely retain the permanent signing key under the owner's control (never commit it or upload it as an artifact).
- Build a non-debuggable signed release using that key, verify `apksigner` result, publish only its public SHA-256 certificate fingerprint in the website's `/.well-known/assetlinks.json`, and verify the association. Do not trust preview/debug keys on the production domain.
- Test on the actual Android device, including install/update, OTP, navigation/back, camera and file selection, browser OAuth, download/share and offline error handling. A built APK is not evidence that all these flows have been device-tested.
