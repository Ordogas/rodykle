import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const $ = id => document.getElementById(id);
const RAD = Math.PI / 180;
const wrap = d => ((d + 540) % 360 + 360) % 360 - 180;       // degrees to -180..180
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const params = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const RED = '#c40a26', CREAM = '#fff6e6';

/* ---------- words ---------- */
const ICE = ['', 'vieni', 'dveji', 'treji', 'ketveri', 'penkeri'];
const T = {
  lt: {
    intro: 'Pasuk telefoną, ir kelrodis parodys tikras kryptis Palangoje.',
    go: 'Rodyk kelią', demo: 'Išbandyti be GPS', where: 'Kur stovi?', gps: 'Mano vieta (GPS)',
    ahead: 'Tiesiai prieš tave', right: d => `Suk į dešinę ${d}°`, left: d => `Suk į kairę ${d}°`,
    here: 'Tu jau čia', walk: m => `${m} min. pėsčiomis`,
    ice: n => n < 1 ? 'pusė porcijos ledų' : `${ICE[n]} ledai`,
    noGps: 'GPS neveikia. Pasirink, kur stovi.', noCompass: 'Kompaso nėra. Suk kelrodį pirštu.',
    far: km => `Iki Palangos ${km} km. Kol kas stovi Basanavičiaus gatvėje.`,
    wave: 'Pamojuok telefonu aštuoniuke, kad kompasas būtų tikslesnis.',
    drag: 'Suk kelrodį pirštu. Paliesk lentelę, kad ją pasirinktum.',
    finding: 'Ieškau tavęs…', me: 'Tavo vieta', unpin: 'Atšaukti pasirinkimą', other: 'Switch to English'
  },
  en: {
    intro: 'Turn your phone and the signpost shows real directions around Palanga.',
    go: 'Show me the way', demo: 'Try without GPS', where: 'Where are you standing?', gps: 'My location (GPS)',
    ahead: 'Straight ahead', right: d => `Turn right ${d}°`, left: d => `Turn left ${d}°`,
    here: 'You are here', walk: m => `${m} min walk`,
    ice: n => n < 1 ? 'half an ice cream' : n === 1 ? 'one ice cream' : `${n} ice creams`,
    noGps: 'No GPS. Pick where you are standing.', noCompass: 'No compass here. Drag to turn the signpost.',
    far: km => `Palanga is ${km} km away. For now you are standing on Basanavičiaus Street.`,
    wave: 'Wave your phone in a figure 8 to sharpen the compass.',
    drag: 'Drag to turn the signpost. Tap a board to pick it.',
    finding: 'Finding you…', me: 'Your location', unpin: 'Clear selection', other: 'Perjungti į lietuvių kalbą'
  }
};
let lang = params.get('lang') === 'en' ? 'en' : 'lt';
const t = (k, ...a) => typeof T[lang][k] === 'function' ? T[lang][k](...a) : T[lang][k];

