// Stillwater — game state and rules.
// Cast where the fish you want live, hook on the blink, read the fight.

import { VIEW, DAY_SECONDS, ZONES, zoneAt, RARITY, SPECIES, SHOP, QUESTS, WEATHER } from "./config.js";
import { drawGame, anglerPos } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW.w; canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed") || 20261213);
function rand() { // mulberry32 — same seed, same lake
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---- persistent progress -------------------------------------------------
const save = loadSave();
function loadSave() {
  try {
    const raw = localStorage.getItem("stillwater-save");
    if (raw) return JSON.parse(raw);
  } catch { /* private mode: play unsaved */ }
  return { coins: 40, owned: {}, log: {}, bestDay: 0, days: 0 };
}
function persist() {
  try { localStorage.setItem("stillwater-save", JSON.stringify(save)); } catch { /* ignore */ }
}

// ---- state ---------------------------------------------------------------
const g = {
  state: "title", overlay: null, time: 0, dayT: 0.06,
  coins: save.coins, owned: { ...save.owned }, log: save.log,
  bestDay: save.bestDay,
  caughtToday: 0, earnedToday: 0, streak: 0, bestStreak: 0,
  rareToday: 0, deepToday: 0,
  weather: WEATHER[0], weatherTimer: 40,
  charge: 0, chargeDir: 1, chargeZone: null, rodBend: 0,
  bobber: { active: false, x: 0, y: 0 },
  waitTimer: 0, biteTimer: 0, pendingSpecies: null,
  fight: null, lastCatch: null,
  shadows: [], particles: [], floaters: [], toast: null,
  quests: QUESTS.map((q) => ({ ...q, progress: 0, done: false })),
  grade: "—", gradeLine: "", dayScore: 0,
  held: false, reelTick: 0,
};
Object.defineProperty(g, "speciesSeen", {
  get: () => SPECIES.filter((s) => g.log[s.id]).length,
});

function toast(text) { g.toast = { text, life: 3.2 }; }
function floater(text, x, y, color = "#ffd166") {
  g.floaters.push({ text, x, y, color, life: 1.6 });
}
function splash(x, y, n = 22, power = 1) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: (rand() - 0.5) * 260 * power, vy: -rand() * 300 * power - 60,
      r: 2 + rand() * 4, life: 0.7 + rand() * 0.5,
    });
  }
}

// ---- gear-derived numbers --------------------------------------------------
function gear() {
  const rod = g.owned.rod3 ? SHOP[1] : g.owned.rod2 ? SHOP[0] : { reel: 1, strain: 1 };
  const bait = g.owned.bait3 ? SHOP[3] : g.owned.bait2 ? SHOP[2] : { bite: 1, rare: 1 };
  return {
    reel: rod.reel, strain: rod.strain, bite: bait.bite, rare: bait.rare,
    net: g.owned.net ? 4 : 0,
  };
}

// ---- the day ----------------------------------------------------------------
function startDay() {
  g.dayT = 0.02; g.caughtToday = 0; g.earnedToday = 0;
  g.streak = 0; g.bestStreak = 0; g.rareToday = 0; g.deepToday = 0;
  g.weather = pick(WEATHER); g.weatherTimer = 38 + rand() * 20;
  g.quests = QUESTS.map((q) => ({ ...q, progress: 0, done: false }));
  g.state = "idle"; g.overlay = null; g.fight = null; g.bobber.active = false;
  toast(`Day ${save.days + 1} — ${g.weather.name.toLowerCase()} over the lake`);
}

function endDay() {
  g.state = "dayend"; g.bobber.active = false; g.fight = null;
  g.dayScore = g.earnedToday + g.caughtToday * 8 + g.speciesSeen * 12 +
    g.quests.filter((q) => q.done).length * 25;
  const table = [
    [900, "S", "The lake will talk about this day."],
    [650, "A", "A heavy bucket and a light heart."],
    [450, "B", "A good day's fishing by any measure."],
    [280, "C", "The fish kept some secrets today."],
    [140, "D", "Mostly you fed the lake. Tomorrow, then."],
    [0, "—", "The lake was quiet. So were you."],
  ];
  const [, grade, line] = table.find(([min]) => g.dayScore >= min);
  g.grade = grade; g.gradeLine = line;
  save.days += 1;
  if (g.earnedToday > save.bestDay) save.bestDay = g.earnedToday;
  g.bestDay = save.bestDay;
  save.coins = g.coins; persist();
  sfx.dayEnd();
}

