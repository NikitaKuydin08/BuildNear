# The iPhone app

The app is a native shell (Capacitor) around the live site. Screens, data and server actions stay in `src/`, so a normal deploy updates the app too. Only changes in `ios/`, `native-shell/` or `capacitor.config.ts` need a new App Store version.

| Native part | Swift | Web side |
| --- | --- | --- |
| Sign-in sheet (Google refuses to run in a web view) | `ShellPlugin.swift` | `src/lib/native-handoff.ts`, `src/app/native/*` |
| QR scanner | `QrScannerController.swift` | `src/components/QrScanner.tsx` |
| Notifications | Capacitor plugin | `src/lib/push.ts`, `NativeBridge.tsx`, `NotificationHint.tsx` |
| Event links open the app | `App.entitlements` | `/.well-known/apple-app-site-association` |
| Offline screen | `ShellPlugin.reload` | `native-shell/offline.html` |

`.native-only` and `.web-only` (globals.css) show something in only one of the two.

## Run it on your Mac

Needs Xcode 26 or newer and Node 22 or newer.

```bash
npm install
npm run ios:sync     # copies the config and plugins into ios/
npm run ios:open     # opens Xcode: choose a simulator, press Run
```

To use your local server instead of the live site: `CAP_SERVER_URL=http://localhost:3000 npm run ios:sync`. Run a plain `npm run ios:sync` again before you archive.

## Before the first upload

These are hard or impossible to change later:

- **Address.** Each build contains the site address (`capacitor.config.ts`, and `applinks:` in `App.entitlements`). If you want your own domain, move first.
- **Bundle ID** `com.buildnear.app`. Permanent after the first upload. It appears in `capacitor.config.ts`, the Xcode project, `src/lib/push.ts` and the association route.

## Settings in Vercel

| Variable | Where it comes from |
| --- | --- |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | An address you are happy to publish |
| `APPLE_TEAM_ID` | developer.apple.com, Membership details |
| `APPLE_KEY_ID`, `APPLE_KEY_P8` | The key from "Sign in with Apple" below. It also sends the notifications |
| `AUTH_APPLE_ID` | The Services ID from "Sign in with Apple" below |
| `REVIEW_LOGIN_PASSWORD` | You make it up, at least 16 characters. See "The reviewer's login" below |

## Sign in with Apple

App Store rule 4.8 asks for it because the app offers GitHub and Google. The owner of the Apple developer account does this once, in [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources). Run `src/db/sql/app-store.sql` before deploying.

1. **Identifiers, App IDs, `com.buildnear.app`:** tick **Sign in with Apple** and **Push Notifications**, then save. Create the App ID first if it is not there.
2. **Identifiers, +, Services IDs:** description "BuildNear" (people see it on Apple's sign-in page), identifier `com.buildnear.app.web`. Open it, tick **Sign in with Apple**, Configure:
   - Primary App ID: `com.buildnear.app`
   - Domain: `buildnear-eight.vercel.app`
   - Return URL: `https://buildnear-eight.vercel.app/api/auth/callback/apple`
3. **Keys, +:** tick **Apple Push Notifications service** and **Sign in with Apple** (Configure: the same App ID). Download the `.p8` file. Apple lets you download it only once.
4. In Vercel, set `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_KEY_P8` (the whole text of the file, marked Sensitive) and `AUTH_APPLE_ID` (`com.buildnear.app.web`), then redeploy. The button is hidden until all four are set.

Apple refuses `localhost` as a return address, so this can only be tested on the deployed site.

How it works: Apple has no fixed client secret, so `src/lib/apple.ts` signs a new one from the key for every request. Apple answers with a POST from its own site, which is why `src/auth.ts` relaxes three cookies. Deleting an account also tells Apple to end the link.

## The reviewer's login

Apple's reviewer has to see the whole app, but cannot be at an event in Bangkok. So the reviewer gets a user name and a password instead of a GitHub, Google or Apple account.

1. In Vercel, set `REVIEW_LOGIN_PASSWORD` (at least 16 characters, not used anywhere else) and redeploy. A small "App review" link appears at the bottom of the sign-in screen.
2. In App Store Connect, under App Review Information, tick "Sign-in required": user name `reviewer`, and the same password.
3. Keep both while the app is in the store, because Apple reviews every update. To switch the login off, delete the variable and redeploy.

What the reviewer gets: already checked in at "Demo: Builders Evening", four made-up people, one open chat, one introduction to answer, and a second event, "Demo: Weekend Hack", to try the check-in with the code `HELLO`.

How it works: every sign-in creates a new small world (`src/lib/review-login.ts`), so blocking everybody or deleting the account never spoils the next visit. Worlds older than 30 days are deleted at the next reviewer sign-in. `src/lib/test-world.ts` keeps them apart: every list of people or events asks for rows of the same world as the viewer, so real people never see the made-up ones, and the reviewer never sees real people. New queries on `users` must use `visibleTo()`, and new queries on `events` must use `sameWorld()`.

## Upload

1. Xcode, target App, Signing & Capabilities: choose the team. Check that Push Notifications and Associated Domains are listed.
2. Raise the build number (`CURRENT_PROJECT_VERSION`) for every upload.
3. Destination "Any iOS Device", then Product, Archive, Distribute App, App Store Connect.
4. Test the build in TestFlight on a real iPhone: sign in, scan a QR, share your area, receive a notification, open an event link.
