// Procedural pixel-art sprite generator.
// Characters are posed with a tiny skeleton (angles per limb), rasterised into
// layers, then auto-shaded and outlined. Works in Node (build script) and browsers.
//
// Angle convention: 0 = pointing straight down, +90 = pointing forward (facing right),
// 180 = straight up, -90 = pointing backward. Elbows bend +, knees bend -.
(function (root) {
'use strict';

const FW = 64, FH = 64;      // frame size in pixels
const AX = 30, AY = 62;      // anchor (feet, horizontal body centre) inside a frame
const FOOT = 59;             // y of the ankle when standing
const OUT = 0x181220;        // outline colour

const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
const rgb = h => parseInt(h.slice(1), 16);
function mul(c, k) {
  return (clamp(((c >> 16) & 255) * k) << 16) | (clamp(((c >> 8) & 255) * k) << 8) | clamp((c & 255) * k);
}
const dir = (a, L) => { const r = a * Math.PI / 180; return [Math.sin(r) * L, Math.cos(r) * L]; };
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

class Layer {
  constructor() { this.w = FW; this.h = FH; this.c = new Int32Array(FW * FH).fill(-1); }
  set(x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.c[y * this.w + x] = c;
  }
  get(x, y) { return (x < 0 || y < 0 || x >= this.w || y >= this.h) ? -1 : this.c[y * this.w + x]; }
  disc(cx, cy, r, c) {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) this.set(x, y, c);
      }
  }
  limb(a, b, ra, rb, c) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
    for (let i = 0; i <= n; i++) { const t = i / n; const p = lerp(a, b, t); this.disc(p[0], p[1], ra + (rb - ra) * t, c); }
  }
  poly(pts, c) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (let y = Math.floor(y0); y <= y1; y++)
      for (let x = Math.floor(x0); x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5; let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.set(x, y, c);
      }
  }
  // Light from top-left: dark rim bottom/right, highlight top/left, then a 1px outline.
  finish() {
    const src = this.c.slice(), w = this.w, h = this.h;
    const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[y * w + x] >= 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, c = src[i];
      if (c < 0) { if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) this.c[i] = OUT; continue; }
      if (!op(x + 1, y) || !op(x, y + 1)) this.c[i] = mul(c, 0.68);
      else if (!op(x + 2, y) || !op(x, y + 2)) this.c[i] = mul(c, 0.86);
      else if (!op(x - 1, y) || !op(x, y - 1)) this.c[i] = mul(c, 1.2);
    }
    return this;
  }
  over(top) { for (let i = 0; i < this.c.length; i++) if (top.c[i] >= 0) this.c[i] = top.c[i]; }
}

