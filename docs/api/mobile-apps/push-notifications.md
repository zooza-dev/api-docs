---
title: Push notifications in your mobile app
description: Send push notifications to your own iOS or Android app through Zooza. What the company sets up, what the app must do with device tokens, how to send with message jobs and the preflight check, how to test, and the limits.
---

# Push notifications in your mobile app

Zooza sends push notifications **through your company's own mobile app**, directly to Apple (APNs) and Google
(Firebase Cloud Messaging). There is no Zooza SDK to add to your app and no third-party push service in between. That means three
parties each do their part:

| Who | Does what |
|---|---|
| **The company owner**, in the Zooza app | Uploads the app's push credentials, then sends a test notification. |
| **Your app** | Gets the device's native push token and registers it with Zooza for the signed-in user. Opens the right screen when a notification is tapped. |
| **Your integration** (or the Zooza app) | Sends notifications with [message jobs](#3-send-a-notification) and follows what happened to each one. |

When something doesn't arrive, start with [Push troubleshooting](push-troubleshooting.md). It is organised by the
error you see.

## Before you start

- **The app is registered in Zooza** as a mobile app, under **Mobile apps** in the [developer console](https://developers.zooza.app), with its iOS app ID and
  Android package name. See [Passkeys in your mobile app](passkeys.md#1-register-the-mobile-app).
- **The app's keys are linked to that mobile app**, so Zooza knows which app a device registers through.

## 1. Set up push credentials, per platform

The company owner uploads these on the mobile app's page in Zooza. They come from Apple's and Google's consoles, and
Zooza can't create them for you.

**iPhone and iPad (Apple):**

- An **APNs authentication key**: the `.p8` file and its **Key ID**, created in your Apple Developer account. See
  Apple's [Establishing a token-based connection to APNs](https://developer.apple.com/documentation/usernotifications/establishing-a-token-based-connection-to-apns).
- **Choose the key's environment to match the builds you test with.** Apple creates each key for one environment,
  Sandbox or Production, and the environment can't be changed later. Zooza holds one Apple key per app. For builds
  from TestFlight, the App Store or internal (ad hoc) distribution, including EAS builds, that means
  **Production**. See [the sandbox-vs-production trap](push-troubleshooting.md#sandbox-vs-production).
- Apple's key shows **"Not tested"** in Zooza until one notification has been delivered with it. Apple offers no way
  to check a key without a real phone.

**Android (Google):**

- A **Firebase service-account file** (JSON) of the Firebase project your app is built with. See Firebase's
  [Get started with Firebase Cloud Messaging in Android apps](https://firebase.google.com/docs/cloud-messaging/android/get-started).
- Zooza checks the file when it is uploaded.
- **An iPhone-only app doesn't need Firebase.**

## 2. What your app must do

The device calls below are in the [reference](/api/reference#tag/push-devices) under **Push devices**. They act for
the user signed in to your app, so they are [not available with API tokens](../access-and-rate-limits.md#access-groups):
your app makes them with its signed-in user's session.

1. **Ask for permission** to show notifications, the usual way for the platform.
2. **Get the native device token**: the APNs device token on iPhone and iPad, the FCM registration token on Android.
   **Not an Expo push token** or another service's token: Apple and Google refuse those when Zooza sends to them.
   With Expo, use `getDevicePushTokenAsync()`, not `getExpoPushTokenAsync()`.
3. **Register the device** after sign-in
   ([Register a push device](/api/reference#tag/push-devices/POST/user/{User_ID}/push_devices)):
   - on **every app start**, **every return to the foreground** and **every token refresh**;
   - **whether or not the user allowed notifications**, with `notifications_enabled` set to the current permission.
     Then a user who turns notifications on later in the phone's Settings gets them without opening the app.
   - Registering the same token again updates the same device, so this is safe to repeat.
4. **Send the right `environment`** on Apple (`production` or `sandbox`). It must match how the build was
   **signed**, not whether it is a debug build. Set it per build profile; see
   [the sandbox-vs-production trap](push-troubleshooting.md#sandbox-vs-production).
5. **Remove the device on sign-out**
   ([Remove a push device](/api/reference#tag/push-devices/DELETE/user/{User_ID}/push_devices/{ID})). Don't
   remove it when the user turns notifications off: register it with `notifications_enabled: false` instead.
6. **Open the right screen** when the user taps a notification, from the notification's data (see
   [What the app receives](#what-the-app-receives)).

:::warning Don't loop on the token listener
With Expo, `getDevicePushTokenAsync()` also fires the push-token listener. If the listener fetches the token again
and registers it, the two call each other forever and the app soon hits the registration limit
(`push_registration_rate_limited`). In the listener, register **the token the event hands you**, skip a
registration when the token and permission haven't changed, and allow only one registration in flight at a time.
:::

### Devices Zooza stops sending to

- **A refused device is retired, not deleted.** When Apple or Google refuses a device (the app was uninstalled, the
  token expired or is wrong), Zooza stops sending to it. If the app registers the same token again, the device is
  switched back on. A new build usually brings a new token, so a new device appears and the old one stays retired.
- **10 active devices per user per app.** Registering an eleventh retires the oldest.
- **A device not registered for 60 days** isn't sent to. Registering on every app start keeps it active.

## 3. Send a notification

Push uses the same bulk messages as email and SMS:
[`POST /v3/message_jobs`](/api/reference#tag/messages/POST/message_jobs) with `"type": "push"`. You need a key with
`core_write` (5 points); following the job needs `core_read`.

**Who receives it.** `params` selects registrations with the same filters as
[`GET /v3/registrations`](/api/reference#tag/registrations/GET/registrations), and each matched client receives it.
For a push you can also, or only, name clients in `user_ids`; then `params` needs just `marketing_messages`. Each
recipient gets the notification on every device they registered in the app.

**What to send:**

| Field | For a push |
|---|---|
| `type` | `push` |
| `subject` | The notification's title |
| `message` | The text, plain. Merge tags such as `*\|FIRST_NAME\|*` are filled in per recipient. |
| `params.marketing_messages` | Required. `1`: only clients who agreed to marketing messages. `0`: a service message to everyone matched. |
| `user_ids` | Optional: clients to send to, by user id |
| `mobile_app_id` | Which app sends it. Leave it out when the company has exactly one app that can send push. |
| `data` | Optional: your own keys for the app, for example which screen to open |
| `idempotency_key` | Recommended: your own key, so a retry doesn't send twice |

### Check before sending

Send the same body to `POST /v3/message_jobs?action=preflight_check` first. It writes and sends nothing, and answers
whether the push would go through and who it would reach: whether a sending app is chosen and ready, whether every
`user_ids` entry is a user of the company, whether the message fits, and which recipients have no usable device and
would be skipped. How preflight checks work in general: [Preflight check](../preflight-check.md).

### Large sends need approval

A job with more recipients than the company's approval threshold is created as `pending_approval` and isn't sent
until someone approves it, in the Zooza app or with
[`POST /v3/message_jobs/{ID}/approve`](/api/reference#tag/messages/POST/message_jobs/{ID}/approve). A job can be
cancelled until it has been sent
([`POST /v3/message_jobs/{ID}/cancel`](/api/reference#tag/messages/POST/message_jobs/{ID}/cancel)); messages
already sent can't be taken back.

### What happened to each recipient

The job is sent in the background. Follow it with
[`GET /v3/message_jobs/{ID}`](/api/reference#tag/messages/GET/message_jobs/{ID}) (counts) and
[`GET /v3/message_jobs/{ID}/recipients`](/api/reference#tag/messages/GET/message_jobs/{ID}/recipients)
(one row per recipient):

| Recipient `status` | `error_key` | Meaning |
|---|---|---|
| `sent` | | Handed to Apple or Google. For push, this is final: Zooza doesn't learn whether it was shown or opened. |
| `skipped` | `push_no_device` | The client has no usable device in the app. Nobody gets an email instead. |
| `rejected` | `push_rejected` | Apple or Google refused the device. `error_message` has their code; see [Push troubleshooting](push-troubleshooting.md). |
| `failed` | `push_credential_invalid` | Apple or Google refused the app's push credentials. The owner must upload them again. |

## What the app receives

Next to your own `data` keys, Zooza adds its own, all starting with `zooza_`:

| Key | Value |
|---|---|
| `zooza_type` | What kind of notification it is |
| `zooza_company_id` | The company's id |
| `zooza_message_job_id` | The message job that sent it |
| `zooza_registration_id` | The registration the recipient was found through |

Keys starting with `zooza_` are reserved: if you send one in `data`, it is left out. Every value reaches the app as
text; a value that is an object or a list is left out.

## 4. Test with your own phone

The mobile app's page in Zooza has **Send test**. It sends a test notification to **staff** phones only: by default
the person who presses it, or phones picked from the app's list of staff phones. Customers never receive a test. To
receive one, sign in to your app with a **staff** account and allow notifications.

The result shows Apple's or Google's own answer. If it isn't a success, look the code up in
[Push troubleshooting](push-troubleshooting.md#codes).

## Limits

| Limit | Value |
|---|---|
| Title | 100 characters |
| Text | 1,000 characters |
| Title, text and data together | about 4 KB (`push_message_too_large`) |
| Device registrations | 60 per user per hour (`push_registration_rate_limited`) |
| Active devices | 10 per user per app; the eleventh retires the oldest |
| Inactive devices | not sent to after 60 days without a registration |

What push can't do yet:

- **No scheduled sends.** A push with a `date` is refused; only email can be scheduled.
- **No "opened" tracking.** `sent` is the last status a push recipient gets.
- **No images or buttons.** A notification has a title, a text and your data.
