---
title: Push troubleshooting
description: Why a push notification didn't arrive, organised by the error you see (BadDeviceToken, DeviceTokenNotForTopic, InvalidProviderToken, SENDER_ID_MISMATCH and more), and the APNs sandbox-vs-production trap with Expo and EAS builds.
---

# Push troubleshooting

Apple's and Google's error codes say little on their own. This page explains what each one means for an app that
sends through Zooza, and what to do about it. You see the code in two places:

- the result of **Send test** on the mobile app's page in Zooza;
- `error_message` of a message job's recipient
  ([`GET /v3/message_jobs/{ID}/recipients`](/api/reference#tag/messages/GET/message_jobs/{ID}/recipients)),
  next to `error_key` `push_rejected` or `push_credential_invalid`.

How push works end to end: [Push notifications in your mobile app](push-notifications.md).

## Codes {#codes}

| Code | What it means | What to do |
|---|---|---|
| `BadDeviceToken` (Apple) | The token doesn't belong to the Apple server it was sent to (sandbox vs production), **or the token isn't valid at all** | Read [Sandbox vs production](#sandbox-vs-production): check how the build was signed, and match the key's environment and the `environment` the app sends |
| `DeviceTokenNotForTopic` (Apple) | The token belongs to a different app (bundle ID) | Make the mobile app's iOS app ID in Zooza equal `TeamID.bundleID` of the installed build |
| `Unregistered` (Apple), `UNREGISTERED` (Google) | The app was uninstalled, or the token expired | Nothing: Zooza retires the device, and it comes back when the app registers again |
| `InvalidProviderToken` (Apple) | Zooza couldn't authenticate with the key: the Key ID is wrong, the key was revoked, or the key's environment doesn't match the server | Upload the key again with the right Key ID; check the key's environment |
| `TopicDisallowed`, `BadTopic` (Apple) | The key may not send to this app's bundle | Use a team-scoped key, or one scoped to this bundle |
| `SENDER_ID_MISMATCH` (Google) | The token comes from a different Firebase project than the uploaded file | Upload the service-account file of the Firebase project the app is built with |
| `THIRD_PARTY_AUTH_ERROR` (Google) | Firebase couldn't reach Apple for an iPhone: the Apple key is missing or wrong in Firebase | Upload the Apple key in the Firebase console, or send to iPhones through Apple directly |
| `INVALID_ARGUMENT` (Google) | The token is malformed, or the message is invalid | Make sure the app sends the FCM registration token unchanged |

**Zooza retries a wrong environment once.** On `BadDeviceToken`, Zooza tries the other Apple server once, with the
same key. If that works, it corrects the device's environment and the send counts as sent. Once a send to a token
has succeeded, its environment is proven, and a later registration claiming the other one is ignored. **This can't
help when the key itself is for the other environment**: one key covers one environment, and Zooza holds one Apple
key per app.

## Sandbox vs production {#sandbox-vs-production}

The most common reason an iPhone gets nothing is an **APNs environment mismatch**. It is confusing because three
different things say "sandbox" or "production", and only one of them decides anything.

**The one rule:** a device token's environment is fixed by how the app was **signed**, by its `aps-environment`
entitlement. Nothing the app says at runtime changes it, and neither does whether it's a "development" build.

- `aps-environment = development` → a **sandbox** token, which only works with Apple's sandbox server.
- `aps-environment = production` → a **production** token, which only works with Apple's production server.

The `environment` your app sends when it registers the device is **only a label**: it tells Zooza which Apple
server to use. It doesn't change the token. If it doesn't match the token's real environment, Apple answers
`BadDeviceToken` and the notification never arrives.

The **APNs key** has the same split. Apple creates each key for one environment, Sandbox or Production, and you
can't change it later. ("Team scoped" or "topic specific" is a different setting: which apps the key may send to.)
A Sandbox key can't send to a production token, even when everything else is right.

### Why it catches Expo and EAS developers

"Development build = sandbox, release build = production" is **wrong** for EAS:

| How the app got onto the phone | Signing | Token environment |
|---|---|---|
| `eas build`, installed from a link or QR code (internal distribution), **including the `development` profile with `expo-dev-client`** | ad hoc | **production** |
| TestFlight or the App Store | distribution | **production** |
| `expo run:ios --device`, or run from Xcode | development | **sandbox** |

An EAS "development" build still gets a production token, because EAS internal distribution is signed ad hoc. The
only way to get a sandbox token is a build signed for development on your machine (`expo run:ios` or Xcode).
`__DEV__` doesn't help: it is `true` both for an EAS dev-client build (production token) and for a local
`expo run:ios` build (sandbox token).

**Symptoms:** registration succeeds, but every send answers `BadDeviceToken` (or `DeviceTokenNotForTopic` when the
bundle ID is also wrong). It works from Xcode but not from the TestFlight or EAS build, or the other way round.

### How to find out, fastest first

1. **How was the app installed?** From an EAS link, a QR code or TestFlight: a **production** token. Only a cabled
   `expo run:ios` or Xcode run gives a sandbox token.
2. **Read the build's entitlement** from the `.ipa`. This is the source of truth:

   ```sh
   unzip -o app.ipa -d /tmp/ipa
   codesign -d --entitlements :- /tmp/ipa/Payload/*.app | grep -i aps-environment
   ```

3. **Rule out a bundle mismatch:** the iOS app ID of the mobile app in Zooza must match the installed build's bundle
   ID. A mismatch usually shows as `DeviceTokenNotForTopic`.

### How to fix it

- **Keep the EAS build** (best for testing with others): upload a **Production** key and have the app send
  `environment: "production"`.
- **Or build for sandbox:** `expo run:ios --device` signs with a development profile, so the token is sandbox. That
  needs a Sandbox key and `environment: "sandbox"`.

Set the environment **per build profile**, never from `__DEV__`: for example `EXPO_PUBLIC_APNS_ENVIRONMENT=sandbox`
only for `expo run:ios`, and `production` for every EAS, internal, TestFlight and App Store build.

## Other things to check

| What you see | Likely cause | What to do |
|---|---|---|
| `push_registration_rate_limited` when registering | The app registers in a loop, often the Expo push-token listener fetching the token again | Register the token the listener event hands you, skip unchanged registrations, allow one in flight. See [What your app must do](push-notifications.md#2-what-your-app-must-do). |
| `push_not_available` when registering or sending | The mobile app has no push credentials for that platform | The owner uploads the Apple key or the Firebase file in Zooza |
| Recipients `skipped` with `push_no_device` | The client never registered a device in the app, or every device is retired or inactive for 60 days | The client opens the app signed in, so it registers again |
| A send is refused with `push_no_reachable_recipients` | No recipient has a usable device | Run the [preflight check](push-notifications.md#check-before-sending) to see who can be reached |
| Send test reaches nobody | The tester isn't signed in to the app with a **staff** account, or hasn't allowed notifications | Sign in as staff and allow notifications; customers never receive a test |
| The Apple key shows "Not tested" | Nothing has been delivered with it yet | Send a test to a staff phone; it changes after the first success |
| A new build stopped receiving | A new build usually gets a new token | Make sure the app registers on start; the old device stays retired |
