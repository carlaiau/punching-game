// Level 3 — The Farm: everyone rides a quad bike. Low things (hay bales, cows, the
// hatchback) can be hopped; tall things (farmhouse, garage, ute) need a run-up and a ramp.
// Art is drawn procedurally; uses the game's globals (ctx, W, H, GROUND_Y, cam, game) at call time.
'use strict';

const FARM = {
  name: 'The Farm', theme: 'farm', width: 6000, vehicle: 'quad',
  enemies: ['sheep', 'sheep2'], enemyName: 'Crazy sheep',
  spawnModes: { edge: 0.75, ground: 0.25 },
  diffRange: [0.3, 0.95],
  dirt: ['#6b4a2a', '#4a3420'],
  solids: [
    { x: 600,  w: 270, h: 200, type: 'farmhouse' },
    { x: 1180, w: 56,  h: 42,  type: 'hay' },
    { x: 1480, w: 104, h: 70,  type: 'cow' },
    { x: 2050, w: 176, h: 100, type: 'ute' },
    { x: 2520, w: 140, h: 64,  type: 'hatch' },
    { x: 2880, w: 60,  h: 84,  type: 'hay', stack: 2 },
    { x: 3420, w: 290, h: 176, type: 'garage' },
    { x: 3980, w: 104, h: 70,  type: 'cow', flip: true },
    { x: 4240, w: 168, h: 42,  type: 'hay' },
    { x: 4560, w: 104, h: 70,  type: 'cow' },
  ],
  // Ramps sit just before the tall obstacles. Hit them fast to clear the jump.
  ramps: [{ x: 310, w: 170, h: 62 }, { x: 1810, w: 170, h: 50 }, { x: 3150, w: 170, h: 62 }],
  // Ladders against the tall things, so the whole level can be done on foot. Hold W / up to climb.
  ladders: [{ x: 572, top: 270 }, { x: 2022, top: 370 }, { x: 3392, top: 294 }],
  platforms: [],
};

