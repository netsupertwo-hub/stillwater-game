// Stillwater — renderer. Paints the lake, the angler, the fish, the HUD.
// Everything is drawn with canvas paths; there are no image assets.

import { VIEW, ZONES, RARITY, SPECIES, SHOP, skyAt, clockLabel } from "./config.js";

const W = VIEW.w, H = VIEW.h, HOR = VIEW.horizon;

// Deterministic scenery scatter so the shore never reshuffles between frames.
function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function pill(c, x, y, text, fg = "#fff", bg = "rgba(16,32,44,0.62)") {
  c.font = "600 19px system-ui, sans-serif";
  const w = c.measureText(text).width + 26;
  c.fillStyle = bg; roundRect(c, x, y, w, 34, 17); c.fill();
  c.fillStyle = fg; c.textAlign = "left"; c.textBaseline = "middle";
  c.fillText(text, x + 13, y + 18);
  return w;
}

export function drawFish(c, sp, x, y, size, flip = 1, wiggle = 0, alpha = 1) {
  const L = size * sp.len, D = size * sp.deep;
  c.save(); c.translate(x, y); c.scale(flip, 1); c.globalAlpha = alpha;
  const tailSwing = Math.sin(wiggle) * D * 0.35;
  // tail
  c.fillStyle = sp.fin;
  c.beginPath();
  c.moveTo(-L * 0.42, 0);
  c.lineTo(-L * 0.68, -D * 0.62 + tailSwing);
  c.lineTo(-L * 0.62, tailSwing * 0.4);
  c.lineTo(-L * 0.68, D * 0.62 + tailSwing);
  c.closePath(); c.fill();
  // body
  const grad = c.createLinearGradient(0, -D, 0, D);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(-L * 0.48, 0);
  c.quadraticCurveTo(-L * 0.1, -D * 1.05, L * 0.34, -D * 0.55);
  c.quadraticCurveTo(L * 0.58, -D * 0.1, L * 0.58, 0);
  c.quadraticCurveTo(L * 0.58, D * 0.28, L * 0.3, D * 0.62);
  c.quadraticCurveTo(-L * 0.12, D * 1.0, -L * 0.48, 0);
  c.fill();
  c.save(); c.clip();
  paintPattern(c, sp, L, D);
  c.restore();
  // dorsal + pectoral fins
  c.fillStyle = sp.fin;
  c.beginPath();
  c.moveTo(-L * 0.18, -D * 0.82);
  c.quadraticCurveTo(L * 0.05, -D * 1.22, L * 0.26, -D * 0.6);
  c.quadraticCurveTo(0, -D * 0.72, -L * 0.18, -D * 0.82);
  c.fill();
  c.beginPath();
  c.ellipse(L * 0.12, D * 0.42, L * 0.1, D * 0.22, 0.7, 0, Math.PI * 2);
  c.fill();
  if (sp.pattern === "crown") {
    c.fillStyle = "#ffd166";
    const cx = L * 0.3, cy = -D * 0.78, s2 = D * 0.5;
    c.beginPath();
    c.moveTo(cx - s2, cy); c.lineTo(cx - s2, cy - s2 * 0.75);
    c.lineTo(cx - s2 * 0.4, cy - s2 * 0.28); c.lineTo(cx, cy - s2 * 1.05);
    c.lineTo(cx + s2 * 0.4, cy - s2 * 0.28); c.lineTo(cx + s2, cy - s2 * 0.75);
    c.lineTo(cx + s2, cy); c.closePath(); c.fill();
  }
  // gill + eye + mouth
  c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = Math.max(1.5, size * 0.02);
  c.beginPath(); c.arc(L * 0.3, 0, D * 0.62, -1.1, 1.1); c.stroke();
  c.fillStyle = "#fff";
  c.beginPath(); c.arc(L * 0.42, -D * 0.22, Math.max(2.2, size * 0.04), 0, Math.PI * 2); c.fill();
  c.fillStyle = "#14202a";
  c.beginPath(); c.arc(L * 0.44, -D * 0.22, Math.max(1.2, size * 0.022), 0, Math.PI * 2); c.fill();
  c.strokeStyle = "rgba(0,0,0,0.4)";
  c.beginPath(); c.arc(L * 0.56, D * 0.12, D * 0.16, 0.4, 2.2); c.stroke();
  c.restore();
}

