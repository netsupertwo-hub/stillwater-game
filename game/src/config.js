// Stillwater — data: species, zones, gear, quests, weather.
// One quiet lake, twelve fish, one long golden day.

export const VIEW = { w: 1280, h: 800, horizon: 430 };
export const DAY_SECONDS = 210; // one full day, dawn to dusk

export const ZONES = [
  { id: "reeds", name: "Reed shallows", minX: 400, maxX: 640, depth: "0–2 m",
    hint: "Small, quick fish hide in the reeds." },
  { id: "open", name: "Open water", minX: 640, maxX: 940, depth: "2–6 m",
    hint: "The honest middle of the lake." },
  { id: "deep", name: "Deep channel", minX: 940, maxX: 1210, depth: "6–14 m",
    hint: "Cold, dark, and worth the long cast." },
];

export function zoneAt(x) {
  for (const z of ZONES) if (x >= z.minX && x < z.maxX) return z;
  return ZONES[ZONES.length - 1];
}

// rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary
export const RARITY = [
  { name: "Common", color: "#b8c4c9", mult: 1 },
  { name: "Uncommon", color: "#7fd08a", mult: 1.6 },
  { name: "Rare", color: "#5db9e8", mult: 2.6 },
  { name: "Epic", color: "#c792ea", mult: 4.5 },
  { name: "Legendary", color: "#ffd166", mult: 8 },
];

// body: length factor, depth factor, pattern the renderer paints
export const SPECIES = [
  { id: "perch", name: "Sun Perch", zone: "reeds", rarity: 0, kg: [0.2, 0.9],
    fight: 0.7, base: 6, body: "#e8a13c", belly: "#f7d774", fin: "#c96f2e",
    pattern: "stripes", len: 0.8, deep: 0.42, blurb: "Warm as the shallows it haunts." },
  { id: "dace", name: "Silver Dace", zone: "reeds", rarity: 0, kg: [0.1, 0.5],
    fight: 0.55, base: 5, body: "#c9d6dd", belly: "#f2f7f9", fin: "#8fb3c4",
    pattern: "plain", len: 0.75, deep: 0.3, blurb: "A flicker, then gone." },
  { id: "frogfish", name: "Mossback", zone: "reeds", rarity: 1, kg: [0.6, 1.8],
    fight: 1.0, base: 11, body: "#5f7d4a", belly: "#a9bd7a", fin: "#435c33",
    pattern: "spots", len: 0.9, deep: 0.45, blurb: "Looks like the bank grew fins." },
  { id: "koi", name: "Moon Koi", zone: "reeds", rarity: 3, kg: [1.5, 4.2],
    fight: 1.5, base: 34, body: "#f4ead8", belly: "#fffaf0", fin: "#e4572e",
    pattern: "koi", len: 1.15, deep: 0.4, blurb: "Only stirs when the light turns gold." },
  { id: "trout", name: "Rainbow Trout", zone: "open", rarity: 1, kg: [0.5, 2.4],
    fight: 1.25, base: 14, body: "#7fae9e", belly: "#e9f2ec", fin: "#d97b8c",
    pattern: "rainbow", len: 1.05, deep: 0.34, blurb: "Leaps first, thinks later." },
  { id: "bass", name: "Largemouth Bass", zone: "open", rarity: 1, kg: [0.8, 3.6],
    fight: 1.45, base: 16, body: "#6d8f57", belly: "#dfe8c8", fin: "#4c6b3a",
    pattern: "band", len: 1.1, deep: 0.44, blurb: "Hits like a dropped toolbox." },
  { id: "carp", name: "Mirror Carp", zone: "open", rarity: 2, kg: [2.0, 7.5],
    fight: 1.6, base: 24, body: "#c9a24d", belly: "#ecd9a0", fin: "#9a742f",
    pattern: "scales", len: 1.25, deep: 0.46, blurb: "Scales like coins from an old purse." },
  { id: "pike", name: "Northern Pike", zone: "open", rarity: 2, kg: [1.8, 6.8],
    fight: 1.9, base: 27, body: "#5b7a52", belly: "#d8e4c4", fin: "#3f5a38",
    pattern: "spots", len: 1.5, deep: 0.3, blurb: "All teeth and bad temper." },
  { id: "catfish", name: "Channel Catfish", zone: "deep", rarity: 1, kg: [1.5, 6.0],
    fight: 1.7, base: 18, body: "#5d6b7a", belly: "#c3ccd4", fin: "#42505e",
    pattern: "whiskers", len: 1.3, deep: 0.38, blurb: "Tastes the lake through its whiskers." },
  { id: "sturgeon", name: "Lake Sturgeon", zone: "deep", rarity: 2, kg: [4, 14],
    fight: 2.2, base: 38, body: "#7a7f72", belly: "#d9dbcb", fin: "#565b4e",
    pattern: "plates", len: 1.6, deep: 0.34, blurb: "Older than the cabin, probably." },
  { id: "eel", name: "Glass Eel", zone: "deep", rarity: 3, kg: [0.8, 2.6],
    fight: 2.0, base: 44, body: "#a8d8d0", belly: "#e6f7f2", fin: "#6fb3a6",
    pattern: "glow", len: 1.7, deep: 0.2, blurb: "You can almost see through it. Almost." },
  { id: "king", name: "Stillwater King", zone: "deep", rarity: 4, kg: [8, 18],
    fight: 2.7, base: 90, body: "#3d5a80", belly: "#f2c14e", fin: "#ee6c4d",
    pattern: "crown", len: 1.8, deep: 0.48, blurb: "The lake keeps one secret. This is it." },
];

