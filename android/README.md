# SPL LEADX Android preview
The first preview used Google's Trusted Web Activity launcher. Version 1.0.1-preview uses a native recovery screen, AndroidX Custom Tabs and standard HTTPS browser fallback so failure to start the preferred browser can be handled without silently closing. The fixed official HTTPS origin is used; inbound intent data is ignored. The Android browser handles website sessions, authentication, permissions, camera, file selection and downloads. The preview does not intercept credentials, store independent session tokens, use an embedded WebView or bypass TLS. The address bar is deliberately visible because this is not yet a domain-associated production release.

## Build
Use JDK 17, Gradle 8.13, Android SDK platform 36 and Build Tools 36.0.0. Run `gradle -p android :app:assembleRelease` from the repository root. GitHub Actions builds, zip-aligns, signs with a temporary CI-only test key, verifies APK and uploads it with checksum. An Android emulator startup smoke check is run separately from the signed artifact build.

The preview package is `app.splleadx.android.preview`; install for personal device testing only. As preview keys change, uninstall the old preview before installing the new build when Android reports incompatible signatures. This does not delete backend accounts. The website must be reachable online.

## Production release prerequisites
- Complete actual handset installation, launch, login, OTP, navigation/back, camera and file selection, browser OAuth, download/share and offline error handling.
- Agree the permanent package identifier and version policy.
- Create and retain the permanent signing key under the owner's control; never commit or upload it as an artifact.
- Restore domain-associated Trusted Web Activity for the production package only after verified Digital Asset Links and permanent signing are established. Never trust temporary or debug signing certificates for production.