function paintPattern(c, sp, L, D) {
  c.globalAlpha *= 0.55;
  if (sp.pattern === "stripes" || sp.pattern === "band") {
    c.fillStyle = sp.fin;
    for (let i = 0; i < 5; i++) {
      const x = -L * 0.34 + i * L * 0.17;
      c.beginPath(); c.ellipse(x, 0, L * 0.045, D * 0.95, 0.25, 0, Math.PI * 2); c.fill();
    }
  } else if (sp.pattern === "spots" || sp.pattern === "plates") {
    c.fillStyle = sp.pattern === "plates" ? "#e8e4d2" : sp.fin;
    for (let i = 0; i < 26; i++) {
      const x = -L * 0.45 + seeded(i * 3 + sp.id.length) * L * 0.95;
      const y = (seeded(i * 7 + 1) - 0.5) * D * 1.5;
      c.beginPath(); c.arc(x, y, D * (0.08 + seeded(i) * 0.1), 0, Math.PI * 2); c.fill();
    }
  } else if (sp.pattern === "koi") {
    c.fillStyle = "#e4572e";
    [[-0.25, -0.3, 0.34], [0.12, 0.25, 0.4], [0.38, -0.35, 0.26], [-0.02, -0.55, 0.24]].forEach(([fx, fy, r]) => {
      c.beginPath(); c.ellipse(L * fx, D * fy, L * r * 0.5, D * r, fx * 2, 0, Math.PI * 2); c.fill();
    });
  } else if (sp.pattern === "rainbow") {
    const g = c.createLinearGradient(-L / 2, 0, L / 2, 0);
    g.addColorStop(0, "#d97b8c"); g.addColorStop(0.5, "#f2c14e"); g.addColorStop(1, "#5db9e8");
    c.fillStyle = g; c.fillRect(-L / 2, -D * 0.22, L, D * 0.44);
  } else if (sp.pattern === "scales") {
    c.strokeStyle = "#8a6524"; c.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.arc(-L * 0.4 + i * L * 0.13 + (r % 2) * L * 0.06, -D * 0.6 + r * D * 0.4, D * 0.22, 0.2, Math.PI - 0.2);
      c.stroke();
    }
  } else if (sp.pattern === "whiskers") {
    c.strokeStyle = "#e8eef2"; c.lineWidth = Math.max(1.5, D * 0.05); c.globalAlpha = 0.9;
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(L * 0.55, D * 0.1 * s);
      c.quadraticCurveTo(L * 0.85, D * 0.35 * s, L * 0.95, D * 0.75 * s); c.stroke();
    }
  } else if (sp.pattern === "glow") {
    c.fillStyle = "#d8fff4";
    for (let i = 0; i < 9; i++) {
      c.beginPath(); c.arc(-L * 0.42 + i * L * 0.11, Math.sin(i * 1.4) * D * 0.3, D * 0.1, 0, Math.PI * 2); c.fill();
    }
  } else if (sp.pattern === "crown") {
    c.fillStyle = "#ffd166"; c.globalAlpha = 0.95;
    c.beginPath();
    const cx = L * 0.3, cy = -D * 0.95, s = D * 0.55;
    c.moveTo(cx - s, cy); c.lineTo(cx - s, cy - s * 0.7); c.lineTo(cx - s * 0.4, cy - s * 0.25);
    c.lineTo(cx, cy - s); c.lineTo(cx + s * 0.4, cy - s * 0.25); c.lineTo(cx + s, cy - s * 0.7);
    c.lineTo(cx + s, cy); c.closePath(); c.fill();
    c.fillStyle = "#ee6c4d";
    for (let i = 0; i < 14; i++) {
      c.beginPath();
      c.arc(-L * 0.4 + seeded(i * 5) * L * 0.85, (seeded(i * 9) - 0.5) * D * 1.3, D * 0.09, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}

function pine(c, x, y, h, color) {
  c.fillStyle = color;
  c.fillRect(x - h * 0.03, y - h * 0.18, h * 0.06, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1), top = y - h * (0.35 + i * 0.3);
    c.beginPath();
    c.moveTo(x - w / 2, top + h * 0.34); c.lineTo(x, top); c.lineTo(x + w / 2, top + h * 0.34);
    c.closePath(); c.fill();
  }
}

function drawScenery(c, g) {
  const sky = skyAt(g.dayT);
  const grad = c.createLinearGradient(0, 0, 0, HOR);
  grad.addColorStop(0, sky.top); grad.addColorStop(0.55, sky.mid); grad.addColorStop(1, sky.low);
  c.fillStyle = grad; c.fillRect(0, 0, W, HOR + 2);
  // stars at dusk
  if (g.dayT > 0.82) {
    c.fillStyle = `rgba(255,255,255,${(g.dayT - 0.82) * 4})`;
    for (let i = 0; i < 70; i++) {
      c.fillRect(seeded(i * 13) * W, seeded(i * 29) * 240, 2, 2);
    }
  }
  // sun travelling the arc
  const sunX = 180 + g.dayT * 900, sunY = 330 - Math.sin(g.dayT * Math.PI) * 250;
  const glow = c.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, "rgba(255,214,140,0.75)"); glow.addColorStop(1, "rgba(255,214,140,0)");
  c.fillStyle = glow; c.fillRect(sunX - 200, sunY - 200, 400, 400);
  c.fillStyle = sky.sun;
  c.beginPath(); c.arc(sunX, sunY, 42, 0, Math.PI * 2); c.fill();
  // clouds
  c.fillStyle = `rgba(255,244,230,${0.55 - g.dayT * 0.28})`;
  for (let i = 0; i < 6; i++) {
    const cx = ((seeded(i * 17) * 1400 + g.time * (4 + i)) % 1450) - 80;
    const cy = 60 + seeded(i * 23) * 150, s = 0.7 + seeded(i * 31) * 0.9;
    for (const [dx, dy, r] of [[0, 0, 42], [44, 8, 32], [-46, 10, 30], [8, -18, 30]]) {
      c.beginPath(); c.ellipse(cx + dx * s, cy + dy * s, r * s, r * 0.42 * s, 0, 0, Math.PI * 2); c.fill();
    }
  }
  // far mountains + pine shore
  c.fillStyle = "rgba(70,95,125,0.55)";
  c.beginPath(); c.moveTo(0, HOR);
  for (let x = 0; x <= W; x += 80) c.lineTo(x, HOR - 90 - seeded(x) * 110);
  c.lineTo(W, HOR); c.closePath(); c.fill();
  c.fillStyle = "rgba(43,74,63,0.9)";
  c.beginPath(); c.moveTo(0, HOR);
  for (let x = 0; x <= W; x += 60) c.lineTo(x, HOR - 26 - seeded(x + 500) * 34);
  c.lineTo(W, HOR); c.closePath(); c.fill();
  for (let i = 0; i < 46; i++) {
    const x = seeded(i * 41) * W;
    pine(c, x, HOR - 4 - seeded(i * 43) * 22, 44 + seeded(i * 47) * 62, "rgba(32,62,50,0.95)");
  }
  drawCabin(c, g);
  // water
  const wg = c.createLinearGradient(0, HOR, 0, H);
  wg.addColorStop(0, sky.water); wg.addColorStop(1, sky.deep);
  c.fillStyle = wg; c.fillRect(0, HOR, W, H - HOR);
  // sun glitter path
  c.fillStyle = "rgba(255,205,120,0.35)";
  for (let i = 0; i < 42; i++) {
    const y = HOR + 8 + seeded(i * 53) * (H - HOR - 30);
    const spread = 30 + (y - HOR) * 0.55;
    const x = sunX + (seeded(i * 59 + Math.floor(g.time * 2)) - 0.5) * spread * 2;
    c.fillRect(x, y, 14 + seeded(i * 61) * 34, 3);
  }
  // gentle wave lines
  c.strokeStyle = "rgba(255,255,255,0.16)"; c.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = HOR + 18 + seeded(i * 67) * (H - HOR - 40);
    const x = (seeded(i * 71) * W + g.time * (6 + (i % 5) * 3)) % (W + 120) - 60;
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + 26, y - 4, x + 52, y); c.stroke();
  }
  drawShorePlants(c, g);
  if (g.weather.id === "rain") drawRain(c, g);
  if (g.weather.id === "mist") {
    c.fillStyle = "rgba(235,242,245,0.28)";
    for (let i = 0; i < 5; i++) {
      const y = HOR - 30 + i * 46;
      c.beginPath(); c.ellipse((g.time * 12 + i * 330) % (W + 500) - 250, y, 360, 26, 0, 0, Math.PI * 2); c.fill();
    }
  }
}

