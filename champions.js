// Mobalytics.gg HIGH ELO Tier List baz alinarak hazirlanmis YEDEK sampiyon havuzu.
// Bu dosya sadece "canli veri" (/api/champions) erisilemedigi durumlarda kullanilir.
// Canli veri, ayri bir Cloudflare Worker tarafindan 12 saatte bir mobalytics.gg taranarak
// KV'ye yazilir ve site acilista onu kullanmaya calisir (bkz. index.html + worker/updater.js).
//
// Her sampiyon {name, tier} seklinde. tier: "S" | "A" | "B"
// Olasilik: S=%45 A=%30 B=%25 - sadece havuzda MEVCUT olan tier'lar arasinda normalize edilir
// (ornegin sadece A+B varsa oran %54.5 / %45.5 olur, sadece A varsa %100 olur).

const TYPES_BY_LANE = {
  TOP: ["AD", "AP", "TANK"],
  JUNGLE: ["AD", "AP", "TANK"],
  MID: ["AD", "AP"],
  ADC: ["AD", "AP"],
  SUPPORT: ["AD", "AP", "TANK"]
};

const LANES = ["TOP", "JUNGLE", "MID", "ADC", "SUPPORT"];

function c(name, tier) { return { name, tier }; }

const CHAMPION_POOL = {
  TOP: {
    AD: [
      c("Zaahen","S"), c("Irelia","S"), c("Gangplank","S"), c("Ambessa","S"), c("Fiora","S"),
      c("Riven","S"), c("Renekton","S"), c("Jax","S"), c("Aatrox","S"),
      c("Darius","A"), c("Garen","A"), c("Yone","A"), c("Gnar","A"), c("Sett","A"),
      c("Jayce","A"), c("Camille","A"), c("Olaf","A"), c("Vayne","A"), c("Kayle","A"), c("Yasuo","A"),
      c("Tryndamere","B"), c("Pantheon","B"), c("Urgot","B"), c("Varus","B"), c("Kled","B")
    ],
    AP: [
      c("Rumble","A"),
      c("Akali","B"), c("Gragas","B"), c("Gwen","B"), c("Vladimir","B"), c("Mordekaiser","B"), c("Kennen","B")
    ],
    TANK: [
      c("Shen","S"),
      c("Malphite","A"), c("Ornn","A"), c("Sion","A"), c("K'Sante","A"),
      c("Dr. Mundo","B"), c("Singed","B"), c("Cho'Gath","B"), c("Volibear","B")
    ]
  },
  JUNGLE: {
    AD: [
      c("Zaahen","S"), c("Graves","S"), c("Rek'Sai","S"), c("Hecarim","S"), c("Kindred","S"),
      c("Lee Sin","S"), c("Viego","S"), c("Jarvan IV","S"), c("Naafiri","S"),
      c("Master Yi","A"), c("Kha'Zix","A"), c("Bel'Veth","A"), c("Briar","A"), c("Shaco","A"),
      c("Xin Zhao","A"), c("Kayn","A"), c("Nocturne","A"), c("Shyvana","A"), c("Rengar","A"), c("Talon","A"),
      c("Warwick","B"), c("Wukong","B"), c("Qiyana","B"), c("Zed","B"), c("Aatrox","B")
    ],
    AP: [
      c("Elise","S"),
      c("Diana","A"), c("Sylas","A"), c("Fiddlesticks","A"), c("Nidalee","A"), c("Ekko","A"),
      c("Taliyah","B"), c("Gwen","B"), c("Lillia","B"), c("Karthus","B"), c("Evelynn","B")
    ],
    TANK: [
      c("Dr. Mundo","A"), c("Nunu & Willump","A"), c("Ivern","A"), c("Vi","A"),
      c("Udyr","B"), c("Volibear","B"), c("Zac","B")
    ]
  },
  MID: {
    AD: [
      c("Qiyana","S"), c("Zed","S"), c("Yasuo","S"),
      c("Tryndamere","A"), c("Irelia","A"), c("Akshan","A"),
      c("Yone","B"), c("Naafiri","B"), c("Talon","B")
    ],
    AP: [
      c("Zoe","S"), c("Katarina","S"), c("Akali","S"), c("Ahri","S"), c("Sylas","S"),
      c("Viktor","S"), c("Twisted Fate","S"), c("LeBlanc","S"),
      c("Diana","A"), c("Cassiopeia","A"), c("Lissandra","A"), c("Hwei","A"), c("Malzahar","A"),
      c("Aurelion Sol","A"), c("Syndra","A"), c("Xerath","A"), c("Fizz","A"), c("Kassadin","A"),
      c("Orianna","A"), c("Mel","A"), c("Anivia","A"), c("Ekko","A"),
      c("Annie","B"), c("Lux","B"), c("Aurora","B"), c("Azir","B"), c("Veigar","B"), c("Taliyah","B"),
      c("Vel'Koz","B"), c("Galio","B"), c("Swain","B"), c("Vex","B"), c("Ryze","B"), c("Vladimir","B"), c("Neeko","B")
    ]
  },
  ADC: {
    AD: [
      c("Ashe","S"), c("Caitlyn","S"), c("Jinx","S"), c("Kai'Sa","S"), c("Vayne","S"),
      c("Miss Fortune","A"), c("Sivir","A"), c("Yunara","A"), c("Draven","A"), c("Jhin","A"),
      c("Lucian","A"), c("Smolder","A"), c("Ezreal","A"), c("Xayah","A"), c("Samira","A"),
      c("Yasuo","A"), c("Aphelios","A"),
      c("Twitch","B"), c("Senna","B"), c("Kalista","B"), c("Varus","B"), c("Zeri","B"),
      c("Tristana","B"), c("Kog'Maw","B"), c("Nilah","B")
    ],
    AP: [
      c("Swain","B"), c("Ziggs","B"), c("Mel","B"), c("Corki","B"), c("Seraphine","B")
    ]
  },
  SUPPORT: {
    AD: [
      c("Senna","A"), c("Pyke","A")
    ],
    AP: [
      c("Bard","S"), c("Nami","S"), c("Karma","S"),
      c("Soraka","A"), c("Sona","A"), c("Lulu","A"), c("Milio","A"), c("Janna","A"),
      c("Rakan","A"), c("Neeko","A"), c("Seraphine","A"),
      c("Lux","B"), c("Yuumi","B"), c("Vel'Koz","B"), c("Elise","B"), c("Renata Glasc","B"),
      c("Zyra","B"), c("Xerath","B"), c("Zilean","B"), c("Morgana","B")
    ],
    TANK: [
      c("Thresh","S"), c("Rell","S"), c("Nautilus","S"), c("Braum","S"),
      c("Leona","A"), c("Alistar","A"), c("Blitzcrank","A"),
      c("Poppy","B"), c("Taric","B"), c("Maokai","B")
    ]
  }
};

