import { CONFIG } from '../_shared/config.js';

export async function onRequestGet() {
  return Response.json({
    permalinkBase: `${CONFIG.baseUrl}/permalink/${CONFIG.inst}/${CONFIG.permalinkViewId}`,
  });
}
