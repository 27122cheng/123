/* ── 訊號主機雲端仲裁（Vercel Serverless Function）─────────────────
   問題：訊號主機原本存在 localStorage，只能協調「同一個瀏覽器的分頁」。
   手機與電腦各開一份時，兩邊各自有自己的主機，訊號仍會重複發送。
   解法：把「誰是主機」放到雲端 KV，所有裝置共用同一份、以最新宣告時間
   為準，真正做到全裝置只有一台會建單與發訊號。

   儲存後端：Vercel KV / Upstash Redis（REST API）。
   環境變數（Vercel KV 建立後會自動注入，Upstash 則用 UPSTASH_* 那組）：
     KV_REST_API_URL / KV_REST_API_TOKEN
     或 UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
   未設定時回 503 並附說明，前端會自動退回單機（localStorage）模式，
   不會因此壞掉。

   GET    /api/master        → 讀取目前主機 { id, ts, ua }
   POST   /api/master {id,ua}→ 宣告主機（最新宣告覆蓋前者），回傳存入的值
   DELETE /api/master        → 刪除雲端上存的主機資料（這支函式在雲端只存
                               這一把 key，等於清空本站的全部雲端資料）。
                               前端「清除雲端資料」按鈕會呼叫它；清除後若
                               雲端同步開關仍開著，下一輪心跳會再寫回去，
                               所以前端會同時把開關關掉。

   安全（2026-12-25 漏洞修正）：
     ① 舊版 POST 不驗證、ua 原樣存進雲端，前端再用 innerHTML 顯示——任何人都能 POST 一段 <img onerror=…>，
        在使用者打開設定頁時執行（可讀走 localStorage 裡的 Telegram Bot Token），也能把自己設成主機讓真主機停發訊號。
        現在 id 只收英數（與前端 _TAB_ID 同格式）、ua 去掉 HTML 字元並截到 80 字；前端顯示也改成跳脫。
     ② 寫入金鑰：在 Vercel 專案環境變數設 MASTER_KEY（任意長字串），再到網站設定頁「雲端寫入金鑰」填同一串，
        之後 POST／DELETE 必須帶 x-master-key 標頭且相符，否則 401。未設 MASTER_KEY 時維持舊行為（相容），
        但回應會帶 keyRequired:false 提醒。GET 不需金鑰（電腦守護程式只讀）。 */

const crypto = require('crypto');
const KV_URL   = process.env.KV_REST_API_URL   || process.env.UPSTASH_REDIS_REST_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const MASTER_KEY = process.env.MASTER_KEY || '';
const KEY = 'csp:signal_master';
const ID_RE = /^[A-Za-z0-9]{4,40}$/;

const cleanUa = v => String(v == null ? '' : v).replace(/[<>"'&`\u0000-\u001f\u007f]/g, '').slice(0, 80);
function keyOk(req) {
  if (!MASTER_KEY) return true;
  const got = String((req.headers && (req.headers['x-master-key'] || req.headers['X-Master-Key'])) || '');
  const a = Buffer.from(got), b = Buffer.from(MASTER_KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
/* 讀出來的舊資料也要清洗（漏洞修正前可能已被寫進惡意 ua） */
function sanitizeMaster(m) {
  if (!m || typeof m !== 'object') return null;
  const id = String(m.id || '');
  if (!ID_RE.test(id)) return null;
  return { id, ts: Number(m.ts) || 0, ua: cleanUa(m.ua) };
}

async function redis(command) {
  const r = await fetch(KV_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!r.ok) throw new Error(`KV ${r.status}`);
  const j = await r.json();
  return j && j.result;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!KV_URL || !KV_TOKEN) {
    res.status(503).json({
      ok: false,
      reason: 'kv_not_configured',
      hint: '尚未設定雲端儲存。請在 Vercel 專案新增 KV（Storage → Create Database → KV），'
          + '建立後環境變數會自動注入，重新部署即生效。前端目前以單機模式運作。',
    });
    return;
  }
  try {
    if ((req.method === 'POST' || req.method === 'DELETE') && !keyOk(req)) {
      res.status(401).json({ ok: false, reason: 'bad_master_key', hint: '雲端寫入金鑰不符：請到設定頁「雲端寫入金鑰」填入與 Vercel 環境變數 MASTER_KEY 相同的字串' });
      return;
    }
    if (req.method === 'POST') {
      // body 可能已被平台解析為物件，也可能仍是字串
      let body = req.body;
      if (typeof body === 'string') { if (body.length > 2000) body = ''; try { body = JSON.parse(body); } catch (_e) { body = {}; } }
      const id = body && body.id != null ? String(body.id) : '';
      if (!ID_RE.test(id)) { res.status(400).json({ ok: false, reason: 'bad_id' }); return; }
      const info = { id, ts: Date.now(), ua: cleanUa(body && body.ua) };
      await redis(['SET', KEY, JSON.stringify(info)]);
      res.status(200).json({ ok: true, master: info, keyRequired: !!MASTER_KEY });
      return;
    }
    if (req.method === 'DELETE') {
      const removed = await redis(['DEL', KEY]);
      res.status(200).json({ ok: true, deleted: Number(removed) || 0, key: KEY });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.status(405).json({ ok: false, reason: 'method_not_allowed' }); return; }
    const raw = await redis(['GET', KEY]);
    let master = null;
    if (raw) { try { master = sanitizeMaster(JSON.parse(raw)); } catch (_e) { master = null; } }
    res.status(200).json({ ok: true, master, keyRequired: !!MASTER_KEY });
  } catch (e) {
    res.status(502).json({ ok: false, reason: String((e && e.message) || e).slice(0, 120) });
  }
};
module.exports._t = { cleanUa, sanitizeMaster, ID_RE };
