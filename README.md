# Shelf Check — ISBN Lookup

A one-screen tool for library staff: scan a book's barcode and instantly see
whether it's held in the catalog, at which campus/location, its call number,
and whether it's currently available.

## Why there's a backend at all

The catalog lookup calls Primo's `primaws/rest/pub/pnxs` endpoint — the same
one the Primo VE search page itself uses. That endpoint isn't guaranteed to
allow a *different* website to call it directly from the browser (CORS), so
a couple of tiny backend routes make the request server-side instead and
hand the JSON back to the browser from the same origin. This repo ships that
backend two ways — pick whichever fits how you're hosting it:

- **`server.js`** — a plain Node/Express server, for running locally.
- **`functions/`** — the same two routes rewritten as Cloudflare Pages
  Functions, for deploying to Cloudflare Pages (see below). Cloudflare
  ignores `server.js`; a Node server isn't used in that deployment at all.

Neither stores any data — every request is a live pass-through.

---

## Option A: Run locally with Node

1. Install [Node.js](https://nodejs.org) 18+.
2. `npm install`
3. `npm start`
4. Open `http://localhost:3000`.

Camera access needs HTTPS (or `localhost`), so this is best for testing on
the same machine, not for handing to staff on their phones — use Option B
for that.

---

## Option B: Deploy to Cloudflare Pages (GitHub + your domain)

This gets you a real HTTPS URL on your own domain that staff can open on
their phones, with no server to maintain.

### 1. Push this folder to a GitHub repo

```
git init
git add .
git commit -m "Shelf Check"
git branch -M main
git remote add origin https://github.com/<you>/shelf-check.git
git push -u origin main
```

### 2. Create the Cloudflare Pages project

In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect
to Git** → pick the repo. Use these build settings:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | *(leave empty)* |
| Build output directory | `public` |

Click **Save and Deploy**. Cloudflare automatically picks up the
`functions/` folder — no extra config needed. You'll get a working URL like
`shelf-check-abc.pages.dev`; open it and confirm scanning works before
moving on.

### 3. Attach it to your domain

Since your domain's nameservers are already on Cloudflare, this is just:
Pages project → **Custom domains → Add a domain** → enter something like
`checker.mydomain.com`. Cloudflare creates the DNS record and issues the
SSL certificate for you (usually under a minute). Once it's active, that
subdomain serves the app directly — same result as the `.pages.dev` URL.

A **subdomain** (`checker.mydomain.com`) is what's set up above, and is the
straightforward, fully-supported path — Cloudflare Pages custom domains
attach to a whole domain or subdomain, not a subfolder of one. If you
specifically need `mydomain.com/checker` instead, that's still possible but
needs one extra Cloudflare Worker in front to route just that path prefix —
ask if you'd like that added once the subdomain version is confirmed
working.

### If your institution isn't VTC

Edit `functions/_shared/config.js` (for the Cloudflare deployment) — and
`server.js` (for local Node runs) — with your own values:

```js
export const CONFIG = {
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