/* ---------- icons, 24x24 silhouettes ---------- */
const ICONS = {
  pier: 'M2 6h20v4h-2v7h-3v-7h-3.500v7h-3v-7H7v7H4v-7H2zM2 19h20v3H2z',
  cone: 'M12 1a6 6 0 0 1 6 6 3 3 0 0 1 .5 5.500h-13A3 3 0 0 1 6 7a6 6 0 0 1 6-6zM6.500 14h11L12 23.500z',
  wave: 'M1 9c3-6 8-6 11-2s6 3 9-1l2 3c-4 6-10 6-13 2-2-3-4-2-6 1zM1 18c3-6 8-6 11-2s6 3 9-1l2 3c-4 6-10 6-13 2-2-3-4-2-6 1z',
  house: 'M12 1.500 23 11h-3v11h-5.500v-7h-5v7H4V11H1z',
  church: 'M10.800 0h2.400v2.500h2v2.300h-2V7L17 11v2l5 3v7h-7.500v-4a2.500 2.500 0 0 0-5 0v4H2v-7l5-3v-2l3.800-4V4.800h-2V2.500h2z',
  fork: 'M4 1h2v7h1.200V1h2v7h1.200V1h2v9a4 4 0 0 1-2.600 3.700V23H6.600v-9.300A4 4 0 0 1 4 10zM15 1c4 1 5.500 5 5.500 9 0 3-1 4.500-2.300 5V23H15z',
  face: 'M12 1c6 0 9 4 9 10 0 7-4 12-9 12S3 18 3 11 6 1 12 1zM6.500 9v2.600h4V9zM13.500 9v2.600h4V9zM8.500 16v2.500h7V16z',
  drop: 'M12 1c5 6 8 9.500 8 14a8 8 0 0 1-16 0c0-4.500 3-8 8-14z',
  hill: 'M10.800 1h2.400v2.500h2.300v2.300h-2.300V9c5 1 8 7 10 13H.8c2-6 5-12 10-13V5.800H8.500V3.500h2.300z',
  bus: 'M5 2h14a3 3 0 0 1 3 3v14h-2v3h-4v-3H8v3H4v-3H2V5a3 3 0 0 1 3-3zM5 6v6h14V6zM5 14.500V17h3v-2.500zM16 14.500V17h3v-2.500z',
  dot: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'
};

/* ---------- geography ---------- */
function measure(a, b) {
  const k = Math.cos((a.lat + b.lat) / 2 * RAD);
  const dy = (b.lat - a.lat) * 111320, dx = (b.lng - a.lng) * 111320 * k;
  return { dist: Math.hypot(dx, dy), bearing: Math.atan2(dx, dy) / RAD };
}
const metres = d => d < 1000 ? `${Math.max(5, Math.round(d / 10) * 10)} m`
  : `${(d / 1000).toFixed(d < 10000 ? 1 : 0).replace('.', lang === 'lt' ? ',' : '.')} km`;
const minutes = d => Math.max(1, Math.round(d * 1.25 / 80));  // streets are ~25% longer than a straight line

/* ---------- data: the hosting website supplies this ---------- */
const data = await (await fetch(params.get('points') || 'points.json')).json();
await Promise.all([document.fonts.load('80px "Fraunces Soft"', 'Aąčęėįšųūž'), document.fonts.load('700 40px Gabarito', 'Aąčęėįšųūž0')]).catch(() => {});

const state = {
  pos: { lat: data.points[1].lat, lng: data.points[1].lng }, spot: data.points[1].id,   // simulated until GPS answers
  gps: null, acc: 0, live: false, started: false,
  heading: 0, target: 300, peek: 0, tilt: 30, tiltTarget: 30, compass: false,
  pinned: null, faced: null
};

/* ---------- sky follows the sun over the place ---------- */
function sky() {
  const now = new Date(), day = (now - new Date(now.getFullYear(), 0, 0)) / 864e5;
  const dec = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365) * RAD;
  const hour = now.getUTCHours() + now.getUTCMinutes() / 60 + data.place.lng / 15;
  const alt = Math.asin(Math.sin(data.place.lat * RAD) * Math.sin(dec) + Math.cos(data.place.lat * RAD) * Math.cos(dec) * Math.cos((hour - 12) * 15 * RAD)) / RAD;
  const name = params.get('sky') || (alt > 9 ? 'day' : alt > -1 ? 'gold' : alt > -9 ? 'dusk' : 'night');
  return { day: ['#0b66ff', '#7fd3ff', '#fff6e6', 2.5], gold: ['#ff5f8f', '#ffd36b', '#ffe6bd', 2.5], dusk: ['#5b2be0', '#ff7bb0', '#ffe0ea', 2.35], night: ['#2a12a8', '#d43bd0', '#f3eaff', 2.25] }[name];
}

/* ---------- scene ---------- */
const canvas = $('scene');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch { $('list').className = ''; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 1, 120);
const post = new THREE.Group();
scene.add(post);