// ---------------------------------------------------------------- characters
const CHARS = {
  hero1: { // white tank, blue jeans, red wraps
    thigh: 11, shin: 11, torso: 17, upper: 9, fore: 9, armR: [3.8, 3.2], fistR: 3.7, legR: [4.4, 3.7],
    skin: '#e3a97a', hair: '#26212e', shirt: '#eceef2', pants: '#3a6cab', belt: '#4a2e22', shoe: '#2b2b31',
    wrap: '#c8372d', fist: null, kind: 'hero1',
    shape: [[-5, 0], [5, 0], [6.5, 6], [8.5, 12], [7, 17.5], [-6, 17.5], [-7.5, 12], [-6, 5]],
  },
  hero5: { // Carl: built like hero1, browner skin, olive pants
    thigh: 11, shin: 11, torso: 17, upper: 9, fore: 9, armR: [3.8, 3.2], fistR: 3.7, legR: [4.4, 3.7],
    skin: '#b97a50', hair: '#1c1814', shirt: '#eceef2', pants: '#5c6b34', belt: '#3a2a1a', shoe: '#3a2e26',
    wrap: '#2f7fd8', fist: null, kind: 'hero1',
    shape: [[-5, 0], [5, 0], [6.5, 6], [8.5, 12], [7, 17.5], [-6, 17.5], [-7.5, 12], [-6, 5]],
  },
  hero3: { // long brunette hair, teal top, blue leggings, white trainers
    thigh: 11, shin: 11, torso: 16, upper: 9, fore: 9, armR: [3.2, 2.8], fistR: 3.4, legR: [4.0, 3.4],
    skin: '#e6b08a', hair: '#5a321c', shirt: '#2a9c8c', pants: '#34488c', belt: '#1e2a52', shoe: '#f2f2f2',
    wrap: null, fist: '#e6b08a', kind: 'hero3', longHair: true, sleeve: true,
    shape: [[-5, 0], [5, 0], [6, 6], [7.5, 12], [6.5, 16.5], [-5.5, 16.5], [-6.5, 12], [-5.5, 5]],
  },
  hero4: { // long blonde hair, purple top, black leggings, pink trainers
    thigh: 11, shin: 11, torso: 16, upper: 9, fore: 9, armR: [3.2, 2.8], fistR: 3.4, legR: [4.0, 3.4],
    skin: '#f2c9a2', hair: '#f4d47c', shirt: '#8a4cd6', pants: '#26262e', belt: '#141418', shoe: '#ff6aa0',
    wrap: '#ff6aa0', fist: null, kind: 'hero4', longHair: true, sleeve: true,
    shape: [[-5, 0], [5, 0], [6, 6], [7.5, 12], [6.5, 16.5], [-5.5, 16.5], [-6.5, 12], [-5.5, 5]],
  },
  hero2: { // red sleeveless top, charcoal cargo pants, blonde ponytail, dark gloves
    thigh: 11, shin: 11, torso: 16, upper: 9, fore: 9, armR: [3.3, 2.9], fistR: 3.5, legR: [4.1, 3.5],
    skin: '#c4875c', hair: '#ecc85a', shirt: '#d8433a', pants: '#3b3d4a', belt: '#1e1e24', shoe: '#e6e6ea',
    wrap: null, fist: '#2a2a33', kind: 'hero2',
    shape: [[-5, 0], [5, 0], [6, 6], [7.5, 12], [6.5, 16.5], [-5.5, 16.5], [-6.5, 12], [-5.5, 5]],
  },
  zombie: { // green, torn purple shirt
    thigh: 10.5, shin: 10.5, torso: 16, upper: 9, fore: 9.5, armR: [3.1, 2.7], fistR: 2.8, legR: [3.9, 3.3],
    skin: '#8db37a', hair: '#2e3b2a', shirt: '#6a5f8a', pants: '#5b4a3a', belt: '#3a2c22', shoe: '#30282a',
    eye: '#ff3b2f', kind: 'zombie', seed: 7,
    shape: [[-5, 0], [5, 0], [6, 6], [7, 12], [6, 16.5], [-5.5, 16.5], [-6.5, 11], [-5.5, 5]],
  },
  zombie2: { // grey, rust shirt, navy pants
    thigh: 10.5, shin: 10.5, torso: 16, upper: 9, fore: 9.5, armR: [3.3, 2.8], fistR: 2.9, legR: [4.1, 3.4],
    skin: '#a9a58c', hair: '#5a3524', shirt: '#9c5634', pants: '#33475e', belt: '#23232b', shoe: '#3a2f2a',
    eye: '#ffd02f', kind: 'zombie', seed: 21,
    shape: [[-5.5, 0], [5.5, 0], [6.5, 6], [7.5, 12], [6.5, 16.5], [-6, 16.5], [-7, 11], [-6, 5]],
  },
  shark: { // grey shark on legs, white belly, huge teeth
    thigh: 10, shin: 10, torso: 18, upper: 7, fore: 7, armR: [3.4, 2.2], fistR: 1.4, legR: [4.4, 3.8],
    skin: '#7f93a6', hair: '#7f93a6', shirt: '#7f93a6', pants: '#7f93a6', belt: '#7f93a6', shoe: '#5e6f80',
    belly: '#eef2f4', eye: '#101418', kind: 'shark', seed: 4,
    shape: [[-6.5, 0], [6.5, 0], [8.5, 6], [9, 12], [7.5, 18], [-6, 18], [-8.5, 12], [-7.5, 5]],
  },
  shark2: { // darker blue-grey
    thigh: 10, shin: 10, torso: 18, upper: 7, fore: 7, armR: [3.6, 2.3], fistR: 1.5, legR: [4.6, 3.9],
    skin: '#5c7389', hair: '#5c7389', shirt: '#5c7389', pants: '#5c7389', belt: '#5c7389', shoe: '#43566a',
    belly: '#dfe8ee', eye: '#101418', kind: 'shark', seed: 8,
    shape: [[-7, 0], [7, 0], [9, 6], [9.5, 12], [8, 18], [-6.5, 18], [-9, 12], [-8, 5]],
  },
  sheep: { kind: 'sheep', wool: '#f3f0e6', face: '#2c2628', eye: '#ff2a2a', seed: 5 },
  sheep2: { kind: 'sheep', wool: '#e3d9c4', face: '#4a3a30', eye: '#ffd02f', seed: 9 },
  skeleton: { // clean white bones, cyan eye glow
    thigh: 10.5, shin: 10.5, torso: 16, upper: 9, fore: 9.5, armR: [1.7, 1.5], fistR: 1.9, legR: [2.0, 1.7],
    skin: '#ece6d2', hair: '#ece6d2', shirt: '#ece6d2', pants: '#ece6d2', belt: '#ece6d2', shoe: '#ece6d2',
    eye: '#5ff4ff', kind: 'skeleton', seed: 3, shape: [],
  },
  skeleton2: { // old yellowed bones, red eye glow
    thigh: 10.5, shin: 10.5, torso: 16, upper: 9, fore: 9.5, armR: [1.9, 1.6], fistR: 2.0, legR: [2.2, 1.8],
    skin: '#d6c89c', hair: '#d6c89c', shirt: '#d6c89c', pants: '#d6c89c', belt: '#d6c89c', shoe: '#d6c89c',
    eye: '#ff5a3a', kind: 'skeleton', seed: 11, shape: [],
  },
};

const DEFAULT_POSE = { torso: 0, head: 0, hipX: 0, bob: 0, air: null, hipAbs: null,
  fArm: [20, 30], bArm: [-10, 30], fLeg: [8, -6], bLeg: [-8, -4], open: 0 };

