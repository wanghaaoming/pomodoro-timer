// 番茄钟云端同步 API（Cloudflare Pages Functions + KV）
// GET  /api/state?code=XXXX  -> { data, updatedAt }
// POST /api/state?code=XXXX  body: { data, updatedAt }
//      -> { ok:true, updatedAt } 或 { conflict:true, existing:{ data, updatedAt } }

const CODE_RE = /^[A-Z0-9_-]{4,32}$/;
const KV_KEY_PREFIX = 'state:';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store'
  };
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, corsHeaders())
  });
}

function readCode(requestUrl) {
  let raw = '';
  try { raw = (new URL(requestUrl).searchParams.get('code') || '').trim().toUpperCase(); }
  catch (e) { return null; }
  if (!CODE_RE.test(raw)) return null;
  return raw;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestGet(context) {
  const code = readCode(context.request.url);
  if (!code) return json({ error: '同步码无效（需 4-32 位字母数字）' }, 400);

  const kv = context.env && context.env.SYNC_STATE;
  if (!kv) return json({ error: '服务端未绑定 KV' }, 500);

  const raw = await kv.get(KV_KEY_PREFIX + code);
  if (raw === null || raw === undefined) {
    // 还没有数据：返回空态，客户端据此进入「首次连接」流程
    return json({ data: null, updatedAt: 0 });
  }
  try {
    const rec = JSON.parse(raw);
    return json({ data: rec.data, updatedAt: Number(rec.updatedAt) || 0 });
  } catch (e) {
    return json({ error: '云端数据损坏' }, 500);
  }
}

export async function onRequestPost(context) {
  const code = readCode(context.request.url);
  if (!code) return json({ error: '同步码无效（需 4-32 位字母数字）' }, 400);

  const kv = context.env && context.env.SYNC_STATE;
  if (!kv) return json({ error: '服务端未绑定 KV' }, 500);

  let body;
  try {
    body = await context.request.json();
  } catch (e) {
    return json({ error: '请求体不是合法 JSON' }, 400);
  }
  if (!body || typeof body !== 'object' || !('data' in body)) {
    return json({ error: '缺少 data 字段' }, 400);
  }

  const incoming = Number(body.updatedAt) || 0;
  const raw = await kv.get(KV_KEY_PREFIX + code);
  let existing = null;
  if (raw) {
    try { existing = JSON.parse(raw); } catch (e) { existing = null; }
  }

  if (existing && (Number(existing.updatedAt) || 0) > incoming) {
    // 云端更新（来自另一台设备），交回客户端合并
    return json({
      conflict: true,
      existing: { data: existing.data, updatedAt: Number(existing.updatedAt) || 0 }
    });
  }

  const updatedAt = incoming || Date.now();
  await kv.put(KV_KEY_PREFIX + code, JSON.stringify({ data: body.data, updatedAt }));
  return json({ ok: true, updatedAt });
}