// ---------------------------------------------------------------- helpers
function farmCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; }
const px = (g, col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

// ---------------------------------------------------------------- object art
function farmhouseArt(s) {
  return farmCanvas(s.w, s.h, g => {
    const wallTop = 70;
    px(g, '#f1e6c8', 10, wallTop, s.w - 20, s.h - wallTop);                       // weatherboard walls
    for (let y = wallTop + 6; y < s.h; y += 8) px(g, '#d9cba6', 10, y, s.w - 20, 1);
    g.fillStyle = '#9c2f2a';                                                         // hip roof, flat ridge on top
    g.beginPath(); g.moveTo(0, wallTop + 4); g.lineTo(46, 0); g.lineTo(s.w - 46, 0); g.lineTo(s.w, wallTop + 4); g.closePath(); g.fill();
    g.fillStyle = '#b8403a'; for (let y = 8; y < wallTop; y += 10) g.fillRect(46 - y * 0.62, y, s.w - 92 + y * 1.24, 2);
    px(g, '#5a2420', 0, wallTop + 2, s.w, 4);
    px(g, '#7a6a5a', s.w - 70, -0, 18, 28);                                           // chimney (drawn inside canvas top)
    const win = (x, y) => { px(g, '#2a3a4a', x, y, 34, 30); px(g, '#9fd8f2', x + 3, y + 3, 12, 11); px(g, '#9fd8f2', x + 19, y + 3, 12, 11);
      px(g, '#9fd8f2', x + 3, y + 16, 12, 11); px(g, '#9fd8f2', x + 19, y + 16, 12, 11); px(g, '#ffffff', x - 3, y + 30, 40, 3); };
    win(30, wallTop + 30); win(s.w - 64, wallTop + 30);
    px(g, '#6a3a1a', s.w / 2 - 18, s.h - 64, 36, 64); px(g, '#ffd24a', s.w / 2 + 10, s.h - 34, 3, 3); // door
    px(g, '#8a5a3a', 0, s.h - 10, s.w, 10);                                          // veranda deck
    g.strokeStyle = '#1a1210'; g.lineWidth = 2; g.strokeRect(10, wallTop, s.w - 20, s.h - wallTop);
  });
}

function garageArt(s) {
  return farmCanvas(s.w, s.h, g => {
    px(g, '#8c939b', 0, 18, s.w, s.h - 18);                                           // corrugated iron walls
    for (let x = 0; x < s.w; x += 6) px(g, '#7a8189', x, 18, 2, s.h - 18);
    px(g, '#6c737b', 0, 0, s.w, 20); px(g, '#a5acb4', 0, 0, s.w, 3);                 // roof edge
    const dw = s.w - 80;
    px(g, '#5a6068', 40, 50, dw, s.h - 50);                                           // roller door
    for (let y = 54; y < s.h; y += 7) px(g, '#4a5058', 40, y, dw, 2);
    px(g, '#3a3e44', 40 + dw / 2 - 10, s.h - 14, 20, 4);
    px(g, '#d8432f', 14, 28, 60, 14); g.fillStyle = '#fff'; g.font = 'bold 9px system-ui'; g.fillText('GARAGE', 22, 39);
    g.strokeStyle = '#1a1820'; g.lineWidth = 2; g.strokeRect(1, 1, s.w - 2, s.h - 2);
  });
}

function uteArt(s) { // red pickup, cab at the front (right), tray at the back
  return farmCanvas(s.w, s.h, g => {
    const body = '#c8302a', dark = '#8a1e1a';
    px(g, body, 4, 46, s.w - 8, 34);                                                  // lower body
    px(g, body, 96, 8, 64, 42);                                                       // cab
    px(g, '#9fd8f2', 104, 14, 22, 24); px(g, '#9fd8f2', 130, 14, 22, 24);             // windows
    px(g, '#5a5a62', 4, 30, 90, 18);                                                  // tray sides
    px(g, '#3a3a42', 8, 34, 84, 12);
    px(g, '#ffd24a', s.w - 10, 54, 6, 8); px(g, '#ff4a3a', 4, 52, 4, 8);              // lights
    px(g, dark, 4, 66, s.w - 8, 4);
    px(g, '#c0c4ca', s.w - 14, 72, 12, 6); px(g, '#c0c4ca', 2, 72, 10, 6);            // bumpers
    for (const wx of [36, 136]) { g.fillStyle = '#1a1a1e'; g.beginPath(); g.arc(wx, s.h - 12, 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9aa0a8'; g.beginPath(); g.arc(wx, s.h - 12, 6, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#1a1210'; g.lineWidth = 2; g.strokeRect(96, 8, 64, 42); g.strokeRect(4, 46, s.w - 8, 34);
  });
}

function hatchArt(s) { // little black hatchback
  return farmCanvas(s.w, s.h, g => {
    g.fillStyle = '#1e1e24';
    g.beginPath(); g.moveTo(6, 52); g.lineTo(10, 26); g.lineTo(36, 6); g.lineTo(96, 6); g.lineTo(124, 28); g.lineTo(136, 32); g.lineTo(136, 52); g.closePath(); g.fill();
    px(g, '#3a3a44', 6, 30, 130, 2);
    g.fillStyle = '#7fb8d0';
    g.beginPath(); g.moveTo(40, 12); g.lineTo(64, 12); g.lineTo(64, 28); g.lineTo(22, 28); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(68, 12); g.lineTo(94, 12); g.lineTo(114, 28); g.lineTo(68, 28); g.closePath(); g.fill();
    px(g, '#ffd24a', 128, 36, 7, 5); px(g, '#ff4a3a', 7, 34, 4, 6);
    for (const wx of [32, 108]) { g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(wx, s.h - 11, 11, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8a9098'; g.beginPath(); g.arc(wx, s.h - 11, 5, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
  });
}

function hayArt(s) {
  return farmCanvas(s.w, s.h, g => {
    const rows = s.stack || 1, bh = s.h / rows, n = Math.round(s.w / 56);
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const x = i * (s.w / n), y = s.h - (r + 1) * bh, w = s.w / n;
      px(g, '#e3c25a', x, y, w, bh); px(g, '#c9a43c', x, y + bh - 4, w, 4);
      for (let k = 0; k < 14; k++) px(g, '#f2d878', x + 3 + ((k * 13) % (w - 6)), y + 4 + ((k * 7) % (bh - 10)), 4, 1);
      px(g, '#8a6a2a', x + w * 0.3, y, 2, bh); px(g, '#8a6a2a', x + w * 0.7, y, 2, bh); // twine
      g.strokeStyle = '#6a4a1a'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, bh - 2);
    }
  });
}

function rampArt(r) {
  return farmCanvas(r.w, r.h + 4, g => {
    g.fillStyle = '#7a5532';
    g.beginPath(); g.moveTo(0, r.h + 4); g.lineTo(r.w, 4); g.lineTo(r.w, r.h + 4); g.closePath(); g.fill();
    g.fillStyle = '#5a3a1a'; px(g, '#5a3a1a', r.w - 8, 4, 8, r.h);                    // back support
    for (let x = 30; x < r.w - 10; x += 34) px(g, '#5a3a1a', x, r.h + 4 - (x / r.w) * r.h, 3, (x / r.w) * r.h);
    g.strokeStyle = '#3a2410'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, r.h + 3); g.lineTo(r.w, 3); g.stroke();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 3; g.setLineDash([10, 10]);              // yellow/black chevron strip
    g.beginPath(); g.moveTo(4, r.h); g.lineTo(r.w - 2, 1); g.stroke(); g.setLineDash([]);
  });
}

function drawCow(s, x) { // Friesian cow, animated tail and head
  const y = s.y, t = game.t + s.x, f = s.flip ? -1 : 1;
  ctx.save(); ctx.translate(Math.round(x + (s.flip ? s.w : 0)), y); ctx.scale(f, 1);
  const P = (col, a, b, w, h) => { ctx.fillStyle = col; ctx.fillRect(a, b, w, h); };
  P('#1a1a1e', 14, 44, 8, 26); P('#1a1a1e', 30, 44, 8, 26); P('#1a1a1e', 64, 44, 8, 26); P('#1a1a1e', 78, 44, 8, 26); // legs
  P('#f4f2ea', 8, 14, 82, 36);                                                         // body
  P('#1a1a1e', 20, 14, 22, 18); P('#1a1a1e', 56, 22, 18, 20); P('#1a1a1e', 30, 36, 12, 10); // patches
  P('#f2a8b8', 40, 48, 14, 6);                                                         // udder
  const hb = Math.round(Math.sin(t / 20) * 2);
  P('#f4f2ea', 86, 8 + hb, 16, 20); P('#1a1a1e', 90, 8 + hb, 12, 9);                 // head
  P('#f2a8b8', 94, 22 + hb, 10, 8); P('#1a1a1e', 98, 13 + hb, 2, 2);                 // nose, eye
  P('#d8c8a0', 88, 4 + hb, 3, 5); P('#d8c8a0', 98, 4 + hb, 3, 5);                    // horns
  const tail = Math.round(Math.sin(t / 9) * 4);
  P('#1a1a1e', 4, 16, 4, 4); P('#1a1a1e', 2 + tail * 0.3, 20, 3, 18); P('#1a1a1e', 1 + tail, 36, 5, 6);
  ctx.strokeStyle = '#141216'; ctx.lineWidth = 2; ctx.strokeRect(8, 14, 82, 36);
  ctx.restore();
}

// Quad bike, 48 x 34 px, drawn at 2x. Facing right. Wheel frames give the spokes a spin.
const quadFrames = (() => {
  let frames = null;
  return () => frames || (frames = [0, 1, 2, 3].map(k => farmCanvas(48, 34, g => {
    const wheel = (cx0, cy0) => {
      g.fillStyle = '#18181c'; g.beginPath(); g.arc(cx0, cy0, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2e2e34'; for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2 + k * 0.2; g.fillRect(cx0 + Math.cos(an) * 6 - 1, cy0 + Math.sin(an) * 6 - 1, 2, 2); }
      g.fillStyle = '#9aa0a8'; g.beginPath(); g.arc(cx0, cy0, 2.6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#5a6068'; g.lineWidth = 1;
      for (let a = 0; a < 3; a++) { const an = a / 3 * Math.PI * 2 + k * Math.PI / 6; g.beginPath(); g.moveTo(cx0, cy0); g.lineTo(cx0 + Math.cos(an) * 4.5, cy0 + Math.sin(an) * 4.5); g.stroke(); }
    };
    wheel(10, 27); wheel(38, 27);
    px(g, '#3a3a40', 8, 21, 32, 3);                                                   // chassis
    g.fillStyle = '#d8302a';                                                           // fenders + body
    g.beginPath(); g.moveTo(2, 22); g.lineTo(4, 17); g.lineTo(18, 16); g.lineTo(20, 22); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(28, 22); g.lineTo(30, 15); g.lineTo(44, 16); g.lineTo(47, 22); g.closePath(); g.fill();
    px(g, '#d8302a', 12, 14, 22, 6); px(g, '#f05a4a', 12, 14, 22, 1);
    px(g, '#1e1e22', 9, 12, 14, 3);                                                   // seat
    px(g, '#3a3a40', 32, 4, 2, 11);                                                   // steering column
    px(g, '#1e1e22', 33, 2, 6, 2);                                                    // handlebar grip
    px(g, '#ffe46a', 44, 17, 3, 3);                                                   // headlight
    px(g, '#3a3a40', 24, 21, 6, 2);                                                   // footpeg
    g.strokeStyle = '#120c0c'; g.lineWidth = 1; g.strokeRect(12.5, 14.5, 21, 5);
  })));
})();
const QUAD_SEAT = { x: 16, y: 13 }; // seat point inside the 48x34 quad art

function drawQuad(p) {
  const frames = quadFrames(), k = Math.floor(Math.abs(p.wheelSpin || 0) / 6) % 4;
  const x = Math.round(cx(p) - cam.x), y = Math.round(feet(p));
  ctx.save(); ctx.translate(x, y); if (p.facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(frames[k], -24 * SCALE, -34 * SCALE, 48 * SCALE, 34 * SCALE);
  ctx.restore();
}
// Where the rider's sprite anchor goes so their hip sits on the seat.
function riderAnchor(p) {
  const seatX = cx(p) + p.facing * (QUAD_SEAT.x - 24) * SCALE;
  const seatY = feet(p) - (34 - QUAD_SEAT.y) * SCALE;
  return { x: seatX, y: seatY + (62 - 44) * SCALE };
}

// ---------------------------------------------------------------- background + level
const farmHills = (() => {
  const make = (w, h, col, seed, amp, base) => farmCanvas(w, h, g => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 10) g.lineTo(x, base + Math.sin(x / 140 + seed) * amp + Math.sin(x / 61 + seed * 2) * amp * 0.35);
    g.lineTo(w, h); g.closePath(); g.fill();
  });
  let c = null;
  return () => c || (c = {
    far: make(1260, 220, '#8fbf6a', 1, 26, 90),
    near: make(1260, 200, '#6faa4c', 4, 20, 100),
  });
})();

function drawFarmBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#5fb0e8'); sky.addColorStop(1, '#d8f0ff');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(150 - cam.x * 0.02, 90, 38, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';                                                        // drifting clouds
  for (let i = 0; i < 6; i++) {
    const x = ((i * 260 - cam.x * 0.1 + game.t * 0.15) % (W + 300) + W + 300) % (W + 300) - 150, y = 50 + (i * 37) % 90;
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.arc(x + 26, y - 8, 26, 0, Math.PI * 2); ctx.arc(x + 54, y, 20, 0, Math.PI * 2); ctx.fill();
  }
  const hills = farmHills();
  const tile = (img, k, y) => { const off = -((cam.x * k) % img.width); for (let x = off; x < W; x += img.width) ctx.drawImage(img, x, y); };
  tile(hills.far, 0.15, GROUND_Y - 220);
  // far red barn + windmill
  const bx = 700 - (cam.x * 0.15) % 1260;
  for (const ox of [bx, bx + 1260]) {
    ctx.fillStyle = '#a8342a'; ctx.fillRect(ox, GROUND_Y - 150, 70, 46);
    ctx.beginPath(); ctx.moveTo(ox - 6, GROUND_Y - 150); ctx.lineTo(ox + 35, GROUND_Y - 176); ctx.lineTo(ox + 76, GROUND_Y - 150); ctx.fill();
    ctx.fillStyle = '#f0e0c0'; ctx.fillRect(ox + 26, GROUND_Y - 134, 18, 30);
  }
  tile(hills.near, 0.35, GROUND_Y - 180);
  const wx = 400 - (cam.x * 0.35) % 1260;
  for (const ox of [wx, wx + 1260]) { // windmill
    ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ox, GROUND_Y - 60); ctx.lineTo(ox + 10, GROUND_Y - 150); ctx.lineTo(ox + 20, GROUND_Y - 60); ctx.stroke();
    ctx.save(); ctx.translate(ox + 10, GROUND_Y - 150); ctx.rotate(game.t / 30);
    ctx.fillStyle = '#c8c8c8'; for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.fillRect(0, -2, 26, 4); }
    ctx.restore();
  }
}