function drawFrame(S, pose) {
  const P = Object.assign({}, DEFAULT_POSE, pose);
  const C = k => (hex => hex ? mul(rgb(hex), k) : null);

  // --- legs relative to the hip, then decide where the hip sits
  const legFK = ([a, k]) => { const knee = dir(a, S.thigh); const foot = add(knee, dir(a + k, S.shin)); return { a, k, knee, foot }; };
  const fl = legFK(P.fLeg), bl = legFK(P.bLeg);
  let hipY;
  if (P.hipAbs != null) hipY = P.hipAbs;
  else if (P.air != null) hipY = FOOT - (S.thigh + S.shin) + P.air;
  else hipY = FOOT - Math.max(fl.foot[1], bl.foot[1]) + P.bob;
  const hip = [AX + P.hipX, hipY];

  const t = P.torso * Math.PI / 180;
  const up = [Math.sin(t), -Math.cos(t)], fw = [Math.cos(t), Math.sin(t)];
  const pt = (f, s) => [hip[0] + fw[0] * f + up[0] * s, hip[1] + fw[1] * f + up[1] * s];
  const ht = (P.torso + P.head) * Math.PI / 180;
  const hup = [Math.sin(ht), -Math.cos(ht)], hfw = [Math.cos(ht), Math.sin(ht)];
  const neck = pt(0.5, S.torso);
  const headC = [neck[0] + hfw[0] * 1.5 + hup[0] * 6.5, neck[1] + hfw[1] * 1.5 + hup[1] * 6.5];

  const drawLeg = (L, leg, joint, k) => {
    const knee = add(joint, leg.knee), foot = add(joint, leg.foot);
    if (S.kind === 'skeleton') {
      const bone = C(k)(S.skin);
      L.limb(joint, knee, S.legR[0], S.legR[0], bone); L.limb(knee, foot, S.legR[1], S.legR[1], bone);
      L.disc(knee[0], knee[1], 2.3, bone); L.disc(foot[0], foot[1], 1.9, bone);
      L.limb(foot, add(foot, dir(leg.a + leg.k + 90, 3.8)), 1.5, 1.1, bone);
      return;
    }
    L.limb(joint, knee, S.legR[0], (S.legR[0] + S.legR[1]) / 2, C(k)(S.pants));
    L.limb(knee, foot, S.legR[1] + 0.2, S.legR[1], C(k)(S.pants));
    const toe = add(foot, dir(leg.a + leg.k + 90, 4));
    L.limb(add(foot, [0, 0.5]), add(toe, [0, 0.5]), 2.7, 2.2, C(k)(S.shoe));
    if (S.kind === 'zombie') L.limb(lerp(knee, foot, 0.55), foot, 1.2, 1.2, C(k * 1.1)(S.skin)); // torn pant leg
  };
  const drawArm = (L, arm, sh, k) => {
    const [a, e] = arm;
    const elbow = add(sh, dir(a, S.upper)), hand = add(elbow, dir(a + e, S.fore));
    if (S.kind === 'skeleton') {
      const bone = C(k)(S.skin);
      L.disc(sh[0], sh[1], 2.2, bone);
      L.limb(sh, elbow, S.armR[0], S.armR[0], bone); L.limb(elbow, hand, S.armR[1], S.armR[1], bone);
      L.disc(elbow[0], elbow[1], 2, bone); L.disc(hand[0], hand[1], S.fistR, bone);
      for (const spread of [-30, 0, 30]) L.limb(hand, add(hand, dir(a + e + spread, 3.2)), 0.9, 0.6, bone); // fingers
      return;
    }
    L.limb(sh, elbow, S.armR[0], (S.armR[0] + S.armR[1]) / 2, C(k)(S.skin));
    L.limb(elbow, hand, S.armR[1], S.armR[1] - 0.2, C(k)(S.skin));
    if (S.kind === 'zombie') L.limb(sh, lerp(sh, elbow, 0.5), S.armR[0] + 0.4, S.armR[0] + 0.2, C(k)(S.shirt));
    if (S.kind === 'hero2' || S.sleeve) L.limb(sh, lerp(sh, elbow, 0.2), S.armR[0] + 0.5, S.armR[0] + 0.3, C(k)(S.shirt));
    if (S.wrap) L.limb(lerp(elbow, hand, 0.6), lerp(elbow, hand, 0.85), S.armR[1] + 0.3, S.armR[1] + 0.3, C(k)(S.wrap));
    const fist = add(hand, dir(a + e, 1.5));
    if (S.kind === 'shark') { L.limb(hand, add(hand, dir(a + e + 25, 4)), 2, 0.6, C(k)(S.skin)); return; } // flipper tip
    L.disc(fist[0], fist[1], S.fistR, C(k)(S.fist || S.skin));
    if (S.kind === 'zombie') { // claws
      const tip = add(fist, dir(a + e, 3.2));
      L.limb(fist, tip, 1.2, 0.6, C(k * 0.95)(S.skin));
      L.limb(fist, add(tip, dir(a + e + 40, 1.5)), 1, 0.5, C(k * 0.95)(S.skin));
    }
  };

  const frame = new Layer();
  const backArm = new Layer(); drawArm(backArm, P.bArm, pt(-2, S.torso - 3), 0.72); frame.over(backArm.finish());
  const backLeg = new Layer(); drawLeg(backLeg, bl, pt(-1.5, 0), 0.76); frame.over(backLeg.finish());

  // --- body: shirt, belt/pants block, head
  const body = new Layer();
  const k1 = C(1);
  if (S.kind === 'hero2') body.limb(add(headC, [-5, -2]), add(headC, [-11, 5]), 2.8, 1.6, k1(S.hair)); // ponytail
  if (S.longHair) { // long hair hanging down the back, behind the body
    const hp = (f, s) => [headC[0] + hfw[0] * f + hup[0] * s, headC[1] + hfw[1] * f + hup[1] * s];
    body.limb(hp(-2, 3), add(hp(-4, -3), [-1, 9]), 6, 4.2, k1(S.hair));
    body.limb(hp(-4, 1), add(hp(-5, -4), [-2, 12]), 4.6, 2.6, k1(S.hair));
    body.disc(...add(hp(-5, -4), [-1.5, 13]), 2.4, k1(S.hair));
  }
  if (S.kind === 'skeleton') { // spine, ribcage, pelvis
    const bone = k1(S.skin);
    body.limb(pt(-1, -1), neck, 1.5, 1.4, bone);
    body.disc(...pt(0, 0.5), 3.4, bone);
    body.disc(...pt(1.5, 0.5), 1.2, mul(rgb(S.skin), 0.45)); // hip socket shadow
    for (const [s0, w] of [[7, 4.5], [9.4, 5.3], [11.8, 5.6], [14.2, 5]]) body.limb(pt(-w * 0.75, s0 + 0.6), pt(w, s0), 1.05, 1.05, bone);
    body.limb(pt(4.5, 7), pt(5.2, 14.5), 0.9, 0.9, bone); // sternum
  } else body.poly(S.shape.map(([f, s]) => pt(f, s)), k1(S.shirt));
  if (S.kind === 'shark') {
    body.poly([pt(-12, 22), pt(-5, 13), pt(-3, 17)], k1(S.skin));            // dorsal fin
    body.poly([pt(-6, 3), pt(-15, 9), pt(-12, 1), pt(-15, -6)], k1(S.skin)); // tail fin
    body.poly([pt(2, 1), pt(7, 1), pt(8.5, 7), pt(8.5, 13), pt(6.5, 17), pt(3, 16)], k1(S.belly)); // white belly
  }
  if (S.kind === 'zombie') { // tears in the shirt show skin
    const r = rng(S.seed);
    for (let i = 0; i < 7; i++) { const p = pt(-5 + r() * 10, 4 + r() * 10); body.disc(p[0], p[1], 0.8 + r() * 0.9, k1(S.skin)); }
  }
  if (S.kind === 'shark') { /* no clothes; the head joins the body */ }
  else if (S.kind !== 'skeleton') {
    body.poly([pt(-6.5, -3), pt(6.5, -3), pt(6.8, 4), pt(-6.8, 4)], k1(S.pants));
    body.poly([pt(-6.8, 2.6), pt(6.8, 2.6), pt(6.8, 4.1), pt(-6.8, 4.1)], k1(S.belt));
    body.limb(neck, lerp(neck, headC, 0.6), 2.8, 2.8, k1(S.skin));
  } else body.limb(neck, lerp(neck, headC, 0.6), 1.4, 1.4, k1(S.skin));
  drawHead(body, S, headC, hfw, hup, P);
  frame.over(body.finish());

  const frontLeg = new Layer(); drawLeg(frontLeg, fl, pt(1.5, 0), 1); frame.over(frontLeg.finish());
  const frontArm = new Layer(); drawArm(frontArm, P.fArm, pt(2, S.torso - 3), 1); frame.over(frontArm.finish());
  return frame;
}

