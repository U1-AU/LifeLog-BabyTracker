# Installing & Building LifeLog Apps (iPhone, iPad, Android & PC)

LifeLog supports instant installation as a standalone **Progressive Web App (PWA)** as well as **Electron PC desktop** and **Capacitor native iOS/Android** wrappers.

## 1. Instant App Install (Zero Extra Tools Required)

Start the local app (`npm run build && npm start`), then open `http://127.0.0.1:4173/`:

- **iPhone & iPad (Safari):** Open in Safari, tap the **Share** button, and choose **Add to Home Screen**. Uses `public/icons/icon-180.png`, safe-area viewport inset support, and standalone iOS web-app metadata.
- **Android Phone & Tablet (Chrome / Edge):** Tap **Install App** (or in-app under **Connected devices -> Install LifeLog on iPhone, iPad, Android & PC**) or choose **Install app** from the browser menu. Uses adaptive maskable icon `public/icons/icon-maskable-512.png`.
- **Windows / macOS / Linux PC (Chrome / Edge):** Click the **Install** icon in the address bar or the **Install LifeLog App** button inside **Connected devices**.

> Privacy guarantee: `/sw.js` caches only static UI shell assets and **never** caches `/api/*` encrypted responses or family records.

---

## 2. Dedicated PC Desktop App (Windows, macOS & Linux via Electron)

Files in `desktop/` boot the local encrypted SQLite/AES-256-GCM server inside the OS application data folder (`app.getPath('userData')/.private`) and open a hardened sandboxed Chromium window.

```bash
# Run directly in desktop mode (requires electron installed on demand or globally)
npm run desktop

# Package installers (.dmg / .exe / .AppImage)
npm run build:desktop
```

---

## 3. Native iPhone, iPad & Android Packaging (Capacitor)

`capacitor.config.json` (`appId: au.lifelog.familycare`) configures Capacitor 6 for `dist/`. On a workstation with **Xcode** (for iPhone/iPad) and/or **Android Studio** (for Android phones & tablets):

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npm run build
npx cap add ios
npx cap add android
npm run mobile:sync
npx cap open ios     # Build / archive .ipa for iPhone & iPad in Xcode
npx cap open android # Build .aab / .apk for Android phone & tablet in Android Studio
```

> [!NOTE]
> Compiled App Store (`.ipa`) and Google Play (`.aab`/`.apk`) binaries require local **Xcode + iOS SDK** and **Android Studio + Gradle SDK**, which are not installed on this headless build host, plus independent clinical/security validation before public distribution.
