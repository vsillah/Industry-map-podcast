import webpush from 'web-push';
// GET /api/notify?key=...&title=...&body=...&url=/#episode-id
export default async function handler(req, res) {
  const q = req.query || {};
  if (!process.env.NOTIFY_KEY || q.key !== process.env.NOTIFY_KEY) return res.status(401).json({ ok: false });
  let subs = [];
  try { subs = JSON.parse(process.env.PUSH_SUBS || '[]'); } catch { subs = []; }
  if (!Array.isArray(subs)) subs = [subs];
  webpush.setVapidDetails('https://market-griot.vercel.app', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
  const url = typeof q.url === 'string' && q.url.startsWith('/') ? q.url : '/';
  const payload = JSON.stringify({ title: String(q.title || 'New Market Griot episode').slice(0, 80), body: String(q.body || 'A new episode is ready for your commute.').slice(0, 200), url });
  const out = await Promise.all(subs.map(s => webpush.sendNotification(s, payload, { TTL: 86400 }).then(r => r.statusCode).catch(e => 'err ' + (e.statusCode || e.message))));
  res.status(200).json({ ok: true, sent: out });
}