function drawFarmFloor() {
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);           // dirt track
  ctx.fillStyle = '#5ea83e'; ctx.fillRect(0, GROUND_Y, W, 8);                        // grass edge
  ctx.fillStyle = '#7ec85a';
  for (let x = -((cam.x) % 20); x < W; x += 20) ctx.fillRect(x, GROUND_Y - 3, 4, 4);
  ctx.fillStyle = '#5a3c20';
  for (let x = -((cam.x) % 90); x < W; x += 90) { ctx.fillRect(x + 12, GROUND_Y + 26, 18, 5); ctx.fillRect(x + 56, GROUND_Y + 48, 12, 4); }
  // fence along the back
  const off = -((cam.x) % 60);
  ctx.fillStyle = '#9a7a54';
  ctx.fillRect(0, GROUND_Y - 44, W, 4); ctx.fillRect(0, GROUND_Y - 26, W, 4);
  for (let x = off; x < W; x += 60) ctx.fillRect(x, GROUND_Y - 52, 6, 52);
}

function drawFarmSolid(s, x) {
  if (s.type === 'cow') { drawCow(s, x); return; }
  if (!s._img) s._img = { farmhouse: farmhouseArt, garage: garageArt, ute: uteArt, hatch: hatchArt, hay: hayArt }[s.type](s);
  if (s.facing < 0) { ctx.save(); ctx.translate(Math.round(x) + s.w, s.y); ctx.scale(-1, 1); ctx.drawImage(s._img, 0, 0); ctx.restore(); }
  else ctx.drawImage(s._img, Math.round(x), s.y);
}

