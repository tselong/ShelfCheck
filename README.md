# Shelf Check — ISBN Lookup

A one-screen tool for library staff: scan a book's barcode and instantly see
whether it's held in the catalog, at which campus/location, its call number,
and whether it's currently available.

## Project structure

- **`public/index.html`** — the whole staff-facing UI (camera scanning,
  manual entry, results).
- **`worker.js`** — a small Cloudflare Worker that handles two API routes
  (`/api/search`, `/api/record`, `/api/config`) by calling Primo server-side.
  This exists because Primo's `primaws/rest/pub/pnxs` endpoint isn't
  guaranteed to allow a browser on a *different* domain to call it directly
  (CORS) — so the Worker makes the request instead and hands the JSON back
  to the browser from the same origin. It stores nothing; every request is a
  live pass-through.
- **`wrangler.jsonc`** — tells Cloudflare to serve everything in `public/`
  as static files, and to run `worker.js` only for requests that don't match
  a file there (in practice, just the three `/api/...` routes).

## Local testing

1. Install [Node.js](https://nodejs.org) 18+.
2. `npm install`
3. `npm run dev` (runs `wrangler dev` — the first time, it'll open a browser
   tab to log into your Cloudflare account).
4. Open the local URL it prints.

## Deploying: GitHub + Cloudflare (your dashboard fields)

### 1. Push this folder to a GitHub repo

```
git init
git add .
git commit -m "Shelf Check"
git branch -M main
git remote add origin https://github.com/<you>/shelf-check.git
git push -u origin main
```

### 2. Create the Worker and connect it to Git

Cloudflare dashboard → **Workers & Pages → Create → Connect to Git** → pick
the repo. On the settings screen, here's what each field means and what to
put:

| Field | What to set | Why |
|---|---|---|
| **Build command** | Leave empty | No build step — this is plain JS, no framework/bundler. |
| **Deploy command** | Leave default: `npx wrangler deploy` | Reads `wrangler.jsonc` and deploys `worker.js` + `public/` together. |
| **Builds for non-production branches** | Leave on (default) | Pushes to other branches get their own preview URL — harmless to leave on, and useful for testing changes before merging to `main`. |
| **Non-production Branch Deploy command** | Leave default: `npx wrangler versions upload` | Creates a preview version instead of promoting straight to production. |
| **Path** | Leave as `/` | This is the "root directory" of the project within the repo — `wrangler.jsonc` sits at the repo root, so the default is correct. |
| **API token** | Leave default: "Create new token" | Cloudflare auto-generates one scoped just to deploying Workers — no setup needed. |
| **API name** | Leave empty (or give it a label like `shelf-check-deploy`) | Just a display name for that auto-created token; purely cosmetic. |
| **Variable name / Variable value** | Leave both empty | These are for build-time secrets. Nothing here needs one — the institution settings live directly in `worker.js`. |

Click **Save and Deploy**. You'll get a working URL like
`shelf-check.<you>.workers.dev` — open it and confirm scanning works before
moving on.

### 3. Attach it to your domain

Since your domain's nameservers are already on Cloudflare:

1. Go to your Worker → **Settings → Domains & Routes → Add → Custom Domain**.
2. Enter `checker.mydomain.com` (a subdomain).
3. Select **Add Custom Domain**.

Cloudflare creates the DNS record and issues the SSL certificate for you —
usually live within a minute. A **subdomain** is the straightforward,
fully-supported path here; Custom Domains attach to a whole domain or
subdomain, not a subfolder of one. If you specifically need
`mydomain.com/checker` instead, that's possible with one extra routing step
— ask once the subdomain version is confirmed working.

### If your institution isn't VTC

Edit the `CONFIG` block at the top of `worker.js`:

```js
const CONFIG = {
  baseUrl: 'https://vtc.primo.exlibrisgroup.com',
  inst: '852VTC_INST',
  vid: '852VTC_INST:VTC',
  permalinkViewId: '1bu5dpl',
};
```

Find these by opening your Primo VE catalog, running any search, and
checking your browser's Network tab for a call to
`.../primaws/rest/pub/pnxs?...` — the domain, plus the `inst` and `vid`
query parameters, are what you need. `permalinkViewId` is the short code in
a record's permalink URL (the `1bu5dpl` in
`.../permalink/852VTC_INST/1bu5dpl/almaXXXX`).

---

## How it works

1. Staff scan the barcode on the back of the book (EAN-13 — the same
   barcode an ISBN prints as) using the device camera, or type the ISBN
   manually.
2. The app searches the catalog by ISBN.
3. For each match, it fetches the full record and lists every holding
   (campus/location, call number, and available/checked-out status), plus a
   link to the full catalog record.
