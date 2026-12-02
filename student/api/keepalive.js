// 每天由 Vercel 自動執行一次，向資料庫做一次簡單查詢，
// 避免 Supabase 免費版因為「一週沒有活動」而自動暫停。
// 只呼叫公開的通關密語檢查（故意送空白密語），不讀取也不寫入任何學員資料。
const URL = 'https://lkeyqsrisrqttrdvyvlo.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrZXlxc3Jpc3JxdHRyZHZ5dmxvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5OTc5OTcsImV4cCI6MjExMDU3Mzk5N30.I1bqZDxAqAx88MkjH621TyHNYAibeQVReGDTKdxsYHU';

module.exports = async function handler(req, res) {
  try {
    const r = await fetch(URL + '/rest/v1/rpc/check_registration', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pass: '', sno: '' })
    });
    const body = await r.text();
    res.setHeader('Cache-Control', 'no-store');
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, db: body, at: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e && e.message || e) });
  }
};
