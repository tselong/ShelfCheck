import { CONFIG } from '../_shared/config.js';

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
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