// ---- casting ------------------------------------------------------------------
function castTargetX(power) {
  const boatBoost = g.owned.boat ? 90 : 0;
  return 420 + power * 760 + boatBoost;
}

function releaseCast() {
  const x = clamp(castTargetX(g.charge), 410, 1205);
  const zone = zoneAt(x);
  g.state = "waiting";
  g.bobber = { active: true, x, y: VIEW.horizon + 96 + (x - 410) * 0.16 };
  g.pendingSpecies = rollSpecies(zone);
  const wait = (1.6 + rand() * 2.8) * gear().bite * g.weather.bite;
  g.waitTimer = wait;
  g.rodBend = 0;
  sfx.cast();
  setTimeout(() => { if (g.state === "waiting") { splash(x, g.bobber.y, 16, 0.7); sfx.splash(); } }, 260);
  floater(`${zone.name} · ${zone.depth}`, x, g.bobber.y - 46, "#cfe8f2");
  spawnShadow(x, g.bobber.y);
}

function rollSpecies(zone) {
  const golden = g.dayT > (g.owned.lamp ? 0.62 : 0.74) && g.dayT < 0.97;
  const pool = SPECIES.filter((s) => s.zone === zone.id);
  const weights = pool.map((s) => {
    let w = [46, 26, 12, 4.5, 1.6][s.rarity];
    if (s.rarity >= 2) w *= gear().rare * g.weather.rare;
    if (s.rarity >= 3) w *= golden ? 3.2 : 0.45; // epics stir at golden hour
    if (s.id === "king" && !golden) w *= 0.25;
    return w;
  });
  let roll = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
  return pool[0];
}

function spawnShadow(x, y) {
  g.shadows.push({
    x: x + (rand() < 0.5 ? -260 : 260), y: y + 34 + rand() * 40,
    size: 34 + rand() * 30, dir: 1, phase: rand() * 6, targetX: x, speed: 60 + rand() * 50,
  });
  if (g.shadows.length > 5) g.shadows.shift();
}

// ---- hooking and the fight -----------------------------------------------------
function hook() {
  const biteAge = 0.85 - g.biteTimer;
  const perfect = biteAge <= 0.3;
  const sp = g.pendingSpecies || SPECIES[0];
  const kg = sp.kg[0] + rand() * (sp.kg[1] - sp.kg[0]);
  g.state = "fighting";
  g.fight = {
    species: sp, kg, perfect,
    distance: 14 + (g.bobber.x - 410) / 60,
    maxDistance: 30 + sp.fight * 4,
    tension: 34, stamina: 1,
    pulling: false, pullTimer: 1.1 + rand(), restTimer: 0,
    fishPos: { x: g.bobber.x, y: g.bobber.y },
    fishAngle: 0, dir: -1, leap: 0,
    drawSize: 92 + kg * 9,
    snapMeter: 0, slackMeter: 0,
  };
  splash(g.bobber.x, g.bobber.y, 30, 1.1);
  sfx.hook(perfect);
  if (perfect) floater("PERFECT HOOK!", g.bobber.x, g.bobber.y - 90, "#ffd166");
}

function loseFish(reason) {
  const f = g.fight;
  splash(f.fishPos.x, f.fishPos.y, 26, 1);
  floater(reason, f.fishPos.x, f.fishPos.y - 80, "#ff8a70");
  if (reason.includes("snapped")) sfx.snap(); else sfx.escape();
  g.streak = 0;
  g.fight = null; g.bobber.active = false; g.state = "idle"; g.rodBend = 0;
}