function drawHead(L, S, c, fw, up, P) {
  const at = (f, s) => [c[0] + fw[0] * f + up[0] * s, c[1] + fw[1] * f + up[1] * s];
  const skin = rgb(S.skin), hair = rgb(S.hair);
  const dot = (p, col) => L.set(p[0], p[1], col);
  if (S.kind === 'hero1') {
    L.disc(...at(-1, 1.2), 6.4, hair);
    L.disc(...at(-3, 6), 2.2, hair); L.disc(...at(0, 6.6), 2.2, hair); L.disc(...at(-5.5, 3.5), 2, hair);
    L.disc(...at(1.2, -1), 5.4, skin);
    L.disc(...at(2.6, -3.3), 3.9, skin);              // jaw
    L.disc(...at(-1, 2.6), 3, hair);                  // hairline
    dot(at(3.3, 0.3), 0x1a1418); dot(at(3.3, -0.7), 0x1a1418);
    dot(at(2.5, 1.6), hair); dot(at(3.5, 1.6), hair); // brow
    dot(at(-1, -0.8), mul(skin, 0.75));               // ear
  } else if (S.kind === 'hero2') {
    L.disc(...at(-0.8, 1), 6.2, hair);
    L.disc(...at(1.2, -1), 5.2, skin);
    L.disc(...at(2.4, -3), 3.6, skin);
    L.disc(...at(0.5, 3.2), 3.4, hair);               // fringe
    L.disc(...at(3, 3.4), 2, hair);
    for (let f = -6; f <= 1; f++) dot(at(f, 3.2), rgb('#d8433a')); // headband
    dot(at(3.2, 0.2), 0x1a1418); dot(at(3.2, -0.8), 0x1a1418);
  } else if (S.longHair) {
    L.disc(...at(-0.8, 1.2), 6.4, hair);
    L.disc(...at(1.2, -1), 5.2, skin);
    L.disc(...at(2.4, -3), 3.6, skin);
    L.disc(...at(1, 3.4), 3.6, hair);                 // fringe swept across
    L.disc(...at(3.4, 3), 2.2, hair);
    L.limb(at(-1, 0), at(0, -5), 2.6, 2, hair);       // lock of hair framing the face
    dot(at(3.2, 0.2), 0x1a1418); dot(at(3.2, -0.8), 0x1a1418);
    dot(at(3.6, -3.4), 0xc8505a);                     // smile
  } else if (S.kind === 'shark') {
    const belly = rgb(S.belly), gum = 0x8a1a28, tooth = 0xffffff;
    const open = 1.2 + P.open * 1.6;                                       // jaw gap
    L.disc(...at(-1, 1), 6.4, skin);                                       // head
    L.limb(at(1, 1.5), at(9, 1), 5, 3, skin);                              // long snout
    L.limb(at(0, -3 - open), at(8, -2.5 - open), 3.4, 2.4, belly);         // lower jaw
    L.limb(at(1, -1 - open / 2), at(8.5, -1.4 - open / 2), open / 2 + 0.6, open / 2, gum); // mouth
    for (let f = 1.5; f <= 8.5; f += 1.4) { dot(at(f, -0.6), tooth); dot(at(f + 0.4, -1.4), tooth); }                 // top teeth
    for (let f = 2; f <= 8; f += 1.4) { dot(at(f, -1.6 - open), tooth); dot(at(f + 0.4, -0.8 - open), tooth); }     // bottom teeth
    dot(at(3, 3.4), rgb(S.eye)); dot(at(3.6, 3.8), 0xffffff);             // beady eye
    for (let g = 0; g < 3; g++) dot(at(-3 - g * 1.2, 0), mul(skin, 0.6)), dot(at(-3 - g * 1.2, -1), mul(skin, 0.6)); // gills
  } else if (S.kind === 'skeleton') {
    L.disc(...at(-0.3, 0.6), 6.1, skin);                     // cranium
    L.disc(...at(2.6, -2.6), 3.3, skin);                     // cheekbone / upper jaw
    const jaw = at(2.4, -5.3 - P.open * 0.6);
    L.limb(at(-1, -3.6), jaw, 1.6, 1.8, skin);              // lower jaw
    L.disc(...at(2.8, 0.3), 1.9, 0x1a1418);                  // eye socket
    dot(at(3.1, 0.3), rgb(S.eye)); dot(at(2.6, 0.3), mul(rgb(S.eye), 0.6));
    dot(at(5.2, -1.6), 0x1a1418);                            // nose hole
    for (let f = 1.5; f <= 4.5; f += 1.5) dot(at(f, -4.2), 0x6a6458); // teeth gaps
  } else { // zombie
    L.disc(...at(0, 0), 5.9, skin);
    L.disc(...at(2.2, -3.4), 3.6, skin);
    const r = rng(S.seed + 3);
    for (let i = 0; i < 6; i++) dot(at(-4 + r() * 6, 4 + r() * 2), hair); // patchy hair
    L.disc(...at(2.6, 0.2), 1.4, mul(skin, 0.55));    // sunken socket
    dot(at(3.1, 0.2), rgb(S.eye));
    const jaw = -3.6 - P.open;                         // open mouth
    dot(at(4.2, -2.6), 0x2a0e12); dot(at(4.2, jaw), 0x2a0e12); dot(at(3.6, jaw + 0.5), 0x2a0e12);
    dot(at(4.6, -2.6), 0xe8e0c8);                      // tooth
  }
}

