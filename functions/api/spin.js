// Cloudflare Pages Function
// Bağlanması gereken KV binding adı: CARKI_KV
// (Cloudflare Dashboard > Pages projesi > Settings > Functions > KV namespace bindings)

const HISTORY_KEY = "history";
const LIMIT = 30;

export async function onRequestGet(context) {
  const { env } = context;
  const history = await readHistory(env);
  return json({ history, count: history.length });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "Geçersiz istek gövdesi." }, 400);
  }

  const name = (body.name || "").toString().trim().slice(0, 40);
  const lane = (body.lane || "").toString().trim();
  const type = (body.type || "").toString().trim();
  const champion = (body.champion || "").toString().trim().slice(0, 60);

  const validLanes = ["TOP", "MID", "JUNGLE", "ADC", "SUPPORT"];
  const validTypes = ["AD", "AP"];

  if (!name || !validLanes.includes(lane) || !validTypes.includes(type) || !champion) {
    return json({ error: "Eksik veya geçersiz veri." }, 400);
  }

  let history = await readHistory(env);

  const entry = {
    id: crypto.randomUUID(),
    name,
    lane,
    type,
    champion,
    date: new Date().toISOString(),
  };

  history.push(entry);

  let cleared = false;
  if (history.length >= LIMIT) {
    // 30. kayda ulaşıldı: bu sonucu kullanıcıya döneriz ama geçmişi sıfırlarız.
    history = [];
    cleared = true;
  }

  await env.CARKI_KV.put(HISTORY_KEY, JSON.stringify(history));

  return json({ entry, count: history.length, cleared });
}

async function readHistory(env) {
  try {
    const raw = await env.CARKI_KV.get(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