function landFish() {
  const f = g.fight, sp = f.species;
  const sizeFrac = (f.kg - sp.kg[0]) / Math.max(0.01, sp.kg[1] - sp.kg[0]);
  let value = Math.round(sp.base * RARITY[sp.rarity].mult * (0.7 + sizeFrac * 0.9));
  if (f.perfect) value = Math.round(value * (g.owned.charm ? 2 : 1.25));
  g.streak += 1; g.bestStreak = Math.max(g.bestStreak, g.streak);
  const streakBonus = Math.round(value * Math.min(0.5, (g.streak - 1) * 0.1));
  value += streakBonus;
  g.coins += value; g.earnedToday += value; g.caughtToday += 1;
  if (sp.rarity >= 2) g.rareToday += 1;
  if (sp.zone === "deep") g.deepToday += 1;
  const isNew = !g.log[sp.id];
  const rec = g.log[sp.id] || { count: 0, bestKg: 0 };
  rec.count += 1; rec.bestKg = Math.max(rec.bestKg, f.kg);
  g.log[sp.id] = rec;
  save.coins = g.coins; save.log = g.log; persist();
  g.lastCatch = { species: sp, kg: f.kg, value, perfect: f.perfect, isNew };
  splash(f.fishPos.x, f.fishPos.y, 36, 1.2);
  sfx.caught(sp.rarity); sfx.coin();
  g.fight = null; g.bobber.active = false; g.state = "caught"; g.rodBend = 0;
  updateQuests();
}

function updateQuests() {
  const values = { caught: g.caughtToday, rare: g.rareToday, deep: g.deepToday, streak: g.bestStreak };
  for (const q of g.quests) {
    q.progress = values[q.metric];
    if (!q.done && q.progress >= q.goal) {
      q.done = true; g.coins += q.reward; g.earnedToday += q.reward;
      save.coins = g.coins; persist();
      toast(`Quest done: ${q.text}  +${q.reward} coins`);
      sfx.quest();
    }
  }
}

function updateFight(dt) {
  const f = g.fight, gr = gear();
  // fish behaviour: rest, then pull in bursts; a tired fish pulls weakly
  if (f.pulling) {
    f.pullTimer -= dt;
    if (f.pullTimer <= 0) { f.pulling = false; f.restTimer = 0.9 + rand() * 1.1; }
  } else {
    f.restTimer -= dt;
    if (f.restTimer <= 0 && f.stamina > 0.08) {
      f.pulling = true;
      f.pullTimer = (0.55 + rand() * 0.75) * (0.5 + f.stamina * 0.7);
      splash(f.fishPos.x, f.fishPos.y + 8, 12, 0.8);
    }
  }
  const strength = f.species.fight * (0.45 + f.stamina * 0.75);
  if (g.held) {
    // reeling: gain line, build tension — much worse while it pulls
    f.distance -= dt * 3.4 * gr.reel * (f.pulling ? 0.25 : 1);
    f.tension += dt * (f.pulling ? 46 : 17) * strength / gr.strain;
    f.stamina -= dt * (f.pulling ? 0.035 : 0.085);
    g.reelTick -= dt;
    if (g.reelTick <= 0) { sfx.reelTick(); g.reelTick = 0.09; }
    if (f.tension > 82 && rand() < dt * 3) sfx.strain();
  } else {
    f.tension -= dt * 34;
    if (f.pulling) f.distance += dt * 2.6 * strength;
    else f.stamina += dt * 0.012; // it catches its breath
  }
  f.tension = clamp(f.tension, 0, 100);
  f.stamina = clamp(f.stamina, 0, 1);
  g.rodBend = 0.25 + (f.tension / 100) * 0.75;
  // where the fish shows on screen: distance maps back toward the angler
  const a = anglerPos(g);
  const frac = clamp(f.distance / f.maxDistance, 0, 1);
  f.fishPos.x = a.x + 190 + frac * 700;
  f.leap = Math.max(0, f.leap - dt * 1.4);
  if (f.pulling && rand() < dt * 1.1) { f.leap = 1; splash(f.fishPos.x, VIEW.horizon + 150, 18, 1); sfx.splash(true); }
  const leapY = Math.sin(Math.min(1, f.leap) * Math.PI) * 120;
  f.fishPos.y = VIEW.horizon + 150 + frac * 90 - leapY;
  f.fishAngle = f.leap > 0 ? -0.55 + (1 - f.leap) * 1.1 : Math.sin(g.time * 9) * 0.14;
  f.dir = f.pulling ? 1 : -1;
  // endings
  if (f.tension >= 100) { f.snapMeter += dt; if (f.snapMeter > 0.35) return loseFish("Line snapped!"); }
  else f.snapMeter = Math.max(0, f.snapMeter - dt * 2);
  if (f.distance > f.maxDistance) return loseFish("It shook the hook…");
  if (f.distance <= 2.2 + gr.net * 0.4 || (f.stamina <= 0 && f.distance <= 6 + gr.net)) return landFish();
}

