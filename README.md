# Books

A small, installable web app (PWA) for keeping track of the books you've read.
Books live on your device (IndexedDB) and optionally sync to **your own Google Drive**.
There is no backend: the app is static files hosted on GitHub Pages.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/
```

Without a Google client ID the app works fully offline/local; the sync button is hidden.

## Install on iPhone

Open the GitHub Pages URL in Safari → Share → **Add to Home Screen**.

## Google Drive sync setup (one time, ~10 minutes)

1. Go to <https://console.cloud.google.com/> and create a project (e.g. "Books").
2. **APIs & Services → Library** → search **Google Drive API** → **Enable**.
3. **Google Auth Platform** (OAuth consent screen) → **Get started**:
   - App name: `Books`, user support email: your address
   - Audience: **External**
   - Contact email: your address → Create
4. **Audience** → **Test users** → add your own Google account (and anyone else you want to allow).
   While the app is in *Testing*, only these accounts can sign in.
5. **Data access** → **Add or remove scopes** → add `https://www.googleapis.com/auth/drive.file` → Save.
6. **Clients** → **Create client** → type **Web application**:
   - Authorized JavaScript origins: `https://<your-user>.github.io` and `http://localhost:5173`
   - Authorized redirect URIs: `https://<your-user>.github.io/<repo>/` and `http://localhost:5173/`
     (exactly, including the trailing slash)
7. Copy the **Client ID**:
   - Local: create `.env.local` with `VITE_GOOGLE_CLIENT_ID=<client id>`
   - GitHub: repo **Settings → Secrets and variables → Actions → Variables** → new variable
     `GOOGLE_CLIENT_ID`. (A client ID is not a secret.)

## Deploy to GitHub Pages

1. Push this repo to GitHub (branch `main`).
2. Repo **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` builds and deploys via `.github/workflows/deploy.yml`.

## How sync works

- The app creates a **Books App** folder in your Drive with `library.json` and one image per cover.
  With the `drive.file` permission it can't see anything else in your Drive.
- Each book has an `updatedAt` timestamp; when devices disagree, the newer version of each book wins.
  Deleted books are kept as small "tombstones" so deletions sync too.
- Google access tokens last one hour. After that, tapping **Sync** does a quick redirect to Google
  (usually without any prompt) and comes back. Your books are always usable offline in the meantime.
- Everyone who uses the deployed app signs in with their own Google account and syncs to their own Drive.

## Icons

`npm run icons` regenerates the PNG icons in `public/icons/`.
