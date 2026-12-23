# BuildNear

Meet the right builders at tech events. A mobile-first web app (installable as a PWA).

You sign in with GitHub, Apple or Google, check in at the venue by scanning a QR code, and see who else is there, ranked by who you would actually click with. Contacts stay hidden until both sides agree.

Live: https://buildnear-eight.vercel.app

## What it does

- **GitHub, Apple or Google sign-in.** With GitHub, your profile (name, main languages) comes from your public repositories. With Apple or Google, you write it yourself. You can edit everything.
- **Check in at the venue.** The organizer shows a QR code that changes every 30 seconds. Scanning it signs you in (if needed) and checks you in. A typed code is the fallback. Check-in only works from 2 hours before the event until it ends.
- **People feed** for the event you are at:
  - **Everyone**: all checked-in people.
  - **For you**: a plain, predictable score (shared stack, shared fields, meeting style, hiring vs looking). Easy to explain.
  - **Brain**: ranked by meaning, using the Living Brain (see below).
  - **Across events**: people from every event you checked in to, ranked by the Brain. This is how matching continues after the venue.
- **Intro requests.** Say hi with an optional short message. Telegram, WhatsApp, LinkedIn, email and the GitHub link are shown only after the other person accepts.
- **Badges.** Earned automatically inside the app, with nothing to claim (see below).
- **Nearby (opt-in).** Share your location only while you choose to, to see people close to you. Never on by default.
- **Privacy built in.** Download or delete all your data from the profile page. See `/privacy` in the app.

## How the Living Brain is used

The Brain is the app's memory of builders. It learns from:

- a short note per profile: name, GitHub login, stack, topics, tags, proudest project, meeting style, work status;
- a note when someone checks in to an event ("X checked in at Y");
- a note when an intro is accepted: the two names, the event, shared stack, and the intro message (first 200 characters).

It never receives contact details, photos, location, or declined intros.

The Brain is only used for **ranking**: the app asks it which profiles are closest in meaning to yours and shows the similarity as a percentage. Text written by the Brain is **not** shown to other users, because its summaries can mention who met whom. If the Brain is off or slow, the app falls back to the plain score and keeps working.

## Three ways to sign in

- **GitHub** builds the profile for you (name, main languages, topics), with no form to fill in.
- **Google** is for people without GitHub. Google only gives a name, so the app asks for the rest: what you build with and the fields you care about. At an event those questions are part of the check-in screen; otherwise they are on `/profile/setup`, shown until the profile has something in it. Only the `openid profile` scopes are requested, so the app never sees the email address.

- **Apple** works like Google. Apple sends the name only at the very first sign-in, and only if the person shares it. The email address is not requested. The App Store requires this option next to GitHub and Google.

Accounts from different providers are separate, even for the same person. Admin access is by GitHub login only.

### Turn on Google sign-in

1. On an existing database, run `src/db/sql/google-sign-in.sql` first (Neon console, SQL Editor). Do this before deploying the code.
2. In [Google Cloud Console](https://console.cloud.google.com/auth/clients), create an OAuth client of type **Web application** with these redirect URIs:
   - `https://buildnear-eight.vercel.app/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google`
3. Set the app's audience to **External** and publish it to **In production**. In "Testing", only listed test users can sign in.
4. Put the client ID and secret in `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, in `.env.local` and in Vercel, then redeploy. The button is hidden until both are set.

### Turn on Sign in with Apple

It needs a paid Apple developer account. The steps are in [docs/app-store.md](docs/app-store.md#sign-in-with-apple).

## GitHub App permissions

Sign-in uses a GitHub App with read-only **Metadata** access. To add a private repository as a project, a person installs the App on just the repositories they pick. Only the name, description and main language are copied, never code. No webhooks are used.

## How it works

1. Scan the event QR (or type the code) and sign in with GitHub, Apple or Google.
2. Review your profile and consent to join the event.
3. Browse the people at the event, one card at a time, with a "why matched" line.
4. Send an intro request with a short note. Contacts stay hidden.
5. When the other person accepts, both sides see the contacts they chose to share, and a chat opens.
6. Your badges grow with every event you check in to.

## Badges

Badges are worked out from data the app already has, so there is no badge table to keep in sync and nobody has to claim anything.

- **Field badges** (Web3, AI / Data, Cloud, Security, Web & Apps, Green Tech, FinTech) level up with the number of events you checked in to in that field: Newbie 1, Explorer 2, Researcher 4, Veteran 7, Legend 12. Rules: `src/lib/badge-levels.ts`. Art: `public/badges/<field>/`.
- **Special badges** mark one-off moments: First chapter (first check-in), First hello (first accepted introduction), Proudest work (a proudest project on your profile), All-rounder (events in 3 fields), Connector (5 people). Rules: `src/lib/special-badges.ts`. Art: `public/badges/special/`.
- First hello and Connector are shown only to their owner, because they say something about who a person has been talking to.

An earlier version minted attendance badges on a blockchain test network. That is gone. The old `badges` table and `users.wallet_address` column are unused and kept only so existing records are not lost.

## Languages

English, Thai, Russian, Japanese, Simplified Chinese and Spanish. The app follows the phone's language, and people can change it on the welcome page and on their profile. [src/i18n/README.md](src/i18n/README.md) explains how it works and how to add a language.

## Tech

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Auth.js v5, Drizzle ORM on Neon Postgres, Living Brain SDK.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run db:push              # create tables
npm run dev
```

Useful scripts: `npm run db:seed` (demo data), `npm run brain:sync` (send profiles to the Brain), `npm run test:match`, `npm run test:badges`.

Never commit `.env.local`. The API keys live only in environment variables.

## Admin

Accounts listed in `ADMIN_GITHUB_LOGINS` can open `/admin/events` to create events, set each event's badge field, and show the rotating check-in QR.
