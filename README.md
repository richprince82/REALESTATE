# MOVEXA — Curated Luxury Real Estate

Premium, editorial real-estate platform. React (Vite) + Tailwind CSS + Framer Motion
frontend, Firebase backend (Firestore, Auth, Storage, Cloud Functions, Hosting),
Leaflet maps, and a Gemini-grounded chatbot that answers from **live listing data**.

## Stack

| Layer     | Tech                                                        |
| --------- | ----------------------------------------------------------- |
| Frontend  | React 19, Vite, Tailwind CSS v4, Framer Motion, React Router |
| Backend   | Firebase — Firestore, Auth, Storage, Cloud Functions         |
| Maps      | Leaflet + OpenStreetMap (free, no API key)                   |
| Chatbot   | Google Gemini 2.5 Flash, grounded in live Firestore listings |

## Data model (auto-created — no manual setup)

- `houses/{houseId}` — title, description, price, address, `geo {lat,lng}`, images[],
  videos[], bedrooms, bathrooms, sizeSqm, amenities[], status (`available`/`booked`),
  commissionerContact, isDemo, createdAt
- `visits/{visitId}` — houseId, timestamp, source (`anonymous`/`signed-in`)
- `inquiries/{inquiryId}` — name, email, message, houseId (optional), status, createdAt
  (written by the Contact form and the Book-a-Visit forms)
- `chatLogs/{chatId}` — question, answer, houseId (optional), timestamp (written by the
  chatbot Cloud Function)
- `settings/app` — demoModeEnabled, commissionerContactInfo, adminEmail

## Local development

```bash
# 1. Install dependencies
npm install
npm --prefix functions install

# 2. Configure local function params (emulator only)
#    Edit functions/.env (gitignored):
#      ADMIN_EMAIL=richprince84@gmail.com
#      GEMINI_API_KEY=<your key from https://aistudio.google.com/apikey>
#      GEMINI_MODEL=gemini-2.5-flash

# 3. Start the Firebase emulators (auth, functions, firestore, storage)
npx firebase emulators:start --only auth,functions,firestore,storage

# 4. In a second terminal, run the app
npm run dev            # dev mode (or: npm run build && npm run preview)
```

The app auto-connects to the emulators when served from `localhost`.

## First-run admin setup

The sole admin email is read **server-side** from `ADMIN_EMAIL`. When that email signs
up, the `onUserCreate` auth trigger grants it the `{ admin: true }` custom claim.

1. Open `http://localhost:5173/admin` (or your deployed `/admin`).
2. Sign in with `ADMIN_EMAIL` and any password — the account is created and the claim
   is granted automatically (wait a few seconds for the claim to propagate).
3. In **Settings → Seed demo data** to populate 8 sample houses, 40 visits and 3
   inquiries (all flagged `isDemo`).
4. **Kill Demo Data** is one-way and deletes everything flagged `isDemo`; real data
   (submissions, chat logs) is never touched.

Security model: Firestore/Storage rules and the `/admin` route gate exclusively on
`request.auth.token.admin == true`. No client-side admin checks.

## Deploying

```bash
# Frontend + rules + functions
npm run build
npx firebase deploy --only hosting,firestore:rules,storage

# Functions with the Gemini key as a secret:
npx firebase functions:secrets:set GEMINI_API_KEY
npx firebase deploy --only functions
# ADMIN_EMAIL can be set via: firebase functions:config:set admin.email="..." (or env)
```

To transfer admin later, use the Settings → Transfer Admin tool in the dashboard
(server-side claim transfer, admin-only).

## Verification

End-to-end checks run against the emulators + a built preview:

```bash
node qa-runner.js          # full suite (public → admin → seed → chatbot → kill)
# Individual phases:
node verify-walkthrough.cjs public   # routes, contact form, 404, chatbot widget
node verify-admin.cjs                # admin login/claims, seed, dashboard stats
node verify-chatbot.cjs              # 3 real questions answered from live data
node verify-kill.cjs                 # one-way demo purge
```

Each script writes a `walkthrough-*.json` report and exits non-zero on failures.