const sun = new THREE.DirectionalLight('#fff', 3);
sun.position.set(-7, 12, 11);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 8, bottom: -8, near: 1, far: 40 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 1.5;
scene.add(sun);

const N = Math.min(10, data.points.length), GAP = 0.68, TOP = (N - 1) * GAP / 2;
const gloss = (color, more) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, specularIntensity: .5, clearcoat: 0.45, clearcoatRoughness: 0.1, envMapIntensity: 0.6, ...more });

const add = (geo, mat, y = 0, parent = post) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.y = y; m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
};
const R = 0.17, redMat = gloss('#e0112f');
add(new THREE.CylinderGeometry(R, R, 40, 48), gloss('#fff3e2'), TOP + 0.62 - 20);
{ // domed cap
  const p = [[0, .2], [.1, .2], [.19, .17], [.235, .1], [.24, .02], [.24, -.1], [.21, -.13], [0, -.13]].map(a => new THREE.Vector2(...a)).reverse();
  add(new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(40), 48), redMat, TOP + 0.68);
}

/* ---------- boards ---------- */
const L = 2.62, H = 0.56, TIP = 0.34, DEPTH = 0.05, TW = 1280, TH = Math.round(TW * H / (L - TIP * .45));
function boardShape() {
  const pts = [[0, -H / 2], [L - TIP, -H / 2], [L, 0], [L - TIP, H / 2], [0, H / 2]], r = [.05, .1, .07, .1, .05];
  const s = new THREE.Shape();
  pts.forEach((p, i) => {
    const a = pts[(i + 4) % 5], b = pts[(i + 1) % 5], q = (o) => { const d = Math.hypot(o[0] - p[0], o[1] - p[1]); return [p[0] + (o[0] - p[0]) / d * r[i], p[1] + (o[1] - p[1]) / d * r[i]]; };
    const u = q(a), v = q(b);
    i ? s.lineTo(...u) : s.moveTo(...u);
    s.quadraticCurveTo(p[0], p[1], ...v);
  });
  s.closePath(); return s;
}
const bodyGeo = new THREE.ExtrudeGeometry(boardShape(), { depth: DEPTH, bevelSize: .018, bevelThickness: .018, bevelSegments: 4, curveSegments: 10 });
bodyGeo.translate(0, 0, -DEPTH / 2);
const faceW = L - TIP * .45, faceGeo = new THREE.PlaneGeometry(faceW, H);
faceGeo.translate(faceW / 2, 0, 0);
const clampGeo = new THREE.CylinderGeometry(R + .05, R + .05, .3, 48);
const axleGeo = new THREE.CylinderGeometry(.075, .075, .18, 20).rotateZ(Math.PI / 2);

