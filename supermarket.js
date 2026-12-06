// Level 2 — the supermarket: art for the store (back wall, drink fridges, shelving,
// chest freezers, checkouts, hanging fluorescent lights) and the punchable trolleys.
// Uses the game's globals (ctx, W, H, GROUND_Y, cam, game, ...) at call time.
'use strict';

const CEIL_Y = 56;

// ---------------------------------------------------------------- level data
const SUPERMARKET = {
  name: 'Supermarket', theme: 'supermarket', width: 5600,
  enemies: ['skeleton', 'skeleton2'], enemyName: 'Skeletons',
  spawnModes: { roof: 0.7, ground: 0.3 },
  diffRange: [0.25, 1],
  dirt: ['#d8d8d0', '#9a9a92'], // floor tile chips
  solids: [
    { x: 620,  w: 140, h: 124, type: 'shelf' },
    { x: 900,  w: 150, h: 62,  type: 'freezer' },
    { x: 1180, w: 160, h: 128, type: 'shelf' },
    { x: 1560, w: 150, h: 62,  type: 'freezer' },
    { x: 1900, w: 140, h: 124, type: 'shelf' },
    { x: 2250, w: 160, h: 62,  type: 'freezer' },
    { x: 2550, w: 160, h: 130, type: 'shelf' },
    { x: 2880, w: 150, h: 62,  type: 'freezer' },
    { x: 3150, w: 140, h: 128, type: 'shelf' },
    { x: 3500, w: 150, h: 62,  type: 'freezer' },
    { x: 3800, w: 160, h: 132, type: 'shelf' },
    { x: 4110, w: 140, h: 62,  type: 'freezer' },
    { x: 4350, w: 140, h: 132, type: 'shelf' },
    { x: 4720, w: 120, h: 80,  type: 'checkout', lane: 1 },
    { x: 4980, w: 120, h: 80,  type: 'checkout', lane: 2 },
    { x: 5240, w: 120, h: 80,  type: 'checkout', lane: 3 },
  ], // y is set from GROUND_Y when the level loads
  // Hanging fluorescent lights double as one-way platforms.
  platforms: [
    [330, 330, 120], [640, 222, 120], [1000, 330, 120], [1220, 214, 120], [1700, 330, 130],
    [1920, 222, 120], [2350, 320, 120], [2580, 212, 120], [3000, 330, 120], [3180, 214, 120],
    [3600, 330, 120], [3830, 210, 120], [4200, 320, 120], [4400, 212, 120], [4830, 330, 110], [5100, 330, 110],
  ].map(([x, y, w], i) => ({ x, y, w, h: 10, light: true, flicker: i % 5 === 2 })),
  trolleys: [400, 1400, 2100, 2760, 3350, 4000, 4560],
  fridges: [[150, 3], [1050, 4], [2000, 3], [2950, 4], [3950, 3]], // [x, doors] on the back wall
  signs: [[700, 'AISLE 1 · SNACKS'], [1650, 'AISLE 2 · FROZEN'], [2600, 'AISLE 3 · DRINKS'], [3550, 'AISLE 4 · BAKERY'], [4900, 'CHECKOUTS']],
};

