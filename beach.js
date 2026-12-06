// Level 4 — The Esplanade: a long paved seafront. Jump the handrails, parked cars,
// benches facing the sea and the seal monument. Seagulls and seals are friendly;
// sharks leap out of the surf and come after you on their legs.
// Uses the game's globals (ctx, W, H, GROUND_Y, cam, game) at call time.
'use strict';

const SEA_TOP = 300, SHORE_Y = 418; // sea band in the background, sand below it

const ESPLANADE = {
  name: 'The Esplanade', theme: 'beach', width: 5600,
  enemies: ['shark', 'shark2'], enemyName: 'Sharks',
  spawnModes: { sea: 1 },
  diffRange: [0.3, 1],
  dirt: ['#e0c890', '#b89a68'],
  solids: [
    { x: 450,  w: 120, h: 48, type: 'rail' },
    { x: 800,  w: 92,  h: 44, type: 'bench' },
    { x: 1150, w: 150, h: 64, type: 'car', color: '#b8c0c8' },
    { x: 1560, w: 140, h: 48, type: 'rail' },
    { x: 1880, w: 92,  h: 44, type: 'bench' },
    { x: 2250, w: 112, h: 112, type: 'monument' },
    { x: 2660, w: 100, h: 48, type: 'rail' },
    { x: 2960, w: 150, h: 64, type: 'car', color: '#2f6fb8' },
    { x: 3320, w: 92,  h: 44, type: 'bench' },
    { x: 3460, w: 92,  h: 44, type: 'bench' },
    { x: 3780, w: 150, h: 48, type: 'rail' },
    { x: 4120, w: 150, h: 64, type: 'car', color: '#e8e8e4' },
    { x: 4480, w: 92,  h: 44, type: 'bench' },
    { x: 4760, w: 120, h: 48, type: 'rail' },
    { x: 5080, w: 150, h: 64, type: 'car', color: '#c8302a' },
  ],
  platforms: [],
  lamps: [300, 980, 1720, 2480, 3150, 3950, 4650, 5300],
  seals: [[620, 1], [1420, -1], [2330, 1], [3060, 1], [3900, -1], [4700, 1]], // lying on the sand
};

