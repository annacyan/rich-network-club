// 每週由 Vercel 自動執行一次：把資料庫的學員資料完整匯出成一個 JSON 檔，
// 存進 Vercel 的私人儲存空間（rich-club-backups，只有帳號擁有者看得到）。
// 只有 Vercel 排程（或帶正確密鑰的人）可以觸發。每份備份保留 365 天後自動刪除。
const { put } = require('@vercel/blob');

const URL = 'https://lkeyqsrisrqttrdvyvlo.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrZXlxc3Jpc3JxdHRyZHZ5dmxvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5OTc5OTcsImV4cCI6MjExMDU3Mzk5N30.I1bqZDxAqAx88MkjH621TyHNYAibeQVReGDTKdxsYHU';

function authorized(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  if ((req.headers.authorization || '') === 'Bearer ' + secret) return true;
  const q = new globalThis.URL(req.url, 'https://x').searchParams.get('key');
  return q === secret;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!authorized(req)) return res.status(401).json({ ok: false, error: 'unauthorized' });
  try {
    const r = await fetch(URL + '/rest/v1/rpc/backup_export', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ tok: process.env.BACKUP_TOKEN || '' })
    });
    if (!r.ok) return res.status(502).json({ ok: false, error: 'db ' + r.status, detail: (await r.text()).slice(0, 200) });
    const data = await r.json();
    const stamp = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 16).replace('T', '_').replace(':', '');
    const blob = await put('backups/rich-club_' + stamp + '.json', JSON.stringify(data), {
      access: 'private', contentType: 'application/json', addRandomSuffix: true, ttlDays: 365
    });
    return res.status(200).json({
      ok: true, file: blob.pathname,
      counts: { students: data.students.length, accounts: data.accounts.length, docs: data.docs.length, login_events: data.login_events.length }
    });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String((e && e.message) || e) });
  }
};
