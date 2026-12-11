# MuhinziAlert Admin Dashboard

A small React + Tailwind CSS website for the MuhinziAlert team:

- **Overview**: how many farmers, which districts and crops, plant problems found, feedback and votes. Totals only: no names or phone numbers.
- **Announcements**: write a message in English, Kinyarwanda and French, choose districts or crops, and publish. The app shows it in Alerts and as a phone notification the next time it refreshes. It can also go by SMS to farmers who turned SMS on.
- **Feedback**: messages farmers send from the app's Feedback page (category, rating, district, language). Mark them reviewed, planned or done, and add private notes.
- **Feature ideas**: add features for farmers to vote on in the app, and see the votes.

## Run it locally

```bash
cd admin-dashboard
npm install
npm run dev          # http://localhost:5174
```

By default it talks to the live backend. To use a backend running on your computer:

```bash
VITE_API_URL=http://localhost:4100 npm run dev
```

## Server settings (Railway → Variables)

| Variable | What it is |
| --- | --- |
| `ADMIN_PASSWORD` | The password you type on the sign-in page. Use a long one. Sign-in is disabled until it is set. |
| `ADMIN_SESSION_SECRET` | Any long random text. Signs the 12-hour sign-in sessions (falls back to `ADMIN_API_KEY`). |

Sign-in is limited to 8 tries per 15 minutes per IP address.

## Put it online

It is a static site (`npm run build` → `dist/`), so any static host works. For Vercel:

1. Import the GitHub repo and set **Root Directory** to `admin-dashboard`.
2. Framework preset: Vite. Build command `npm run build`, output `dist`.
3. Optional: add `VITE_API_URL` if the backend URL ever changes.

The page asks search engines not to index it, and every data request needs the admin sign-in.

## Install it as an app

The dashboard is an installable web app (`public/manifest.webmanifest` + `public/sw.js`).
Once it is online over HTTPS:

- **Chrome / Edge (computer or Android):** a banner "Install the MuhinziAlert Admin app" appears at the bottom; tap **Install**. You can also use the install icon in the address bar. It then opens in its own window from the desktop, Start menu or home screen, with shortcuts to *New announcement* and *Feedback*.
- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.

"Not now" hides the banner for 14 days. The service worker keeps the app's own files for weak connections, but never caches admin data: farmers' totals, feedback and announcements always come fresh from the server. If you change the files listed in `SHELL` in `sw.js`, bump `CACHE` (e.g. `muhinzi-admin-v2`).