// ---- shop -----------------------------------------------------------------------
function buy(index) {
  const item = SHOP[index]; if (!item) return;
  if (g.owned[item.id]) { sfx.denied(); return; }
  if (g.coins < item.price) { toast(`Not enough coins for ${item.name}`); sfx.denied(); return; }
  g.coins -= item.price; g.owned[item.id] = true;
  save.coins = g.coins; save.owned = g.owned; persist();
  toast(`${item.name} — yours. The lake notices.`);
  sfx.buy();
}

// ---- input ------------------------------------------------------------------------
function press() {
  if (g.overlay) return;
  if (g.state === "title") { sfx.click(); startDay(); return; }
  if (g.state === "dayend") { sfx.click(); startDay(); return; }
  if (g.state === "caught") { g.state = "idle"; sfx.click(); return; }
  if (g.state === "idle") { g.state = "charging"; g.charge = 0; g.chargeDir = 1; }
  else if (g.state === "bite") hook();
  g.held = true;
}
function release() {
  g.held = false;
  if (g.state === "charging" && !g.overlay) releaseCast();
}

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === " " || k === "enter") { e.preventDefault(); press(); }
  else if (k === "b") { g.overlay = g.overlay === "shop" ? null : "shop"; sfx.click(); }
  else if (k === "l") { g.overlay = g.overlay === "log" ? null : "log"; sfx.click(); }
  else if (k === "p" || k === "escape") {
    g.overlay = g.overlay ? null : "pause"; sfx.click();
  } else if (k === "m") { setMuted(!isMuted()); toast(isMuted() ? "Sound off" : "Sound on"); }
  else if (g.overlay === "shop" && k >= "1" && k <= "8") buy(Number(k) - 1);
});
window.addEventListener("keyup", (e) => {
  if (e.key === " " || e.key === "Enter") release();
});
canvas.addEventListener("pointerdown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * VIEW.w;
  const y = (e.clientY - rect.top) / rect.height * VIEW.h;
  if (g.overlay === "shop") {
    const px = (VIEW.w - 880) / 2, py = (VIEW.h - 600) / 2;
    SHOP.forEach((item, i) => {
      const ix = px + 36 + (i % 2) * 420, iy = py + 122 + Math.floor(i / 2) * 104;
      if (x >= ix && x <= ix + 396 && y >= iy && y <= iy + 92) buy(i);
    });
    return;
  }
  if (g.overlay) { g.overlay = null; return; }
  press();
});
window.addEventListener("pointerup", release);

// ---- main loop ----------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!g.overlay) update(dt);
  drawGame(ctx, g);
  requestAnimationFrame(frame);
}