function drawCabin(c, g) {
  const x = 1052, y = HOR - 6;
  c.fillStyle = "#6b4a33"; c.fillRect(x, y - 58, 92, 58);
  c.fillStyle = "#4c3423";
  c.beginPath(); c.moveTo(x - 10, y - 56); c.lineTo(x + 46, y - 96); c.lineTo(x + 102, y - 56);
  c.closePath(); c.fill();
  c.fillStyle = "#5a4030"; c.fillRect(x + 66, y - 92, 14, 34);
  // chimney smoke
  c.fillStyle = "rgba(240,240,240,0.5)";
  for (let i = 0; i < 5; i++) {
    const p = (g.time * 0.14 + i / 5) % 1;
    c.beginPath();
    c.arc(x + 73 + p * 34 + Math.sin(g.time + i) * 4, y - 96 - p * 64, 6 + p * 15, 0, Math.PI * 2);
    c.fill();
  }
  const lit = g.dayT > 0.72 || g.dayT < 0.12;
  c.fillStyle = lit ? "#ffd166" : "#bcd6e2";
  c.fillRect(x + 14, y - 42, 24, 24); c.fillRect(x + 54, y - 42, 24, 24);
  c.strokeStyle = "#4c3423"; c.lineWidth = 3;
  c.strokeRect(x + 14, y - 42, 24, 24); c.strokeRect(x + 54, y - 42, 24, 24);
  c.fillStyle = "#3e2a1c"; c.fillRect(x + 38, y - 34, 16, 34);
}

function drawShorePlants(c, g) {
  // reeds on the left shallows
  for (let i = 0; i < 34; i++) {
    const x = 448 + seeded(i * 73) * 220, base = HOR + 66 + seeded(i * 79) * 90;
    const h = 66 + seeded(i * 83) * 78, sway = Math.sin(g.time * 1.3 + i) * 5;
    c.strokeStyle = i % 3 ? "#4a7a4e" : "#6a9a58"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x, base);
    c.quadraticCurveTo(x + sway * 0.4, base - h * 0.6, x + sway, base - h); c.stroke();
    if (i % 4 === 0) {
      c.fillStyle = "#7a5230";
      c.beginPath(); c.ellipse(x + sway, base - h - 8, 5, 15, sway * 0.02, 0, Math.PI * 2); c.fill();
    }
  }
  // lily pads with one flower
  for (let i = 0; i < 9; i++) {
    const x = 430 + seeded(i * 89) * 700, y = HOR + 120 + seeded(i * 97) * 200;
    c.fillStyle = "rgba(74,130,84,0.9)";
    c.beginPath(); c.ellipse(x, y, 26 + seeded(i) * 18, 9 + seeded(i * 3) * 5, 0, 0.35, Math.PI * 2 - 0.35);
    c.lineTo(x, y); c.fill();
    if (i === 2) {
      c.fillStyle = "#f2a7c3";
      for (let p = 0; p < 5; p++) {
        c.beginPath();
        c.ellipse(x + Math.cos(p * 1.26) * 8, y - 6 + Math.sin(p * 1.26) * 3, 8, 5, p * 1.26, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#ffd166"; c.beginPath(); c.arc(x, y - 6, 4, 0, Math.PI * 2); c.fill();
    }
  }
  // foreground grass
  c.strokeStyle = "rgba(38,66,44,0.95)"; c.lineWidth = 5;
  for (let i = 0; i < 60; i++) {
    const x = seeded(i * 101) * W, h = 34 + seeded(i * 103) * 54;
    const sway = Math.sin(g.time * 1.6 + i * 1.7) * 6;
    c.beginPath(); c.moveTo(x, H + 4);
    c.quadraticCurveTo(x + sway * 0.4, H - h * 0.6, x + sway, H - h); c.stroke();
  }
  // dragonflies
  for (let i = 0; i < 3; i++) {
    const x = 500 + i * 260 + Math.sin(g.time * 0.7 + i * 2.4) * 90;
    const y = HOR + 30 + Math.cos(g.time * 1.9 + i * 3) * 26;
    c.strokeStyle = "#2b6a8a"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y - 3); c.stroke();
    c.fillStyle = "rgba(200,235,255,0.65)";
    const flap = Math.sin(g.time * 40 + i) * 6;
    c.beginPath(); c.ellipse(x, y - 6 - flap * 0.3, 15, 4, -0.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(x, y - 6 + flap * 0.3, 15, 4, 0.5, 0, Math.PI * 2); c.fill();
  }
}

function drawRain(c, g) {
  c.strokeStyle = "rgba(210,230,245,0.55)"; c.lineWidth = 2;
  for (let i = 0; i < 110; i++) {
    const x = (seeded(i * 107) * (W + 200) + g.time * 260) % (W + 200) - 100;
    const y = (seeded(i * 109) * H + g.time * 620) % H;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - 7, y + 22); c.stroke();
  }
  c.strokeStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 22; i++) {
    const x = seeded(i * 113 + Math.floor(g.time * 3)) * W;
    const y = HOR + 20 + seeded(i * 127) * (H - HOR - 40);
    c.beginPath(); c.ellipse(x, y, 12, 4, 0, 0, Math.PI * 2); c.stroke();
  }
}

