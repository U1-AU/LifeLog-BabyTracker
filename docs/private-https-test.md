# Private HTTPS and push test

The currently enrolled test server is at **https://192.168.4.53:8443** on the Mac’s private network. It listens on a single interface, requires TLS 1.3 and accepts only enrolled client certificate fingerprints. App sign-in is required separately. No public tunnel or public deployment is involved. The database contains fictional records.

## Enrol a physical device

1. Put the Mac and the test device on the same trusted network. Keep the Mac and LifeLog server running.
2. Transfer `root.cer` and the device's own `.p12` from `.private/push-lan` using a trusted direct transfer. Use its matching passphrase from that directory. Keep the client identity, its passphrase and the fictional workspace access key private. Never transfer `root.key`, `server.key`, another device's identity, or the database.
3. On iPhone or iPad, install the root and client identity through the device's profile settings, then turn on full trust for the test root under **Settings → General → About → Certificate Trust Settings**. On Android, install the root as a CA certificate and the matching PKCS#12 as a user certificate. Settings names vary. On desktop, import the root and a dedicated client identity into the browser or operating system certificate stores.
4. Open the HTTPS address. Select the LifeLog client identity if prompted. Unlock with the fictional access key in `workspace-access.key`. On iPhone and iPad, add the site to the Home Screen, then open the installed app. On Android, use a Chrome profile that supports Web Push.
5. In **Care Planner**, enable push and send a test notification. Check both provider acceptance and the service worker display receipt. With the workspace session active, schedule a fictional near-term reminder, close the app and check background delivery. Repeat independently on iOS, Android and desktop. Do not use this setup for clinical or time-critical reminders.

The test CA expires after 90 days and the server and device certificates expire after 30 days. Remove test identities and root trust from devices when finished. Removing a fingerprint from the allowlist revokes app access. Keep the local CA private. The address is tied to the current network and certificate. When the Mac's IP changes, regenerate a matching server leaf and restart the listener.

See [Apple's certificate trust instructions](https://support.apple.com/en-us/102390) and [LifeLog reminder delivery](./reminder-push.md).