function makeBoard(p, vane) {
  const yaw = new THREE.Group(), roll = new THREE.Group();
  post.add(yaw); yaw.add(roll);
  const mat = gloss(p.color);
  if (vane) roll.position.x = -1.15;
  else {
    add(clampGeo, mat, 0, yaw);
    add(axleGeo, mat, 0, yaw).position.x = R + .07;
    roll.position.x = R + .13;
  }
  const body = add(bodyGeo, mat, 0, roll);
  const sides = [1, -1].map(s => {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(faceGeo, new THREE.MeshLambertMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.receiveShadow = true;
    const z = DEPTH / 2 + .0195;
    if (s < 0) { m.rotation.y = Math.PI; m.position.set(faceW, 0, -z); } else m.position.z = z;
    roll.add(m);
    return { c, tex, s };
  });
  body.userData.board = p.id;
  return { p, yaw, roll, body, mat, sides, base: new THREE.Color(p.color), hot: new THREE.Color('#e0112f'), side: 1, phi: 0, on: 0, y: 0, scale: 1, slot: 0, drawn: '', dist: 0, bearing: 0 };
}

function paint(b, active) {
  const label = b.p.name[lang] || Object.values(b.p.name)[0];
  const sub = b.dist < 25 ? t('here') : `${metres(b.dist)}  ·  ${t('walk', minutes(b.dist))}`;
  const key = label + sub + active;
  if (key === b.drawn) return;
  b.drawn = key;
  for (const { c, tex, s } of b.sides) {
    const g = c.getContext('2d'), icon = 150, pad = 62;
    // the reverse face runs from the tip to the pole, so its content starts after the point
    const x0 = s > 0 ? pad : pad + 95, tx = x0 + icon + 44, room = TW - tx - (s > 0 ? 125 : 64);
    g.clearRect(0, 0, TW, TH);
    g.fillStyle = active ? CREAM : RED;
    g.save(); g.translate(x0, (TH - icon) / 2); g.scale(icon / 24, icon / 24);
    g.fill(new Path2D(ICONS[b.p.icon] || ICONS.dot), 'evenodd'); g.restore();
    let size = 128;
    do g.font = `${size}px "Fraunces Soft", Georgia, serif`; while (g.measureText(label).width > room && (size -= 3) > 50);
    g.textBaseline = 'alphabetic';
    g.fillText(label, tx, TH * .53);
    g.font = '700 62px Gabarito, system-ui, sans-serif';
    g.fillText(sub, tx + 3, TH * .81);
    tex.needsUpdate = true;
  }
}

// The big red arrow on top always points at the place you face or picked. Nothing stands in front of it.
const VY = TOP + 1.12;
add(new THREE.CylinderGeometry(.06, .06, .5, 20), redMat, VY - .2);
const vane = makeBoard({ ...data.points[0], id: '', color: '#e0112f' }, true);
vane.at = null;

let boards = [];
function refresh() {                                 // position or language changed
  const all = data.points.map(p => ({ p, ...measure(state.pos, p) })).sort((a, b) => a.dist - b.dist).slice(0, N);
  const keep = new Set(all.map(a => a.p.id));
  boards = boards.filter(b => keep.has(b.p.id) || (post.remove(b.yaw), false));
  all.forEach((a, i) => {
    let b = boards.find(b => b.p.id === a.p.id);
    const fresh = !b;
    if (fresh) boards.push(b = makeBoard(a.p));
    b.dist = a.dist; b.bearing = a.bearing; b.slot = i;
    b.yTo = TOP - i * GAP; b.scaleTo = 1.1 - .2 * i / Math.max(1, N - 1);   // nearest on top, and biggest
    if (fresh) { b.y = b.yTo; b.scale = b.scaleTo; }
    paint(b, state.faced === b.p.id);
  });
  $('list').replaceChildren(...all.map(a => { const li = document.createElement('li'); li.textContent = `${a.p.name[lang]}: ${metres(a.dist)}`; return li; }));
}

/* ---------- layout ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer?.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer?.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

function aimCamera() {
  const e = state.tilt * RAD, tan = Math.tan(camera.fov / 2 * RAD);
  const tall = innerHeight, below = state.started ? 135 : innerWidth < 800 && tall > 480 ? $('intro').offsetHeight : 0;
  const high = (VY + .3) * Math.cos(e) + 1.7 * Math.sin(e), low = (TOP + .5) * Math.cos(e) + 1.7 * Math.sin(e);
  const head = state.started ? 78 : 26, room = Math.max(tall * .3, tall - below - head);
  const span = (high + low) * (state.started ? 1 : .72);     // the intro may crop the lower boards
  const need = Math.max(3.3 / camera.aspect, span / 2 * tall / room);
  const d = need / tan + 1.2, unit = 2 * need / tall;
  const slack = Math.max(0, room - span / unit) / 2;          // centre in the space above the card
  const shift = need - high - (head + slack) * unit;
  camera.position.set(0, Math.sin(e) * d, Math.cos(e) * d);
  camera.lookAt(0, 0, 0);
  camera.translateY(-shift);
}

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const ease = k => 1 - Math.exp(-dt * k);
  if (!state.started && !calm) state.target -= dt * 9;
  if (state.compass && !dragging) state.peek *= 1 - ease(3);
  state.heading += wrap(state.target + state.peek - state.heading) * ease(state.compass ? 9 : 14);
  state.tilt += (state.tiltTarget - state.tilt) * ease(7);
  post.rotation.y = state.heading * RAD;

  // which board are we facing?
  let best = null, bestA = 22;
  for (const b of boards) {
    b.rel = wrap(b.bearing - state.heading);
    const a = Math.abs(b.rel) - (b.p.id === state.faced ? 5 : 0);
    if (b.dist >= 25 && a < bestA) { bestA = a; best = b.p.id; }
  }
  const active = state.started ? state.pinned || best : null;
  if (active !== state.faced) {
    state.faced = active;
    if (state.compass && best) navigator.vibrate?.(12);
  }
  const lean = Math.max(state.tilt, 28) * RAD;
  const swing = b => {
    // Each board rolls around its axle so its lettering stays towards the viewer, even when it points
    // straight ahead. It swaps to its other face, with slack, so text never reads upside down.
    const s = Math.sin(b.rel * RAD);
    if (b.side * s < -.12) b.side = -b.side;
    const phi = Math.atan2(-b.side * Math.sin(lean), b.side * Math.cos(lean) * s);
    b.phi += wrap((phi - b.phi) / RAD) * RAD * ease(calm ? 60 : 10);
    b.roll.rotation.x = b.phi;
  };
  const goal = target(active);
  if (goal) {
    if (vane.at === null) vane.at = goal.bearing;
    vane.at += wrap(goal.bearing - vane.at) * ease(7);
    vane.rel = wrap(vane.at - state.heading);
    vane.p = goal.p; vane.dist = goal.dist;
    paint(vane, true); swing(vane);
    vane.yaw.position.y = VY;
    vane.yaw.rotation.y = (90 - vane.at) * RAD;
    vane.roll.scale.setScalar(1.12);
  }
  for (const b of boards) {
    const on = b.p.id === active;
    paint(b, on);
    b.on += ((on ? 1 : 0) - b.on) * ease(12);
    b.y += (b.yTo - b.y) * ease(5);
    b.scale += (b.scaleTo - b.scale) * ease(5);
    b.mat.color.copy(b.base).lerp(b.hot, b.on);
    swing(b);
    b.yaw.position.y = b.y;
    b.yaw.rotation.y = (90 - b.bearing) * RAD;
    b.roll.scale.setScalar(b.scale);
  }
  hud(active);
  aimCamera();
  renderer?.render(scene, camera);
}

const target = id => boards.find(b => b.p.id === id) || boards.find(b => b.dist >= 25) || boards[0];
let hudKey = '';
function hud(id) {
  if (!state.started) return;
  const b = target(id);
  const here = b.dist < 25, hit = here || Math.abs(b.rel) <= 12, deg = Math.round(Math.abs(b.rel) / 5) * 5;
  $('turn').firstElementChild.style.transform = `rotate(${here ? 180 : b.rel}deg)`;
  const min = minutes(b.dist), ice = min < 6 ? 0 : Math.round(min / 8);     // one ice cream lasts about 8 minutes
  const key = [b.p.id, hit, deg, b.rel > 0, metres(b.dist), lang, state.pinned].join();
  if (key === hudKey) return;
  hudKey = key;
  $('card').className = hit ? 'hit' : '';
  $('hint').textContent = here ? t('here') : hit ? t('ahead') : t(b.rel > 0 ? 'right' : 'left', deg);
  $('name').textContent = b.p.name[lang];
  $('meta').textContent = here ? '' : [metres(b.dist), lang === 'lt' ? `${min} min.` : t('walk', min), ice <= 5 && t('ice', ice)].filter(Boolean).map(x => x.replaceAll(' ', '\u00a0')).join(' · ');
  $('unpin').hidden = !state.pinned;
}

/* ---------- touch: drag to turn, tap to pick ---------- */
let dragging = false, sx, sy, moved;
const ray = new THREE.Raycaster();
canvas.addEventListener('pointerdown', e => { dragging = true; moved = 0; sx = e.clientX; sy = e.clientY; canvas.setPointerCapture(e.pointerId); closeSheet(); });
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const dx = e.clientX - sx, dy = e.clientY - sy; sx = e.clientX; sy = e.clientY;
  moved += Math.abs(dx) + Math.abs(dy);
  if (state.compass) state.peek -= dx * .45;
  else { state.target -= dx * .45; state.tiltTarget = clamp(state.tiltTarget + dy * .15, 28, 62); }
});
const drop = e => {
  if (!dragging) return;
  dragging = false;
  if (e.type === 'pointercancel' || moved > 8 || !state.started) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  const id = ray.intersectObjects(boards.map(b => b.body))[0]?.object.userData.board;
  if (id) state.pinned = state.pinned === id ? null : id;
};
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);
$('unpin').onclick = () => { state.pinned = null; };
addEventListener('keydown', e => {
  const k = { ArrowLeft: -10, ArrowRight: 10 }[e.key];
  if (k) state[state.compass ? 'peek' : 'target'] += k;
  if (e.key === 'Escape') { closeSheet(); state.pinned = null; }
});

