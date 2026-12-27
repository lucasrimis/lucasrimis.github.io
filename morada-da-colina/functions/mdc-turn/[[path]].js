// Cloudflare Pages Function: credenciais de TURN (Cloudflare Realtime) para o vídeo ao vivo do "Minha cara".
// Sem TURN, a conexão direta entre dois aparelhos falha em muitas redes (4G, redes de empresa, alguns roteadores);
// o TURN retransmite o vídeo quando não dá para ligar direto.
// Variáveis no painel do Cloudflare Pages (Settings > Variables and Secrets):
//   TURN_KEY_ID     ID da chave TURN (Cloudflare > Realtime > TURN Server > Create)
//   TURN_KEY_TOKEN  (secreta) o API token dessa chave
// Rota: GET /mdc-turn/  -> { iceServers: [...] }   (credenciais valem 24 h; guardadas 6 h no Cache API)
const ORIGENS = /^https:\/\/(lucasrimis\.github\.io|(morada-da-colina|kagehara)\.pages\.dev)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const cors = o => ({ 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET,OPTIONS', 'Vary': 'Origin' });
const J = (o, s, h) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });

export async function onRequest({ request: req, env }) {
  const origin = req.headers.get('Origin') || '', h = ORIGENS.test(origin) ? cors(origin) : {};
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  if (!ORIGENS.test(origin)) return J({ ok: false, error: 'origem não permitida' }, 403);
  if (!env.TURN_KEY_ID || !env.TURN_KEY_TOKEN) return J({ ok: false, error: 'TURN_KEY_ID / TURN_KEY_TOKEN não configurados' }, 503, h);
  const url = new URL(req.url), cache = caches.default;
  { // limite por aparelho (IP): 30 pedidos por minuto
    const ip = (req.headers.get('CF-Connecting-IP') || '').replace(/[^0-9a-fA-F:.]/g, '').slice(0, 45), win = Math.floor(Date.now() / 60000);
    const RK = new Request(url.origin + '/__mdc-turn-limite/' + encodeURIComponent(ip) + '/' + win), r = await cache.match(RK), n = r ? +(await r.text()) || 0 : 0;
    if (n >= 30) return J({ ok: false, error: 'muitos pedidos' }, 429, h);
    await cache.put(RK, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=90' } }));
  }
  const CK = new Request(url.origin + '/__mdc-turn-cred/v1'), hit = await cache.match(CK);
  if (hit) return J(await hit.json(), 200, h);
  const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + env.TURN_KEY_ID + '/credentials/generate-ice-servers', {
    method: 'POST', headers: { Authorization: 'Bearer ' + env.TURN_KEY_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 86400 }) }).catch(() => null);
  if (!r || !r.ok) return J({ ok: false, error: 'Cloudflare TURN respondeu ' + (r ? r.status : 'nada') }, 502, h);
  const d = await r.json(), ice = Array.isArray(d.iceServers) ? d.iceServers : d.iceServers ? [d.iceServers] : [];
  const out = { ok: true, iceServers: ice };
  await cache.put(CK, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=21600' } }));
  return J(out, 200, h);
}