export function anglerPos(g) {
  return g.owned.boat ? { x: 300, y: HOR + 118 } : { x: 196, y: HOR + 92 };
}

function drawAngler(c, g) {
  const { x, y } = anglerPos(g);
  if (g.owned.boat) {
    c.fillStyle = "#8a5a3b";
    c.beginPath();
    c.moveTo(x - 118, y + 6); c.lineTo(x + 128, y + 6);
    c.lineTo(x + 92, y + 48); c.lineTo(x - 78, y + 48); c.closePath(); c.fill();
    c.fillStyle = "#a06a42"; c.fillRect(x - 118, y - 4, 246, 13);
    c.fillStyle = "#6e452a"; c.fillRect(x - 40, y + 12, 90, 9);
    c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 3;
    c.beginPath(); c.ellipse(x + 4, y + 54, 128, 11, 0, 0, Math.PI); c.stroke();
    if (g.owned.lamp) {
      const lg = c.createRadialGradient(x + 116, y - 34, 4, x + 116, y - 34, 90);
      lg.addColorStop(0, "rgba(255,209,102,0.8)"); lg.addColorStop(1, "rgba(255,209,102,0)");
      c.fillStyle = lg; c.fillRect(x + 20, y - 130, 200, 200);
      c.fillStyle = "#ffd166"; c.fillRect(x + 108, y - 46, 15, 22);
      c.strokeStyle = "#4c3423"; c.lineWidth = 3; c.strokeRect(x + 108, y - 46, 15, 22);
    }
  } else {
    // wooden dock
    c.fillStyle = "#7d5a3d";
    for (let i = 0; i < 7; i++) c.fillRect(30 + i * 42, y + 34, 38, 12);
    c.fillStyle = "#5f422a";
    c.fillRect(58, y + 44, 13, 74); c.fillRect(196, y + 44, 13, 88); c.fillRect(300, y + 44, 13, 66);
    c.fillStyle = "#8a6a48"; c.fillRect(24, y + 28, 316, 9);
    // bucket of the day's catch
    c.fillStyle = "#4d7fa3";
    c.beginPath(); c.moveTo(x - 92, y + 4); c.lineTo(x - 52, y + 4);
    c.lineTo(x - 58, y + 34); c.lineTo(x - 86, y + 34); c.closePath(); c.fill();
    if (g.caughtToday > 0) {
      const sp = SPECIES[g.caughtToday % SPECIES.length];
      drawFish(c, sp, x - 72, y + 2, 34, 1, g.time * 6);
    }
  }
  const seatY = g.owned.boat ? y - 2 : y + 30;
  const bob = Math.sin(g.time * 1.8) * 1.6;
  // legs, body, head, hat
  c.strokeStyle = "#3d4a5c"; c.lineWidth = 13; c.lineCap = "round";
  c.beginPath(); c.moveTo(x - 4, seatY - 34); c.lineTo(x + 30, seatY - 8); c.lineTo(x + 34, seatY + 22); c.stroke();
  c.beginPath(); c.moveTo(x - 8, seatY - 34); c.lineTo(x + 16, seatY - 4); c.lineTo(x + 14, seatY + 24); c.stroke();
  c.fillStyle = "#c95d3c";
  roundRect(c, x - 26, seatY - 96 + bob, 46, 66, 16); c.fill();
  c.fillStyle = "#f2c49b";
  c.beginPath(); c.arc(x - 2, seatY - 116 + bob, 19, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#e8c96a";
  c.beginPath(); c.ellipse(x - 2, seatY - 128 + bob, 34, 9, -0.06, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x - 4, seatY - 130 + bob, 19, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = "#b84a2e"; c.fillRect(x - 23, seatY - 134 + bob, 38, 7);
  // arms to the rod grip
  const grip = { x: x + 34, y: seatY - 62 + bob };
  c.strokeStyle = "#c95d3c"; c.lineWidth = 12;
  c.beginPath(); c.moveTo(x + 8, seatY - 84 + bob); c.lineTo(grip.x, grip.y); c.stroke();
  c.fillStyle = "#f2c49b";
  c.beginPath(); c.arc(grip.x, grip.y, 8, 0, Math.PI * 2); c.fill();
  // rod, bent by charge or by the fish
  const bend = g.rodBend;
  const tip = { x: grip.x + 168 - bend * 46, y: grip.y - 148 + bend * 66 };
  c.strokeStyle = "#4c3423"; c.lineWidth = 6;
  c.beginPath(); c.moveTo(grip.x - 22, grip.y + 16);
  c.quadraticCurveTo(grip.x + 96, grip.y - 104 + bend * 30, tip.x, tip.y); c.stroke();
  c.strokeStyle = "#8a6a48"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(grip.x + 60, grip.y - 70 + bend * 18);
  c.quadraticCurveTo(grip.x + 130, grip.y - 122 + bend * 44, tip.x, tip.y); c.stroke();
  c.fillStyle = "#2b2b2b";
  c.beginPath(); c.arc(grip.x + 8, grip.y + 14, 11, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#c9c9c9";
  c.beginPath(); c.arc(grip.x + 8, grip.y + 14, 5, 0, Math.PI * 2); c.fill();
  return tip;
}

function drawLineAndBobber(c, g, tip) {
  const b = g.bobber;
  if (!b.active) return;
  const target = g.fight
    ? { x: g.fight.fishPos.x + g.fight.dir * g.fight.drawSize * g.fight.species.len * 0.52,
        y: g.fight.fishPos.y + 6 }
    : b;
  c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  const sag = g.fight ? 8 : 44;
  c.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  c.stroke();
  if (g.fight) return;
  // ripples
  for (let i = 0; i < 3; i++) {
    const p = (g.time * 0.55 + i / 3) % 1;
    c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - p)})`; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(b.x, b.y + 4, 12 + p * 52, 4 + p * 15, 0, 0, Math.PI * 2); c.stroke();
  }
  // bobber, dipping on a bite
  const dip = g.state === "bite" ? 10 + Math.sin(g.time * 30) * 4 : Math.sin(g.time * 2.4) * 2.5;
  c.fillStyle = "#e4572e";
  c.beginPath(); c.arc(b.x, b.y + dip, 11, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = "#fff";
  c.beginPath(); c.arc(b.x, b.y + dip, 11, 0, Math.PI); c.fill();
  c.fillStyle = "#2b2b2b"; c.fillRect(b.x - 2, b.y + dip - 20, 4, 12);
  if (g.state === "bite") {
    const pop = 1 + Math.sin(g.time * 14) * 0.14;
    c.save(); c.translate(b.x, b.y - 74); c.scale(pop, pop);
    c.fillStyle = "#ffd166";
    c.beginPath(); c.arc(0, 0, 27, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#b84a2e"; c.lineWidth = 4; c.stroke();
    c.fillStyle = "#7a2d12"; c.font = "900 40px system-ui, sans-serif";
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("!", 0, 2);
    c.restore();
    c.font = "800 24px system-ui, sans-serif"; c.textAlign = "center";
    c.fillStyle = "#fff";
    c.shadowColor = "rgba(0,0,0,0.55)"; c.shadowBlur = 6;
    c.fillText("HOOK IT!", b.x, b.y - 118);
    c.shadowBlur = 0;
  }
}

function drawShadows(c, g) {
  for (const s of g.shadows) {
    c.save();
    c.translate(s.x, s.y); c.scale(s.dir, 1);
    c.fillStyle = "rgba(14,34,48,0.42)";
    c.beginPath();
    c.ellipse(0, 0, s.size, s.size * 0.3, 0, 0, Math.PI * 2); c.fill();
    const tail = Math.sin(g.time * 7 + s.phase) * s.size * 0.22;
    c.beginPath();
    c.moveTo(-s.size * 0.9, 0); c.lineTo(-s.size * 1.45, -s.size * 0.42 + tail);
    c.lineTo(-s.size * 1.45, s.size * 0.42 + tail); c.closePath(); c.fill();
    c.restore();
  }
}

function drawFight(c, g) {
  const f = g.fight; if (!f) return;
  const p = f.fishPos;
  // splashes where the fish thrashes
  for (const s of g.particles) {
    c.fillStyle = `rgba(255,255,255,${Math.max(0, s.life)})`;
    c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill();
  }
  c.save();
  c.translate(p.x, p.y); c.rotate(f.fishAngle);
  drawFish(c, f.species, 0, 0, f.drawSize, f.dir, g.time * 16);
  c.restore();
  // rarity tag above the fish — readable at a glance
  const tag = `${RARITY[f.species.rarity].name.toUpperCase()} · ${f.species.name}`;
  c.font = "800 21px system-ui, sans-serif";
  const tw = c.measureText(tag).width + 28;
  const tx = Math.min(W - tw - 14, Math.max(14, p.x - tw / 2));
  c.fillStyle = "rgba(16,32,44,0.78)"; roundRect(c, tx, p.y - 118, tw, 38, 19); c.fill();
  c.strokeStyle = RARITY[f.species.rarity].color; c.lineWidth = 3;
  roundRect(c, tx, p.y - 118, tw, 38, 19); c.stroke();
  c.fillStyle = RARITY[f.species.rarity].color;
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(tag, tx + tw / 2, p.y - 98);
  // tension bar
  const bx = 390, bw = 500, by = H - 118;
  c.fillStyle = "rgba(16,32,44,0.72)"; roundRect(c, bx - 18, by - 44, bw + 36, 96, 18); c.fill();
  c.font = "800 20px system-ui, sans-serif"; c.textAlign = "left";
  c.fillStyle = f.pulling ? "#ff8a70" : "#cfe8f2";
  c.fillText(f.pulling ? "IT PULLS — EASE OFF!" : "LINE TENSION — hold to reel", bx, by - 20);
  c.textAlign = "right"; c.fillStyle = "#fff";
  c.fillText(`${Math.max(0, f.distance).toFixed(1)} m`, bx + bw, by - 20);
  const grad = c.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, "#7fd08a"); grad.addColorStop(0.62, "#ffd166"); grad.addColorStop(0.86, "#ff8a5c");
  grad.addColorStop(1, "#e4572e");
  c.fillStyle = "rgba(255,255,255,0.18)"; roundRect(c, bx, by, bw, 22, 11); c.fill();
  c.fillStyle = grad; roundRect(c, bx, by, bw * Math.min(1, f.tension / 100), 22, 11); c.fill();
  c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 2;
  roundRect(c, bx, by, bw, 22, 11); c.stroke();
  // fish stamina
  c.fillStyle = "rgba(255,255,255,0.18)"; roundRect(c, bx, by + 30, bw, 10, 5); c.fill();
  c.fillStyle = "#5db9e8"; roundRect(c, bx, by + 30, bw * Math.max(0, f.stamina), 10, 5); c.fill();
  c.font = "600 15px system-ui, sans-serif"; c.fillStyle = "#cfe8f2"; c.textAlign = "left";
  c.fillText("fish stamina", bx, by + 54);
}

function drawHud(c, g) {
  let x = 18;
  x += pill(c, x, 16, `◉ ${g.coins} coins`) + 10;
  x += pill(c, x, 16, `🐟 ${g.caughtToday} caught`) + 10;
  if (g.streak >= 2) x += pill(c, x, 16, `🔥 streak ×${g.streak}`, "#ffd166") + 10;
  x += pill(c, x, 16, `▦ ${g.speciesSeen}/${SPECIES.length} species`) + 10;
  const right = `${clockLabel(g.dayT)}  ${g.weather.icon} ${g.weather.name}`;
  c.font = "600 19px system-ui, sans-serif";
  pill(c, W - c.measureText(right).width - 44, 16, right);
  // day progress ribbon
  c.fillStyle = "rgba(16,32,44,0.5)"; roundRect(c, 18, 60, 300, 10, 5); c.fill();
  const dg = c.createLinearGradient(18, 0, 318, 0);
  dg.addColorStop(0, "#ffd98a"); dg.addColorStop(0.7, "#f4845f"); dg.addColorStop(1, "#3d4a7a");
  c.fillStyle = dg; roundRect(c, 18, 60, 300 * g.dayT, 10, 5); c.fill();
  // quest tracker
  const q = g.quests.find((item) => !item.done);
  if (q) {
    c.font = "600 17px system-ui, sans-serif";
    const text = `Quest: ${q.text}  ${Math.min(q.progress, q.goal)}/${q.goal}  (+${q.reward})`;
    pill(c, 18, 80, text, "#ffe9b8", "rgba(16,32,44,0.5)");
  }
  // zone labels on the water
  if (g.state === "idle" || g.state === "charging") {
    c.font = "700 17px system-ui, sans-serif"; c.textAlign = "center";
    for (const z of ZONES) {
      const zx = (z.minX + z.maxX) / 2;
      c.fillStyle = "rgba(255,255,255,0.75)";
      c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 5;
      c.fillText(`${z.name} · ${z.depth}`, zx, HOR + 34);
      c.shadowBlur = 0;
    }
  }
}

function drawPrompt(c, g) {
  const prompts = {
    idle: "Hold SPACE / mouse to charge your cast — land it where the fish you want live",
    charging: "Release to cast!  Reeds = small & quick · Open = honest fighters · Deep = the big secrets",
    waiting: "Watch the bobber… shadows mean something is interested",
    bite: "NOW! Press SPACE / click to hook — fast hook = perfect hook bonus",
    fighting: "Hold to reel · release while it pulls · red tension snaps the line",
    caught: "Press SPACE to keep fishing",
  };
  const text = prompts[g.state];
  if (!text) return;
  c.font = "600 20px system-ui, sans-serif";
  const w = c.measureText(text).width + 40;
  c.fillStyle = "rgba(12,26,38,0.72)";
  roundRect(c, (W - w) / 2, H - 52, w, 40, 20); c.fill();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, W / 2, H - 31);
  // side buttons hint
  c.font = "600 16px system-ui, sans-serif"; c.textAlign = "right";
  c.fillStyle = "rgba(255,255,255,0.85)";
  c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 4;
  c.fillText("[B] shop   [L] log   [P] pause   [M] mute", W - 18, 92);
  c.shadowBlur = 0;
}

function drawCharge(c, g) {
  if (g.state !== "charging") return;
  const bx = 440, bw = 400, by = H - 128;
  c.fillStyle = "rgba(16,32,44,0.72)"; roundRect(c, bx - 18, by - 42, bw + 36, 84, 18); c.fill();
  c.font = "800 19px system-ui, sans-serif"; c.textAlign = "left"; c.fillStyle = "#fff";
  c.fillText("CAST POWER", bx, by - 18);
  const zone = g.chargeZone;
  c.textAlign = "right"; c.fillStyle = "#ffd166";
  c.fillText(zone ? `${zone.name} · ${zone.depth}` : "", bx + bw, by - 18);
  c.fillStyle = "rgba(255,255,255,0.18)"; roundRect(c, bx, by, bw, 22, 11); c.fill();
  const grad = c.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, "#7fd08a"); grad.addColorStop(0.55, "#5db9e8"); grad.addColorStop(1, "#c792ea");
  c.fillStyle = grad; roundRect(c, bx, by, bw * g.charge, 22, 11); c.fill();
  // zone ticks
  c.fillStyle = "rgba(255,255,255,0.85)";
  for (const f of [0.3, 0.67]) c.fillRect(bx + bw * f - 1, by - 4, 3, 30);
}

function panel(c, w, h) {
  const x = (W - w) / 2, y = (H - h) / 2;
  c.fillStyle = "rgba(10,24,36,0.55)"; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(18,38,54,0.96)"; roundRect(c, x, y, w, h, 24); c.fill();
  c.strokeStyle = "rgba(255,209,102,0.65)"; c.lineWidth = 3;
  roundRect(c, x, y, w, h, 24); c.stroke();
  return { x, y };
}

function drawTitle(c, g) {
  c.fillStyle = "rgba(10,24,36,0.28)"; c.fillRect(0, 0, W, H);
  c.textAlign = "center";
  c.shadowColor = "rgba(0,0,0,0.6)"; c.shadowBlur = 14;
  c.fillStyle = "#fff";
  c.font = "900 118px Georgia, serif";
  c.fillText("STILLWATER", W / 2, 196);
  c.font = "italic 600 31px Georgia, serif"; c.fillStyle = "#ffe9b8";
  c.fillText("one quiet lake · twelve fish · one long golden day", W / 2, 248);
  c.shadowBlur = 0;
  const lines = [
    "🎣  Hold to charge, release to cast — landing spot decides the fish",
    "❗  Hook the instant the bobber dips: a perfect hook pays more",
    "💪  Reel while it rests, ease off while it pulls — red snaps",
    "🌅  Dawn to dusk in one day: rares stir at golden hour",
    "🛒  Sell your catch, buy better gear, fill the log of all 12 species",
  ];
  c.font = "600 23px system-ui, sans-serif";
  const bw = 820, bx = (W - bw) / 2, by = 292;
  c.fillStyle = "rgba(14,32,46,0.78)"; roundRect(c, bx, by, bw, 236, 20); c.fill();
  c.strokeStyle = "rgba(255,209,102,0.5)"; c.lineWidth = 2;
  roundRect(c, bx, by, bw, 236, 20); c.stroke();
  c.textAlign = "left"; c.fillStyle = "#eaf4f8";
  lines.forEach((line, i) => c.fillText(line, bx + 42, by + 48 + i * 42));
  const pulse = 1 + Math.sin(g.time * 3.2) * 0.03;
  c.save(); c.translate(W / 2, 612); c.scale(pulse, pulse);
  c.fillStyle = "#e4572e"; roundRect(c, -210, -34, 420, 68, 34); c.fill();
  c.fillStyle = "#fff"; c.font = "900 30px system-ui, sans-serif"; c.textAlign = "center";
  c.textBaseline = "middle"; c.fillText("▶  START FISHING", 0, 2);
  c.restore();
  c.font = "600 19px system-ui, sans-serif"; c.fillStyle = "rgba(255,255,255,0.9)";
  c.shadowColor = "rgba(0,0,0,0.6)"; c.shadowBlur = 6;
  c.fillText("SPACE / click to start · B shop · L log · keyboard, mouse & touch", W / 2, 678);
  c.shadowBlur = 0;
  if (g.bestDay > 0) {
    c.fillStyle = "#ffd166"; c.font = "700 20px system-ui, sans-serif";
    c.fillText(`Best day so far: ${g.bestDay} coins`, W / 2, 716);
  }
}

function drawCaughtCard(c, g) {
  const f = g.lastCatch; if (!f) return;
  const { x, y } = panel(c, 700, 470);
  const sp = f.species, rar = RARITY[sp.rarity];
  c.textAlign = "center";
  c.fillStyle = rar.color; c.font = "900 26px system-ui, sans-serif";
  c.fillText(`★ ${rar.name.toUpperCase()} CATCH ★`, W / 2, y + 56);
  drawFish(c, sp, W / 2, y + 168, 190, 1, g.time * 5);
  c.fillStyle = "#fff"; c.font = "900 48px Georgia, serif";
  c.fillText(sp.name, W / 2, y + 282);
  c.font = "italic 600 21px Georgia, serif"; c.fillStyle = "#cfe8f2";
  c.fillText(sp.blurb, W / 2, y + 320);
  c.font = "700 23px system-ui, sans-serif"; c.fillStyle = "#fff";
  const bits = [`${f.kg.toFixed(2)} kg`, `+${f.value} coins`];
  if (f.perfect) bits.push("PERFECT HOOK");
  if (g.streak >= 2) bits.push(`streak ×${g.streak}`);
  c.fillText(bits.join("   ·   "), W / 2, y + 368);
  if (f.isNew) {
    c.fillStyle = "#ffd166"; c.font = "800 22px system-ui, sans-serif";
    c.fillText("✦ NEW SPECIES IN YOUR LOG ✦", W / 2, y + 406);
  }
  c.fillStyle = "rgba(255,255,255,0.75)"; c.font = "600 19px system-ui, sans-serif";
  c.fillText("SPACE / click to keep fishing", W / 2, y + 440);
}

function drawShop(c, g) {
  const { x, y } = panel(c, 880, 600);
  c.textAlign = "left";
  c.fillStyle = "#fff"; c.font = "900 40px Georgia, serif";
  c.fillText("🛒  Lakeside Shop", x + 44, y + 62);
  c.textAlign = "right"; c.fillStyle = "#ffd166"; c.font = "800 27px system-ui, sans-serif";
  c.fillText(`◉ ${g.coins} coins`, x + 836, y + 62);
  c.textAlign = "left"; c.font = "600 19px system-ui, sans-serif"; c.fillStyle = "#cfe8f2";
  c.fillText("Gear changes the cast, the bite and the fight — not just the numbers.", x + 44, y + 96);
  SHOP.forEach((item, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const ix = x + 36 + col * 420, iy = y + 122 + row * 104;
    const owned = g.owned[item.id];
    const afford = g.coins >= item.price;
    c.fillStyle = owned ? "rgba(127,208,138,0.16)" : "rgba(255,255,255,0.07)";
    roundRect(c, ix, iy, 396, 92, 16); c.fill();
    c.strokeStyle = owned ? "#7fd08a" : "rgba(255,255,255,0.22)"; c.lineWidth = 2;
    roundRect(c, ix, iy, 396, 92, 16); c.stroke();
    c.fillStyle = "#fff"; c.font = "800 22px system-ui, sans-serif";
    c.fillText(`${i + 1}. ${item.name}`, ix + 18, iy + 32);
    c.font = "600 16.5px system-ui, sans-serif"; c.fillStyle = "#cfe8f2";
    wrapText(c, item.desc, ix + 18, iy + 58, owned ? 238 : 268, 20);
    c.textAlign = "right";
    c.font = "800 21px system-ui, sans-serif";
    c.fillStyle = owned ? "#7fd08a" : afford ? "#ffd166" : "#ff8a70";
    c.fillText(owned ? "OWNED ✓" : `◉ ${item.price}`, ix + 378, iy + 52);
    c.textAlign = "left";
  });
  c.fillStyle = "rgba(255,255,255,0.8)"; c.font = "600 19px system-ui, sans-serif";
  c.textAlign = "center";
  c.fillText("Press 1–8 or click to buy · B / ESC to go back to the water", W / 2, y + 566);
}

function wrapText(c, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    if (c.measureText(line + word).width > maxW && line) {
      c.fillText(line, x, yy); line = ""; yy += lineH;
    }
    line += word + " ";
  }
  if (line) c.fillText(line, x, yy);
}

function drawLog(c, g) {
  const { x, y } = panel(c, 960, 620);
  c.textAlign = "left";
  c.fillStyle = "#fff"; c.font = "900 40px Georgia, serif";
  c.fillText("▦  Catch Log — what the day was worth", x + 44, y + 60);
  c.font = "600 20px system-ui, sans-serif"; c.fillStyle = "#cfe8f2";
  c.fillText(`Today: ${g.caughtToday} fish · ${g.earnedToday} coins earned · best streak ×${g.bestStreak}` +
    ` · ${g.speciesSeen} of ${SPECIES.length} species found`, x + 44, y + 96);
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const ix = x + 36 + col * 304, iy = y + 122 + row * 108;
    const rec = g.log[sp.id];
    c.fillStyle = rec ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.03)";
    roundRect(c, ix, iy, 288, 96, 16); c.fill();
    c.strokeStyle = RARITY[sp.rarity].color; c.lineWidth = 2;
    roundRect(c, ix, iy, 288, 96, 16); c.stroke();
    if (rec) drawFish(c, sp, ix + 74, iy + 40, 74, 1, g.time * 4 + i);
    else {
      c.save(); c.globalAlpha = 0.32;
      drawFish(c, { ...sp, body: "#33424e", belly: "#33424e", fin: "#33424e", pattern: "plain" },
        ix + 74, iy + 40, 74, 1, 0);
      c.restore();
    }
    c.fillStyle = rec ? "#fff" : "rgba(255,255,255,0.55)";
    c.font = "800 19px system-ui, sans-serif";
    c.fillText(rec ? sp.name : "???", ix + 140, iy + 34);
    c.font = "700 15px system-ui, sans-serif"; c.fillStyle = RARITY[sp.rarity].color;
    c.fillText(RARITY[sp.rarity].name.toUpperCase(), ix + 140, iy + 56);
    c.font = "600 16px system-ui, sans-serif"; c.fillStyle = "#cfe8f2";
    c.fillText(rec ? `×${rec.count} · best ${rec.bestKg.toFixed(2)} kg` : "not caught yet", ix + 140, iy + 78);
  });
  c.fillStyle = "rgba(255,255,255,0.8)"; c.font = "600 19px system-ui, sans-serif";
  c.textAlign = "center";
  c.fillText("L / ESC to go back to the water", W / 2, y + 586);
}

function drawDayEnd(c, g) {
  const { x, y } = panel(c, 640, 520);
  c.textAlign = "center";
  c.fillStyle = "#ffd166"; c.font = "900 30px system-ui, sans-serif";
  c.fillText("🌙  DUSK — THE DAY IS DONE", W / 2, y + 64);
  c.fillStyle = "#fff"; c.font = "900 92px Georgia, serif";
  c.fillText(g.grade, W / 2, y + 176);
  c.font = "italic 600 23px Georgia, serif"; c.fillStyle = "#cfe8f2";
  c.fillText(g.gradeLine, W / 2, y + 222);
  const rows = [
    ["Fish caught", `${g.caughtToday}`],
    ["Coins earned", `${g.earnedToday}`],
    ["Species found", `${g.speciesSeen} / ${SPECIES.length}`],
    ["Best streak", `×${g.bestStreak}`],
    ["Quests done", `${g.quests.filter((q) => q.done).length} / ${g.quests.length}`],
    ["Day score", `${g.dayScore}`],
  ];
  c.font = "600 24px system-ui, sans-serif";
  rows.forEach(([label, value], i) => {
    c.textAlign = "left"; c.fillStyle = "#cfe8f2";
    c.fillText(label, x + 130, y + 282 + i * 36);
    c.textAlign = "right"; c.fillStyle = "#fff";
    c.fillText(value, x + 510, y + 282 + i * 36);
  });
  c.textAlign = "center"; c.fillStyle = "rgba(255,255,255,0.85)";
  c.font = "700 21px system-ui, sans-serif";
  c.fillText("SPACE / click for a new dawn — gear and log are kept", W / 2, y + 492);
}

export function drawGame(c, g) {
  c.clearRect(0, 0, W, H);
  drawScenery(c, g);
  drawShadows(c, g);
  const tip = drawAngler(c, g);
  drawFight(c, g);
  drawLineAndBobber(c, g, tip);
  // floaters
  for (const f of g.floaters) {
    c.globalAlpha = Math.max(0, Math.min(1, f.life));
    c.font = "900 27px system-ui, sans-serif"; c.textAlign = "center";
    c.fillStyle = f.color;
    c.shadowColor = "rgba(0,0,0,0.6)"; c.shadowBlur = 6;
    c.fillText(f.text, f.x, f.y);
    c.shadowBlur = 0; c.globalAlpha = 1;
  }
  if (g.state === "title") { drawTitle(c, g); return; }
  drawHud(c, g);
  drawCharge(c, g);
  drawPrompt(c, g);
  if (g.state === "caught") drawCaughtCard(c, g);
  if (g.overlay === "shop") drawShop(c, g);
  if (g.overlay === "log") drawLog(c, g);
  if (g.state === "dayend") drawDayEnd(c, g);
  if (g.overlay === "pause") {
    const { y } = panel(c, 460, 260);
    c.textAlign = "center"; c.fillStyle = "#fff";
    c.font = "900 46px Georgia, serif"; c.fillText("Paused", W / 2, y + 92);
    c.font = "600 21px system-ui, sans-serif"; c.fillStyle = "#cfe8f2";
    c.fillText("The lake waits. P / ESC to keep fishing.", W / 2, y + 150);
    c.fillText("[B] shop   [L] log   [M] mute", W / 2, y + 196);
  }
  if (g.toast && g.toast.life > 0) {
    c.font = "800 23px system-ui, sans-serif";
    const w = c.measureText(g.toast.text).width + 44;
    c.globalAlpha = Math.min(1, g.toast.life);
    c.fillStyle = "rgba(24,54,38,0.92)";
    roundRect(c, (W - w) / 2, 128, w, 46, 23); c.fill();
    c.strokeStyle = "#7fd08a"; c.lineWidth = 2;
    roundRect(c, (W - w) / 2, 128, w, 46, 23); c.stroke();
    c.fillStyle = "#eaffea"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(g.toast.text, W / 2, 152);
    c.globalAlpha = 1;
  }
}