function drawRamps() {
  for (const r of ramps) {
    const x = r.x - cam.x; if (x > W || x + r.w < 0) continue;
    if (!r._img) r._img = rampArt(r);
    ctx.drawImage(r._img, Math.round(x), GROUND_Y - r.h - 4);
  }
}

// ---------------------------------------------------------------- ladders
const LADDER_W = 26;
function drawLadders() {
  for (const l of ladders) {
    const x = Math.round(l.x - cam.x); if (x > W || x + LADDER_W < 0) continue;
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x, l.top - 6, 4, GROUND_Y - l.top + 6); ctx.fillRect(x + LADDER_W - 4, l.top - 6, 4, GROUND_Y - l.top + 6);
    ctx.fillStyle = '#b07a3a'; for (let y = l.top + 4; y < GROUND_Y; y += 16) ctx.fillRect(x + 2, y, LADDER_W - 4, 4);
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, l.top - 5.5, LADDER_W - 1, GROUND_Y - l.top + 5);
  }
}

// ---------------------------------------------------------------- parked quads + drivable cars
let parkedQuads = [], cars = [];
const CAR_SPEC = { ute: { max: 8.8, accel: 0.26, hop: -11 }, hatch: { max: 8.4, accel: 0.3, hop: -11.5 } };
// Where people sit, in the car art (facing right): head centre and the window to show them through.
const SEATS = {
  ute:   { driver: { head: [140, 24], clip: [104, 12, 50, 28] }, passenger: { head: [52, 2], clip: [4, -40, 90, 72] } },
  hatch: { driver: { head: [92, 20], clip: [68, 10, 48, 20] }, passenger: { head: [44, 20], clip: [24, 10, 42, 20] } },
};