// ---------------------------------------------------------------- tiny helpers
function seeded(seed) { let s = seed | 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function canvasOf(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; }
const PRODUCT_COLORS = ['#d8432f', '#f2c230', '#2f7fd8', '#3fae4a', '#f08a2c', '#8a4fd8', '#eeeeee', '#d84f8a', '#5ad0d8', '#7a4a2a'];

// ---------------------------------------------------------------- object art (pre-rendered)
function shelfArt(s) {
  const r = seeded(s.x);
  return canvasOf(s.w, s.h, g => {
    g.fillStyle = '#c9c4b6'; g.fillRect(0, 0, s.w, s.h);              // pegboard back
    g.fillStyle = '#b5b0a2';
    for (let y = 6; y < s.h - 12; y += 8) for (let x = 8; x < s.w - 6; x += 8) g.fillRect(x, y, 1, 1);
    const rows = 4, rowH = (s.h - 14) / rows;
    for (let i = 0; i < rows; i++) {
      const base = Math.round(6 + (i + 1) * rowH);
      let x = 8;
      while (x < s.w - 10) { // products
        const pw = 7 + Math.floor(r() * 9), ph = Math.min(rowH - 6, 10 + Math.floor(r() * 14));
        const col = PRODUCT_COLORS[Math.floor(r() * PRODUCT_COLORS.length)];
        g.fillStyle = col; g.fillRect(x, base - ph, pw, ph);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 1, base - ph + 2, pw - 2, 2);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + pw - 1, base - ph, 1, ph);
        x += pw + 1;
      }
      g.fillStyle = '#e4e4e4'; g.fillRect(4, base, s.w - 8, 4);         // shelf lip
      g.fillStyle = '#8a8a8a'; g.fillRect(4, base + 3, s.w - 8, 1);
      for (let tx = 12; tx < s.w - 12; tx += 26) { g.fillStyle = '#ffe14a'; g.fillRect(tx, base + 1, 7, 3); } // price tags
    }
    g.fillStyle = '#7d828c'; g.fillRect(0, 0, 5, s.h); g.fillRect(s.w - 5, 0, 5, s.h); // uprights
    g.fillStyle = '#9ca2ad'; g.fillRect(1, 0, 1, s.h); g.fillRect(s.w - 4, 0, 1, s.h);
    g.fillStyle = '#4a4e57'; g.fillRect(0, s.h - 10, s.w, 10);         // kick plate
    g.fillStyle = '#d0d4dc'; g.fillRect(0, 0, s.w, 4);                 // top cap
    g.strokeStyle = '#1a1820'; g.lineWidth = 2; g.strokeRect(1, 1, s.w - 2, s.h - 2);
  });
}

function freezerArt(s) {
  const r = seeded(s.x + 7);
  return canvasOf(s.w, s.h, g => {
    g.fillStyle = '#e6edf2'; g.fillRect(0, 0, s.w, s.h);               // white body
    g.fillStyle = '#9fd8f2'; g.fillRect(4, 2, s.w - 8, 18);            // glass lid
    for (let x = 8; x < s.w - 10; x += 9) {                             // frozen packets inside
      g.fillStyle = PRODUCT_COLORS[Math.floor(r() * PRODUCT_COLORS.length)];
      g.fillRect(x, 8 + Math.floor(r() * 4), 7, 10);
    }
    g.fillStyle = 'rgba(255,255,255,0.55)';                             // frost + glare
    g.fillRect(4, 2, s.w - 8, 3); for (let x = 10; x < s.w - 10; x += 30) g.fillRect(x, 5, 10, 2);
    g.fillStyle = '#6c7c88'; g.fillRect(s.w / 2 - 1, 2, 2, 18);        // lid split
    g.fillStyle = '#2f6fb8'; g.fillRect(0, 26, s.w, 8);                // brand stripe
    g.fillStyle = '#ffffff'; g.font = 'bold 7px system-ui'; g.fillText('FROZEN', 8, 33);
    g.fillStyle = '#c8d2da'; g.fillRect(0, s.h - 8, s.w, 8);           // kick plate
    g.fillStyle = '#9aa6b0'; for (let x = 6; x < s.w - 6; x += 6) g.fillRect(x, s.h - 6, 3, 4); // vent
    g.strokeStyle = '#1a1820'; g.lineWidth = 2; g.strokeRect(1, 1, s.w - 2, s.h - 2);
  });
}