export const SHOP = [
  { id: "rod2", kind: "rod", name: "Willow Rod", price: 60,
    desc: "Reel 25% faster, line holds more strain.", reel: 1.25, strain: 1.2 },
  { id: "rod3", kind: "rod", name: "Carbon Rod", price: 160,
    desc: "Reel 55% faster, very forgiving line.", reel: 1.55, strain: 1.45 },
  { id: "bait2", kind: "bait", name: "Sweet Corn Bait", price: 35,
    desc: "Bites come sooner; rare fish notice.", bite: 0.7, rare: 1.5 },
  { id: "bait3", kind: "bait", name: "Glow Lure", price: 110,
    desc: "Fast bites, and the deep things look up.", bite: 0.5, rare: 2.3 },
  { id: "boat", kind: "boat", name: "Rowboat", price: 140,
    desc: "Fish from the water: every cast lands deeper.", boat: true },
  { id: "net", kind: "net", name: "Landing Net", price: 50,
    desc: "A tired fish is landed from farther out.", net: 4 },
  { id: "lamp", kind: "lamp", name: "Dusk Lantern", price: 45,
    desc: "Golden-hour rares stir earlier and longer.", lamp: true },
  { id: "charm", kind: "charm", name: "Lucky Bobber", price: 80,
    desc: "Perfect hooks pay double instead of +25%.", charm: true },
];

export const QUESTS = [
  { id: "q_catch6", text: "Catch 6 fish", goal: 6, reward: 30, metric: "caught" },
  { id: "q_rare2", text: "Catch 2 Rare or better", goal: 2, reward: 45, metric: "rare" },
  { id: "q_deep2", text: "Catch 2 from the deep channel", goal: 2, reward: 40, metric: "deep" },
  { id: "q_streak4", text: "Reach a 4-catch streak", goal: 4, reward: 35, metric: "streak" },
];

export const WEATHER = [
  { id: "clear", name: "Clear", bite: 1.0, rare: 1.0, icon: "☀" },
  { id: "breeze", name: "Breeze", bite: 0.85, rare: 1.15, icon: "≋" },
  { id: "rain", name: "Soft rain", bite: 0.7, rare: 1.35, icon: "☂" },
  { id: "mist", name: "Mist", bite: 1.1, rare: 1.6, icon: "☁" },
];

// Sky keyframes across the day: t 0 dawn → 1 dusk.
export const SKY = [
  { t: 0.0, top: "#7fb2d9", mid: "#cfe3ee", low: "#f6d9a8", water: "#4d7fa3", deep: "#2c4f6e", sun: "#ffd98a" },
  { t: 0.35, top: "#4f9fd8", mid: "#a8d4ec", low: "#e8f3e2", water: "#3d84a8", deep: "#20506e", sun: "#fff3b0" },
  { t: 0.7, top: "#5b8fc4", mid: "#c9c3e0", low: "#f9c784", water: "#46708f", deep: "#24455e", sun: "#ffb35c" },
  { t: 0.9, top: "#3b4a7a", mid: "#9a6a9e", low: "#f4845f", water: "#37506e", deep: "#1c2f47", sun: "#ff7e47" },
  { t: 1.0, top: "#1d2a4a", mid: "#3d4a7a", low: "#c96f4a", water: "#24384f", deep: "#121f30", sun: "#ff9e5e" },
];

export function skyAt(t) {
  let a = SKY[0], b = SKY[SKY.length - 1];
  for (let i = 0; i < SKY.length - 1; i++) {
    if (t >= SKY[i].t && t <= SKY[i + 1].t) { a = SKY[i]; b = SKY[i + 1]; break; }
  }
  const f = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
  const mix = (ca, cb) => {
    const pa = [1, 3, 5].map((i) => parseInt(ca.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(cb.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * f)).join(",")})`;
  };
  return { top: mix(a.top, b.top), mid: mix(a.mid, b.mid), low: mix(a.low, b.low),
           water: mix(a.water, b.water), deep: mix(a.deep, b.deep), sun: mix(a.sun, b.sun) };
}

export function clockLabel(t) {
  const mins = 360 + t * 840; // 06:00 → 20:00
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
