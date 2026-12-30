// The sky behind the signpost: real sun position, live weather, and it turns with the compass.
const RAD = Math.PI / 180;
const wrap = d => ((d + 540) % 360 + 360) % 360 - 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;

/* ---------- sun ---------- */
export function sunAt(lat, lng, now = new Date()) {
  const day = (now - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
  const dec = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365) * RAD, la = lat * RAD;
  const h = (now.getUTCHours() + now.getUTCMinutes() / 60 + lng / 15 - 12) * 15 * RAD;
  return {
    alt: Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h)) / RAD,
    az: Math.atan2(-Math.cos(dec) * Math.sin(h), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.cos(h) * Math.sin(la)) / RAD
  };
}
export const FAKE_SUN = { day: { alt: 32, az: 170 }, gold: { alt: 2, az: 255 }, dusk: { alt: -6, az: 275 }, night: { alt: -25, az: 330 } };

/* ---------- weather, Open-Meteo ---------- */
export const FAKE_WEATHER = {
  clear: { kind: 'clear', cloud: .05, wet: 0, temp: 24, wind: 8, dir: 270 }, cloud: { kind: 'cloud', cloud: .75, wet: 0, temp: 14, wind: 22, dir: 270 },
  rain: { kind: 'rain', cloud: 1, wet: .7, temp: 9, wind: 28, dir: 250 }, snow: { kind: 'snow', cloud: .95, wet: .6, temp: -3, wind: 12, dir: 300 },
  fog: { kind: 'fog', cloud: .8, wet: 0, temp: 5, wind: 3, dir: 200 }, storm: { kind: 'storm', cloud: 1, wet: 1, temp: 17, wind: 45, dir: 230 }
};
export async function fetchWeather({ lat, lng }) {
  const q = 'temperature_2m,weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m';
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}&current=${q}`);
  if (!r.ok) throw Error(r.status);
  const c = (await r.json()).current, w = c.weather_code;
  const kind = w >= 95 ? 'storm' : (w >= 71 && w <= 77) || w === 85 || w === 86 ? 'snow' : w >= 51 ? 'rain'
    : w === 45 || w === 48 ? 'fog' : c.cloud_cover > 45 ? 'cloud' : 'clear';
  const falls = kind === 'rain' || kind === 'snow' || kind === 'storm';
  return { kind, cloud: clamp(c.cloud_cover / 100, falls ? .75 : 0, 1), wet: falls ? clamp(.35 + c.precipitation / 3, .35, 1) : 0, temp: c.temperature_2m, wind: c.wind_speed_10m, dir: c.wind_direction_10m };
}

/* ---------- colours by sun height: sky top, sky bottom, sunlight, stars ---------- */
const STOPS = [
  [-14, '#2a12a8', '#c93bd0', '#e6dcff', 1], [-6, '#5b2be0', '#ff7bb0', '#ffd9ea', .35],
  [1, '#ff5f8f', '#ffd36b', '#ffdfb0', 0], [6, '#3f9bff', '#ffd9a0', '#ffeccc', 0], [11, '#0b66ff', '#7fd3ff', '#fff6e6', 0]
].map(([a, ...c]) => [a, ...c.map(v => typeof v === 'string' ? hex(v) : v)]);
function palette(alt, cloud) {
  let i = STOPS.findIndex(s => s[0] > alt);
  if (i < 0) i = STOPS.length;
  const a = STOPS[Math.max(0, i - 1)], b = STOPS[Math.min(STOPS.length - 1, i)];
  const k = a === b ? 0 : (alt - a[0]) / (b[0] - a[0]);
  const light = clamp((alt + 9) / 16, 0, 1), g = Math.max(0, cloud - .3) / .7 * .82;
  // overcast colours: grape at night, plum and peach around sunset, soft blue by day
  const over = (n, s, d) => alt < 1 ? mix(hex(n), hex(s), clamp((alt + 12) / 13, 0, 1)) : mix(hex(s), hex(d), clamp((alt - 1) / 8, 0, 1));
  return {
    top: mix(mix(a[1], b[1], k), over('#2c2470', '#a24fc4', '#5d7fd8'), g),
    bot: mix(mix(a[2], b[2], k), over('#7a5cc0', '#ffb3a8', '#d5dcfa'), g),
    sun: mix(mix(a[3], b[3], k), [255, 255, 255], g * .6),
    stars: (a[4] + (b[4] - a[4]) * k) * clamp(1.1 - cloud * 1.2, 0, 1), light
  };
}

/* ---------- drawing ---------- */
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
const stars = Array.from({ length: 220 }, () => ({ az: rnd() * 360, y: rnd() * .75, r: .7 + rnd() * 1.7 }));
const clouds = Array.from({ length: 26 }, (_, i) => ({ az: (i * 137.5) % 360, y: .05 + rnd() * .55, s: .6 + rnd() * .75, v: i % 3, a: 0, d: .6 + rnd() * .8 }));
const drops = Array.from({ length: 170 }, () => ({ x: rnd(), y: rnd(), z: .45 + rnd() * .55, p: rnd() * 6.28 }));
const PUFFS = [[[60, 92, 38], [112, 66, 54], [172, 78, 46], [214, 98, 30]], [[52, 98, 30], [94, 76, 44], [150, 62, 58], [208, 90, 38]], [[70, 84, 44], [128, 78, 48], [184, 92, 36]]];

export function createSky(back, front, calm) {
  const B = back.getContext('2d'), F = front.getContext('2d');
  let W = 1, H = 1, sprites = [], tint = '', now = null, drift = 0, flash = 0, nextFlash = 5, fdirty = false;
  const goal = { alt: 20, az: 180, kind: 'clear', cloud: .1, wet: 0, wind: 8, dir: 270 };

  function resize() {
    W = innerWidth; H = innerHeight;
    const r = Math.min(devicePixelRatio, 1.5);
    for (const [c, g] of [[back, B], [front, F]]) { c.width = W * r; c.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); }
  }
  function puff(list, main, high) {
    const c = document.createElement('canvas'); c.width = 500; c.height = 260;
    const g = c.getContext('2d'); g.scale(2, 2);
    const shape = () => { g.beginPath(); for (const [x, y, r] of list) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.roundRect(22, 84, 206, 44, 22); };
    shape(); g.fillStyle = main; g.fill(); g.clip();
    g.translate(-9, -13); shape(); g.fillStyle = high; g.fill();
    return c;
  }
  function draw(heading, dt) {
    if (!now) now = { ...goal };
    const k = 1 - Math.exp(-dt * 1.6);
    for (const p of ['cloud', 'wet', 'wind']) now[p] += (goal[p] - now[p]) * k;
    now.alt += (goal.alt - now.alt) * k; now.az = goal.az; now.kind = goal.kind; now.dir = goal.dir;
    const pal = palette(now.alt, now.cloud), px = Math.max(W / 62, H / 110);        // pixels per degree of turning
    const X = az => W / 2 + wrap(az - heading) * px;

    const g = B.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(pal.top)); g.addColorStop(1, css(pal.bot));
    B.fillStyle = g; B.fillRect(0, 0, W, H);

    if (pal.stars > .02) {
      B.fillStyle = css([255, 246, 230], pal.stars);
      for (const s of stars) { const x = X(s.az); if (x > -5 && x < W + 5) { B.beginPath(); B.arc(x, s.y * H, s.r, 0, 7); B.fill(); } }
    }
    const show = clamp(1.25 - now.cloud * 1.15, 0, 1) * (now.kind === 'fog' ? .5 : 1), r = clamp(px * 8, 40, 90);
    const disc = (x, y, c, halo) => {
      if (x < -r * 3 || x > W + r * 3 || show < .03) return;
      for (const [m, a] of [[1.9, .16], [1.42, .24]]) { B.fillStyle = css(halo, a * show); B.beginPath(); B.arc(x, y, r * m, 0, 7); B.fill(); }
      B.fillStyle = css(c, show); B.beginPath(); B.arc(x, y, r, 0, 7); B.fill();
    };
    const up = a => H * (.62 - clamp(a, -20, 55) / 55 * .5);
    if (now.alt > -4) disc(X(now.az), up(now.alt), mix(hex('#ff4d5e'), hex('#ffe45c'), clamp(now.alt / 9, 0, 1)), hex('#fff1b8'));
    if (now.alt < -5) disc(X(150), H * .2, hex('#fff1d6'), hex('#ffb9ec'));

    const main = mix(mix(pal.bot, [255, 255, 255], .3 + .25 * pal.light), pal.top, .16 * now.cloud), high = mix(main, [255, 255, 255], .3 + .25 * pal.light);
    const key = [...main, ...high].map(v => Math.round(v / 6)).join();
    if (key !== tint) { tint = key; sprites = PUFFS.map(p => puff(p, css(main), css(high))); }
    // wind carries the clouds: a west wind (270) moves them towards the east
    if (!calm) drift += dt * (.15 + now.wind * .035);
    const cross = -Math.sin((now.dir - heading) * RAD);
    clouds.forEach((c, i) => {
      c.a += ((i < 2 + now.cloud * 24 ? 1 : 0) - c.a) * k;
      if (!calm) c.az += dt * cross * (.2 + now.wind * .04) * c.d;
      const x = X(c.az), w = 250 * c.s * clamp(H / 900, .7, 1.2) * (1 + now.cloud * .35);
      if (c.a > .02 && x > -w && x < W + w) { B.globalAlpha = c.a * .94; B.drawImage(sprites[c.v], x - w / 2, c.y * H - w * .2, w, w * .52); }
    });
    B.globalAlpha = 1;

    if (fdirty) { F.clearRect(0, 0, W, H); fdirty = false; }
    const lean = cross * clamp(now.wind / 45, 0, 1);
    if (now.wet > .03) {
      fdirty = true;
      const snow = now.kind === 'snow', n = drops.length * now.wet;
      for (let i = 0; i < n; i++) {
        const d = drops[i], c = i % 3 ? B : F;             // some falls behind the post, some in front
        const v = (snow ? .09 : 1.15) * d.z;
        if (!calm) { d.y += v * dt; d.x += lean * v * dt * (snow ? 1.5 : .55) * H / W; }
        if (d.y > 1.05) { d.y = -.05; d.x = Math.random(); }
        d.x = (d.x + 1) % 1;
        const x = d.x * W, y = d.y * H;
        if (snow) { c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(x + Math.sin(d.y * 9 + d.p) * 12, y, 1.6 + d.z * 3.4, 0, 7); c.fill(); }
        else { const l = 26 * d.z; c.strokeStyle = c === F ? 'rgba(255,255,255,.62)' : 'rgba(255,255,255,.5)'; c.lineWidth = 1.2 + d.z * 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - lean * l * .55, y - l); c.stroke(); }
      }
    }
    if (now.kind === 'fog') {
      fdirty = true;
      const f = F.createLinearGradient(0, H * .25, 0, H); f.addColorStop(0, css(pal.bot, 0)); f.addColorStop(1, css(mix(pal.bot, [255, 255, 255], .4), .72));
      F.fillStyle = f; F.fillRect(0, 0, W, H);
    }
    if (now.kind === 'storm' && !calm) {                    // one soft glow now and then, never a strobe
      nextFlash -= dt; if (nextFlash < 0) { flash = 1; nextFlash = 7 + Math.random() * 7; }
      flash = Math.max(0, flash - dt * 1.4);
      if (flash) { B.fillStyle = `rgba(255,240,200,${flash * .4})`; B.fillRect(0, 0, W, H); }
    }
    const src = now.alt > -5 ? now.az : 150;
    return { color: pal.sun, power: 2.5 - .5 * (1 - pal.light) * .6 - now.cloud * .75, ambient: .42 + now.cloud * .2, wet: now.kind === 'snow' ? 0 : now.wet, side: Math.sin(wrap(src - heading) * RAD), top: pal.top };
  }
  return { resize, draw, set: v => Object.assign(goal, v), goal };
}
