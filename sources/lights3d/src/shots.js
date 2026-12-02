// "Why manhole covers are round": 2D stick characters (canvas billboards) in a 3D world
import * as THREE from 'three';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, clamp, range, V, cam, place, shake } from './anim.js';
import { glowSprite, sparks } from './props.js';
import { DURATION as DUR, CAPTIONS as CAPS, AMP } from './data.js';
export const DURATION = DUR;
export const CAPTIONS = CAPS;
export const FADES = [];

const amp = t => { const i = Math.floor(t * 60); return i >= 0 && i < AMP.length ? AMP[i] : 0; };
const blink = (t, s = 0) => { const p = 2.7 + (s * .41) % 1.1, ph = (t + s * 1.7) % p; return ph < .13 ? Math.sin(ph / .13 * Math.PI) : 0; };
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, metalness: 0, ...o });

// ---------- 2D characters as camera-facing billboards ----------
const PX = 0.00241;              // metres per canvas pixel (character ~1.75 m tall)
const CW = 512, CH = 900, FX = 256, FY = 860, FS = 760;
function hardHat(ctx, hx, hy, r) {
  ctx.beginPath(); ctx.arc(hx, hy - r * .08, r * 1.03, Math.PI + .15, -.15); ctx.closePath(); fillStroke(ctx, '#ffd23a', r * .07);
  rrect(ctx, hx - r * 1.25, hy - r * .22, r * 2.5, r * .2, r * .1); fillStroke(ctx, '#ffd23a', r * .07);
  line(ctx, hx, hy - r * 1.05, hx, hy - r * .3, r * .06);
}
function bossLook(ctx, x, y, s, hx, hy, r) {
  ctx.beginPath(); ctx.arc(hx, hy, r * 1.02, Math.PI + .4, -.4); ctx.quadraticCurveTo(hx + r * .2, hy - r * .5, hx - r * .9, hy - r * .4); ctx.closePath(); fillStroke(ctx, '#2b2230', r * .06);
}
function tie(ctx, x, y, s) { path(ctx, [[x - .03 * s, y - .6 * s], [x + .03 * s, y - .6 * s], [x + .035 * s, y - .38 * s], [x, y - .33 * s], [x - .035 * s, y - .38 * s]]); fillStroke(ctx, '#e0392f', .01 * s); }
const LOOKS = {
  gus: { cols: ['#ff8a1f', '#f2e14d'], hat: 'none', belt: false, extra: (c, x, y, s, hx, hy, r) => hardHat(c, hx, hy, r) },
  boss: { cols: ['#2a3f8f', '#2a3f8f'], hat: 'none', belt: false, extra: (c, x, y, s, hx, hy, r) => { bossLook(c, x, y, s, hx, hy, r); tie(c, x, y, s); } },
  walker: { cols: ['#7a4bc4', '#7a4bc4'], hat: 'none', belt: false },
  prof: { cols: ['#8a5a34', '#8a5a34'], hat: 'none', belt: false, extra: (c, x, y, s, hx, hy, r) => { drawGlasses(c, hx, hy, s); tie(c, x, y, s); c.beginPath(); c.arc(hx, hy, r * 1.02, Math.PI + .5, -.5); c.closePath(); fillStroke(c, '#d9d9e0', r * .06); } },
  rival: { cols: ['#2b2730', '#2b2730'], hat: 'none', belt: false, extra: (c, x, y, s, hx, hy, r) => { bossLook(c, x, y, s, hx, hy, r); tie(c, x, y, s); } },
};
function makeChar(look) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(CW * PX, CH * PX), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .05, side: THREE.DoubleSide, toneMapped: false }));
  plane.position.set(0, CH * PX / 2 - (CH - FY) * PX, 0);
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(.32, 32), new THREE.MeshBasicMaterial({ color: 0x10141c, transparent: true, opacity: .28, depthWrite: false }));
  shadowDisc.rotation.x = -Math.PI / 2; shadowDisc.position.y = .012; shadowDisc.scale.set(1, .55, 1);
  const g = new THREE.Group(); g.add(plane, shadowDisc);
  const L = LOOKS[look];
  g.draw = (t, o = {}, camera) => {
    ctx.clearRect(0, 0, CW, CH);
    const sq = (o.sq || 1) * (1 + Math.sin(t * 2.4 + (o.seed || 0)) * .006);
    const face = Object.assign({ eyes: 'normal', blink: blink(t, o.seed || 0), mouth: 'smile' }, o.face || {});
    drawStick(ctx, Object.assign({}, L, { x: FX, y: FY, s: FS, squash: sq, lean: o.lean || 0, flip: o.flip || 1, shadow: false, hands: true,
      headTilt: o.tilt != null ? o.tilt : Math.sin(t * 1.3 + (o.seed || 0)) * .04, arms: o.arms, legs: o.legs, handPose: o.hand, face }));
    const hx = FX, hy = FY - .765 * FS * sq, r = .19 * FS;
    if (L.extra) L.extra(ctx, FX, FY, FS, hx, hy, r);
    if (o.over) o.over(ctx, hx, hy, r);
    tex.needsUpdate = true;
    if (camera) g.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);
    shadowDisc.visible = o.shadow !== false;
  };
  return g;
}
const faceCam = (list, c) => list.forEach(g => { g.rotation.y = Math.atan2(c.position.x - g.position.x, c.position.z - g.position.z); });
const walkLegs = (t, sp = 9, a = .5) => ({ L: [Math.sin(t * sp) * a + .05, -Math.max(0, Math.sin(t * sp + 1)) * .7], R: [-Math.sin(t * sp) * a + .05, -Math.max(0, -Math.sin(t * sp + 1)) * .7] });
const walkArms = (t, sp = 9, a = .55) => ({ L: [.3 - Math.sin(t * sp) * a, -.35], R: [.3 + Math.sin(t * sp) * a, -.35] });

