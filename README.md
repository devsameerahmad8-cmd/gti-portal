# GTI Inspection Portal

Sample manager portal for Gulf Technical Inspection. Records, amounts, and certificates in the app are demonstration data.

## Run locally

```bash
cd gti-portal
npm install
npm run dev
```

Open http://localhost:3000 and sign in with desk code `manager` and access code `demo`.

## Firebase (shared data)

The portal stores its books in Firestore when configured, so logins,
orders, certificates and QR checks work on any device. Without config it
falls back to browser-local storage. Full setup — including creating the
project, which must be done in Sameer's Chrome as
devsameerahmad8@gmail.com — is in [FIREBASE.md](FIREBASE.md).

## Production build

```bash
npm run build
```