// Tier agirliklari - havuzda MEVCUT olan tier'lar arasinda normalize edilir
const TIER_BASE_WEIGHT = { S: 45, A: 30, B: 25 };

// weightedPool: [{name, tier, weight}] - weight'lerin toplami 1'dir
function buildWeightedPool(pool) {
  const tiersPresent = [...new Set(pool.map(p => p.tier))];
  const totalBase = tiersPresent.reduce((sum, t) => sum + TIER_BASE_WEIGHT[t], 0);
  const countByTier = {};
  tiersPresent.forEach(t => { countByTier[t] = pool.filter(p => p.tier === t).length; });
  return pool.map(p => {
    const tierShare = TIER_BASE_WEIGHT[p.tier] / totalBase;
    const weight = tierShare / countByTier[p.tier];
    return { name: p.name, tier: p.tier, weight };
  });
}

// Data Dragon gorsel ID istisnalari (bosluk/apostrof/nokta/& icerenler ya da ozel harf durumu)
const DDRAGON_ID_OVERRIDES = {
  "Kha'Zix": "Khazix",
  "Kai'Sa": "Kaisa",
  "LeBlanc": "Leblanc",
  "Cho'Gath": "Chogath",
  "Rek'Sai": "RekSai",
  "Bel'Veth": "Belveth",
  "Vel'Koz": "Velkoz",
  "Miss Fortune": "MissFortune",
  "Jarvan IV": "JarvanIV",
  "Xin Zhao": "XinZhao",
  "Master Yi": "MasterYi",
  "Dr. Mundo": "DrMundo",
  "K'Sante": "KSante",
  "Tahm Kench": "TahmKench",
  "Twisted Fate": "TwistedFate",
  "Aurelion Sol": "AurelionSol",
  "Nunu & Willump": "Nunu",
  "Renata Glasc": "Renata",
  "Wukong": "MonkeyKing"
};

function toDdragonId(name) {
  if (DDRAGON_ID_OVERRIDES[name]) return DDRAGON_ID_OVERRIDES[name];
  return name.replace(/[^a-zA-Z0-9]/g, "");
}

// Mobalytics.gg URL slug'i - Data Dragon ID'sinden FARKLI kurallar kullanir
// (kucuk harf, Wukong->monkeyking, Nunu & Willump->nunu, Renata Glasc->renata).
const MOBALYTICS_SLUG_OVERRIDES = {
  "Wukong": "monkeyking",
  "Nunu & Willump": "nunu",
  "Renata Glasc": "renata"
};

function toMobalyticsSlug(name) {
  if (MOBALYTICS_SLUG_OVERRIDES[name]) return MOBALYTICS_SLUG_OVERRIDES[name];
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}
