# Sadhana Japa

A bilingual devotional Japa counter for tracking mantra practice, daily activity, and Punya. The app runs on the web and as an Android app built with Capacitor.

## Features

- **108 Mala and Nirantar modes** with a bead counter, progress ring, and chant milestones.
- **Chant autosave** with local pending-count recovery and retry when connectivity returns.
- **Mantra selection**, including built-in and personal mantras.
- **English and Hindi interface**, devotional quotes, and quote audio.
- **Sadhana profile** with a unique Sadhaka ID, streaks, and activity history.
- **Passbook PDF export** with session details and the Sadhaka ID.
- **Optional reminders**, haptics, and ambient audio on supported devices.
- Neon Auth and PostgreSQL-backed profiles, sessions, and Punya transactions.

## Technology

- React, TypeScript, Vite, and Tailwind CSS
- Neon Auth and Neon serverless PostgreSQL
- Vercel-style serverless API handlers in `api/`
- Capacitor for Android

## Requirements

- Node.js 24 (the GitHub Actions Android workflow uses Node 24)
- npm
- A Neon project for authentication and PostgreSQL
- For Android builds: Android Studio or an environment with the Android SDK and Java 21

## Getting started

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env.local` and set the values required for your environment. Do not commit `.env.local` or production credentials.

3. Start the Vite development server:

   ```sh
   npm run dev
   ```

   The frontend is served at `http://localhost:3000`. This command runs Vite; it does not serve the `api/` serverless functions. To exercise the API locally, use the Vercel CLI (`npx vercel dev`) with the same environment variables.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes for API routes | Neon PostgreSQL connection string. Keep this server-side; never expose it with a `VITE_` prefix. |
| `VITE_NEON_AUTH_URL` | Yes | Absolute Neon Auth URL used by the web and Android clients and by the API when verifying tokens. |
| `VITE_API_BASE_URL` | Required for Android; optional for web | Absolute API base URL for native builds (for example, `https://your-domain.example/api`). The web app defaults to `/api`. |
| `NEON_JWKS_URL` | Optional | Custom JWKS endpoint for API token verification. Defaults to the Neon Auth URL's `/.well-known/jwks.json` endpoint. |
| `NEON_AUTH_URL` | Optional | Server-only Neon Auth URL fallback when `VITE_NEON_AUTH_URL` is not set in the API environment. |

`VITE_NEON_AUTH_URL` and `VITE_API_BASE_URL` are build-time values for the Android workflow. Configure them as GitHub Actions secrets named `VITE_NEON_AUTH_URL` and `VITE_API_BASE_URL`. Configure `DATABASE_URL` and any server-only auth settings in the deployment platform that runs the API functions.

## Database setup

Apply [`neon_schema.sql`](./neon_schema.sql) to the Neon database before using the API. It creates the profile, Japa session, and Punya transaction tables and includes the `deletion_pending` compatibility column.

The schema script also recalculates historical Punya values. Back up production data and review the script before applying it to an existing production database.

## Checks and production build

```sh
npm run lint
npm run build
```

`npm run lint` runs the TypeScript compiler without emitting files. `npm run build` creates the web app in `dist/`.

## Android

After changing web code or Capacitor plugins, sync the native project:

```sh
npx cap sync android
```

Open the `android/` project in Android Studio, or build a debug APK from the repository root:

```powershell
cd android
.\gradlew.bat assembleDebug
```

The Android application ID is `com.sadhana.japacounter`.

## GitHub Actions

The workflow in [`.github/workflows/build-android.yml`](./.github/workflows/build-android.yml) runs on pushes to `main` and can also be started manually. It builds a **debug APK** and uploads it as the `sadhana-japa-debug-apk` workflow artifact. It does not publish an app-store release automatically.

## API routes

- `GET /api/profile` — load or initialize the signed-in user's profile.
- `PATCH /api/profile` — update profile preferences.
- `GET /api/sessions` — load Japa sessions and Punya transactions.
- `POST /api/sessions` — save a Japa session.
- `GET /api/account` — return passbook export data.
- `POST /api/account` — delete the signed-in user's account data.

All API routes require a valid Neon Auth bearer token.
