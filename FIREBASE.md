# GTI Portal — Firebase setup

Status: the portal code is Firebase-ready (Firestore client, locked
rules, automatic seeding). **The Firebase project itself does not exist
yet** — it must be created in Sameer's own Chrome, signed in as
**devsameerahmad8@gmail.com** (the same account used for the eservices
project `eservices-32268`). Creating a Firebase project needs a Google
sign-in; it cannot be done from this VM.

## Step 1 — Create the project (Sameer, in his Chrome)

1. Open https://console.firebase.google.com/ — check the account is
   **devsameerahmad8@gmail.com** before creating anything.
2. **Add project** → name: `GTI Portal`
   - Suggested project ID: `gti-portal` (if taken, Firebase will offer
     another ID — use it and report the actual ID).
   - **Google Analytics: OFF** (same as eservices).
3. **Build > Firestore Database > Create database**
   - **Production mode** (not test mode).
   - Location: **asia-south1 (Mumbai)** — same as eservices.
4. **Build > Authentication > Get started > Sign-in method** — enable
   **both**:
   - **Email/Password** (for a future manager login).
   - **Anonymous** — required: the portal signs in anonymously so the
     locked Firestore rules below accept it, including the public
     certificate-verification page. Without this, the portal falls back
     to browser-local data.
5. **Project settings (gear) > Your apps > Web app (`</>`)** — register
   the app, nickname `gti-portal`. Copy the `firebaseConfig` values.

## Step 2 — Publish the locked rules

In the Firebase console: **Firestore Database > Rules** — replace the
rules with the contents of `firestore.rules` in this repo and **Publish**.
(Or from a terminal with the Firebase CLI: `firebase deploy --only firestore:rules`.)

Rules summary: **only signed-in users may read/write any document**
(`request.auth != null`). This is deliberate — it does NOT repeat the
eservices mistake, where the rules allowed public read/write on `cards`
and anyone could write a fake verification card. No public collection
is needed here because the app itself signs in anonymously; the QR
verification page goes through the app, so it is covered too.

## Step 3 — Set the config (no secrets in the repo)

The web config (`apiKey` etc.) is public-by-design for a Firebase web
app, but it still lives only in env vars, never in code:

- **Local dev:** copy `.env.local.example` to `.env.local` and fill in
  the values from Step 1.5. (`.env.local` is gitignored.)
- **Live site (Netlify):** Site configuration > Environment variables,
  add all six, then **trigger a redeploy** (env vars only apply on a
  new deploy):
  - `NEXT_PUBLIC_FIREBASE_API_KEY`
  - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
  - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  - `NEXT_PUBLIC_FIREBASE_APP_ID`

Until the Netlify vars are set, the live site keeps working exactly as
before on browser-local data — it is not broken, just not yet shared.

## Step 4 — Verify

1. Open the live portal and sign in with desk code `manager`, access
   code `demo` (unchanged — no new password was invented; the manager
   login is still the desk-code gate).
2. Create or edit one record (e.g. a client or an order), reload the
   page, and check it is still there.
3. Open the same portal in a different browser / on another device and
   sign in — the record must be there too. That proves it is in
   Firestore, not localStorage.
4. In the Firebase console, **Firestore Database > Data** should show
   the collections (`clients`, `orders`, `certificates`, `quotes`,
   `invoices`, `payments`, `desks`, …) plus `meta/books` with
   `seeded: true, sampleData: true`.

## How it works

- `src/lib/firebase.ts` — lazy client init from the env vars; anonymous
  sign-in for the Firestore rules. Returns `null` when unconfigured.
- `src/lib/firestore-books.ts` — one collection per book, document id =
  record id; full write-through (upserts + deletes) and seeding.
- `src/lib/store.tsx` — on load, Firestore is the source of truth when
  configured. First run: if this browser already has local books they
  are migrated to Firestore; otherwise the sample books are seeded
  (14 jobs, 10 certificates, 8 clients, 8 quotes, 15 invoices,
  12 payments, 6 desks GTI-D-01…06 — sample data only, no real person).
  Every later change is written back to Firestore (debounced 800 ms).
  If Firestore is unreachable or the rules reject the session, the
  portal falls back to browser-local books and keeps working.
- Login is unchanged: desk code `manager`, access code `demo`. A future
  step could replace this with a Firebase Auth (Email/Password) manager
  account — that needs Sameer to create the account in the console
  himself; no password is set in chat.
- Branding unchanged: GTI navy `#0F2A44` and grey.
