// Cloudflare Worker - Sampiyon Carki OTOMATIK GUNCELLEYICI
// Bu, Pages projesinden AYRI, standalone bir Worker'dir.
// Gorevi: 12 saatte bir mobalytics.gg/lol/tier-list/high-elo sayfasini tarayip
// S/A/B tier sampiyonlarini cikarmak, bizim AD/AP/TANK katalogumuzla eslestirmek
// ve sonucu Pages'in okudugu ayni KV namespace'ine (CARKI_KV) yazmak.
//
// KURULUM: README.md dosyasindaki "Otomatik Guncelleme (Worker)" bolumune bakin.

// ---------- 1) Sampiyon katalogu: [isim, tip] - tip: AD | AP | TANK ----------
// Bu liste champions.js'teki yedek havuzla ayni sekilde siniflandirilmistir.
// Mobalytics'te YENI bir sampiyon S/A/B tier'a girer ama burada yoksa,
// o sampiyon atlanir ve "unclassified" listesinde raporlanir (bkz. runUpdate).
const CHAMPION_TYPE_LIST = [
  ["Zaahen", "AD"],
  ["Irelia", "AD"],
  ["Gangplank", "AD"],
  ["Ambessa", "AD"],
  ["Fiora", "AD"],
  ["Riven", "AD"],
  ["Renekton", "AD"],
  ["Jax", "AD"],
  ["Aatrox", "AD"],
  ["Darius", "AD"],
  ["Garen", "AD"],
  ["Yone", "AD"],
  ["Gnar", "AD"],
  ["Sett", "AD"],
  ["Jayce", "AD"],
  ["Camille", "AD"],
  ["Olaf", "AD"],
  ["Vayne", "AD"],
  ["Kayle", "AD"],
  ["Yasuo", "AD"],
  ["Tryndamere", "AD"],
  ["Pantheon", "AD"],
  ["Urgot", "AD"],
  ["Varus", "AD"],
  ["Kled", "AD"],
  ["Rumble", "AP"],
  ["Akali", "AP"],
  ["Gragas", "AP"],
  ["Gwen", "AP"],
  ["Vladimir", "AP"],
  ["Mordekaiser", "AP"],
  ["Kennen", "AP"],
  ["Shen", "TANK"],
  ["Malphite", "TANK"],
  ["Ornn", "TANK"],
  ["Sion", "TANK"],
  ["K'Sante", "TANK"],
  ["Dr. Mundo", "TANK"],
  ["Singed", "TANK"],
  ["Cho'Gath", "TANK"],
  ["Volibear", "TANK"],
  ["Graves", "AD"],
  ["Rek'Sai", "AD"],
  ["Hecarim", "AD"],
  ["Kindred", "AD"],
  ["Lee Sin", "AD"],
  ["Viego", "AD"],
  ["Jarvan IV", "AD"],
  ["Naafiri", "AD"],
  ["Master Yi", "AD"],
  ["Kha'Zix", "AD"],
  ["Bel'Veth", "AD"],
  ["Briar", "AD"],
  ["Shaco", "AD"],
  ["Xin Zhao", "AD"],
  ["Kayn", "AD"],
  ["Nocturne", "AD"],
  ["Shyvana", "AD"],
  ["Rengar", "AD"],
  ["Talon", "AD"],
  ["Warwick", "AD"],
  ["Wukong", "AD"],
  ["Qiyana", "AD"],
  ["Zed", "AD"],
  ["Elise", "AP"],
  ["Diana", "AP"],
  ["Sylas", "AP"],
  ["Fiddlesticks", "AP"],
  ["Nidalee", "AP"],
  ["Ekko", "AP"],
  ["Taliyah", "AP"],
  ["Lillia", "AP"],
  ["Karthus", "AP"],
  ["Evelynn", "AP"],
  ["Nunu & Willump", "TANK"],
  ["Ivern", "TANK"],
  ["Vi", "TANK"],
  ["Udyr", "TANK"],
  ["Zac", "TANK"],
  ["Akshan", "AD"],
  ["Zoe", "AP"],
  ["Katarina", "AP"],
  ["Ahri", "AP"],
  ["Viktor", "AP"],
  ["Twisted Fate", "AP"],
  ["LeBlanc", "AP"],
  ["Cassiopeia", "AP"],
  ["Lissandra", "AP"],
  ["Hwei", "AP"],
  ["Malzahar", "AP"],
  ["Aurelion Sol", "AP"],
  ["Syndra", "AP"],
  ["Xerath", "AP"],
  ["Fizz", "AP"],
  ["Kassadin", "AP"],
  ["Orianna", "AP"],
  ["Mel", "AP"],
  ["Anivia", "AP"],
  ["Annie", "AP"],
  ["Lux", "AP"],
  ["Aurora", "AP"],
  ["Azir", "AP"],
  ["Veigar", "AP"],
  ["Vel'Koz", "AP"],
  ["Galio", "AP"],
  ["Swain", "AP"],
  ["Vex", "AP"],
  ["Ryze", "AP"],
  ["Neeko", "AP"],
  ["Ashe", "AD"],
  ["Caitlyn", "AD"],
  ["Jinx", "AD"],
  ["Kai'Sa", "AD"],
  ["Miss Fortune", "AD"],
  ["Sivir", "AD"],
  ["Yunara", "AD"],
  ["Draven", "AD"],
  ["Jhin", "AD"],
  ["Lucian", "AD"],
  ["Smolder", "AD"],
  ["Ezreal", "AD"],
  ["Xayah", "AD"],
  ["Samira", "AD"],
  ["Aphelios", "AD"],
  ["Twitch", "AD"],
  ["Senna", "AD"],
  ["Kalista", "AD"],
  ["Zeri", "AD"],
  ["Tristana", "AD"],
  ["Kog'Maw", "AD"],
  ["Nilah", "AD"],
  ["Ziggs", "AP"],
  ["Corki", "AP"],
  ["Seraphine", "AP"],
  ["Pyke", "AD"],
  ["Bard", "AP"],
  ["Nami", "AP"],
  ["Karma", "AP"],
  ["Soraka", "AP"],
  ["Sona", "AP"],
  ["Lulu", "AP"],
  ["Milio", "AP"],
  ["Janna", "AP"],
  ["Rakan", "AP"],
  ["Yuumi", "AP"],
  ["Renata Glasc", "AP"],
  ["Zyra", "AP"],
  ["Zilean", "AP"],
  ["Morgana", "AP"],
  ["Thresh", "TANK"],
  ["Rell", "TANK"],
  ["Nautilus", "TANK"],
  ["Braum", "TANK"],
  ["Leona", "TANK"],
  ["Alistar", "TANK"],
  ["Blitzcrank", "TANK"],
  ["Poppy", "TANK"],
  ["Taric", "TANK"],
  ["Maokai", "TANK"],
];

