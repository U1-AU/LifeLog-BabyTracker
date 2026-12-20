# Native iOS & Android Build Guide (Capacitor Wrapper)

LifeLog produces a dedicated mobile-first bundle at `dist-mobile/` (`npm run build`). Because Apple Xcode and Android Studio are required to sign and compile native binaries (not installed on headless/local sandboxes without macOS signing certificates), follow these steps on a signing workstation:

1. Install Capacitor CLI & platforms:
   `npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android`
2. Sync the prebuilt mobile bundle using `capacitor.config.json`:
   `npm run build && npx cap sync`
3. Open native projects:
   - **iOS (`npx cap open ios`)**: Configure App Groups (`group.com.lifelog.privatefamilycare`) for WidgetKit / Dynamic Island Live Activities, APNs entitlement for closed-app feed/medication notifications, and Sign in with Apple capability.
   - **Android (`npx cap open android`)**: Configure Android Glance home-screen widget provider, Firebase Cloud Messaging (FCM) data-only silent wake for local notification hydration, and BiometricPrompt key-unwrap.
4. Ensure all OAuth client IDs, server-verified billing webhooks, and independent penetration/clinical sign-offs are completed prior to TestFlight / Play Store submission.
