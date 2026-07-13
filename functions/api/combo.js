// Cloudflare Pages Function - mobalytics.gg/lol/champions/{slug}/combos sayfasindan
// gercek kombo verisini ceker. TELIF HAKKI ICIN: sayfadaki yazili aciklama cumleleri
// KOPYALANMAZ; sadece yetenek/summoner ikonlarinin SIRASI (Q -> F -> E -> R gibi) ve
// zorluk etiketi (Easy/Average/Hard) cikarilir - bunlar oyun mekanigi verisi/notasyonu,
// yaratici metin degil.
//
// Sonuc KV'de gecici olarak (14 gun) onbelleklenir, boylece her cark sonucunda
// mobalytics'e tekrar istek atilmaz.
//
// KV binding: CARKI_KV (digerleriyle ayni namespace)

const CACHE_DAYS = 14;
const CACHE_MS = CACHE_DAYS * 24 * 60 * 60 * 1000;

const SLUG_OVERRIDES = {
  "Wukong": "monkeyking",
  "Nunu & Willump": "nunu",
  "Renata Glasc": "renata"
};

function slugify(name) {
  if (SLUG_OVERRIDES[name]) return SLUG_OVERRIDES[name];
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Sadece yetenek / summoner spell / temel saldiri (AA) ikonlarini tut,
// ok isaretleri / oynat butonu / filtre gibi arayuz ikonlarini ele
const ICON_INCLUDE = /\/(abilities|summoner-spells|gpi-skill)\//i;
const ICON_EXCLUDE = /right-line-arrow|play-video-action|all-option|filters\.svg|trend-(up|down)|hex-tiers/i;

function extractIcons(segmentHtml) {
  const imgRe = /<img\b[^>]*>/gi;
  const icons = [];
  let match;
  while ((match = imgRe.exec(segmentHtml)) !== null) {
    const tag = match[0];
    const srcMatch = tag.match(/src="([^"]*)"/i);
    const altMatch = tag.match(/alt="([^"]*)"/i);
    if (!srcMatch) continue;
    const src = srcMatch[1];
    if (!ICON_INCLUDE.test(src) || ICON_EXCLUDE.test(src)) continue;

    // Ikonun hemen ardindan gelen kisa metni (Q/W/E/R/F/AA gibi) yakalamaya calis.
    // Mobalytics bu etiketi ikonun tam sonrasina koyuyor; bulunamazsa key null kalir
    // ve arayuz sadece ikonu gosterir (yine de anlasilir kalir).
    const afterStart = match.index + tag.length;
    const windowText = segmentHtml.slice(afterStart, afterStart + 80);
    const stripped = windowText.replace(/<[^>]*>/g, " ").trim();
    const keyToken = (stripped.split(/\s+/)[0] || "").replace(/[^A-Za-z]/g, "");
    const key = /^(AA|P|Q|W|E|R|D|F)$/i.test(keyToken) ? keyToken.toUpperCase() : null;

    icons.push({ src, alt: altMatch ? altMatch[1] : "", key });
  }
  return icons;
}

const DIFFICULTY_ORDER = { Easy: 1, Average: 2, Hard: 3, Severe: 4 };

function parseCombos(html) {
  // Her kombo blogu, sayfada art arda IKI "video play" ikonuyla basliyor - bunu
  // ayirici (delimiter) olarak kullaniyoruz.
  const parts = html.split(/(?:<img[^>]*play-video-action\.svg[^>]*>\s*){2}/i);
  const combos = [];

  // parts[0] sayfa basligi/oncesi - atla. Geri kalanlarin her biri bir kombo blogu.
  for (let i = 1; i < parts.length; i++) {
    let block = parts[i];
    const moreInfoIdx = block.search(/more info/i);
    if (moreInfoIdx !== -1) block = block.slice(0, moreInfoIdx);

    // "Zed related champions" gibi sayfa sonu bolumune sarkmayi onle
    const relatedIdx = block.search(/related champions/i);
    if (relatedIdx !== -1) block = block.slice(0, relatedIdx);

    const icons = extractIcons(block);
    if (icons.length < 2) continue; // anlamli bir zincir degil, atla

    const featured = /\bfeatured\b/i.test(block);
    let difficulty = null;
    const diffMatch = block.match(/\b(Easy|Average|Hard|Severe)\b/i);
    if (diffMatch) {
      difficulty = diffMatch[1].charAt(0).toUpperCase() + diffMatch[1].slice(1).toLowerCase();
    }

    combos.push({ icons, featured, difficulty });
  }

  // Kolaydan zora sirala (Easy -> Average -> Hard -> Severe); zorluk bilinmiyorsa sona at
  combos.sort((a, b) => (DIFFICULTY_ORDER[a.difficulty] || 99) - (DIFFICULTY_ORDER[b.difficulty] || 99));

  return combos;
}

async function fetchCombos(slug) {
  const res = await fetch(`https://mobalytics.gg/lol/champions/${slug}/combos`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; SampiyonCarkiBot/1.0)" }
  });
  if (!res.ok) throw new Error("Mobalytics fetch basarisiz: HTTP " + res.status);
  const html = await res.text();
  return parseCombos(html);
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const champion = url.searchParams.get("champion");
  if (!champion) return json({ error: "champion parametresi gerekli" }, 400);

  const slug = slugify(champion);
  const cacheKey = "combo_" + slug;

  try {
    const cachedRaw = await env.CARKI_KV.get(cacheKey);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.fetchedAt < CACHE_MS) {
        return json({ combos: cached.combos, source: "cache", slug });
      }
    }
  } catch (e) { /* KV okunamadi, canliya dus */ }

  try {
    const combos = await fetchCombos(slug);
    if (combos.length > 0) {
      try {
        await env.CARKI_KV.put(cacheKey, JSON.stringify({ combos, fetchedAt: Date.now() }));
      } catch (e) { /* yazilamadi, onemli degil */ }
      return json({ combos, source: "live", slug });
    }
    // Hicbir sey bulunamadi - eski onbellek varsa (suresi gecmis olsa bile) onu kullan
    try {
      const staleRaw = await env.CARKI_KV.get(cacheKey);
      if (staleRaw) {
        const stale = JSON.parse(staleRaw);
        return json({ combos: stale.combos, source: "stale-cache", slug });
      }
    } catch (e) { /* yok */ }
    return json({ combos: [], source: "empty", slug });
  } catch (e) {
    return json({ combos: [], error: String(e), slug });
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