function update(dt) {
  g.time += dt;
  if (g.staged) { // screenshot pose: keep the frame, drift only particles
    for (const p of g.particles) { p.y += p.vy * dt; p.life -= dt * 0.4; }
    return;
  }
  if (g.toast) g.toast.life -= dt;
  for (const p of g.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.life -= dt;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const f of g.floaters) { f.y -= dt * 42; f.life -= dt; }
  g.floaters = g.floaters.filter((f) => f.life > 0);
  for (const s of g.shadows) {
    const dx = s.targetX - s.x;
    s.dir = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) > 26) s.x += Math.sign(dx) * s.speed * dt;
    else s.x += Math.sin(g.time * 0.9 + s.phase) * 22 * dt;
  }
  if (g.state === "title" || g.state === "dayend") {
    g.dayT = g.state === "title" ? 0.78 + Math.sin(g.time * 0.05) * 0.05 : 0.97;
    return;
  }
  // the day moves on, except while you admire a catch
  if (g.state !== "caught") g.dayT += dt / DAY_SECONDS;
  if (g.dayT >= 1) { endDay(); return; }
  g.weatherTimer -= dt;
  if (g.weatherTimer <= 0) {
    g.weather = pick(WEATHER); g.weatherTimer = 38 + rand() * 22;
    toast(`Weather turns: ${g.weather.name.toLowerCase()}`);
  }
  if (g.state === "charging") {
    g.charge += g.chargeDir * dt * 0.85;
    if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
    if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
    g.chargeZone = zoneAt(clamp(castTargetX(g.charge), 410, 1205));
    g.rodBend = g.charge * 0.55;
  } else if (g.state === "waiting") {
    g.waitTimer -= dt;
    if (g.waitTimer <= 0.7 && rand() < dt * 2.2) sfx.plip(); // nibbles
    if (g.waitTimer <= 0) {
      g.state = "bite"; g.biteTimer = 0.85;
      splash(g.bobber.x, g.bobber.y, 14, 0.7);
      sfx.bite();
    }
  } else if (g.state === "bite") {
    g.biteTimer -= dt;
    if (g.biteTimer <= 0) {
      floater("Too slow — it took the bait", g.bobber.x, g.bobber.y - 70, "#ff8a70");
      sfx.escape(); g.streak = 0;
      g.bobber.active = false; g.state = "idle";
    }
  } else if (g.state === "fighting") {
    updateFight(dt);
  }
}

// ---- screenshot staging -------------------------------------------------------------
// ?shot=cover|title|shop|caught poses the real game for its screenshots.
function stageShot(name) {
  g.staged = true;
  g.coins = 186; g.caughtToday = 7; g.earnedToday = 214;
  g.streak = 3; g.bestStreak = 4; g.rareToday = 2; g.deepToday = 1;
  g.owned = { rod2: true, bait2: true, boat: true, lamp: true };
  g.log = {
    perch: { count: 3, bestKg: 0.72 }, dace: { count: 2, bestKg: 0.41 },
    trout: { count: 2, bestKg: 1.86 }, bass: { count: 1, bestKg: 2.94 },
    carp: { count: 1, bestKg: 5.2 }, koi: { count: 1, bestKg: 3.1 },
    catfish: { count: 1, bestKg: 4.4 },
  };
  g.quests = QUESTS.map((q, i) => ({ ...q, progress: [6, 2, 1, 4][i], done: i !== 2 }));
  if (name === "title") { g.state = "title"; g.dayT = 0.8; return; }
  if (name === "shop") {
    g.state = "idle"; g.dayT = 0.42; g.overlay = "shop"; return;
  }
  if (name === "caught") {
    g.state = "caught"; g.dayT = 0.88;
    const king = SPECIES.find((s) => s.id === "king");
    g.lastCatch = { species: king, kg: 12.64, value: 486, perfect: true, isNew: true };
    return;
  }
  // cover: golden hour, an Epic Moon Koi leaping on the line
  g.state = "fighting"; g.dayT = 0.86; g.weather = WEATHER[1];
  const koi = SPECIES.find((s) => s.id === "koi");
  g.fight = {
    species: koi, kg: 3.42, perfect: true, distance: 9.4, maxDistance: 22,
    tension: 68, stamina: 0.42, pulling: true, pullTimer: 9, restTimer: 0,
    fishPos: { x: 858, y: VIEW.horizon + 66 }, fishAngle: -0.42, dir: 1,
    drawSize: 168, snapMeter: 0, slackMeter: 0, leap: 0.62,
  };
  g.bobber = { active: true, x: 858, y: VIEW.horizon + 150 };
  g.rodBend = 0.78; g.held = false;
  for (let i = 0; i < 40; i++) {
    g.particles.push({
      x: 858 + (rand() - 0.5) * 190, y: VIEW.horizon + 148 - rand() * 70,
      vx: 0, vy: 40, r: 2 + rand() * 4, life: 0.9,
    });
  }
  spawnShadow(700, VIEW.horizon + 190);
  spawnShadow(1020, VIEW.horizon + 230);
}

const shot = params.get("shot");
if (shot) stageShot(shot);
// A small window for playtests and curious anglers in the console.
window.__stillwater = g;
requestAnimationFrame(frame);
