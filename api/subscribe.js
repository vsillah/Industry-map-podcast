// Records a push subscription. With a single listener, the subscription is
// read from the function log once and stored in the PUSH_SUBS env var.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  let sub = req.body;
  if (typeof sub === 'string') { try { sub = JSON.parse(sub); } catch { sub = null; } }
  if (!sub || typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://') || !sub.keys) return res.status(400).json({ ok: false });
  console.log('PUSH_SUB ' + JSON.stringify({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }));
  res.status(200).json({ ok: true });
}