/* ---------- compass ----------
   Heading is taken from where the phone's top edge and back point together, so it stays steady
   from lying flat in the palm to standing upright. */
let absolute = false, offset = null;
function onOrientation(e) {
  if (e.alpha == null || e.beta == null) return;
  const ios = typeof e.webkitCompassHeading === 'number';
  if (!ios) {
    if (e.type === 'deviceorientationabsolute' || e.absolute) absolute = true; else return;   // relative angles know no north
    if (e.type === 'deviceorientation' && 'ondeviceorientationabsolute' in window) return;
  }
  const [a, b, g] = [e.alpha, e.beta, e.gamma || 0].map(v => v * RAD);
  const [sA, cA, sB, cB, sG, cG] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(g), Math.cos(g)];
  const scr = (screen.orientation?.angle ?? window.orientation ?? 0) * RAD, su = Math.sin(scr), cu = Math.cos(scr);
  const X = [cA * cG - sA * sB * sG, sA * cG + cA * sB * sG], Y = [-sA * cB, cA * cB];
  const Z = [cA * sG + sA * sB * cG, sA * sG - cA * sB * cG];
  const fx = X[0] * su + Y[0] * cu - Z[0], fy = X[1] * su + Y[1] * cu - Z[1];
  let h = Math.atan2(fx, fy) / RAD;
  if (ios) {                                        // iOS: alpha drifts, so anchor it to the real compass
    if (e.webkitCompassAccuracy < 0) return;
    const top = Math.atan2(Y[0], Y[1]) / RAD, o = wrap(e.webkitCompassHeading - top);
    if (offset === null) offset = o;
    else if (Math.abs(e.beta) < 65) offset += wrap(o - offset) * .06;
    h += offset;
  }
  state.compass = true;
  state.target = h + (data.declination || 0);       // magnetic north to true north
  state.tiltTarget = 28 + 34 * Math.asin(clamp(cB * cG, 0, 1)) / (Math.PI / 2);   // flat phone looks from above
}
async function startCompass() {
  try {
    const D = window.DeviceOrientationEvent;
    if (D?.requestPermission && await D.requestPermission() !== 'granted') return false;
  } catch { return false; }
  addEventListener('deviceorientationabsolute', onOrientation);
  addEventListener('deviceorientation', onOrientation);
  await new Promise(r => setTimeout(r, 1800));
  return state.compass;
}