function checkoutArt(s) {
  return canvasOf(s.w, s.h, g => {
    g.fillStyle = '#3c4b5c'; g.fillRect(0, 0, s.w, s.h);               // counter
    g.fillStyle = '#c8ccd2'; g.fillRect(0, 0, s.w, 6);                 // top
    g.fillStyle = '#1c1c22'; g.fillRect(4, 1, s.w - 34, 4);            // conveyor belt
    g.fillStyle = '#34343c'; for (let x = 6; x < s.w - 34; x += 6) g.fillRect(x, 2, 1, 2);
    g.fillStyle = '#d8432f'; g.fillRect(0, 14, s.w, 5);                // red trim
    const rr = seeded(s.x);                                             // sweets rack on the front
    for (let row = 0; row < 3; row++) for (let x = 8; x < s.w - 40; x += 8) {
      g.fillStyle = PRODUCT_COLORS[Math.floor(rr() * PRODUCT_COLORS.length)];
      g.fillRect(x, 26 + row * 14, 6, 10);
    }
    g.fillStyle = '#2a3542'; g.fillRect(s.w - 32, 10, 28, s.h - 18);   // cash drawer cabinet
    g.fillStyle = '#566676'; g.fillRect(s.w - 28, 20, 20, 3);
    g.fillStyle = '#1a1c22'; g.fillRect(0, s.h - 8, s.w, 8);
    g.strokeStyle = '#141218'; g.lineWidth = 2; g.strokeRect(1, 1, s.w - 2, s.h - 2);
  });
}

const fridgeDoor = (() => {
  let c = null;
  return () => c || (c = canvasOf(64, 160, g => {
    g.fillStyle = '#3a3f48'; g.fillRect(0, 0, 64, 160);
    const gr = g.createLinearGradient(0, 0, 0, 150);
    gr.addColorStop(0, '#e9fbff'); gr.addColorStop(1, '#9cc8d6');
    g.fillStyle = gr; g.fillRect(5, 5, 54, 150);
    const r = seeded(99);
    for (let shelf = 0; shelf < 5; shelf++) {
      const y = 32 + shelf * 28;
      for (let x = 8; x < 56; x += 7) { // bottles and cans
        const col = PRODUCT_COLORS[Math.floor(r() * PRODUCT_COLORS.length)];
        const tall = r() < 0.6, h = tall ? 20 : 12;
        g.fillStyle = col; g.fillRect(x, y - h, 5, h);
        if (tall) { g.fillRect(x + 1, y - h - 4, 3, 4); g.fillStyle = '#222'; g.fillRect(x + 1, y - h - 5, 3, 1); }
        g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x, y - h + 2, 1, h - 3);
      }
      g.fillStyle = '#7c8894'; g.fillRect(5, y, 54, 2);
    }
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(10, 5, 6, 150);  // glass glare
    g.fillStyle = '#9aa2ae'; g.fillRect(52, 60, 3, 40);                 // handle
    g.strokeStyle = '#141218'; g.lineWidth = 2; g.strokeRect(1, 1, 62, 158);
  }));
})();

