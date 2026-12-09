## Shelf Checker

A simple tool for library staff to scan a book's barcode and instantly see whether it's held in the catalog, at which campus/location, its call number, and whether it's currently available.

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

### How it works

1. Staff scan the barcode on the back of the book (EAN-13 — the same
   barcode an ISBN prints as) using the device camera, or type the ISBN
   manually.
2. The app searches the catalog by ISBN.
3. For each match, it fetches the full record and lists every holding
   (campus/location, call number, and available/checked-out status), plus a
   link to the full catalog record.

---

### Privacy & Security Note

This tool uses your device camera only to scan book barcodes; no video is recorded, stored, or uploaded. Only the ISBN is sent to the library catalogue (Primo) for lookup, and no personal information is collected. No data is stored or tracked, and recent scans remain only in your current browser session. The service uses Google Fonts, unpkg, and GitHub Pages, which may receive standard connection information such as your IP address. This tool is provided for internal use only, and catalogue availability should be verified in the official library system when required.