/* ---------- position ---------- */
let watch = null;
function startGps() {
  return new Promise(done => {
    if (!navigator.geolocation) return done(false);
    if (watch !== null) navigator.geolocation.clearWatch(watch);
    watch = navigator.geolocation.watchPosition(p => {
      const first = !state.gps;
      state.gps = { lat: p.coords.latitude, lng: p.coords.longitude }; state.acc = p.coords.accuracy;
      if (first && measure(state.gps, data.place).dist > 20000) state.live = false;
      if (state.live && (first || measure(state.pos, state.gps).dist > 6)) { state.pos = state.gps; refresh(); }
      bar(); done(true);
    }, () => done(!!state.gps), { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });
  });
}

/* ---------- interface ---------- */
let toastTimer;
const queue = [];
function toast(text) {
  if (text) queue.push(text);
  if (toastTimer || !queue.length) return;
  $('toast').textContent = queue.shift(); $('toast').className = 'on';
  toastTimer = setTimeout(() => { $('toast').className = ''; toastTimer = setTimeout(() => { toastTimer = null; toast(); }, 350); }, 4500);
}
function bar() {
  $('dot').className = state.live && state.gps ? 'live' : '';
  $('spotText').textContent = state.live ? (state.gps ? `${t('me')} ±${Math.round(state.acc)} m` : t('finding'))
    : data.points.find(p => p.id === state.spot).name[lang];
}
function words() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  $('lang').textContent = lang === 'lt' ? 'EN' : 'LT'; $('lang').ariaLabel = t('other');
  $('lang0').textContent = lang === 'lt' ? 'English' : 'Lietuviškai';
  $('unpin').ariaLabel = t('unpin');
  bar(); refresh(); if (!$('sheet').hidden) openSheet();
}
$('lang').onclick = $('lang0').onclick = () => { lang = lang === 'lt' ? 'en' : 'lt'; words(); };

