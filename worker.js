// Shelf Check — Cloudflare Worker
//
// Cloudflare serves files from public/ (configured in wrangler.jsonc)
// automatically for any request that matches a file there. This script only
// runs for requests that don't match a static file — in practice, just our
// two API routes below. Nothing here stores data; every request is a live
// pass-through to Primo.

// ---- Edit these if your Alma/Primo institution differs from VTC's ----
const CONFIG = {
  baseUrl: 'https://vtc.primo.exlibrisgroup.com',
  inst: '852VTC_INST',
  vid: '852VTC_INST:VTC',
  permalinkViewId: '1bu5dpl',
};
// ------------------------------------------------------------------

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === '/api/config') {
      return Response.json({
        permalinkBase: `${CONFIG.baseUrl}/permalink/${CONFIG.inst}/${CONFIG.permalinkViewId}`,
      });
    }

    if (url.pathname === '/api/search') {
      return handleSearch(url);
    }

    if (url.pathname === '/api/record') {
      return handleRecord(url);
    }

    return new Response('Not found', { status: 404 });
  },
};

// Step 1 of the flow: search by ISBN, get back zero or more brief docs.
async function handleSearch(url) {
  const isbn = (url.searchParams.get('isbn') || '').replace(/[^0-9Xx]/g, '');
  if (!isbn) return Response.json({ error: 'Missing isbn' }, { status: 400 });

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

  const upstreamUrl = `${CONFIG.baseUrl}/primaws/rest/pub/pnxs?${params.toString()}`;

  try {
    const upstream = await fetch(upstreamUrl, { headers: { Accept: 'application/json' } });
    const data = await upstream.json();
    return Response.json(data);
  } catch (err) {
    return Response.json({ error: 'Upstream search failed' }, { status: 502 });
  }
}

// Step 2 of the flow: fetch the full record (holdings, call numbers,
// availability) for one result, by its recordid (with the "alma" prefix).
async function handleRecord(url) {
  const id = (url.searchParams.get('id') || '').replace(/[^a-zA-Z0-9]/g, '');
  if (!id) return Response.json({ error: 'Missing id' }, { status: 400 });

  const params = new URLSearchParams({
    adapter: 'Local Search Engine',
    scope: 'MyInst_and_CI',
    rapido: 'true',
    lang: 'en',
    vid: CONFIG.vid,
  });

  const upstreamUrl = `${CONFIG.baseUrl}/primaws/rest/pub/pnxs/L/${id}?${params.toString()}`;

  try {
    const upstream = await fetch(upstreamUrl, { headers: { Accept: 'application/json' } });
    const data = await upstream.json();
    return Response.json(data);
  } catch (err) {
    return Response.json({ error: 'Upstream record lookup failed' }, { status: 502 });
  }
}