// ---------- world pieces ----------
function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const coverTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#41464f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b2f36'; g.lineWidth = 10; for (let i = 24; i < w; i += 36) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.fillStyle = '#5a606b'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('CITY', w / 2, h / 2 + 14); });
const ironMat = new THREE.MeshStandardMaterial({ map: coverTex, roughness: .55, metalness: .55 });
const ironSide = new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: .6, metalness: .5 });
function squareCover(side = .86) { const m = new THREE.Mesh(new THREE.BoxGeometry(side, .05, side), [ironSide, ironSide, ironMat, ironSide, ironSide, ironSide]); m.castShadow = true; return m; }
function roundCover(r = .43) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .05, 64), [ironSide, ironMat, ironMat]); m.castShadow = true; return m; }

// street with real holes (pits under them) plus sidewalk and buildings
function makeStreet(scene, holes, o = {}) {
  const shape = new THREE.Shape(); shape.moveTo(-30, -30); shape.lineTo(30, -30); shape.lineTo(30, 30); shape.lineTo(-30, 30); shape.closePath();
  holes.forEach(h => {
    const p = new THREE.Path();
    if (h.type === 'sq') { const s = h.size / 2; p.moveTo(h.x - s, -h.z - s); p.lineTo(h.x + s, -h.z - s); p.lineTo(h.x + s, -h.z + s); p.lineTo(h.x - s, -h.z + s); p.closePath(); }
    else p.absarc(h.x, -h.z, h.size / 2, 0, Math.PI * 2, true);
    shape.holes.push(p);
    const pit = new THREE.Mesh(h.type === 'sq' ? new THREE.BoxGeometry(h.size, 3, h.size) : new THREE.CylinderGeometry(h.size / 2, h.size / 2, 3, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x07080a, side: THREE.BackSide }));
    pit.position.set(h.x, -1.5, h.z); scene.add(pit);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(h.size, h.size), new THREE.MeshBasicMaterial({ color: 0x050506 })); floor.rotation.x = -Math.PI / 2; floor.position.set(h.x, -2.9, h.z); scene.add(floor);
    const rim = h.type === 'sq' ? new THREE.Mesh(new THREE.BoxGeometry(h.size + .1, .02, h.size + .1), ironSide) : new THREE.Mesh(new THREE.RingGeometry(h.size / 2, h.size / 2 + .06, 48), ironSide);
    if (h.type === 'sq') { const inner = new THREE.Mesh(new THREE.BoxGeometry(h.size, .03, h.size), new THREE.MeshBasicMaterial({ color: 0x07080a })); rim.add(inner); } else rim.rotation.x = -Math.PI / 2;
    rim.position.set(h.x, .006, h.z); if (h.type !== 'sq') scene.add(rim);
  });
  const asphalt = new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), std(o.asphalt || 0x4b4f58, { roughness: .95 }));
  asphalt.rotation.x = -Math.PI / 2; asphalt.receiveShadow = true; scene.add(asphalt);
  if (!o.noDash) for (let x = -14; x < 14; x += 2.4) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.2, .01, .12), std(0xf2c230)); d.position.set(x, .005, 2.2); scene.add(d); }
  const walk = new THREE.Mesh(new THREE.BoxGeometry(60, .18, 3), std(0xc9c3b8)); walk.position.set(0, .09, -3.2); walk.receiveShadow = true; scene.add(walk);
  const cols = [0xc4553c, 0xe0b45a, 0x7fb3d5, 0xb0703c, 0x9fc89a, 0xd98a8a];
  for (let i = -6; i <= 6; i++) {
    const h = 4 + ((i * 37 + 11) % 5) * 1.3, w = 3.6;
    const win = canvasTex(128, 256, (g, W, H) => { g.fillStyle = '#' + cols[(i + 12) % cols.length].toString(16).padStart(6, '0'); g.fillRect(0, 0, W, H); g.fillStyle = o.night ? '#ffd27a' : '#bfe3f7'; for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) g.fillRect(18 + c * 58, 16 + r * 40, 34, 26); });
    win.wrapS = win.wrapT = THREE.RepeatWrapping; win.repeat.set(1, h / 4);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), std(0xffffff, { map: win })); b.position.set(i * w, h / 2, -6.3); b.receiveShadow = true; scene.add(b);
  }
}
function lamp(scene, x, z) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 4, 12), std(0x2b3038, { metalness: .4 })); p.position.set(x, 2, z); scene.add(p); const h = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, .25), std(0x2b3038)); h.position.set(x + .3, 4, z); scene.add(h); }
function truck() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.2), std(0x2fae5a)); body.position.set(-.6, 1.5, 0); body.castShadow = true;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.7, 2.1), std(0xf2f2f2)); cab.position.set(1.8, 1.25, 0); cab.castShadow = true;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(.05, .7, 1.8), std(0x9fd3f2, { roughness: .2 })); glass.position.set(2.51, 1.55, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.22, .25, 2.22), std(0xffd23a)); stripe.position.set(-.6, 1.1, 0);
  g.add(body, cab, glass, stripe); g.wheels = [];
  for (const [x, z] of [[-1.6, 1.05], [-1.6, -1.05], [1.8, 1.05], [1.8, -1.05]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 24), std(0x1d1f24)); w.rotation.x = Math.PI / 2; w.position.set(x, .42, z); w.castShadow = true; g.add(w); g.wheels.push(w); }
  return g;
}
function label(text, col = '#ffffff', size = .5) {
  const m = document.createElement('canvas').getContext('2d'); m.font = '800 70px sans-serif';
  const w = Math.ceil(m.measureText(text).width + 60), h = 120;
  const t = canvasTex(w, h, (g) => { g.font = '800 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#221c22'; g.lineJoin = 'round'; g.strokeText(text, w / 2, h / 2); g.fillStyle = col; g.fillText(text, w / 2, h / 2); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.aspect = w / h; s.scale.set(size * w / h, size, 1); s.renderOrder = 10; return s;
}
function setSky(scene, top, mid, hor, flo) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(flo); }




// ================= Why does one loose bulb kill the whole string of Christmas lights? =================
const BCOLS = [0xff3b3b, 0xffd23a, 0x2fdc6a, 0x33a8ff, 0xff6fd8];
function night(scene, k = 1) {
  setSky(scene, new THREE.Color(0x3f8fe0).lerp(new THREE.Color(0x070a1c), k).getHex(), new THREE.Color(0x8cc4f0).lerp(new THREE.Color(0x141a3a), k).getHex(), new THREE.Color(0xffd9a8).lerp(new THREE.Color(0x2a2650), k).getHex(), 0x101522);
  const key = scene.userData.key; if (key) { key.intensity = lerp(2.4, .25, k); key.color.set(0x9fb8ff); }
  scene.children.filter(o => o.isHemisphereLight).forEach(h => h.intensity = lerp(.75, .18, k)); scene.environmentIntensity = lerp(1, .2, k);
}
// a string of bulbs along a curve; each bulb: socket + glass + glow sprite
function lightString(scene, pts, n, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, o.wire || .012, 6), std(0x1d3a24)); scene.add(wire);
  const bulbs = [];
  for (let i = 0; i < n; i++) {
    const p = curve.getPoint((i + .5) / n), s = o.size || .06, col = BCOLS[i % 5];
    const g = new THREE.Group(); g.position.copy(p);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(s * .45, s * .45, s * .9, 10), std(0x1d5a2a)); sock.position.y = -s * .3; g.add(sock);
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.5, roughness: .2, transparent: true, opacity: .95 });
    const glass = new THREE.Mesh(new THREE.SphereGeometry(s * .55, 16, 12), mat); glass.scale.set(1, 1.5, 1); glass.position.y = -s * 1.2; g.add(glass);
    const glow = glowSprite(col, s * (o.glow || 4)); glow.position.y = -s * 1.2; g.add(glow);
    g.set = (on) => { mat.emissiveIntensity = on ? 1.6 : 0; glow.visible = on > 0; glow.material.opacity = on; mat.color.setHex(on ? col : 0x333340); };
    scene.add(g); bulbs.push(g);
  }
  return { curve, bulbs, wire };
}
function house(scene) {
  const body = new THREE.Mesh(new THREE.BoxGeometry(7, 3.4, 5), std(0x8fb3d5)); body.position.set(0, 1.7, -3); body.castShadow = true; body.receiveShadow = true; scene.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.4, 4), std(0x5a3a4a)); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .72); roof.position.set(0, 4.6, -3); scene.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1, 2, .1), std(0x7a3a2a)); door.position.set(0, 1, -.45); scene.add(door);
  for (const x of [-2.2, 2.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffd27a, emissiveIntensity: .6 })); w.position.set(x, 2, -.44); scene.add(w); }
  const snow = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), std(0xe8eef4, { roughness: 1 })); snow.rotation.x = -Math.PI / 2; snow.receiveShadow = true; scene.add(snow);
}
const roofLine = () => { const p = []; for (let i = 0; i <= 12; i++) { const x = -3.6 + i * .6; p.push([x, 3.55 - Math.abs(Math.sin(i * Math.PI / 2)) * .15, -.35]); } return p; };
function flowDot(scene, col = 0xfff2a0, size = .6) { const s = glowSprite(col, size); scene.add(s); return s; }
// A: hook: the string goes dark (0 - 3.6)
function shotA({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-4, 7, 6] }); night(scene); house(scene);
  const L = lightString(scene, roofLine(), 50, { size: .08 });
  const dad = makeChar('walker'); dad.position.set(1.4, 0, 2.5); scene.add(dad);
  const why = label('WHY?!', '#ffe14d', .6); scene.add(why);
  const c = cam(40);
  return { scene, camera: c, update(lt, t) {
    const off = t > .55; L.bulbs.forEach(b => b.set(off ? 0 : 1)); L.bulbs[23].position.y = 3.4 - (off ? .25 : 0);
    dad.draw(t, { seed: 3, arms: off ? { L: [2.6, .3], R: [2.6, .3] } : { L: [.3, -.1], R: [2.4, .3] }, face: { eyes: off ? 'wide' : 'happy', mouth: off ? 'o' : 'grin', look: [-.5, -.8], browUp: off ? 1 : 0 } }, c);
    why.position.set(0, 6.4, 0); why.visible = t > .8; const k = backOut(clamp((t - .8) / .25)); why.scale.set(.75 * why.aspect * k, .75 * k, 1);
    const s = shake(t, off && t < 1.1 ? 4 : 1); place(c, [s[0], 3.0 + s[1], lerp(19, 21, lt / 3.6)], [0, 2.9, -.5]); faceCam([dad], c);
    return { bloom: .9, exposure: .95 };
  } };
}
// B: series: power flows through every bulb in one line (3.6 - 7.7)
function shotB({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 7, 6] }); night(scene, .9);
  const pts = []; for (let i = 0; i <= 10; i++) pts.push([-6 + i * 1.2, 1.6 + Math.sin(i * .9) * .12, 0]);
  const L = lightString(scene, pts, 10, { size: .22, wire: .03 });
  const dot = flowDot(scene, 0xfff6c0, 1.2);
  const lab = label('SERIES', '#ffe14d', .6); lab.position.set(0, 3.3, 0); scene.add(lab);
  const c = cam(40);
  return { scene, camera: c, update(lt, t) {
    const f = clamp((t - 4.0) / 3.0); const p = L.curve.getPoint(f); dot.position.copy(p);
    L.bulbs.forEach((b, i) => b.set(f >= (i + .5) / 10 ? 1 : .0));
    lab.visible = t > 6.3;
    const s = shake(t, 1); place(c, [lerp(-3, 3, f) + s[0], 2.0 + s[1], 6.5], [lerp(-3, 3, f), 1.4, 0]);
    return { bloom: 1.0 };
  } };
}
// C: 50 bulbs x 2.5 V = 120 V, a US outlet (7.7 - 15.5)
function shotC({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 7, 6] }); night(scene, .9);
  const pts = []; for (let i = 0; i <= 25; i++) pts.push([-15 + i * 1.2, 1.5 + Math.sin(i * .9) * .1, 0]);
  const L = lightString(scene, pts, 50, { size: .12, wire: .02 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, .2), std(0xf4efe2)); wall.position.set(16.2, 1.5, 0); scene.add(wall);
  for (const dx of [-.15, .15]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(.06, .25, .05), std(0x111111)); sl.position.set(16.2 + dx, 1.6, .11); scene.add(sl); }
  const v = label('0 V', '#ffffff', .7); scene.add(v);
  const tag = label('2.5 V EACH', '#9fe8ff', .45); scene.add(tag);
  const us = label('US OUTLET', '#ffe14d', .45); us.position.set(15.6, 3.6, 0); const us2 = label('120 V', '#ffe14d', .6); us2.position.set(15.6, 3.0, 0); scene.add(us2); scene.add(us);
  const c = cam(40);
  return { scene, camera: c, update(lt, t) {
    const f = clamp((t - 9.9) / 3.0); const n = Math.round(f * 50);
    L.bulbs.forEach((b, i) => b.set(i < n ? 1 : .0));
    v.material.map.dispose && 0; const volts = (n * 2.5).toFixed(1).replace('.0', '');
    if (v.userData.txt !== volts) { v.userData.txt = volts; const nl = label(volts + ' V', n >= 50 ? '#ffe14d' : '#ffffff', .7); v.material = nl.material; v.aspect = nl.aspect; }
    const x = t < 9.9 ? -13 : t < 13.0 ? lerp(-13, 13, f) : lerp(13, 15.4, clamp((t - 13.0) / 1.2));
    v.position.set(x, 3.0, 0); v.scale.set(.7 * v.aspect, .7, 1); v.visible = t > 9.9 && t < 14.0;
    tag.position.set(-13, 2.6, 0); tag.visible = t > 8.2 && t < 9.95;
    us.visible = us2.visible = t > 14.2;
    const s = shake(t, 1); place(c, [x + s[0], 2.3 + s[1], 6.5], [x, 1.7, 0]);
    return { bloom: 1.0 };
  } };
}
// D: the rival: "Just wire them side by side!" (15.5 - 17.75)
function shotD({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 7, 6] }); night(scene); house(scene);
  const L = lightString(scene, roofLine(), 50, { size: .08 }); L.bulbs.forEach(b => b.set(0));
  const rival = makeChar('rival'); rival.position.set(-1.2, 0, 2.4); scene.add(rival);
  const c = cam(40);
  return { scene, camera: c, update(lt, t) {
    const yell = t > 15.6 && t < 17.4;
    rival.draw(t, { seed: 6, arms: { L: [.3, -.1], R: [2.5, .3] }, hand: { R: 'point' }, lean: yell ? -.06 : 0, face: { mouth: 'talk', open: yell ? clamp(amp(t) * 1.3) : 0, eyes: 'normal', browAng: -.3, look: [1, 0] } }, c);
    const s = shake(t, yell ? 2.5 : 1); place(c, [-.8 + s[0], 1.6 + s[1], 8.2], [-1.0, 1.2, 2.4]); faceCam([rival], c);
    return { bloom: .6 };
  } };
}
// E: parallel: every bulb needs the full 120 V: hotter, pricier (17.75 - 22.15)
function shotE({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 7, 6] }); night(scene, .9);
  const railMat = std(0x1d3a24);
  for (const y of [2.6, .4]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 9, 8), railMat); r.rotation.z = Math.PI / 2; r.position.set(0, y, 0); scene.add(r); }
  const big = [];
  for (let i = 0; i < 5; i++) { const x = -3.2 + i * 1.6; const leg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.2, 6), railMat); leg.position.set(x, 1.5, 0); scene.add(leg); const col = BCOLS[i]; const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2, roughness: .2 }); const b = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 14), mat); b.scale.set(1, 1.35, 1); b.position.set(x, 1.5, .02); scene.add(b); const gl = glowSprite(0xffa060, 2); gl.position.copy(b.position); scene.add(gl); big.push([b, gl]); }
  const v = label('120 V EACH', '#ff8a5a', .55); v.position.set(0, 3.6, 0); scene.add(v);
  const hot = label('HOTTER', '#ff6b6b', .5), cost = label('$$$', '#2fdc6a', .7); hot.position.set(-1.5, -.4, .5); cost.position.set(1.6, -.4, .5); scene.add(hot, cost);
  const c = cam(40);
  return { scene, camera: c, update(lt, t) {
    big.forEach(([b, gl], i) => { const k = 1 + Math.sin(t * 9 + i) * .04; b.scale.set(k, 1.35 * k, k); gl.material.opacity = .8 + Math.sin(t * 13 + i) * .2; });
    v.visible = t > 18.9; hot.visible = t > 20.9; cost.visible = t > 21.4;
    const s = shake(t, 1); place(c, [s[0], 1.5 + s[1], lerp(15, 13.5, lt / 4.4)], [0, 1.4, 0]);
    return { bloom: 1.1 };
  } };
}
// F: the shunt: when a filament burns out, power goes around it (22.15 - 27.65)
function shotF({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 7, 6] }); night(scene, .9);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffe0a0, roughness: .05, transmission: .6, transparent: true, opacity: .35, emissive: 0xffc860, emissiveIntensity: .4 });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 24), glassMat); glass.scale.set(1, 1.5, 1); glass.position.set(0, 2.2, 0); scene.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 1.2, 24), std(0x1d5a2a)); base.position.set(0, .2, 0); scene.add(base);
  const legMat = std(0xb0b7c0, { metalness: .8, roughness: .3 });
  for (const x of [-.45, .45]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.8, 8), legMat); leg.position.set(x, 1.6, 0); scene.add(leg); }
  const filL = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .5, 8), new THREE.MeshStandardMaterial({ color: 0xfff2a0, emissive: 0xffd060, emissiveIntensity: 3 })); filL.rotation.z = Math.PI / 2; filL.position.set(-.22, 2.5, 0); scene.add(filL);
  const filR = filL.clone(); filR.material = filL.material.clone(); filR.position.set(.22, 2.5, 0); scene.add(filR);
  const shunt = new THREE.Mesh(new THREE.TorusGeometry(.45, .03, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9aa3ad, emissive: 0x33a8ff, emissiveIntensity: 0, metalness: .6 })); shunt.rotation.z = Math.PI; shunt.position.set(0, 1.35, 0); scene.add(shunt);
  const glow = glowSprite(0xffd060, 5); glow.position.set(0, 2.5, 0); scene.add(glow);
  const lab = label('SHUNT', '#33a8ff', .55); lab.position.set(0, .55, 1.0); scene.add(lab);
  const burnt = label('BURNED OUT', '#ff6b6b', .45); burnt.position.set(0, 4.6, 0); scene.add(burnt);
  const dot = flowDot(scene, 0x9fe8ff, .9);
  const c = cam(40);
  return { scene, camera: c, update(lt, t) {
    const burn = t > 25.3, act = t > 25.9;
    filL.position.x = burn ? -.3 : -.22; filR.position.x = burn ? .3 : .22; filL.rotation.z = Math.PI / 2 + (burn ? .5 : 0); filR.rotation.z = Math.PI / 2 - (burn ? .5 : 0);
    filL.material.emissiveIntensity = filR.material.emissiveIntensity = burn ? 0 : 3; glow.visible = !burn || act; glow.material.color.setHex(act ? 0x33a8ff : 0xffd060);
    shunt.material.emissiveIntensity = act ? 2 : 0; lab.visible = t > 24.2; burnt.visible = burn && t < 26.8;
    const ph = (t * .8) % 1; dot.visible = act; const a = Math.PI * ph; dot.position.set(-Math.cos(a) * .45, 1.35 - Math.sin(a) * .45, .05);
    const s = shake(t, burn && t < 25.6 ? 3 : 1); place(c, [s[0] + .3, 2.0 + s[1], lerp(7, 5.6, lt / 5.5)], [0, 1.9, 0]);
    return { bloom: 1.0, ...(burn && t < 25.42 ? { exposure: 2 } : {}) };
  } };
}
// G: twist: a loose bulb has no shunt in the gap; all fifty go dark (27.65 - end) -> loops to the opening
function shotG({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 7, 6] }); night(scene, .95);
  const pts = []; for (let i = 0; i <= 10; i++) pts.push([-6 + i * 1.2, 1.6 + Math.sin(i * .9) * .12, 0]);
  const L = lightString(scene, pts, 10, { size: .22, wire: .03 });
  const gap = label('GAP', '#ff6b6b', .5); scene.add(gap);
  const all = label('ALL 50: DARK', '#ffffff', .55); all.position.set(0, 3.4, 0); scene.add(all);
  const c = cam(40);
  return { scene, camera: c, update(lt, t) {
    const pop = clamp((t - 28.2) / .4), b = L.bulbs[5];
    b.position.y = 1.6 + Math.sin(5.5 * .9) * .12 - 0 + pop * .6; b.rotation.z = pop * .8;
    const dark = t > 30.5; L.bulbs.forEach(x => x.set(dark ? 0 : 1));
    gap.position.set(b.position.x, 1.0, .2); gap.visible = t > 28.8; all.visible = t > 30.9;
    const s = shake(t, dark && t < 31 ? 3 : 1); place(c, [s[0], 2.0 + s[1], lerp(7.5, 6.2, lt / 4.6)], [0, 1.6, 0]);
    return { bloom: dark ? .3 : 1.0, exposure: dark ? .7 : 1 };
  } };
}
export const SHOTS = [
  { start: 0, end: 3.6, build: shotA },
  { start: 3.6, end: 7.7, build: shotB },
  { start: 7.7, end: 15.55, build: shotC },
  { start: 15.55, end: 17.75, build: shotD },
  { start: 17.75, end: 22.15, build: shotE },
  { start: 22.15, end: 27.65, build: shotF },
  { start: 27.65, end: 99, build: shotG },
];
