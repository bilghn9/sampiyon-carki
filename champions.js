// Koridor -> { AD: [...], AP: [...] }
// Şampiyon adları Data Dragon görsel ID'lerine map edilir (özel karakterler için).
const CHAMPION_POOL = {
  TOP: {
    AD: ["Darius", "Garen", "Camille", "Jax", "Riven", "Fiora", "Renekton", "Irelia", "Tryndamere", "Yorick", "Sett", "Aatrox"],
    AP: ["Rumble", "Swain", "Mordekaiser", "Gwen", "Gragas", "Kennen", "Vladimir", "Cassiopeia", "Ryze", "Teemo"]
  },
  MID: {
    AD: ["Yasuo", "Yone", "Zed", "Talon", "Katarina", "Qiyana", "Akali", "Irelia", "Fizz", "Tristana"],
    AP: ["Ahri", "Syndra", "Orianna", "Viktor", "Azir", "LeBlanc", "Anivia", "Xerath", "Lux", "Veigar"]
  },
  JUNGLE: {
    AD: ["Kha'Zix", "Kayn", "Xin Zhao", "Lee Sin", "Master Yi", "Vi", "Graves", "Jarvan IV", "Warwick", "Shyvana"],
    AP: ["Elise", "Fiddlesticks", "Diana", "Amumu", "Evelynn", "Nunu", "Ekko", "Sejuani", "Rammus", "Rumble"]
  },
  ADC: {
    AD: ["Jinx", "Kai'Sa", "Caitlyn", "Ezreal", "Vayne", "Miss Fortune", "Draven", "Ashe", "Twitch", "Samira", "Lucian", "Tristana"],
    AP: ["Ziggs", "Xerath", "Corki", "Seraphine", "Varus", "Kog'Maw"]
  },
  SUPPORT: {
    AD: ["Pyke", "Senna", "Varus", "Draven", "Twitch", "Ashe"],
    AP: ["Lux", "Morgana", "Zyra", "Brand", "Soraka", "Nami", "Janna", "Yuumi", "Karma", "Xerath"]
  }
};

// Data Dragon görsel ID istisnaları (boşluk/apostrof/tire içerenler)
const DDRAGON_ID_OVERRIDES = {
  "Kha'Zix": "Khazix",
  "Kai'Sa": "Kaisa",
  "LeBlanc": "Leblanc",
  "Miss Fortune": "MissFortune",
  "Jarvan IV": "JarvanIV",
  "Xin Zhao": "XinZhao",
  "Master Yi": "MasterYi",
  "Kog'Maw": "KogMaw"
};

function toDdragonId(name) {
  if (DDRAGON_ID_OVERRIDES[name]) return DDRAGON_ID_OVERRIDES[name];
  return name.replace(/[^a-zA-Z0-9]/g, "");
}
