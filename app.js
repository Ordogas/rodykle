import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { createSky, sunAt, fetchWeather, FAKE_SUN, FAKE_WEATHER } from './sky.js?v=3';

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
    here: 'Tu jau čia', min: m => `${m} min.`, hrs: h => `${h} val.`,
    wx: { clear: 'Giedra', cloud: 'Debesuota', rain: 'Lyja', snow: 'Sninga', fog: 'Rūkas', storm: 'Perkūnija' },
    ice: n => n < 1 ? 'pusė porcijos ledų' : `${ICE[n]} ledai`,
    noGps: 'GPS neveikia. Pasirink, kur stovi.', noCompass: 'Kompaso nėra. Suk kelrodį pirštu.',
    far: (km, at) => `Iki Palangos ${km} km. Kol kas rodau taip, lyg stovėtum čia: ${at}.`,
    saved: 'Asmeninis taškas išsaugotas tik šiame telefone.', forgot: 'Asmeninis taškas pašalintas.', home: 'Namai',
    wave: 'Pamojuok telefonu aštuoniuke, kad kompasas būtų tikslesnis.',
    drag: 'Suk kelrodį pirštu. Paliesk lentelę, kad ją pasirinktum.',
    finding: 'Ieškau tavęs…', me: 'Tavo vieta (apytiksliai)', demoAt: 'Bandomoji vieta', unpin: 'Atšaukti pasirinkimą', other: 'Switch to English',
    infoTitle: 'Apie duomenis', close: 'Aišku', infoWx: 'Orai', infoWxText: 'Dangus rodo tikrą orą ir saulės aukštį. Duomenys:',
    infoAdr: 'Adresas', infoAdrText: 'Apytikslis, pagal artimiausią pastatą ar gatvę. Duomenys:',
    infoPos: 'Tavo vieta', infoPosText: 'Kryptys skaičiuojamos tavo telefone. Adresui rasti vieta siunčiama „OpenStreetMap“, o orams – suapvalinta iki maždaug 1 km. Mes jos nesaugome.',
    infoCmp: 'Kompasas', infoCmpText: 'Jei rodo ne ten, pamojuok telefonu aštuoniuke ir atsitrauk nuo metalo ar magnetinio dėklo.'
  },
  en: {
    intro: 'Turn your phone and the signpost shows real directions around Palanga.',
    go: 'Show me the way', demo: 'Try without GPS', where: 'Where are you standing?', gps: 'My location (GPS)',
    ahead: 'Straight ahead', right: d => `Turn right ${d}°`, left: d => `Turn left ${d}°`,
    here: 'You are here', min: m => `${m} min walk`, hrs: h => `${h} h walk`,
    wx: { clear: 'Clear', cloud: 'Cloudy', rain: 'Rain', snow: 'Snow', fog: 'Fog', storm: 'Thunderstorm' },
    ice: n => n < 1 ? 'half an ice cream' : n === 1 ? 'one ice cream' : `${n} ice creams`,
    noGps: 'No GPS. Pick where you are standing.', noCompass: 'No compass here. Drag to turn the signpost.',
    far: (km, at) => `Palanga is ${km} km away. For now it shows the view from ${at}.`,
    saved: 'Private pin saved on this phone only.', forgot: 'Private pin removed.', home: 'Home',
    wave: 'Wave your phone in a figure 8 to sharpen the compass.',
    drag: 'Drag to turn the signpost. Tap a board to pick it.',
    finding: 'Finding you…', me: 'Your location (approx.)', demoAt: 'Test location', unpin: 'Clear selection', other: 'Perjungti į lietuvių kalbą',
    infoTitle: 'About the data', close: 'Got it', infoWx: 'Weather', infoWxText: 'The sky shows the real weather and sun height. Data:',
    infoAdr: 'Address', infoAdrText: 'Approximate, from the nearest building or street. Data:',
    infoPos: 'Your location', infoPosText: 'Directions are worked out on your phone. Your position goes to OpenStreetMap to find the address, and to the weather service rounded to about 1 km. We do not store it.',
    infoCmp: 'Compass', infoCmpText: 'If it points the wrong way, wave your phone in a figure 8 and step away from metal or a magnetic case.'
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
  cart: 'M0 2h4.200l1 3H23l-2.600 10H7.200L3 4.500H0zM9 17.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM18 17.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z',
  fruit: 'M12 7c5-3 10 0 10 6 0 5-4 10-7 10-1.200 0-2-.6-3-.6s-1.800.6-3 .6c-3 0-7-5-7-10 0-6 5-9 10-6zM11.500 5.500C11.500 2.500 14 .5 17.500.5c0 3-2.500 5-6 5z',
  note: 'M8 3l14-3v16a4 4 0 1 1-3-3.900V6L11 7.800V19a4 4 0 1 1-3-3.900z',
  pot: 'M10 1h4v3h7v3H3V4h7zM4 8.500h16V19a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM0 10h3v4H0zM21 10h3v4h-3z',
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
const walk = d => { const m = minutes(d); return d > 20000 ? '' : m < 90 ? t('min', m) : t('hrs', Math.round(m / 60)); };
const minutes = d => Math.max(1, Math.round(d * 1.25 / 80));  // streets are ~25% longer than a straight line

/* ---------- data: the hosting website supplies this ---------- */
const data = await (await fetch(params.get('points') || 'points.json', { cache: 'no-cache' })).json();

/* A private pin (home, say) must never sit in points.json, which everyone can read. Open the site once
   with #pin=LAT,LNG and it is kept in this browser only. #pin=off forgets it. */
let pinNews = '';
{
  const m = location.hash.match(/^#pin=(off|(-?[\d.]+),(-?[\d.]+))$/);
  try {
    if (m) {
      history.replaceState(null, '', location.pathname + location.search);
      if (m[1] === 'off') { localStorage.removeItem('rodykle-pin'); pinNews = 'forgot'; }
      else if (Math.abs(m[2]) <= 90 && Math.abs(m[3]) <= 180) { localStorage.setItem('rodykle-pin', JSON.stringify([+m[2], +m[3]])); pinNews = 'saved'; }
    }
    const pin = JSON.parse(localStorage.getItem('rodykle-pin'));
    if (pin) data.points.push({ id: 'private', icon: 'house', color: '#ffb9dc', lat: pin[0], lng: pin[1], name: { lt: T.lt.home, en: T.en.home } });
  } catch { /* storage blocked: public pins only */ }
}
const start = data.points.find(p => p.id === data.start) || data.points[0];
await Promise.all([document.fonts.load('80px "Fraunces Soft"', 'Aąčęėįšųūž'), document.fonts.load('700 40px Gabarito', 'Aąčęėįšųūž0')]).catch(() => {});

const state = {
  pos: { lat: start.lat, lng: start.lng }, spot: start.id,   // simulated until GPS answers
  gps: null, acc: 0, live: false, started: false,
  heading: 0, target: 300, peek: 0, tilt: 27, tiltTarget: 27, compass: false,
  pinned: null, faced: null, address: ''
};

/* ---------- sky: real sun and live weather, in sky.js ---------- */
const sky = createSky($('sky'), $('fall'), calm);
let weather = null, weatherAt = null;
function setSun() { sky.set(FAKE_SUN[params.get('sky')] || sunAt(state.pos.lat, state.pos.lng)); }
async function setWeather() {
  setSun();
  if (weatherAt && Date.now() - weatherAt.time < 9e5 && measure(weatherAt, state.pos).dist < 5000) return;
  weatherAt = { ...state.pos, time: Date.now() };
  try { weather = FAKE_WEATHER[params.get('weather')] || await fetchWeather(state.pos); sky.set(weather); }
  catch { weatherAt.time -= 8e5; }                            // no forecast: keep the plain sky, retry soon
  bar();
}
setInterval(setWeather, 60000);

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
add(new THREE.CylinderGeometry(R, R, 40, 48), gloss('#fff3e2'), TOP + GAP + .3 - 20);
{ // domed cap
  const p = [[0, .2], [.1, .2], [.19, .17], [.235, .1], [.24, .02], [.24, -.1], [.21, -.13], [0, -.13]].map(a => new THREE.Vector2(...a)).reverse();
  add(new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(40), 48), redMat, TOP + GAP + .42);
}

/* ---------- boards ---------- */
// Nearest board is L long; the farthest stretches 30% more, the rest in between by distance.
const L = 2.62, STRETCH = .3, H = 0.56, TIP = 0.34, DEPTH = 0.05, SIZE = 1.1, PPU = 519;
const LMAX = L * (1 + STRETCH), faceW = LMAX - TIP * .45, TW = Math.round(faceW * PPU), TH = Math.round(H * PPU);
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
const faceGeo = new THREE.PlaneGeometry(faceW, H);
faceGeo.translate(faceW / 2, 0, 0);
const clampGeo = new THREE.CylinderGeometry(R + .05, R + .05, .3, 48);
const axleGeo = new THREE.CylinderGeometry(.075, .075, .18, 20).rotateZ(Math.PI / 2);

function makeBoard(p) {
  const yaw = new THREE.Group(), roll = new THREE.Group();
  post.add(yaw); yaw.add(roll);
  const mat = gloss(p.color);
  add(clampGeo, mat, 0, yaw);
  add(axleGeo, mat, 0, yaw).position.x = R + .07;
  roll.position.x = R + .13;
  roll.scale.setScalar(SIZE);
  const body = add(bodyGeo.clone(), mat, 0, roll);
  const sides = [1, -1].map(s => {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(faceGeo, new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.receiveShadow = true;
    const z = DEPTH / 2 + .0195;
    if (s < 0) { m.rotation.y = Math.PI; m.position.set(faceW, 0, -z); } else m.position.z = z;
    roll.add(m);
    return { c, tex, s };
  });
  body.userData.board = p.id;
  return { p, yaw, roll, body, mat, sides,  y: 0, len: L, cutAt: L, slot: 0, drawn: '', dist: 0, bearing: 0 };
}

// Only the pointed end moves, so the arrow head and corners never distort.
function stretch(b, len) {
  if (Math.abs(len - b.cutAt) < .002) return;
  const pos = b.body.geometry.attributes.position, d = len - b.cutAt, mid = L / 2;
  for (let i = 0; i < pos.count; i++) if (pos.getX(i) > mid) pos.setX(i, pos.getX(i) + d);
  pos.needsUpdate = true; b.body.geometry.computeBoundingSphere(); b.cutAt = len;
}

function paint(b, active) {
  const label = b.p.name[lang] || Object.values(b.p.name)[0];
  const sub = b.dist < 25 ? t('here') : [metres(b.dist), walk(b.dist)].filter(Boolean).join('  ·  ');
  const gap = Math.round((LMAX - b.cutAt) * PPU);
  const key = label + sub + active + gap;
  if (key === b.drawn) return;
  b.drawn = key;
  for (const { c, tex, s } of b.sides) {
    const g = c.getContext('2d'), icon = 150, pad = 62;
    // the reverse face runs from the tip to the pole, so its content starts after the point
    const x0 = s > 0 ? pad : pad + 95 + gap, tx = x0 + icon + 44, room = TW - tx - (s > 0 ? 125 + gap : 64);
    g.clearRect(0, 0, TW, TH);
    g.fillStyle = active ? CREAM : RED;
    g.save(); g.translate(x0, (TH - icon) / 2); g.scale(icon / 24, icon / 24);
    g.fill(new Path2D(ICONS[b.p.icon] || ICONS.dot), 'evenodd'); g.restore();
    let size = 128;
    do g.font = `${size}px "Fraunces Soft", Georgia, serif`; while (g.measureText(label).width > room && (size -= 3) > 50);
    g.textBaseline = 'alphabetic';
    g.fillText(label, tx, TH * .52);
    g.font = '700 72px Gabarito, system-ui, sans-serif';
    g.fillText(sub, tx + 3, TH * .83);
    tex.needsUpdate = true;
  }
}

// The red board on top is mounted like the rest, and points at the place you face or picked.
const VY = TOP + GAP;
const vane = makeBoard({ ...data.points[0], id: '', color: '#e0112f' });
vane.at = null;

let boards = [];
function refresh() {                                 // position or language changed
  const all = data.points.map(p => ({ p, ...measure(state.pos, p) })).sort((a, b) => a.dist - b.dist).slice(0, N);
  const keep = new Set(all.map(a => a.p.id));
  const far = all.at(-1).dist, near = all[0].dist;
  boards = boards.filter(b => keep.has(b.p.id) || (post.remove(b.yaw), false));
  all.forEach((a, i) => {
    let b = boards.find(b => b.p.id === a.p.id);
    const fresh = !b;
    if (fresh) boards.push(b = makeBoard(a.p));
    b.dist = a.dist; b.bearing = a.bearing; b.slot = i;
    b.yTo = TOP - i * GAP;                                   // nearest on top
    b.lenTo = L * (1 + STRETCH * (a.dist - near) / Math.max(1, far - near));
    if (fresh) { b.y = b.yTo; stretch(b, b.len = b.lenTo); }
    paint(b, false);
  });
  if (state.started) { setWeather(); findAddress(); }
  $('list').replaceChildren(...all.map(a => { const li = document.createElement('li'); li.textContent = `${a.p.name[lang]}: ${metres(a.dist)}`; return li; }));
}

/* ---------- layout ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer?.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer?.setSize(w, h, false);
  sky.resize();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

function aimCamera() {
  const e = state.tilt * RAD, tan = Math.tan(camera.fov / 2 * RAD);
  const tall = innerHeight, below = state.started ? 135 : innerWidth < 800 && tall > 480 ? $('intro').offsetHeight : 0;
  const high = (VY + .5) * Math.cos(e) + 1.7 * Math.sin(e), low = (TOP + .5) * Math.cos(e) + 1.7 * Math.sin(e);
  const head = state.started ? 78 : 26, room = Math.max(tall * .3, tall - below - head);
  const span = (high + low) * (state.started ? 1 : .72);     // the intro may crop the lower boards
  const need = Math.max(4.1 / camera.aspect, span / 2 * tall / room);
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
  const goal = target(active);
  if (goal) {
    if (vane.at === null) vane.at = goal.bearing;
    vane.at += wrap(goal.bearing - vane.at) * ease(7);
    vane.p = goal.p; vane.dist = goal.dist;
    vane.len += (goal.len - vane.len) * ease(7);
    stretch(vane, vane.len); paint(vane, true);
    vane.yaw.position.y = VY;
    vane.yaw.rotation.y = (90 - vane.at) * RAD;
  }
  for (const b of boards) {
    b.y += (b.yTo - b.y) * ease(5);
    b.len += (b.lenTo - b.len) * ease(5);
    stretch(b, b.len); paint(b, false);
    b.yaw.position.y = b.y;
    b.yaw.rotation.y = (90 - b.bearing) * RAD;
  }
  const light = sky.draw(state.heading, dt);
  sun.color.setRGB(...light.color.map(v => v / 255), THREE.SRGBColorSpace);
  sun.intensity = light.power; scene.environmentIntensity = light.ambient;
  sun.position.x += (light.side * 9 - sun.position.x) * ease(4);      // shadows swing as you turn past the sun
  for (const b of [vane, ...boards]) { b.mat.clearcoat = .45 + .55 * light.wet; b.mat.roughness = .62 - .3 * light.wet; }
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
  $('meta').textContent = here ? '' : [metres(b.dist), walk(b.dist), ice <= 5 && t('ice', ice)].filter(Boolean).map(x => x.replaceAll(' ', '\u00a0')).join(' · ');
  $('unpin').hidden = !state.pinned;
}

/* ---------- touch: drag to turn, tap to pick ---------- */
let dragging = false, sx, sy, moved;
const ray = new THREE.Raycaster();
canvas.addEventListener('pointerdown', e => { dragging = true; moved = 0; sx = e.clientX; sy = e.clientY; canvas.setPointerCapture(e.pointerId); closeSheet(); closeInfo(); });
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const dx = e.clientX - sx, dy = e.clientY - sy; sx = e.clientX; sy = e.clientY;
  moved += Math.abs(dx) + Math.abs(dy);
  if (state.compass) state.peek -= dx * .45;
  else { state.target -= dx * .45; state.tiltTarget = clamp(state.tiltTarget + dy * .15, 25, 52); }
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
  if (e.key === 'Escape') { closeSheet(); closeInfo(); state.pinned = null; }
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
  state.tiltTarget = 25 + 27 * Math.asin(clamp(cB * cG, 0, 1)) / (Math.PI / 2);   // flat phone looks from above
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
const WX = {
  clear: '<circle cx="12" cy="12" r="6.500"/><path d="M12 0v3.500M12 20.500V24M0 12h3.500M20.500 12H24M3.500 3.500 6 6M18 18l2.500 2.500M20.500 3.500 18 6M6 18l-2.500 2.500" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/>',
  night: '<path d="M10 2a10 10 0 1 0 12 12A8.500 8.500 0 0 1 10 2z"/>',
  cloud: '<path d="M7 20a5.500 5.500 0 0 1-.5-11 7 7 0 0 1 13.300 2A4.600 4.600 0 0 1 19 20z"/>',
  fall: '<path d="M7 15a5 5 0 0 1-.5-10A6.500 6.500 0 0 1 19 7a4 4 0 0 1-.5 8z"/>',
  fog: '<path d="M3 6h18M1 12h18M5 18h18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
};
WX.rain = WX.fall + '<path d="M8 18l-1.500 4M13 18l-1.500 4M18 18l-1.500 4" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>';
WX.snow = WX.fall + '<circle cx="7" cy="20" r="1.700"/><circle cx="12.500" cy="21.500" r="1.700"/><circle cx="18" cy="20" r="1.700"/>';
WX.storm = WX.fall + '<path d="M13 13.500 8.500 20H12l-1 4 5.500-6.500H13z"/>';

function bar() {
  $('dot').className = state.live && state.gps ? 'live' : '';
  $('spotTop').textContent = state.live ? (state.gps ? t('me') : t('finding')) : t('demoAt');
  $('spotText').textContent = state.address || (state.live ? (state.gps ? `±${Math.round(state.acc)} m` : '') : data.points.find(p => p.id === state.spot).name[lang]);
  $('wx').hidden = !weather;
  if (weather) {
    $('wxIcon').innerHTML = WX[weather.kind === 'clear' && sky.goal.alt < -1 ? 'night' : weather.kind];
    $('wxTemp').textContent = `${Math.round(weather.temp)}°`.replace('-', '\u2212');
    $('wx').ariaLabel = `${t('wx')[weather.kind]}, ${Math.round(weather.temp)}°`;
  }
}

/* Approximate street address, OpenStreetMap Nominatim. Its public server allows one request a second
   for the whole site, so ask only after a real move and remember answers. For a busy launch, put your
   own geocoder's address in points.json as "geocoder". */
const known = new Map();
let asked = null, askTimer = null;
function findAddress(force) {
  if (params.get('address') === 'off') return;
  if (!force && asked && measure(asked, state.pos).dist < 60) return;
  if (asked && measure(asked, state.pos).dist >= 60) state.address = '';
  clearTimeout(askTimer);
  askTimer = setTimeout(async () => {
    const pos = asked = { ...state.pos }, id = `${lang} ${pos.lat.toFixed(4)} ${pos.lng.toFixed(4)}`;
    if (!known.has(id)) try {
      const r = await fetch(`${data.geocoder || 'https://nominatim.openstreetmap.org/reverse'}?format=jsonv2&zoom=18&lat=${pos.lat.toFixed(5)}&lon=${pos.lng.toFixed(5)}&accept-language=${lang}`);
      const a = (await r.json()).address || {}, city = a.city || a.town || a.village || '';
      const street = [a.road || a.pedestrian || a.footway || a.suburb, a.house_number].filter(Boolean).join(' ');
      known.set(id, measure(pos, data.place).dist > 20000 ? [street, city].filter(Boolean).join(', ') : street || city);
    } catch { asked = null; return; }
    if (measure(pos, state.pos).dist < 60) { state.address = known.get(id); bar(); }
  }, 1200);
}

function words() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  $('lang').textContent = lang === 'lt' ? 'EN' : 'LT'; $('lang').ariaLabel = t('other');
  $('lang0').textContent = lang === 'lt' ? 'English' : 'Lietuviškai';
  $('unpin').ariaLabel = t('unpin'); $('infoBtn').ariaLabel = t('infoTitle');
  bar(); refresh(); if (state.started) findAddress(true); if (!$('sheet').hidden) openSheet();
}
$('lang').onclick = $('lang0').onclick = () => { lang = lang === 'lt' ? 'en' : 'lt'; words(); };

function closeInfo() { $('info').hidden = true; $('infoBtn').ariaExpanded = false; }
$('infoBtn').onclick = () => { const open = $('info').hidden; closeSheet(); $('info').hidden = !open; $('infoBtn').ariaExpanded = open; };
$('infoClose').onclick = closeInfo;

function openSheet() {
  closeInfo();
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
  setWeather(); findAddress(true);
  $('intro').hidden = true; $('bar').hidden = false; $('infoBtn').hidden = false; $('card').hidden = false; bar();
  const lock = () => document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').catch(() => {});
  lock(); document.addEventListener('visibilitychange', lock);
}
$('go').onclick = async () => {
  state.live = true;
  const compass = startCompass(), gps = startGps();      // both inside the tap, or iOS refuses
  begin();
  compass.then(ok => toast(t(ok ? 'wave' : 'noCompass')));
  if (!await gps) { state.live = false; toast(t('noGps')); bar(); }
  else if (!state.live) toast(t('far', Math.round(measure(state.gps, data.place).dist / 1000), data.points.find(p => p.id === state.spot).name[lang]));
};
$('demo').onclick = () => { state.target = 250; begin(); toast(t('drag')); };

/* ---------- go ---------- */
if (renderer) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .42;
}
words(); resize(); setWeather();
if (pinNews) toast(t(pinNews)); requestAnimationFrame(frame);
