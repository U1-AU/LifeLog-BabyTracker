# Reminder delivery

Care planner offers a foreground chime and browser alerts. Web Push is optional and sends a generic LifeLog notification through the browser vendor even if the app is closed. A notification contains no family name, profile ID, reminder title or care record. The browser vendor receives the routing endpoint and can observe notification timing. LifeLog stores each opted-in subscription encrypted and removes it when the user locks the workspace, the session expires, the account is revoked or the device is disabled.

## Enable on an approved private server

Set `LIFELOG_PUSH_SUBJECT` to a monitored `mailto:` address or a public HTTPS contact page. On first start LifeLog creates a private VAPID key pair in `web-push.key` inside its data directory. Keep that file with the server’s private data across restarts. For existing keys, supply both `LIFELOG_PUSH_PUBLIC_KEY` and `LIFELOG_PUSH_PRIVATE_KEY` alongside the contact URI. The browser vendor receives the VAPID contact URI for push messages. The server needs outbound HTTPS to supported Apple, Google or Mozilla endpoints. Incoming connections still use LifeLog’s existing approved trusted-device transport.

Open Care Planner and choose **Enable push notifications**, then **Send test notification**. The test reports provider acceptance and separately confirms when the browser’s service worker displays the notification. Keep the settings page open to see that receipt. Test delivery on each device and with the app closed. On iPhone and iPad, install the site on the Home Screen and open it from there. Use a trusted HTTPS origin that the phone can reach. The Mac’s loopback preview is available only on the Mac.

Choose a tone and volume under **Reminder sound**. These settings stay on that browser and the custom tone plays while the app is open. Background Web Push uses the device’s notification settings. Use **Apply quiet hours to push** after changing quiet hours. The workspace server must remain running to send due alerts after the app closes. Use **Test with LifeLog closed** to queue a server-side test and check the notification centre after about a minute. **Check background test** distinguishes provider acceptance from a confirmed worker display. Apple’s declarative path may display without leaving a worker receipt.

[Apple Web Push requirements](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers) · [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)

The local preview can use its own generated keys and the project's declared contact page. The automated tests use simulated provider delivery and verify the service worker receipt separately. Native app wrappers may lack Web Push. Verify permission prompts, background delivery and quiet hours on physical devices.