// ---------------------------------------------------------------- animations
const range = n => Array.from({ length: n }, (_, i) => i);
const TAU = Math.PI * 2;

function heroAnims() {
  const guardLegs = { fLeg: [16, -10], bLeg: [-17, -4] };
  return [
    { name: 'idle', fps: 6, loop: true, frames: range(4).map(i => {
      const b = [0, 1, 1, 0][i];
      return { ...guardLegs, torso: 7, bob: b, fArm: [38 + b * 3, 108], bArm: [24, 118 - b * 4], head: b ? 2 : 0 };
    }) },
    { name: 'run', fps: 12, loop: true, frames: range(6).map(i => {
      const p = i / 6 * TAU, s = Math.sin(p);
      const knee = ph => -(12 + 52 * Math.max(0, Math.cos(ph + 0.9)));
      return { torso: 12, fLeg: [38 * s, knee(p)], bLeg: [-38 * s, knee(p + Math.PI)],
        fArm: [15 - 40 * s, 85], bArm: [15 + 40 * s, 85] };
    }) },
    { name: 'jump', fps: 8, loop: false, frames: [
      { air: -3, torso: 6, fLeg: [50, -85], bLeg: [-4, -55], fArm: [135, 35], bArm: [95, 45] },
      { air: -3, torso: 4, fLeg: [55, -95], bLeg: [0, -65], fArm: [145, 25], bArm: [105, 40] },
    ] },
    { name: 'fall', fps: 8, loop: true, frames: [
      { air: -1, torso: 0, fLeg: [22, -30], bLeg: [-14, -22], fArm: [110, 25], bArm: [130, 10] },
      { air: -1, torso: 0, fLeg: [24, -34], bLeg: [-12, -18], fArm: [115, 20], bArm: [125, 15] },
    ] },
    { name: 'punch', fps: 18, loop: false, frames: [
      { torso: 2, fLeg: [18, -8], bLeg: [-18, -4], fArm: [30, 125], bArm: [24, 118] },
      { torso: 16, fLeg: [26, -10], bLeg: [-24, -2], fArm: [87, 2], bArm: [18, 125], head: -4 },
      { torso: 11, fLeg: [22, -10], bLeg: [-22, -3], fArm: [68, 45], bArm: [22, 120] },
    ] },
    { name: 'punch2', fps: 18, loop: false, frames: [
      { torso: 0, fLeg: [18, -8], bLeg: [-18, -4], fArm: [40, 110], bArm: [10, 130] },
      { torso: 22, hipX: 3, fLeg: [28, -14], bLeg: [-30, -2], fArm: [0, 150], bArm: [92, -4], head: -4 },
      { torso: 12, fLeg: [22, -10], bLeg: [-22, -3], fArm: [36, 110], bArm: [60, 50] },
    ] },
    { name: 'hurt', fps: 10, loop: false, frames: [
      { torso: -18, head: -14, fLeg: [8, -12], bLeg: [-22, -6], fArm: [40, 100], bArm: [-35, 60] },
      { torso: -24, head: -18, fLeg: [12, -16], bLeg: [-24, -8], fArm: [30, 110], bArm: [-50, 60] },
    ] },
    { name: 'ko', fps: 8, loop: false, frames: [
      { torso: -32, head: -15, fLeg: [30, -60], bLeg: [8, -50], fArm: [150, 30], bArm: [170, 20] },
      { hipAbs: 50, torso: -60, head: -10, fLeg: [60, -30], bLeg: [50, -40], fArm: [180, 20], bArm: [-160, 20] },
      { hipAbs: 56, hipX: 2, torso: -84, head: -4, fLeg: [80, -12], bLeg: [76, -18], fArm: [-120, 10], bArm: [-140, 10] },
      { hipAbs: 57, hipX: 2, torso: -90, head: 0, fLeg: [88, -4], bLeg: [84, -8], fArm: [-95, 5], bArm: [-100, 5] },
    ] },
    // On the quad bike: hip on the seat, feet on the pegs, hands on the handlebars.
    { name: 'ride', fps: 6, loop: true, frames: [0, 1].map(b => (
      { hipAbs: 44 + b, torso: 16, head: 2, fLeg: [82, -84], bLeg: [76, -80], fArm: [58, 44 - b * 4], bArm: [52, 50 - b * 4] })) },
    { name: 'ridePunch', fps: 18, loop: false, frames: [
      { hipAbs: 44, torso: 8, fLeg: [82, -84], bLeg: [76, -80], fArm: [30, 125], bArm: [52, 50] },
      { hipAbs: 44, torso: 22, head: -4, fLeg: [82, -84], bLeg: [76, -80], fArm: [88, 0], bArm: [52, 50] },
      { hipAbs: 44, torso: 16, fLeg: [82, -84], bLeg: [76, -80], fArm: [66, 40], bArm: [52, 50] },
    ] },
    { name: 'rideHurt', fps: 10, loop: false, frames: [
      { hipAbs: 44, torso: -12, head: -14, fLeg: [82, -84], bLeg: [76, -80], fArm: [140, 40], bArm: [-30, 60] },
    ] },
  ];
}

