---
title: Passkeys in your mobile app
description: Let the users of your own iOS or Android app sign in to Zooza with a passkey. Register the mobile app, choose the passkey domain, set up the app build, and know what later changes cost.
---

# Passkeys in your mobile app

With passkeys, the people who use your company's own iOS or Android app sign in with Face ID, Touch ID or the
phone's screen lock instead of typing a one-time code. **Code sign-in stays available as the fallback, always**,
so nobody is ever locked out.

A passkey belongs to a **domain**, not to an app. The phone offers a passkey only to apps that the domain says it
trusts. Most of this page is about setting up that trust: which domain your passkeys use, how Zooza and the phone
check that your app may use it, and what the app build needs.

This page covers only what is specific to Zooza. For everything about the platforms themselves, it links to
Apple's and Google's documentation.

## Before you start

- **An Apple Developer account** for an iOS app, a **Google Play developer account** for an Android app, or both.
- **Your company's Zooza account, signed in as the owner.** Only the owner can register a mobile app in the [developer console](https://developers.zooza.app).
- No paid plan is needed.

## 1. Register the mobile app

In the [developer console](https://developers.zooza.app), open **Mobile apps** and add a mobile app:

| Field | What to enter |
|---|---|
| **Name** | Any name, to recognise the app in the list. |
| **iOS app ID** | Your Apple Team ID, a dot, and the app's bundle ID, e.g. `ABCDE12345.com.example.app`. Your [Team ID](https://developer.apple.com/help/glossary/team-id) is under **Membership details** in your Apple developer account. |
| **Android package name** | The app's package name, e.g. `com.example.app`. |
| **SHA-256 fingerprints** | The fingerprint of **every key the Android app is signed with** (see below). |
| **Linked keys** | Every widget key and API key the app uses. |

Enter at least an iOS app ID or an Android package name. A mobile app with neither can't be submitted for review
or verified.

### Android: list every signing key

Android offers a passkey only to a build signed with a key whose fingerprint is listed. List all of them:

- **The app signing key**, which Google Play uses for the builds people install from the store.
- **The upload key**, which you sign builds with before you upload them.
- **The debug key**, which signs builds run from a developer's machine.

Google Play shows the app signing key's and the upload key's SHA-256 fingerprints in Play Console, on the app
signing page ([Use Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756),
[Sign your app](https://developer.android.com/studio/publish/app-signing)). For the debug key, run Gradle's
`signingReport` task.

**A build signed with a key that isn't listed is not offered passkeys.** This is the most common reason passkeys
work in one build and not in another.

Enter only the public fingerprint. Zooza never asks for a certificate, a key file or any secret.

### Linked keys: one mobile app for all the app's keys

Link **every** widget key (for parents and other customers) and API key (for staff, such as instructors) that the
app uses to the same mobile app. Then one passkey works for a person with both roles, for example an instructor who
is also a parent. A key belongs to at most one mobile app.

:::warning Link only keys the app itself uses
A linked key uses the app's passkey domain for every caller. If a widget key that you link also runs on your
website, the website stops offering passkeys. Give the app its own keys.
:::

## 2. Choose the passkey domain

Each mobile app uses **one** passkey domain at a time: Zooza's domain, or your own.

| | Zooza domain (default) | Your own domain |
|---|---|---|
| Domain shown in the phone's prompt | `zooza.app` | yours, e.g. `example.com` |
| What you host | nothing | two files on your domain |
| What Zooza checks | **a review by Zooza staff** after you submit the app | **an automatic check** that your files list the app |
| How long it takes | until Zooza approves, then up to a day on iOS (Apple's CDN) | none once the check passes; on iOS, Apple's CDN still applies |
| Good for | getting started | the long term: your brand in the prompt, no review |

Changing the domain later costs every user their passkey (see [Changing things later](#5-changing-things-later)).
If you plan to use your own domain eventually, start with it.

### Zooza domain: submit the app for review

Submit the app for review from its page in Zooza. Zooza staff check the app's identities and approve or reject it.
Whoever submitted it gets an email either way, with the reason if it was rejected.

**Why there is a review:** every app approved for `zooza.app` can ask for any `zooza.app` passkey. So Zooza
approves only apps it has checked.

If you change the iOS app ID, the Android package name or the fingerprints of an approved app, it goes back to
review. Until Zooza approves it again, passkeys don't work in the app. Code sign-in does.

### Your own domain: host two files

1. **Host two files on the bare domain:** no `www.`, no path, over HTTPS, and **without a redirect**:
   - `https://example.com/.well-known/apple-app-site-association`
   - `https://example.com/.well-known/assetlinks.json`

   The app's page in Zooza shows the exact content of each file, to copy or download. If your domain already
   serves either file, for example for universal links or Android App Links, add Zooza's entry to your file
   instead of replacing it.
2. **Enter the domain on the app's page.** Zooza fetches both files and checks that they list the app. Only then
   does it switch the app to your domain.

If a check fails, Zooza saves nothing and the page tells you which check failed. When you change the app's
identities later, Zooza runs the check again.

## 3. Set up the app build

### iOS

Add the **Associated Domains** capability to the app target and add the entry for your passkey domain:

- Zooza domain: `webcredentials:zooza.app`
- Your own domain: `webcredentials:example.com`

See Apple's [Supporting associated domains](https://developer.apple.com/documentation/xcode/supporting-associated-domains)
and [Supporting passkeys](https://developer.apple.com/documentation/authenticationservices/supporting-passkeys).

iOS doesn't fetch the association file from your domain; it fetches it through Apple's content delivery network.
Apple's CDN picks up a change within 24 hours, and after installation a device checks for updates about once a
week. That is why a newly approved app, or a newly verified domain, may not offer passkeys straight away.

During development you can skip the wait. Append `?mode=developer` to the entry (e.g.
`webcredentials:zooza.app?mode=developer`) and turn on developer mode for associated domains on the test device.
The phone then fetches the file directly. Per Apple, this works only in apps signed with a **development profile**,
so not in TestFlight or App Store builds. Remove it before release. See Apple's
[Associated Domains Entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.associated-domains).

### Android

The build needs nothing specific to the domain. Android checks the package name and the signing key fingerprints
that you registered in Zooza against the domain's `assetlinks.json`. See Google's
[Credential Manager](https://developer.android.com/identity/sign-in/credential-manager) and
[Digital Asset Links for Credential Manager](https://developer.android.com/identity/credential-manager/prerequisites#configure-digital-asset-links).

## 4. Signing in

Use the platforms' standard passkey APIs: `ASAuthorization` on iOS, Credential Manager on Android. You don't need an
SDK from Zooza in the app.

1. **The user signs in once with a one-time code**, as today.
2. **The app offers to create a passkey.** It asks Zooza for creation options
   ([Start adding a passkey](/api/reference#tag/passkeys/POST/user/{User_ID}/passkeys/registration_options)), the
   phone creates a passkey for the app's passkey domain, and the app sends the result to Zooza
   ([Add a passkey](/api/reference#tag/passkeys/POST/user/{User_ID}/passkeys)).
3. **Next time, the app asks Zooza for sign-in options.** The phone shows the passkey prompt, the app sends the
   result to Zooza, and Zooza returns the usual sign-in token. The token works with all of the app's keys.

Passkeys don't change **who** may sign in. Through an API key, the person must be staff of the company. Through a
widget key, the person must be a customer the widget's company admits.

The app can also let the signed-in user [list](/api/reference#tag/passkeys/GET/user/{User_ID}/passkeys),
[rename](/api/reference#tag/passkeys/PUT/user/{User_ID}/passkeys/{ID}) and
[remove](/api/reference#tag/passkeys/DELETE/user/{User_ID}/passkeys/{ID}) their passkeys, and
[stop offering](/api/reference#tag/passkeys/PUT/user/{User_ID}/passkeys/prompt) to create one.

:::note Not available with API tokens
The passkey operations in the [reference](/api/reference#tag/passkeys) act for the user signed in to your app. A
key's token acts for the company, so a call with one is refused. They are there so that you can see the whole flow.
See [Access and rate limits](../access-and-rate-limits.md#access-groups).
:::

## 5. Changing things later

- **Switching the passkey domain** (Zooza's to your own, your own to Zooza's, or one of yours to another) needs a
  new release of the app with the new domain in its build. Every user then creates their passkey again, once. Code
  sign-in keeps working in the meantime.
- **Moving the app to another developer account**, for example when an agency hands the app over to the company,
  changes the Apple Team ID. The iOS app ID changes with it, so on the Zooza domain the app goes through review
  again. Users' passkeys stay valid: they belong to the domain, not to the app.
- **Deactivating a mobile app is final.** Passkeys stop working in the app, and its keys go back to how they behave
  on the web. To use passkeys again, register the app again.

## Troubleshooting

| What you see | Likely cause | What to do |
|---|---|---|
| Android doesn't offer passkeys in some builds | That build's signing key fingerprint isn't listed | Add the fingerprint of every key: app signing, upload and debug |
| iOS doesn't offer passkeys right after approval or verification | Apple's CDN hasn't picked up the file yet | Wait up to a day, or use `?mode=developer` in a development build |
| The own-domain check fails | A file redirects, is on `www.`, or doesn't list the app | Serve both files on the bare domain over HTTPS with no redirect, with the content shown on the app's page |
| The status stays "submitted" | Zooza hasn't reviewed the app yet | Wait for the email |
| A website stopped offering passkeys | One of its widget keys is linked to the mobile app | Give the app its own keys |