const trolleyArt = (() => {
  let c = null;
  return () => c || (c = canvasOf(68, 50, g => {
    const wire = '#aeb6c0', dark = '#5c6470';
    g.fillStyle = 'rgba(160,170,182,0.25)';                              // basket fill
    g.beginPath(); g.moveTo(8, 8); g.lineTo(64, 8); g.lineTo(58, 34); g.lineTo(14, 34); g.closePath(); g.fill();
    g.fillStyle = wire;
    for (let x = 10; x < 64; x += 5) g.fillRect(x, 8, 1, 26);           // wire grid
    for (let y = 12; y < 34; y += 5) g.fillRect(9, y, 54, 1);
    g.strokeStyle = dark; g.lineWidth = 2;
    g.beginPath(); g.moveTo(8, 8); g.lineTo(64, 8); g.lineTo(58, 34); g.lineTo(14, 34); g.closePath(); g.stroke();
    g.fillStyle = dark; g.fillRect(12, 38, 50, 3);                      // base frame
    g.fillRect(14, 34, 2, 6); g.fillRect(56, 34, 2, 6);
    g.fillStyle = '#d8432f'; g.fillRect(0, 2, 14, 4);                   // red handle
    g.fillStyle = dark; g.fillRect(6, 4, 2, 6);
    for (const wx of [16, 56]) {                                         // wheels
      g.fillStyle = '#222'; g.beginPath(); g.arc(wx, 45, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#777'; g.fillRect(wx - 1, 44, 2, 2);
    }
  }));
})();

// ---------------------------------------------------------------- drawing
const farShelves = (() => {
  let c = null;
  return () => c || (c = canvasOf(1200, 150, g => {
    const r = seeded(5);
    for (let x = 0; x < 1200; x += 170) {
      g.fillStyle = '#8e968c'; g.fillRect(x, 20, 140, 130);
      for (let row = 0; row < 4; row++) for (let px = x + 6; px < x + 134; px += 8) {
        g.fillStyle = ['#a07a6a', '#9c9a6a', '#6a849c', '#7a9c7a'][Math.floor(r() * 4)];
        g.fillRect(px, 30 + row * 30, 6, 18);
      }
      g.fillStyle = '#7a8278'; for (let row = 0; row < 4; row++) g.fillRect(x, 48 + row * 30, 140, 3);
    }
  }));
})();

function drawSupermarketBackground() {
  // back wall
  const wall = ctx.createLinearGradient(0, CEIL_Y, 0, GROUND_Y);
  wall.addColorStop(0, '#a7b4ab'); wall.addColorStop(1, '#cfd6c8');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
  // distant aisles (parallax)
  const img = farShelves(), off = -((cam.x * 0.45) % img.width);
  ctx.globalAlpha = 0.55;
  for (let x = off; x < W; x += img.width) ctx.drawImage(img, x, GROUND_Y - 175);
  ctx.globalAlpha = 1;
  // ceiling tiles
  ctx.fillStyle = '#5b6168'; ctx.fillRect(0, 0, W, CEIL_Y);
  ctx.fillStyle = '#6d747c';
  for (let x = -((cam.x) % 80); x < W; x += 80) ctx.fillRect(x + 2, 4, 76, CEIL_Y - 10);
  ctx.fillStyle = '#3e4349'; ctx.fillRect(0, CEIL_Y - 6, W, 6);
  // wall stripe + baseboard
  ctx.fillStyle = '#2f7fb8'; ctx.fillRect(0, GROUND_Y - 210, W, 10);
}

function drawSupermarketDecor() {
  const ox = -cam.x;
  // hanging aisle signs
  for (const [x, text] of level.signs) {
    const sx = x + ox; if (sx < -200 || sx > W + 200) continue;
    ctx.fillStyle = '#3e4349'; ctx.fillRect(sx + 20, CEIL_Y, 2, 34); ctx.fillRect(sx + 138, CEIL_Y, 2, 34);
    ctx.fillStyle = '#1f5f9c'; ctx.fillRect(sx, CEIL_Y + 34, 160, 28);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(text, sx + 80, CEIL_Y + 53);
    ctx.strokeStyle = '#0e2c48'; ctx.lineWidth = 2; ctx.strokeRect(sx, CEIL_Y + 34, 160, 28);
  }
  // drink fridges on the back wall
  const door = fridgeDoor();
  for (const [x, doors] of level.fridges) {
    const fx = x + ox; if (fx > W || fx + doors * 64 < 0) continue;
    ctx.fillStyle = '#2a2e36'; ctx.fillRect(fx - 4, GROUND_Y - 182, doors * 64 + 8, 182);
    ctx.fillStyle = '#d8432f'; ctx.fillRect(fx - 4, GROUND_Y - 196, doors * 64 + 8, 16);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('COLD DRINKS', fx + doors * 32, GROUND_Y - 184);
    for (let d = 0; d < doors; d++) ctx.drawImage(door, fx + d * 64, GROUND_Y - 170);
    ctx.fillStyle = 'rgba(200,250,255,0.08)'; ctx.fillRect(fx - 20, GROUND_Y - 180, doors * 64 + 40, 180);
  }
  // entrance doors at the start, EXIT handled by the shared exit door
  const dx = 20 + ox;
  if (dx > -140) {
    ctx.fillStyle = '#3a3f48'; ctx.fillRect(dx, GROUND_Y - 160, 120, 160);
    ctx.fillStyle = 'rgba(160,210,230,0.6)'; ctx.fillRect(dx + 6, GROUND_Y - 154, 52, 154); ctx.fillRect(dx + 62, GROUND_Y - 154, 52, 154);
    ctx.fillStyle = '#3fae4a'; ctx.fillRect(dx + 10, GROUND_Y - 180, 100, 18);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ENTRANCE', dx + 60, GROUND_Y - 167);
  }
}

function drawSupermarketFloor() {
  ctx.fillStyle = '#e6e6de'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#c4c4bc';
  const off = -((cam.x) % 64);
  for (let x = off; x < W; x += 64) {
    ctx.fillRect(x, GROUND_Y, 32, 24); ctx.fillRect(x + 32, GROUND_Y + 24, 32, 24); ctx.fillRect(x, GROUND_Y + 48, 32, 24);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, GROUND_Y, W, 3);
}

function drawSupermarketSolid(s, x) {
  if (!s._img) s._img = s.type === 'shelf' ? shelfArt(s) : s.type === 'freezer' ? freezerArt(s) : checkoutArt(s);
  ctx.drawImage(s._img, Math.round(x), s.y);
  if (s.type === 'checkout') { // lane light on a pole
    ctx.fillStyle = '#5c6470'; ctx.fillRect(x + s.w - 12, s.y - 70, 3, 70);
    const on = Math.floor(game.t / 40 + s.lane) % 2 === 0;
    ctx.fillStyle = on ? '#ffe14a' : '#8a7a2a'; ctx.fillRect(x + s.w - 22, s.y - 92, 24, 22);
    ctx.fillStyle = '#1a1820'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center'; ctx.fillText(String(s.lane), x + s.w - 10, s.y - 75);
    ctx.fillStyle = '#20242c'; ctx.fillRect(x + 8, s.y - 16, 22, 16);   // card terminal on the counter
    ctx.fillStyle = '#5ad0d8'; ctx.fillRect(x + 11, s.y - 13, 16, 7);
  }
}

function lightOn(p) {
  if (!p.flicker) return true;
  const t = game.t + p.x;
  return !((t % 170) < 6 || ((t % 170) > 12 && (t % 170) < 16) || (t % 523) < 20);
}
function drawLightCones() { // drawn behind characters
  for (const p of platforms) {
    const x = p.x - cam.x; if (x > W + 100 || x + p.w < -100 || !lightOn(p)) continue;
    const gr = ctx.createLinearGradient(0, p.y, 0, GROUND_Y);
    gr.addColorStop(0, 'rgba(255,255,230,0.22)'); gr.addColorStop(1, 'rgba(255,255,230,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(x + 6, p.y + 8); ctx.lineTo(x + p.w - 6, p.y + 8); ctx.lineTo(x + p.w + 50, GROUND_Y); ctx.lineTo(x - 50, GROUND_Y); ctx.closePath(); ctx.fill();
  }
}
function drawLight(p, x) {
  ctx.strokeStyle = '#3e4349'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 12, CEIL_Y); ctx.lineTo(x + 12, p.y); ctx.moveTo(x + p.w - 12, CEIL_Y); ctx.lineTo(x + p.w - 12, p.y); ctx.stroke();
  ctx.fillStyle = '#5b6168'; ctx.fillRect(x, p.y, p.w, 6);
  ctx.fillStyle = '#8a9098'; ctx.fillRect(x, p.y, p.w, 2);
  ctx.fillStyle = lightOn(p) ? '#fffef0' : '#8f948e'; ctx.fillRect(x + 4, p.y + 6, p.w - 8, 4);
  ctx.strokeStyle = '#1a1820'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, p.y + 0.5, p.w - 1, 9);
}