function zombieAnims() {
  return [
    { name: 'idle', fps: 5, loop: true, frames: range(4).map(i => {
      const s = Math.sin(i / 4 * TAU) * 6;
      return { torso: 26, head: 16, fLeg: [12, -14], bLeg: [-12, -8], fArm: [52 + s, 18], bArm: [44 - s, 22], open: i % 2 };
    }) },
    { name: 'run', fps: 14, loop: true, frames: range(6).map(i => {
      const p = i / 6 * TAU, s = Math.sin(p);
      const knee = ph => -(16 + 58 * Math.max(0, Math.cos(ph + 0.9)));
      return { torso: 34, head: 6, fLeg: [44 * s, knee(p)], bLeg: [-44 * s, knee(p + Math.PI)],
        fArm: [86 + 14 * s, 6], bArm: [80 - 14 * s, 12], open: 1 + (i % 2) };
    }) },
    { name: 'jump', fps: 8, loop: false, frames: [
      { air: -4, torso: 28, fLeg: [55, -90], bLeg: [-10, -60], fArm: [135, 10], bArm: [120, 20], open: 2 },
      { air: -4, torso: 30, fLeg: [60, -100], bLeg: [-5, -70], fArm: [125, 5], bArm: [112, 15], open: 2 },
    ] },
    { name: 'fall', fps: 8, loop: true, frames: [
      { air: -1, torso: 22, fLeg: [26, -36], bLeg: [-16, -26], fArm: [105, 10], bArm: [95, 20], open: 1 },
    ] },
    { name: 'attack', fps: 14, loop: false, frames: [
      { torso: 16, head: 4, fLeg: [16, -10], bLeg: [-18, -6], fArm: [160, -10], bArm: [150, 0], open: 2 },
      { torso: 34, head: 8, fLeg: [26, -14], bLeg: [-24, -4], fArm: [112, 0], bArm: [100, 6], open: 3 },
      { torso: 44, head: 10, fLeg: [28, -16], bLeg: [-26, -4], fArm: [58, 10], bArm: [48, 14], open: 2 },
      { torso: 32, head: 10, fLeg: [20, -12], bLeg: [-20, -6], fArm: [70, 16], bArm: [62, 18], open: 1 },
    ] },
    { name: 'hurt', fps: 10, loop: false, frames: [
      { torso: 4, head: -20, fLeg: [8, -14], bLeg: [-20, -8], fArm: [-10, 30], bArm: [-30, 30], open: 3 },
      { torso: -4, head: -24, fLeg: [12, -18], bLeg: [-22, -10], fArm: [-20, 40], bArm: [-40, 35], open: 2 },
    ] },
    { name: 'die', fps: 9, loop: false, frames: [
      { torso: 12, head: -10, fLeg: [22, -50], bLeg: [0, -60], fArm: [-10, 30], bArm: [-25, 30], open: 3 },
      { hipAbs: 50, torso: 48, head: 10, fLeg: [-10, -70], bLeg: [-20, -60], fArm: [60, 20], bArm: [40, 20], open: 2 },
      { hipAbs: 55, hipX: -1, torso: 78, head: 6, fLeg: [-50, -40], bLeg: [-60, -30], fArm: [100, 10], bArm: [90, 10], open: 2 },
      { hipAbs: 57, hipX: -3, torso: 90, head: 0, fLeg: [-84, -6], bLeg: [-80, -10], fArm: [95, 0], bArm: [88, 4], open: 1 },
      { hipAbs: 57, hipX: -3, torso: 91, head: 2, fLeg: [-88, -2], bLeg: [-84, -6], fArm: [92, 0], bArm: [86, 2], open: 0 },
    ] },
    { name: 'rise', fps: 10, loop: true, frames: range(4).map(i => { // clawing up out of the ground
      const s = Math.sin(i / 4 * TAU) * 14;
      return { torso: 12, head: -12, fLeg: [10, -10], bLeg: [-10, -8], fArm: [168 + s, -18], bArm: [150 - s, -10], open: 2 + (i % 2) };
    }) },
    { name: 'burst', fps: 12, loop: true, frames: range(4).map(i => { // tearing out of a wall
      const p = i / 4 * TAU, s = Math.sin(p);
      return { torso: 40, head: 4, fLeg: [30 * s, -30], bLeg: [-30 * s, -30], fArm: [100 + 18 * s, -4], bArm: [92 - 18 * s, 4], open: 3 };
    }) },
  ];
}