function drawQuadAt(centerX, feetY, facing, spin) {
  const frames = quadFrames(), k = Math.floor(Math.abs(spin || 0) / 6) % 4;
  ctx.save(); ctx.translate(Math.round(centerX - cam.x), Math.round(feetY)); if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(frames[k], -24 * SCALE, -34 * SCALE, 48 * SCALE, 34 * SCALE);
  ctx.restore();
}
function drawParkedQuads() { for (const q of parkedQuads) drawQuadAt(q.x, q.feet, q.facing, 0); }

function carImage(c) { return c._img || (c._img = c.type === 'ute' ? uteArt(c) : hatchArt(c)); }
function drawCar(c) { // a car someone is in: body, then the people in the windows, then glass
  const x = Math.round(c.x - cam.x); if (x > W + 50 || x + c.w < -50) return;
  const local = lx => c.facing >= 0 ? c.x + lx : c.x + c.w - lx;
  ctx.save(); ctx.translate(x + (c.facing < 0 ? c.w : 0), Math.round(c.y)); if (c.facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(carImage(c), 0, 0); ctx.restore();
  for (const seat of ['driver', 'passenger']) {
    const p = c[seat]; if (!p) continue;
    const S = SEATS[c.type][seat];
    const [cx0, cy0, cw, ch] = S.clip;
    const clipX = c.facing >= 0 ? c.x + cx0 : c.x + c.w - cx0 - cw;
    ctx.save(); ctx.beginPath(); ctx.rect(Math.round(clipX - cam.x), Math.round(c.y + cy0), cw, ch); ctx.clip();
    const hx = local(S.head[0]) - c.facing * 14, hy = c.y + S.head[1] + 84;
    drawSprite(p.sheet, 'ride', 0, hx, hy, c.facing >= 0 ? 1 : -1);
    if (seat === 'driver' || c.type === 'hatch') { ctx.fillStyle = 'rgba(160,215,240,0.28)'; ctx.fillRect(Math.round(clipX - cam.x), Math.round(c.y + cy0), cw, ch); }
    ctx.restore();
  }
}