// ---------------------------------------------------------------- helpers
function beachCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; }
const bp = (g, col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

// ---------------------------------------------------------------- object art
function railArt(s) { // stainless handrail with a copper top rail, like the real one
  return beachCanvas(s.w, s.h, g => {
    for (let x = 6; x < s.w - 4; x += 7) bp(g, '#9aa3ad', x, 8, 2, s.h - 8);     // thin bars
    bp(g, '#7c858f', 0, s.h - 6, s.w, 3);                                          // bottom rail
    for (let x = 0; x < s.w; x += 46) bp(g, '#c4cad2', Math.min(x, s.w - 6), 2, 6, s.h - 2); // posts
    bp(g, '#c4cad2', s.w - 6, 2, 6, s.h - 2);
    bp(g, '#a8643e', 0, 0, s.w, 6); bp(g, '#c8845a', 0, 0, s.w, 2);               // copper top rail
    g.strokeStyle = '#3a3a42'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, s.w - 1, 5);
  });
}
function benchArt(s) { // seen from behind: it faces the sea
  return beachCanvas(s.w, s.h, g => {
    bp(g, '#3a3e44', 8, 24, 5, s.h - 24); bp(g, '#3a3e44', s.w - 13, 24, 5, s.h - 24); // legs
    bp(g, '#3a3e44', 8, 0, 4, 26); bp(g, '#3a3e44', s.w - 12, 0, 4, 26);              // back supports
    for (const y of [2, 9, 16]) { bp(g, '#9a6a3a', 2, y, s.w - 4, 5); bp(g, '#b8844c', 2, y, s.w - 4, 1); } // slats
    bp(g, '#7a5028', 0, 22, s.w, 5);                                                   // seat edge
    g.strokeStyle = '#2a1a10'; g.lineWidth = 1; g.strokeRect(2.5, 2.5, s.w - 5, 18);
  });
}
function carArt(s) { // a parked sedan
  return beachCanvas(s.w, s.h, g => {
    const c = s.color;
    g.fillStyle = c;
    g.beginPath(); g.moveTo(4, 50); g.lineTo(6, 30); g.lineTo(34, 26); g.lineTo(52, 6); g.lineTo(104, 6); g.lineTo(124, 26); g.lineTo(146, 30); g.lineTo(146, 50); g.closePath(); g.fill();
    g.strokeStyle = '#141418'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#9fd0e6';
    g.beginPath(); g.moveTo(56, 11); g.lineTo(76, 11); g.lineTo(76, 26); g.lineTo(40, 26); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(80, 11); g.lineTo(101, 11); g.lineTo(116, 26); g.lineTo(80, 26); g.closePath(); g.fill();
    bp(g, 'rgba(0,0,0,0.18)', 4, 36, 142, 2); bp(g, '#ffe46a', 140, 33, 6, 5); bp(g, '#ff4a3a', 4, 33, 4, 6);
    for (const wx of [32, 118]) { g.fillStyle = '#121216'; g.beginPath(); g.arc(wx, s.h - 12, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#a0a6ae'; g.beginPath(); g.arc(wx, s.h - 12, 5, 0, Math.PI * 2); g.fill(); }
  });
}
function monumentArt(s) { // bronze seal on a stone plinth
  return beachCanvas(s.w, s.h, g => {
    const top = 50;
    bp(g, '#9e988a', 6, top, s.w - 12, s.h - top);                                  // plinth
    for (let y = top + 12; y < s.h; y += 14) bp(g, '#86806f', 6, y, s.w - 12, 2);
    bp(g, '#b4ae9e', 0, top - 4, s.w, 8);                                           // cap stone
    bp(g, '#6a5a3a', s.w / 2 - 22, top + 18, 44, 18); g.fillStyle = '#e8d8a8'; g.font = 'bold 9px system-ui';
    g.textAlign = 'center'; g.fillText('THE SEAL', s.w / 2, top + 30);              // plaque
    const br = '#8a6232', hi = '#b88a4a';
    g.fillStyle = br;                                                               // seal: body, head up, flippers
    g.beginPath(); g.ellipse(s.w / 2 - 6, top - 14, 38, 12, -0.15, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(s.w / 2 + 26, top - 34, 11, 15, 0.35, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(s.w / 2 + 34, top - 40, 9, 6, 0.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(s.w / 2 - 40, top - 10); g.lineTo(s.w / 2 - 54, top - 22); g.lineTo(s.w / 2 - 50, top - 6); g.fill();
    g.beginPath(); g.moveTo(s.w / 2 + 8, top - 6); g.lineTo(s.w / 2 + 18, top - 1); g.lineTo(s.w / 2 + 2, top - 2); g.fill();
    g.fillStyle = hi; g.fillRect(s.w / 2 - 30, top - 22, 30, 3); g.fillRect(s.w / 2 + 22, top - 44, 6, 3);
    g.fillStyle = '#2a1e10'; g.fillRect(s.w / 2 + 34, top - 44, 2, 2); g.fillRect(s.w / 2 + 41, top - 40, 2, 1);
  });
}

// ---------------------------------------------------------------- background
const headland = (() => {
  let c = null;
  return () => c || (c = beachCanvas(900, 200, g => {
    g.fillStyle = '#5c8a3e';
    g.beginPath(); g.moveTo(0, 200); g.lineTo(60, 120); g.quadraticCurveTo(260, 0, 520, 30); g.quadraticCurveTo(760, 50, 900, 120); g.lineTo(900, 200); g.closePath(); g.fill();
    g.fillStyle = '#4a7432'; for (let i = 0; i < 40; i++) g.fillRect(80 + (i * 97) % 780, 40 + (i * 53) % 120, 14, 8); // bush
    const cols = ['#f2f2ee', '#e8e0d0', '#d8e4ee', '#f0d8c0'];
    for (let i = 0; i < 26; i++) { // houses on the hill
      const x = 200 + (i * 131) % 640, y = 70 + (i * 37) % 90;
      g.fillStyle = cols[i % 4]; g.fillRect(x, y, 22, 14);
      g.fillStyle = '#8a4a3a'; g.fillRect(x - 2, y - 4, 26, 5);
      g.fillStyle = '#6a8aa8'; g.fillRect(x + 4, y + 4, 5, 4); g.fillRect(x + 13, y + 4, 5, 4);
    }
  }));
})();

function drawBeachBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, SEA_TOP);
  sky.addColorStop(0, '#1560d8'); sky.addColorStop(1, '#8cc4f0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SEA_TOP + 2);
  // headland in the distance
  const h = headland(), hx = 1100 - (cam.x * 0.12) % 2400;
  for (const x of [hx, hx + 2400]) ctx.drawImage(h, x, SEA_TOP - 196);
  // the sea, with waves rolling in
  const sea = ctx.createLinearGradient(0, SEA_TOP, 0, SHORE_Y);
  sea.addColorStop(0, '#1d5f8a'); sea.addColorStop(0.6, '#2f8aa2'); sea.addColorStop(1, '#5fb8c0');
  ctx.fillStyle = sea; ctx.fillRect(0, SEA_TOP, W, SHORE_Y - SEA_TOP);
  for (let i = 0; i < 6; i++) {
    const k = ((game.t * 0.004 + i / 6) % 1), y = SEA_TOP + 8 + k * (SHORE_Y - SEA_TOP - 14);
    ctx.globalAlpha = 0.35 + k * 0.55; ctx.fillStyle = '#ffffff';
    for (let x = -((cam.x * 0.6 + i * 137) % 160); x < W; x += 160) {
      const w = 60 + k * 70; ctx.fillRect(x, y, w, 2 + k * 3); ctx.fillRect(x + 20, y + 3 + k * 2, w * 0.6, 2);
    }
  }
  ctx.globalAlpha = 1;
  // sand + rocks along the sea wall
  ctx.fillStyle = '#e0c890'; ctx.fillRect(0, SHORE_Y, W, 28);
  ctx.fillStyle = '#bdb6a8'; ctx.fillRect(0, SHORE_Y + 26, W, GROUND_Y - SHORE_Y - 26); // sea wall face
  ctx.fillStyle = '#a8a294'; for (let x = -((cam.x) % 48); x < W; x += 48) ctx.fillRect(x, SHORE_Y + 26, 2, GROUND_Y - SHORE_Y - 26);
  ctx.fillStyle = '#ffffff99'; ctx.fillRect(0, SHORE_Y, W, 2);
  for (let x = -((cam.x * 0.95) % 90); x < W; x += 90) { // boulders against the sea wall
    ctx.fillStyle = '#a8a49a'; ctx.beginPath(); ctx.ellipse(x + 24, SHORE_Y + 24, 16, 7, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#bab6ac'; ctx.beginPath(); ctx.ellipse(x + 58, SHORE_Y + 25, 11, 5, 0, Math.PI, 0); ctx.fill();
  }
}

function drawBeachDecor() { // seals on the sand, the promenade's back railing, lamp posts
  const ox = -cam.x;
  for (const [x, f] of level.seals) drawSeal(x + ox, SHORE_Y + 14, f, x);
  ctx.fillStyle = '#c8c4bc'; ctx.fillRect(0, GROUND_Y - 30, W, 4);                 // sea wall edge
  for (let x = -((cam.x) % 60); x < W; x += 60) {                                    // back railing
    ctx.fillStyle = '#b8bec6'; ctx.fillRect(x, GROUND_Y - 62, 4, 34);
    ctx.fillStyle = 'rgba(160,168,178,0.7)'; for (let b = 8; b < 60; b += 8) ctx.fillRect(x + b, GROUND_Y - 58, 1, 30);
  }
  ctx.fillStyle = '#a8643e'; ctx.fillRect(0, GROUND_Y - 64, W, 4);
  for (const x of level.lamps) {                                                     // lamp posts
    const lx = x + ox; if (lx < -40 || lx > W + 40) continue;
    ctx.fillStyle = '#e8ecf0'; ctx.fillRect(lx, GROUND_Y - 230, 6, 230);
    ctx.fillStyle = '#c8ccd0'; ctx.beginPath(); ctx.moveTo(lx - 22, GROUND_Y - 248); ctx.lineTo(lx + 28, GROUND_Y - 248); ctx.lineTo(lx + 3, GROUND_Y - 228); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a6068'; ctx.fillRect(lx - 22, GROUND_Y - 252, 50, 4);
  }
}

function drawSeal(x, y, f, seed) {
  if (x < -60 || x > W + 60) return;
  const t = game.t + seed, flip = Math.sin(t / 40) > 0.85; // now and then it lifts a flipper
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(f, 1);
  ctx.fillStyle = '#5a4e46';
  ctx.beginPath(); ctx.ellipse(0, 0, 24, 8, 0, 0, Math.PI * 2); ctx.fill();               // body
  ctx.beginPath(); ctx.ellipse(20, -8 - (flip ? 2 : 0), 7, 7, 0, 0, Math.PI * 2); ctx.fill(); // head
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-32, -6); ctx.lineTo(-30, 4); ctx.fill();   // tail flippers
  ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(flip ? 14 : 12, flip ? -8 : 10); ctx.lineTo(2, 6); ctx.fill();
  ctx.fillStyle = '#1a1414'; ctx.fillRect(23, -10 - (flip ? 2 : 0), 2, 2);
  ctx.fillStyle = '#7a6c62'; ctx.fillRect(-14, -6, 16, 2);
  ctx.restore();
}

function drawBeachFloor() {
  ctx.fillStyle = '#b07a5e'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);              // paving
  ctx.fillStyle = '#9a6a50';
  const off = -((cam.x) % 40);
  for (let x = off; x < W; x += 40) ctx.fillRect(x, GROUND_Y, 2, H - GROUND_Y);
  for (let y = GROUND_Y + 18; y < H; y += 18) ctx.fillRect(0, y, W, 2);
  ctx.fillStyle = '#e8e0d4'; ctx.fillRect(0, GROUND_Y + 30, W, 3);                    // painted lines
  ctx.fillStyle = '#c89a7e'; ctx.fillRect(0, GROUND_Y, W, 4);
}

function drawBeachSolid(s, x) {
  if (!s._img) s._img = { rail: railArt, bench: benchArt, car: carArt, monument: monumentArt }[s.type](s);
  ctx.drawImage(s._img, Math.round(x), s.y);
}

// ---------------------------------------------------------------- seagulls (friendly)
let gulls = [];
function updateGulls() {
  if (level.theme !== 'beach') return;
  if (gulls.length < 6 && Math.random() < 0.01) {
    const d = Math.random() < 0.5 ? 1 : -1;
    gulls.push({ x: d > 0 ? cam.x - 30 : cam.x + W + 30, y: 60 + Math.random() * 180, vx: d * (1.2 + Math.random() * 1.4), ph: Math.random() * 6, swoop: 0 });
  }
  for (const g of gulls) {
    g.x += g.vx; g.ph += 0.25;
    g.y += Math.sin(g.ph / 6) * 0.6 + (g.swoop > 0 ? 1.6 : g.swoop < 0 ? -1.6 : 0);
    if (!g.swoop && Math.random() < 0.004) g.swoop = 50;
    if (g.swoop > 0 && --g.swoop === 0) g.swoop = -50;
    if (g.swoop < 0 && ++g.swoop === 0) g.swoop = 0;
    if (Math.random() < 0.0015 && g.x > cam.x && g.x < cam.x + W) Sound.gull(panOf(g.x));
  }
  gulls = gulls.filter(g => g.x > cam.x - 80 && g.x < cam.x + W + 80);
  for (const [x] of level.seals) if (Math.random() < 0.0006 && x > cam.x && x < cam.x + W) Sound.seal(panOf(x));
}
function drawGulls() {
  for (const g of gulls) {
    const x = Math.round(g.x - cam.x), y = Math.round(g.y), up = Math.sin(g.ph) > 0, f = Math.sign(g.vx);
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(x - 5, y - 2, 10, 4);                     // body
    ctx.fillStyle = '#e0a020'; ctx.fillRect(x + f * 6, y - 1, 3 * f, 2);              // beak
    ctx.fillStyle = '#b8bcc0';                                                          // wings
    if (up) { ctx.fillRect(x - 9, y - 7, 7, 3); ctx.fillRect(x + 2, y - 7, 7, 3); ctx.fillRect(x - 3, y - 4, 6, 2); }
    else { ctx.fillRect(x - 11, y, 8, 3); ctx.fillRect(x + 3, y, 8, 3); }
    ctx.fillStyle = '#222'; ctx.fillRect(x + f * 3, y - 1, 1, 1);
  }
}

// ---------------------------------------------------------------- shark warning: a fin in the surf
function drawSharkFin(z) {
  const k = z.t / z.warn, x = cx(z) - cam.x + (1 - k) * 90 * -z.facing, y = SHORE_Y - 22 + k * 10;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(x - 20 + z.facing * -16, y + 2, 26, 2); ctx.fillRect(x - 30 + z.facing * -22, y + 5, 18, 2); // wake
  ctx.fillStyle = '#5c7389';
  ctx.beginPath(); ctx.moveTo(x - 9, y + 3); ctx.lineTo(x + 2 * -z.facing, y - 15); ctx.lineTo(x + 9, y + 3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#26323e'; ctx.lineWidth = 1.5; ctx.stroke();
}