function openSheet() {
  const mk = (label, on, fn) => { const b = document.createElement('button'); b.textContent = label; b.ariaPressed = on; b.onclick = () => { closeSheet(); fn(); }; return b; };
  $('spots').replaceChildren(
    mk(t('gps'), state.live, async () => {
      state.live = true; bar();
      if (state.gps) { state.pos = state.gps; refresh(); }
      else if (!await startGps()) { state.live = false; toast(t('noGps')); bar(); }
    }),
    ...data.points.map(p => mk(p.name[lang], !state.live && state.spot === p.id, () => { state.live = false; standAt(p); })));
  $('sheet').hidden = false; $('spot').ariaExpanded = true;
}
function closeSheet() { $('sheet').hidden = true; $('spot').ariaExpanded = false; }
function standAt(p) { state.spot = p.id; state.pos = { lat: p.lat, lng: p.lng }; if (state.pinned === p.id) state.pinned = null; refresh(); bar(); }
$('spot').onclick = () => $('sheet').hidden ? openSheet() : closeSheet();

function begin() {
  state.started = true; state.target = wrap(state.target);
  $('intro').hidden = true; $('bar').hidden = false; $('card').hidden = false; bar();
  const lock = () => document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').catch(() => {});
  lock(); document.addEventListener('visibilitychange', lock);
}
$('go').onclick = async () => {
  state.live = true;
  const compass = startCompass(), gps = startGps();      // both inside the tap, or iOS refuses
  begin();
  compass.then(ok => toast(t(ok ? 'wave' : 'noCompass')));
  if (!await gps) { state.live = false; toast(t('noGps')); bar(); }
  else if (!state.live) toast(t('far', Math.round(measure(state.gps, data.place).dist / 1000)));
};
$('demo').onclick = () => { state.target = 250; begin(); toast(t('drag')); };

/* ---------- go ---------- */
if (renderer) {
  const [top, bottom, light, power] = sky();
  document.body.style.setProperty('--top', top); document.body.style.setProperty('--bot', bottom);
  document.querySelector('meta[name=theme-color]').content = top;
  sun.color.set(light); sun.intensity = power;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .42;
}
words(); resize(); requestAnimationFrame(frame);