// ---------------------------------------------------------------- sheep (four legs, own drawer)
// pose: { bob, tilt (deg, + = nose up), legs: [frontNear, frontFar, backNear, backFar] (deg, + = forward),
//         head (deg), mouth (0..1), upside (bool: lying on its back, legs in the air), air }
function drawSheep(S, P) {
  const tilt = (P.tilt || 0) * Math.PI / 180;
  const c0 = [30, 41 + (P.bob || 0) + (P.air || 0)];
  const rot = ([x, y]) => { const dx = x, dy = y; return [c0[0] + dx * Math.cos(tilt) + dy * Math.sin(tilt), c0[1] - dx * Math.sin(tilt) + dy * Math.cos(tilt)]; };
  const wool = rgb(S.wool), face = rgb(S.face);
  const legs = P.legs || [0, 0, 0, 0];
  const legLen = 10;
  const drawLeg = (L, hipLocal, ang, k) => {
    const hip = rot(hipLocal), foot = add(hip, dir(ang - (P.tilt || 0), legLen));
    L.limb(hip, foot, 1.8, 1.5, mul(face, k));
    L.disc(foot[0], foot[1], 1.8, mul(0x1a1418, 1));
  };
  const frame = new Layer();
  const far = new Layer();
  drawLeg(far, [9, 6], legs[1], 0.7); drawLeg(far, [-10, 6], legs[3], 0.7);
  frame.over(far.finish());

  const body = new Layer();
  const r = rng(S.seed);
  body.disc(...rot([-15, -2]), 3.4, wool); // tail
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 7) { // woolly outline
    const p = rot([Math.cos(a) * 13, Math.sin(a) * 7.5]);
    body.disc(p[0], p[1], 4.2 + r() * 1.2, wool);
  }
  body.poly([rot([-14, -6]), rot([14, -6]), rot([14, 6]), rot([-14, 6])], wool);
  for (let i = 0; i < 8; i++) { const p = rot([-11 + r() * 22, -5 + r() * 10]); body.set(p[0], p[1], mul(wool, 0.85)); } // curls

  // head
  const ha = (P.head || 0) * Math.PI / 180;
  const neck = rot([12, -3]);
  const hc = add(neck, [Math.cos(-ha) * 6, Math.sin(-ha) * 6 - 1]);
  const fwd = [Math.cos(-ha), Math.sin(-ha)], dn = [-fwd[1], fwd[0]];
  const at = (f, d) => [hc[0] + fwd[0] * f + dn[0] * d, hc[1] + fwd[1] * f + dn[1] * d];
  body.limb(at(-2, 0), at(4, 1.2), 4.2, 3.2, face);                    // long face
  body.disc(...at(-2, -3.4), 3.6, wool);                                // wool tuft on top
  body.limb(at(-3.5, -0.5), at(-6.5, 2.5), 1.6, 1.2, face);             // ear
  body.disc(...at(0.5, -1.2), 2.3, 0xffffff);                          // crazy eye
  body.set(...at(1.3, -1.6), rgb(S.eye));
  body.disc(...at(-1.6, -0.6), 1.5, 0xffffff);                         // other eye, looking elsewhere
  body.set(...at(-2.0, -0.2), rgb(S.eye));
  const m = P.mouth || 0;
  if (m > 0.1) { // open, hungry mouth with teeth
    body.limb(at(4.6, 1.6), at(4.6, 1.6 + m * 3.4), 1.2, 1.4, 0x9a1a24);
    body.set(...at(5.2, 1.4), 0xffffff); body.set(...at(5.2, 2.2 + m * 2.6), 0xffffff);
  } else body.set(...at(5, 1.6), 0x140c0e);
  frame.over(body.finish());

  const near = new Layer();
  drawLeg(near, [10, 6.5], legs[0], 1); drawLeg(near, [-9, 6.5], legs[2], 1);
  frame.over(near.finish());

  if (!P.upside) return frame;
  const flipped = new Layer(); // on its back: flip vertically, rest on the ground
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const ny = 89 - y; const c = frame.get(x, y);
    if (c >= 0 && ny >= 0 && ny < FH) flipped.set(x, ny, c);
  }
  return flipped;
}

