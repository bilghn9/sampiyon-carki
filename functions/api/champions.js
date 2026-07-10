// Cloudflare Pages Function - canli sampiyon havuzunu KV'den okur.
// Bu veriyi ayri bir Worker (worker/updater.js) 12 saatte bir gunceller.
// KV binding adi: CARKI_KV (spin.js ile ayni namespace kullanilabilir)

export async function onRequestGet(context) {
  const { env } = context;
  try {
    const raw = await env.CARKI_KV.get("champion_pool");
    if (!raw) {
      return json({ pool: null, updatedAt: null });
    }
    const data = JSON.parse(raw);
    return json(data);
  } catch (e) {
    return json({ pool: null, updatedAt: null, error: "okuma hatasi" });
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
