// Shelf Check — minimal server
//
// Why a server at all, instead of a plain static page?
// The Primo endpoints this app talks to (primaws/rest/pub/pnxs) are the
// same ones Primo VE's own search page calls from its own domain. They are
// not guaranteed to send CORS headers that allow a *different* origin (this
// app's) to call them directly from the browser. Ex Libris' own docs even
// point to a separate "external" endpoint and CORS-proxy pattern for exactly
// this reason. Rather than gamble on that, this tiny server makes the
// request itself and hands the JSON back to the browser same-origin, which
// always works.
//
// Nothing here stores data — every request is a live pass-through.

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ---- Edit these if your Alma/Primo institution differs from VTC's ----
const CONFIG = {
  baseUrl: 'https://vtc.primo.exlibrisgroup.com',
  inst: '852VTC_INST',
  vid: '852VTC_INST:VTC',
  permalinkViewId: '1bu5dpl',
};
// ------------------------------------------------------------------

app.use(express.static(path.join(__dirname, 'public')));

// Tell the front end where permalinks live, without hardcoding it twice.
app.get('/api/config', (req, res) => {
  res.json({
    permalinkBase: `${CONFIG.baseUrl}/permalink/${CONFIG.inst}/${CONFIG.permalinkViewId}`,
  });
});

// Step 1 of the flow: search by ISBN, get back zero or more brief docs.
app.get('/api/search', async (req, res) => {
  const isbn = String(req.query.isbn || '').replace(/[^0-9Xx]/g, '');
  if (!isbn) return res.status(400).json({ error: 'Missing isbn' });

  const params = new URLSearchParams({
    citationTrailFilterByAvailability: 'true',
    limit: '10',
    newspapersActive: 'false',
    newspapersSearch: 'false',
    offset: '0',
    pcAvailability: 'true',
    scope: 'MyInstitution',
    searchInFulltextUserSelection: 'false',
    disableCache: 'false',
    skipDelivery: 'Y',
    sort: 'rank',
    tab: 'LibraryCatalog',
    inst: CONFIG.inst,
    rapido: 'true',
    refEntryActive: 'false',
    rtaLinks: 'true',
    qInclude: '',
    qExclude: '',
    multiFacets: '',
    q: `any,contains,${isbn}`,
    isCDSearch: 'false',
    featuredNewspapersIssnList: '',
    lang: 'en',
    explain: '',
    otbRanking: '',
    isRelatedItems: 'false',
    vid: CONFIG.vid,
  });

  const url = `${CONFIG.baseUrl}/primaws/rest/pub/pnxs?${params.toString()}`;

  try {
    const upstream = await fetch(url, { headers: { Accept: 'application/json' } });
    const data = await upstream.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Upstream search failed' });
  }
});

// Step 2 of the flow: fetch the full record (holdings, call numbers,
// availability) for one result, by its numeric source record id.
app.get('/api/record', async (req, res) => {
  // Keep letters + digits (the id is typically "alma" + a numeric MMS id).
  // Do NOT strip to digits-only — some records only resolve correctly with
  // the full prefixed id (e.g. "alma991006324585904681"), not the bare
  // number, even though other records happen to work either way.
  const id = String(req.query.id || '').replace(/[^a-zA-Z0-9]/g, '');
  if (!id) return res.status(400).json({ error: 'Missing id' });

  const params = new URLSearchParams({
    adapter: 'Local Search Engine',
    scope: 'MyInst_and_CI',
    rapido: 'true',
    lang: 'en',
    vid: CONFIG.vid,
  });

  const url = `${CONFIG.baseUrl}/primaws/rest/pub/pnxs/L/${id}?${params.toString()}`;

  try {
    const upstream = await fetch(url, { headers: { Accept: 'application/json' } });
    const data = await upstream.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Upstream record lookup failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Shelf Check running at http://localhost:${PORT}`);
});