function sheepAnims() {
  const g = (i, n, amp, ph = 0) => Math.sin(i / n * TAU + ph) * amp;
  return [
    { name: 'idle', fps: 6, loop: true, frames: range(4).map(i => ({ bob: i % 2, head: -10 + g(i, 4, 8), mouth: i % 2 ? 0.4 : 0, legs: [4, -4, 4, -4] })) },
    { name: 'run', fps: 14, loop: true, frames: range(6).map(i => ({ // gallop
      bob: -Math.abs(g(i, 6, 3)), tilt: g(i, 6, 6), head: -6 + g(i, 6, 6), mouth: 0.6 + g(i, 6, 0.4),
      legs: [g(i, 6, 40), g(i, 6, 40, 0.6), g(i, 6, 40, Math.PI), g(i, 6, 40, Math.PI + 0.6)] })) },
    { name: 'jump', fps: 8, loop: false, frames: [
      { air: -3, tilt: 14, head: 10, mouth: 1, legs: [60, 50, -50, -40] },
      { air: -3, tilt: 8, head: 6, mouth: 1, legs: [50, 45, -45, -35] },
    ] },
    { name: 'fall', fps: 8, loop: true, frames: [{ air: -1, tilt: -8, head: -6, mouth: 0.8, legs: [20, 10, -10, -20] }] },
    { name: 'attack', fps: 14, loop: false, frames: [ // chomp chomp
      { tilt: -6, head: -20, mouth: 1, legs: [20, 15, -10, -15] },
      { tilt: -14, head: -34, mouth: 0, legs: [30, 25, -20, -25] },
      { tilt: -14, head: -30, mouth: 1, legs: [30, 25, -20, -25] },
      { tilt: -8, head: -22, mouth: 0, legs: [20, 15, -10, -15] },
    ] },
    { name: 'hurt', fps: 10, loop: false, frames: [
      { tilt: 18, head: 30, mouth: 1, legs: [-20, -30, 30, 20] },
      { tilt: 22, head: 36, mouth: 0.6, legs: [-25, -35, 35, 25] },
    ] },
    { name: 'die', fps: 8, loop: false, frames: [
      { tilt: 25, head: 30, mouth: 1, legs: [-30, -40, 40, 30] },
      { tilt: 45, head: 20, mouth: 1, legs: [-50, -40, 50, 40], air: -4 },
      { upside: true, head: 0, mouth: 1, legs: [10, -10, 10, -10] },
      { upside: true, head: 0, mouth: 0.3, legs: [20, -20, -20, 20] },
    ] },
    { name: 'rise', fps: 10, loop: true, frames: range(4).map(i => ({ tilt: 20, head: 20, mouth: i % 2, legs: [70 + g(i, 4, 20), 60, -20, -20] })) },
  ];
}

function buildSheet(charKey) {
  const S = CHARS[charKey];
  const anims = S.kind === 'sheep' ? sheepAnims() : ['zombie', 'skeleton', 'shark'].includes(S.kind) ? zombieAnims() : heroAnims();
  const cols = Math.max(...anims.map(a => a.frames.length));
  const w = cols * FW, h = anims.length * FH;
  const rgba = new Uint8Array(w * h * 4);
  const meta = { frameW: FW, frameH: FH, anchorX: AX, anchorY: AY, anims: {} };
  anims.forEach((anim, row) => {
    meta.anims[anim.name] = { row, frames: anim.frames.length, fps: anim.fps, loop: anim.loop };
    anim.frames.forEach((pose, col) => {
      const L = S.kind === 'sheep' ? drawSheep(S, pose) : drawFrame(S, pose);
      for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
        const c = L.c[y * FW + x]; if (c < 0) continue;
        const o = ((row * FH + y) * w + col * FW + x) * 4;
        rgba[o] = (c >> 16) & 255; rgba[o + 1] = (c >> 8) & 255; rgba[o + 2] = c & 255; rgba[o + 3] = 255;
      }
    });
  });
  return { width: w, height: h, rgba, meta };
}

const api = { buildSheet, CHARACTERS: Object.keys(CHARS) };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.SpriteArt = api;
})(typeof self !== 'undefined' ? self : this);