function drawCeilingHole(z) { // skeleton about to drop: ceiling tile shakes loose
  const k = z.t / z.warn, x = cx(z) - cam.x, jig = Math.sin(z.t * 1.3) * 2 * k;
  ctx.fillStyle = '#14161a'; ctx.fillRect(x - 22, CEIL_Y - 8, 44, 8);
  ctx.fillStyle = '#6d747c'; ctx.fillRect(x - 24 + jig, CEIL_Y - 8 + k * 6, 48, 6);
}

// ---------------------------------------------------------------- trolleys
let trolleys = [];
function makeTrolley(x) { return { x, y: GROUND_Y - 50, w: 68, h: 50, vx: 0, dir: 1, hits: 0, hitSet: new Set(), spin: 0 }; }

function punchTrolley(t, facing) {
  if (Math.abs(t.vx) > 3) return;
  t.vx = facing * 11; t.dir = facing; t.hitSet.clear();
  Sound.clang(panOf(cx(t)));
  burst(cx(t) - facing * 30, t.y + 10, 5, '#fff3b0', 3, 0, 3, 10);
}

function breakTrolley(t) {
  t.broken = true;
  cam.shake = Math.max(cam.shake, 5);
  burst(cx(t), t.y + 20, 16, '#aeb6c0', 6, 0.4, 4, 40);
  burst(cx(t), t.y + 10, 4, '#d8432f', 5, 0.4, 4, 40);
  burst(cx(t), t.y + 44, 4, '#222', 5, 0.4, 5, 40);
  Sound.crash(panOf(cx(t)));
}

