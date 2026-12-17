# Message alerts

Students and faculty get unread counts and in-app alerts automatically. To receive an alert with the portal closed, open **Messages**, select **Enable browser alerts**, and allow notifications on that device. Each browser profile needs its own opt-in.

A focused portal tab handles the alert in the app. If no focused tab acknowledges the message within 1.5 seconds, the backend tries the recipient's subscribed browsers. The device alert hides names and message text. Opening the alert takes the recipient to the conversation, with a sign-in step if the session has expired.

**Turn off browser alerts** or sign out to unsubscribe this browser. Session expiry preserves the preference. Older visible messages without a read receipt count as unread until the conversation is opened.

## Deployment

1. Install backend dependencies with `npm ci` using Node 22.12+ or a newer LTS release. The CommonJS backend loads the ESM version of web-push.
2. Configure the backend environment variables listed in [the example file](.env.example). Set `VAPID_SUBJECT` to your HTTPS contact URL or a `mailto:` address. Generate a pair once with `npx web-push generate-vapid-keys` from the backend folder if needed. Store the values in `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`. Keep the private key out of source control, frontend builds and logs. Use the same pair across backend instances and restarts. Changing the pair requires browsers to subscribe again.
3. Restart the backend and deploy the frontend over HTTPS. Localhost works for development. Ensure `/message-worker.js` serves JavaScript directly, the portal origin is allowed by the backend, and the proxy supports Socket.IO. Missing push keys leave in-app alerts available.
4. For a live check, use two separate browser profiles with a student and faculty member who can already chat. Enable alerts as the recipient, close all portal tabs in that profile, and send a message from the other account. Open the notification and check that the correct conversation appears and its unread count clears.

Notification delivery depends on the browser, network and device settings. A fully exited browser or disabled background activity may delay or prevent an alert. The push service may retain undelivered messages for up to one hour. Use [MDN's Push API guide](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) for browser compatibility.
