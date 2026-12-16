// Zero IQ Club shared helpers + characters for the stick-figure engine (loaded after lib/chars/env, before shots.js)
const amp = t => { const i = Math.floor(t * (typeof AMP_RATE !== 'undefined' ? AMP_RATE : 60)); return i >= 0 && i < AMP.length ? AMP[i] : 0; };
const talking = (t, spans) => (spans || []).some(([a, b]) => t >= a && t < b);
const mouthOpen = (t, spans) => talking(t, spans) ? clamp(amp(t) * 1.2) : 0;
const say = (t, who, base) => talking(t, TALK[who]) ? { mouth: 'talk', open: mouthOpen(t, TALK[who]) } : { mouth: base };
const handheld = (t, a = 4) => shake(t * .35, a, 1, 2);
const hitShake = (lt, h, a = 18) => { const p = lt - h; if (p < 0 || p > .35) return [0, 0]; const k = 1 - p / .35; return shake(lt * 6, a * k, 3, 7); };
const camAt = (t, lt, z = 1, x = 540, y = 960) => { const hh = handheld(t, 3); return { x: x + hh[0], y: y + hh[1], z: z + lt * .025, r: 0 }; };
const walkLegs = (t, sp = 9, a = .5) => ({ L: [Math.sin(t * sp) * a + .05, -Math.max(0, Math.sin(t * sp + 1)) * .7], R: [-Math.sin(t * sp) * a + .05, -Math.max(0, -Math.sin(t * sp + 1)) * .7] });
const blinkAt = (t, s = 0) => { const p = 2.7 + (s * .41) % 1.1, ph = (t + s * 1.7) % p; return ph < .13 ? Math.sin(ph / .13 * Math.PI) : 0; };
const breathe = (t, s = 0) => Math.sin(t * 2.4 + s) * .008;
// a person: stick figure with breathing, blinking and hands on
function mitt(ctx, k, h, x3, side) { ctx.save(); ctx.translate(h[0], h[1]); circle(ctx, 0, 0, .042); fillStroke(ctx, '#fff', .012); for (let i = 0; i < 3; i++) { circle(ctx, side * (.02 + i * .012), -.03 - (i === 1 ? .008 : 0), .014); fillStroke(ctx, '#fff', .008); } ctx.restore(); }
function person(ctx, cols, o) { drawStick(ctx, Object.assign({ cols, hat: 'none', belt: false, prop: mitt, squash: (o.sq || 1) * (1 + breathe(o.t || 0, o.seed || 1)) }, o, { face: Object.assign({ blink: blinkAt(o.t || 0, o.seed || 1) }, o.face || {}) })); }
const headOf = (o) => [o.x, o.y - .765 * o.s * (o.sq || 1), .19 * o.s];
// labels and effects
function bigLabel(ctx, str, x, y, size, col = '#fff', k = 1) { if (k <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(x, y); const s = backOut(clamp(k)); ctx.scale(s, s); text(ctx, str, 0, 0, size, col, INK, size * .16); text(ctx, str, 0, 0, size, col, INK, 0); ctx.restore(); }
function stamp(ctx, str, x, y, size, col, k, rot = -.15) { if (k <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(x, y); ctx.rotate(rot); const s = 1 + (1 - backOut(clamp(k))) * 1.5; ctx.scale(s, s); ctx.globalAlpha = clamp(k * 2); ctx.font = `700 ${size}px Poppins`; const w = ctx.measureText(str).width + size * .6; rrect(ctx, -w / 2, -size * .75, w, size * 1.5, size * .2); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill(); ctx.lineWidth = size * .1; ctx.strokeStyle = col; ctx.stroke(); text(ctx, str, 0, size * .05, size, col, INK, 0); ctx.restore(); }
function flashScreen(ctx, a, col = '#fff') { if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp(a); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function star5(ctx, x, y, r, rot = 0, fill = '#ffe14d') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); fillStroke(ctx, fill, r * .12); }
function heart(ctx, x, y, r, col = '#ff4d6d') { ctx.beginPath(); ctx.moveTo(x, y + r * .9); ctx.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .7, y - r * 1.3, x, y - r * .45); ctx.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .1, x, y + r * .9); fillStroke(ctx, col, r * .14); }
function confetti(ctx, t, n = 40, seed = 9) { const R = rng(seed); const cols = ['#ff5a5a', '#ffd23a', '#2fdc6a', '#33a8ff', '#ff6fd8']; for (let i = 0; i < n; i++) { const x = R() * 1080, sp = 200 + R() * 300, y = ((t * sp + R() * 2000) % 2100) - 100; ctx.save(); ctx.translate(x + Math.sin(t * 3 + i) * 30, y); ctx.rotate(t * 4 + i); ctx.fillStyle = cols[i % 5]; ctx.fillRect(-10, -5, 20, 10); ctx.restore(); } }
function momHair(ctx, hx, hy, r) { ctx.beginPath(); ctx.arc(hx, hy - r * .05, r * 1.05, Math.PI + .1, -.1); ctx.closePath(); fillStroke(ctx, '#7a4a2a', r * .06); circle(ctx, hx, hy - r * 1.15, r * .32); fillStroke(ctx, '#7a4a2a', r * .06); }
function capHat(ctx, hx, hy, r, col = '#e0392f') { ctx.beginPath(); ctx.arc(hx, hy - r * .1, r * 1.02, Math.PI + .1, -.1); ctx.closePath(); fillStroke(ctx, col, r * .06); rrect(ctx, hx, hy - r * .35, r * 1.2, r * .22, r * .1); fillStroke(ctx, col, r * .06); }
function drawGlasses(ctx, hx, hy, r) { for (const s of [-1, 1]) { circle(ctx, hx + s * r * .38, hy - r * .02, r * .26); ctx.lineWidth = r * .07; ctx.strokeStyle = INK; ctx.stroke(); } line(ctx, hx - r * .12, hy - r * .02, hx + r * .12, hy - r * .02, r * .06); }
// rooms
function room(ctx, cam, o = {}) { applyCam(ctx, cam, 1); const fy = o.fy || 1250; const g = ctx.createLinearGradient(0, -600, 0, fy); g.addColorStop(0, o.wall || '#ffd36b'); g.addColorStop(1, o.wall2 || o.wall || '#ffb347'); ctx.fillStyle = g; ctx.fillRect(-1500, -1500, 4080, fy + 1500); ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let x = -1500; x < 2600; x += 150) ctx.fillRect(x, -1500, 64, fy + 1500); const f = ctx.createLinearGradient(0, fy, 0, fy + 900); f.addColorStop(0, o.floor || '#c98a52'); f.addColorStop(1, o.floor2 || '#8a5a34'); ctx.fillStyle = f; ctx.fillRect(-1500, fy, 4080, 1500); line(ctx, -1500, fy, 2600, fy, 6); if (o.window) { const [x, y, s] = o.window; ctx.save(); ctx.translate(x, y); ctx.scale(s || 1, s || 1); rrect(ctx, -140, -150, 280, 300, 10); fillStroke(ctx, '#fff7e6', 9); rrect(ctx, -118, -128, 236, 256, 4); ctx.fillStyle = o.night ? '#1d2550' : '#9fdcff'; ctx.fill(); line(ctx, 0, -128, 0, 128, 7, '#fff7e6'); line(ctx, -118, 0, 118, 0, 7, '#fff7e6'); ctx.restore(); } }
function outdoors(ctx, cam, o = {}) { applyCam(ctx, cam, .2); const g = ctx.createLinearGradient(0, -600, 0, 1100); g.addColorStop(0, o.sky1 || '#4fb4f0'); g.addColorStop(1, o.sky2 || '#d9f2ff'); ctx.fillStyle = g; ctx.fillRect(-1500, -1500, 4080, 3000); if (!o.noClouds) { drawCloud(ctx, 200, 300, 100, 1); drawCloud(ctx, 850, 200, 80, 2); } applyCam(ctx, cam, 1); ctx.fillStyle = o.ground || '#5fb04a'; ctx.fillRect(-1500, o.gy || 1150, 4080, 1500); line(ctx, -1500, o.gy || 1150, 2600, o.gy || 1150, 6); }
// ---------- characters.md ----------
// Wi-Fi Wendy: a router with spider legs and antenna hair; o.bars (0-5), o.off, o.ledCol
function wendy(ctx, o) {
  const t = o.t, s = o.s, fl = o.flip || 1, sq = (o.sq || 1) * (1 + breathe(t, 2));
  ctx.save(); ctx.translate(o.x, o.y); if (o.shadow !== false) { ellipse(ctx, 0, 0, s * .4, s * .05); ctx.fillStyle = 'rgba(40,20,10,.22)'; ctx.fill(); }
  ctx.rotate(o.rot || 0); ctx.scale(s * fl, s * sq);
  for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { const x0 = sd * (.12 + i * .07), k = Math.sin(t * 9 + i + sd) * .03 * (o.walk || 0); ctx.beginPath(); ctx.moveTo(x0, -.32); ctx.quadraticCurveTo(sd * (.3 + i * .09), -.5 + k, sd * (.26 + i * .1), 0); ctx.lineWidth = .026; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); }
  for (const sd of [-1, 1]) { const tip = [sd * (.42 + Math.sin(t * 2 + sd) * .03), -1.12]; ctx.beginPath(); ctx.moveTo(sd * .22, -.6); ctx.quadraticCurveTo(sd * .32, -.95, tip[0], tip[1]); ctx.lineWidth = .04; ctx.strokeStyle = INK; ctx.stroke(); circle(ctx, tip[0], tip[1], .045); ctx.fillStyle = o.off ? '#5a4a60' : '#ff6fae'; ctx.fill(); }
  rrect(ctx, -.44, -.64, .88, .34, .09); fillStroke(ctx, '#3a3445', .02);
  ctx.save(); rrect(ctx, -.44, -.64, .88, .34, .09); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(-.44, -.64, .88, .08); ctx.restore();
  const bars = o.off ? 0 : (o.bars != null ? o.bars : 5);
  for (let i = 0; i < 5; i++) { circle(ctx, -.28 + i * .14, -.36, .024); ctx.fillStyle = i < bars ? (o.ledCol || (bars <= 1 ? '#ff4d4d' : '#2fdc6a')) : '#4a4450'; ctx.fill(); }
  // face on a light screen panel so it reads at any size
  rrect(ctx, -.2, -.62, .4, .2, .05); ctx.fillStyle = o.off ? '#2a2630' : '#e9f6ff'; ctx.fill();
  if (!o.off) { ctx.save(); ctx.translate(0, -.53); ctx.scale(.62, .62); drawFace(ctx, 0, 0, .2, Object.assign({ eyes: 'smug', mouth: 'smirk', blink: blinkAt(t, 2) }, o.face || {}), { t }); ctx.restore(); }
  ctx.restore();
}
function grandpaHair(ctx, hx, hy, r) { for (const sd of [-1, 1]) { ellipse(ctx, hx + sd * r * .95, hy - r * .1, r * .22, r * .35); fillStroke(ctx, '#e8eef2', r * .05); } }
// Grandma Gigabyte: a floppy disk grandma with glasses, gray bun and a knitting needle (o.knit)
function granny(ctx, o) {
  const t = o.t, s = o.s, fl = o.flip || 1, sq = (o.sq || 1) * (1 + breathe(t, 5));
  ctx.save(); ctx.translate(o.x, o.y); if (o.shadow !== false) { ellipse(ctx, 0, 0, s * .3, s * .05); ctx.fillStyle = 'rgba(40,20,10,.22)'; ctx.fill(); }
  ctx.rotate(o.rot || 0); ctx.scale(s * fl, s * sq); ctx.rotate(o.lean || 0);
  const legs = o.legs || { L: [.1, -.05], R: [.1, -.05] };
  for (const [k, sd] of [['L', -1], ['R', 1]]) { const p = limbPts(sd * .1, -.28, sd, legs[k][0], legs[k][1], .14, .13); ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.lineTo(...p[2]); ctx.lineWidth = .034; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ellipse(ctx, p[2][0] + sd * .025, p[2][1], .05, .025); ctx.fillStyle = INK; ctx.fill(); }
  rrect(ctx, -.3, -.92, .6, .66, .05); fillStroke(ctx, '#3f78c9', .02);
  rrect(ctx, -.16, -.92, .32, .2, .02); fillStroke(ctx, '#c9cfd6', .015); rrect(ctx, .04, -.89, .07, .14, .01); fillStroke(ctx, '#3f78c9', .01);
  rrect(ctx, -.22, -.5, .44, .22, .02); fillStroke(ctx, '#f6f3ea', .015); for (let i = 0; i < 3; i++) line(ctx, -.18, -.44 + i * .06, .18, -.44 + i * .06, .008, '#c9cfd6');
  // head
  const hy = -1.08; circle(ctx, 0, hy, .17); fillStroke(ctx, '#f3e9da', .02);
  ctx.beginPath(); ctx.arc(0, hy - .01, .18, Math.PI + .2, -.2); ctx.closePath(); fillStroke(ctx, '#d9d9e0', .018); circle(ctx, 0, hy - .2, .07); fillStroke(ctx, '#d9d9e0', .016);
  ctx.save(); ctx.translate(0, hy + .02); ctx.scale(.85, .85); drawFace(ctx, 0, 0, .2, Object.assign({ eyes: 'happy', mouth: 'smile', blink: blinkAt(t, 5) }, o.face || {}), { t }); ctx.restore();
  for (const sd of [-1, 1]) { circle(ctx, sd * .065, hy + .01, .05); ctx.lineWidth = .012; ctx.strokeStyle = INK; ctx.stroke(); } line(ctx, -.016, hy + .01, .016, hy + .01, .01);
  const arms = o.arms || { L: [.9, -1.6], R: [.9, -1.6] };
  for (const [k, sd] of [['L', -1], ['R', 1]]) { let a1, a2; if (arms[k].ik) [a1, a2] = ik(sd, sd * .3, -.62, arms[k].ik[0], arms[k].ik[1], .15, .14, arms[k].bend || 1); else [a1, a2] = arms[k]; const p = limbPts(sd * .3, -.62, sd, a1, a2, .15, .14); ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.lineTo(...p[2]); ctx.lineWidth = .03; ctx.strokeStyle = INK; ctx.stroke(); mitt(ctx, k, p[2], null, sd); if (o.knit && k === 'R') { line(ctx, p[2][0], p[2][1], p[2][0] - .1, p[2][1] - .2, .014, '#8a5a34'); circle(ctx, p[2][0] - .02, p[2][1] + .06, .05); ctx.fillStyle = '#e0392f'; ctx.fill(); } }
  ctx.restore();
}
// shared body helpers for object characters (unit space, feet at 0)
function _legs2(ctx, o, hipY, spread, l1, l2, lw = .034) { const legs = o.legs || { L: [.12, -.05], R: [.12, -.05] }; for (const [k, sd] of [['L', -1], ['R', 1]]) { const p = limbPts(sd * spread, hipY, sd, legs[k][0], legs[k][1], l1, l2); ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.lineTo(...p[2]); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ellipse(ctx, p[2][0] + sd * .025, p[2][1], .05, .025); ctx.fillStyle = INK; ctx.fill(); } }
function _arms2(ctx, o, shY, spread, l1, l2, def) { const arms = o.arms || def || { L: [.35, -.15], R: [.35, -.15] }; const hands = {}; for (const [k, sd] of [['L', -1], ['R', 1]]) { let a1, a2; if (arms[k].ik) [a1, a2] = ik(sd, sd * spread, shY, arms[k].ik[0], arms[k].ik[1], l1, l2, arms[k].bend || 1); else [a1, a2] = arms[k]; const p = limbPts(sd * spread, shY, sd, a1, a2, l1, l2); hands[k] = p; ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.lineTo(...p[2]); ctx.lineWidth = .03; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); mitt(ctx, k, p[2], null, sd); } return hands; }
function _start(ctx, o, seed) { const s = o.s, fl = o.flip || 1, sq = (o.sq || 1) * (1 + breathe(o.t, seed)); ctx.save(); ctx.translate(o.x, o.y); if (o.shadow !== false) { ellipse(ctx, 0, 0, s * .32, s * .05); ctx.fillStyle = 'rgba(40,20,10,.22)'; ctx.fill(); } ctx.rotate(o.rot || 0); ctx.scale(s * fl, s * sq); ctx.rotate(o.lean || 0); }
const _f = (o, def) => Object.assign({ eyes: 'normal', mouth: 'smile', blink: blinkAt(o.t, o.seed || 3) }, def || {}, o.face || {});
// Sir Nugget Von Crunch: chicken nugget knight, toothpick sword, dip-cup shield
function nugget(ctx, o) {
  _start(ctx, o, 3); const t = o.t;
  _legs2(ctx, o, -.3, .1, .15, .14, .036);
  const body = () => { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 1 + .06 * Math.sin(a * 5 + 1) + .035 * Math.sin(a * 9 + 2); const px = Math.cos(a) * .3 * r, py = -.6 + Math.sin(a) * .34 * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); };
  body(); ctx.fillStyle = o.crumbs ? '#e8a84a' : '#dc9a3c'; ctx.fill(); ctx.save(); body(); ctx.clip(); ctx.fillStyle = 'rgba(120,60,10,.2)'; ctx.fillRect(.08, -1, .4, 1); const R = rng(11); ctx.fillStyle = '#b8701e'; for (let i = 0; i < 20; i++) { circle(ctx, (R() - .5) * .55, -.6 + (R() - .5) * .6, .014); ctx.fill(); } ctx.restore(); body(); ctx.lineWidth = .02; ctx.strokeStyle = INK; ctx.stroke();
  ctx.save(); ctx.translate(0, -.66); drawFace(ctx, 0, 0, .2, _f(o, { mouth: 'grin' }), { t }); ctx.restore();
  path(ctx, [[-.02, -.95], [.02, -1.12], [.1, -1.0]], false); ctx.lineWidth = .04; ctx.strokeStyle = '#e0392f'; ctx.stroke();
  const h = _arms2(ctx, o, -.55, .28, .14, .13, { L: [.4, -.2], R: [.4, -.2] });
  if (o.sword !== false) { const [x, y] = h.R[2]; ctx.save(); ctx.translate(x, y); ctx.rotate(o.swordAng != null ? o.swordAng : -.6); line(ctx, 0, 0, 0, -.42, .02, '#d9b46a'); ctx.restore(); }
  if (o.shield !== false) { const [x, y] = h.L[2]; ctx.save(); ctx.translate(x - .04, y); path(ctx, [[-.1, -.1], [.1, -.1], [.08, .06], [-.08, .06]]); fillStroke(ctx, '#f6f3ea', .014); ellipse(ctx, 0, -.1, .1, .025); ctx.fillStyle = '#f2e7c4'; ctx.fill(); ctx.restore(); }
  if (o.crumbs) { const Rc = rng(21); for (let i = 0; i < 26; i++) { circle(ctx, (Rc() - .5) * .6, -.25 - Rc() * .75, .02 + Rc() * .025); fillStroke(ctx, '#c98a52', .008); } }
  ctx.restore();
}
// Toastzilla: chrome toaster with dinosaur legs and a spiky tail; o.heat 0..1, o.loaded
function toastzilla(ctx, o) {
  _start(ctx, o, 5); const t = o.t, heat = o.heat || 0;
  path(ctx, [[-.4, -.35], [-.75, -.2], [-.95, -.05], [-.7, -.18], [-.4, -.22]]); fillStroke(ctx, '#9aa3ad', .02); for (let i = 0; i < 4; i++) { path(ctx, [[-.45 - i * .12, -.32 + i * .035], [-.5 - i * .12, -.42 + i * .03], [-.55 - i * .12, -.3 + i * .035]]); fillStroke(ctx, '#e0392f', .012); }
  for (const sd of [-1, 1]) { rrect(ctx, sd * .22 - .08, -.3, .16, .26, .06); fillStroke(ctx, '#7d8597', .02); for (let k = -1; k <= 1; k++) { path(ctx, [[sd * .22 + k * .05 - .02, -.03], [sd * .22 + k * .05 + .02, -.03], [sd * .22 + k * .05, .03]]); ctx.fillStyle = '#f4f6f8'; ctx.fill(); } }
  rrect(ctx, -.42, -1.0, .84, .72, .12); const g = ctx.createLinearGradient(-.42, 0, .42, 0); g.addColorStop(0, '#9aa3ad'); g.addColorStop(.5, heat > .5 ? '#ffb0a0' : '#eef2f5'); g.addColorStop(1, '#8a929c'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = .02; ctx.strokeStyle = INK; ctx.stroke();
  for (const sx of [-.17, .17]) { rrect(ctx, sx - .12, -1.02, .24, .06, .03); ctx.fillStyle = '#2b2730'; ctx.fill(); if (o.loaded) { rrect(ctx, sx - .1, -1.16, .2, .16, .04); fillStroke(ctx, '#d99a5b', .012); } }
  rrect(ctx, .3, -.7, .1, .05, .02); fillStroke(ctx, '#2b2730', .01);
  if (heat > 0) { ctx.save(); ctx.globalAlpha = heat * .5; ellipse(ctx, 0, -.64, .5, .42); ctx.fillStyle = '#ff6a3c'; ctx.fill(); ctx.restore(); }
  ctx.save(); ctx.translate(0, -.62); drawFace(ctx, 0, 0, .2, _f(o, { mouth: 'grin', eyes: 'squint' }), { t }); ctx.restore();
  _arms2(ctx, o, -.6, .4, .12, .11, { L: [.4, -.2], R: [.4, -.2] });
  ctx.restore();
}
// Microwave Monk: a calm meditating microwave; face on the lit door window; o.float, o.glow
function monk(ctx, o) {
  _start(ctx, o, 7); const t = o.t, fl = o.float || 0; ctx.translate(0, -fl * (.1 + Math.sin(t * 2) * .02));
  if (o.glow) { ctx.save(); ctx.globalAlpha = .3 + Math.sin(t * 3) * .1; ellipse(ctx, 0, -.5, .7, .55); ctx.fillStyle = '#ffe48a'; ctx.fill(); ctx.restore(); }
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * .25, -.12); ctx.quadraticCurveTo(sd * .1, .02, -sd * .2, -.04); ctx.lineWidth = .034; ctx.strokeStyle = INK; ctx.stroke(); }
  rrect(ctx, -.48, -.86, .96, .74, .06); fillStroke(ctx, '#f4f6f8', .02);
  rrect(ctx, -.42, -.8, .62, .62, .04); ctx.fillStyle = o.lit ? '#fff2b0' : '#d9eef7'; ctx.fill(); ctx.lineWidth = .016; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, .26, -.8, .16, .2, .02); ctx.fillStyle = '#111'; ctx.fill(); text(ctx, o.timer || '0:00', .34, -.7, .05, '#2fdc6a', INK, 0);
  for (let i = 0; i < 6; i++) { circle(ctx, .3 + (i % 2) * .08, -.5 + Math.floor(i / 2) * .08, .018); ctx.fillStyle = '#c9cfd6'; ctx.fill(); }
  ctx.save(); ctx.translate(-.11, -.49); drawFace(ctx, 0, 0, .2, _f(o, { mouth: 'smile', eyes: 'half' }), { t }); ctx.restore();
  _arms2(ctx, o, -.5, .5, .12, .11, { L: [1.2, -1.9], R: [1.2, -1.9] });
  ctx.restore();
}
// The Milk (King of the Fridge): a milk carton with a plastic-wrap crown
function milkKing(ctx, o) {
  _start(ctx, o, 9); const t = o.t;
  _legs2(ctx, o, -.12, .09, .1, .09, .028);
  rrect(ctx, -.22, -.82, .44, .72, .03); fillStroke(ctx, '#fff', .02); path(ctx, [[-.22, -.82], [0, -1.02], [.22, -.82]]); fillStroke(ctx, '#2f63c9', .02);
  ctx.fillStyle = '#2f63c9'; ctx.fillRect(-.22, -.34, .44, .1); text(ctx, 'MILK', 0, -.29, .07, '#fff', INK, 0);
  ctx.save(); ctx.translate(0, -.58); drawFace(ctx, 0, 0, .2, _f(o, { eyes: 'smug', mouth: 'smirk' }), { t }); ctx.restore();
  if (o.crown !== false) { path(ctx, [[-.16, -1.0], [-.13, -1.17], [-.05, -1.07], [0, -1.2], [.05, -1.07], [.13, -1.17], [.16, -1.0]]); fillStroke(ctx, '#ffd23a', .014); }
  const h = _arms2(ctx, o, -.55, .22, .12, .11, { L: [.35, -.15], R: [.35, -.15] });
  if (o.cookie) { const [x, y] = h.R[2]; circle(ctx, x + .03, y - .03, .07); fillStroke(ctx, '#d99a5b', .012); }
  ctx.restore();
}