// slug istisnalari - mobalytics URL slug'i standart kucuk-harf-strip formulune uymuyorsa
const SLUG_OVERRIDES = {
  "Wukong": "monkeyking",
  "Nunu & Willump": "nunu",
  "Renata Glasc": "renata"
};

function slugify(name) {
  if (SLUG_OVERRIDES[name]) return SLUG_OVERRIDES[name];
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const CHAMPION_CATALOG = {};
CHAMPION_TYPE_LIST.forEach(([name, type]) => {
  CHAMPION_CATALOG[slugify(name)] = { name, type };
});

// ---------- 2) TYPES_BY_LANE (champions.js ile ayni) ----------
const TYPES_BY_LANE = {
  TOP: ["AD", "AP", "TANK"],
  JUNGLE: ["AD", "AP", "TANK"],
  MID: ["AD", "AP"],
  ADC: ["AD", "AP"],
  SUPPORT: ["AD", "AP", "TANK"]
};

const ROLE_MAP = { top: "TOP", jungle: "JUNGLE", mid: "MID", adc: "ADC", support: "SUPPORT" };

// ---------- 3) Mobalytics HTML'ini tara ve S/A/B tier + rol + slug cikar ----------
// Yontem: sayfadaki tier rozeti gorsellerini (hex-tiers/S.svg vb.) ve sampiyon
// linklerini (/lol/champions/{slug}/build/{rol}) SIRALI olarak takip ederiz.
// Bir tier rozeti gorulunce "guncel tier" degisir; ardindan gelen her sampiyon
// linki o tier'a atanir. Sayfada roller Top->Jungle->Mid->Bot->Support sirasiyla
// dizili oldugu ve her rol bloğu kendi S/A/B rozetleriyle basladigi icin bu
// yontem ek "bolum sinirlarina" ihtiyac duymadan doğru calisir.
function parseTierList(html) {
  const roles = ["top", "jungle", "mid", "adc", "support"];
  const data = {};
  roles.forEach(r => { data[r] = { S: [], A: [], B: [] }; });

  const re = /hex-tiers\/(S|A|B)\.svg|\/lol\/champions\/([a-z0-9]+)\/build\/(top|jungle|mid|adc|support)/gi;
  let currentTier = null;
  let match;
  while ((match = re.exec(html)) !== null) {
    if (match[1]) {
      currentTier = match[1].toUpperCase();
    } else if (match[2] && match[3] && currentTier) {
      const slug = match[2].toLowerCase();
      const role = match[3].toLowerCase();
      if (data[role] && !data[role][currentTier].includes(slug)) {
        data[role][currentTier].push(slug);
      }
    }
  }
  return data;
}

// ---------- 4) Taranan slug'lari AD/AP/TANK havuzuna donustur ----------
function buildChampionPool(tierData) {
  const pool = {
    TOP: { AD: [], AP: [], TANK: [] },
    JUNGLE: { AD: [], AP: [], TANK: [] },
    MID: { AD: [], AP: [] },
    ADC: { AD: [], AP: [] },
    SUPPORT: { AD: [], AP: [], TANK: [] }
  };
  const unclassified = new Set();

  Object.entries(tierData).forEach(([roleKey, tiers]) => {
    const laneName = ROLE_MAP[roleKey];
    if (!laneName) return;
    ["S", "A", "B"].forEach(tier => {
      tiers[tier].forEach(slug => {
        const info = CHAMPION_CATALOG[slug];
        if (!info) { unclassified.add(slug + " (" + roleKey + ")"); return; }
        if (!TYPES_BY_LANE[laneName].includes(info.type)) return; // orn. MID'de TANK yok
        pool[laneName][info.type].push({ name: info.name, tier });
      });
    });
  });

  return { pool, unclassified: [...unclassified] };
}

// ---------- 5) Mobalytics'i cek ----------
async function fetchTierData() {
  const res = await fetch("https://mobalytics.gg/lol/tier-list/high-elo", {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; SampiyonCarkiBot/1.0; +https://pages.dev)" }
  });
  if (!res.ok) throw new Error("Mobalytics fetch basarisiz: HTTP " + res.status);
  const html = await res.text();
  return parseTierList(html);
}

// ---------- 6) Guncelleme calistir ----------
const MIN_EXPECTED_CHAMPIONS = 50; // bundan azsa sayfa yapisi degismis olabilir, KV'yi BOZMA

async function runUpdate(env) {
  const tierData = await fetchTierData();
  const { pool, unclassified } = buildChampionPool(tierData);

  const totalCount = Object.values(pool).reduce(
    (sum, types) => sum + Object.values(types).reduce((s, arr) => s + arr.length, 0),
    0
  );

  if (totalCount < MIN_EXPECTED_CHAMPIONS) {
    return {
      skipped: true,
      reason: "Cok az sampiyon bulundu (" + totalCount + "). Mobalytics sayfa yapisi degismis olabilir, KV guncellenmedi.",
      totalCount,
      unclassified
    };
  }

  const payload = {
    pool,
    updatedAt: new Date().toISOString(),
    totalCount,
    unclassified
  };

  await env.CARKI_KV.put("champion_pool", JSON.stringify(payload));
  return payload;
}

// ---------- 7) Worker giris noktalari ----------
export default {
  // 12 saatte bir otomatik calisir (bkz. Cron Trigger kurulumu, README.md)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runUpdate(env));
  },

  // Tarayicidan bu Worker'in adresine gidince MANUEL tetikleme yapar - ilk kurulumda
  // 12 saat beklemeden veriyi hemen doldurmak icin kullanisli.
  async fetch(request, env) {
    try {
      const result = await runUpdate(env);
      return new Response(JSON.stringify(result, null, 2), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e) }, null, 2), {
        status: 500,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
  }
};