function updateTrolleys() {
  for (const t of trolleys) {
    if (t.broken || t.vx === 0) continue;
    t.x += t.vx; t.spin += t.vx;
    t.vx *= 0.988;
    if (Math.abs(t.vx) < 0.4) { t.vx = 0; continue; }
    if (t.x < 0 || t.x + t.w > LEVEL_W || solids.some(s => overlap(s, t))) { breakTrolley(t); continue; }
    const other = trolleys.find(o => o !== t && !o.broken && overlap(o, t));
    if (other) { other.vx = t.vx * 0.6; other.dir = t.dir; breakTrolley(t); continue; }
    if (Math.abs(t.vx) < 2) continue; // too slow to hurt anyone
    for (const z of zombies) {
      if (!z.hittable || t.hitSet.has(z) || !overlap(t, z)) continue;
      t.hitSet.add(z);
      z.hp = 0;
      hurtZombie(z, Math.sign(t.vx), { x: cx(z) - 10, y: z.y + 30, w: 20, h: 20 });
      z.vx = t.vx * 0.9; z.vy = -7;
      if (++t.hits >= 3) { breakTrolley(t); break; }
    }
  }
  trolleys = trolleys.filter(t => !t.broken);
}

function drawTrolleys() {
  const img = trolleyArt();
  for (const t of trolleys) {
    const x = Math.round(t.x - cam.x); if (x > W || x + t.w < 0) continue;
    ctx.save(); ctx.translate(x + (t.dir < 0 ? t.w : 0), t.y); if (t.dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
    if (t.vx) { ctx.fillStyle = '#ddd'; for (const wx of [16, 56]) ctx.fillRect(wx + Math.cos(t.spin / 4) * 2 - 1, 45 + Math.sin(t.spin / 4) * 2 - 1, 2, 2); }
    if (t.hits) { ctx.fillStyle = '#ffe14a'; for (let i = 0; i < t.hits; i++) ctx.fillRect(22 + i * 8, 2, 5, 3); } // dents counter
    ctx.restore();
  }
}
