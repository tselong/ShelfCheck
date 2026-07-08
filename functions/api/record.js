import { CONFIG } from '../_shared/config.js';

export async function onRequestGet({ request }) {
  // Keep letters + digits (id is typically "alma" + a numeric MMS id).
  // Do NOT strip to digits-only — some records only resolve correctly with
  // the full prefixed id, not the bare number.
  const url = new URL(request.url);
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
