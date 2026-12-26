import { content, iconOf, palette, ready, see } from './content.js';
await ready;

// Scrolling moves one number, s, from 0 (the first screen) to 6 (contact). Everything on the stage follows it.
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- header ----------
const header = $('header'), now = $('.now'), sheet = $('.sheet'), named = $$('[data-n]');
let marks = [], cover = [0, 0], shown = -1;       // where each section starts, and the experience page's top and bottom
function paintHeader() {
  const y = scrollY, k = Math.max(0, marks.findLastIndex(top => top - y <= innerHeight * .45));
  header.classList.toggle('sheeted', cover[0] - y < 40 && cover[1] - y > 40);
  if (k === shown) return;
  shown = k; now.textContent = named[k].dataset.n; header.classList.toggle('on', k > 0);
}
// Measured when something changes size, never while scrolling, which has to stay quick.
function measure() {
  marks = named.map(x => x.offsetTop); cover = [sheet.offsetTop, sheet.offsetTop + sheet.offsetHeight]; shown = -1;
  paintHeader();
}
addEventListener('scroll', paintHeader, { passive: true });
addEventListener('resize', measure);
document.addEventListener('content', measure);
new ResizeObserver(measure).observe($('main'));
measure();

// ---------- 3D stage ----------
// Without WebGL, or on a very short screen, the plain page stays as it is.
const canvas = $('#stage');
const canDraw = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
const roomy = () => innerHeight >= 520;
const begin = () => {
  if (!roomy()) return addEventListener('resize', begin, { once: true });      // a phone on its side, until it is turned
  if (canDraw()) start().catch(e => { console.error(e); root.classList.remove('gl', 'ready'); });
};
begin();

async function start() {
  root.classList.add('gl');
  const T = await import('./vendor/three.min.js');
  const { SCREEN, FRONT, makeLetter, makeIcon, makePhone, makeWindow, makeBackdrop } = await import('./models.js');
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'high-performance' });
  const anchor = location.hash;
  if (anchor.length > 1) document.getElementById(anchor.slice(1))?.scrollIntoView();

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 10, 9000);
  const env = new T.PMREMGenerator(renderer);
  scene.environment = env.fromScene(new T.RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .5;
  const sun = new T.DirectionalLight('#fff', 1.75); sun.position.set(-.5, .9, 1); scene.add(sun);

  // ---------- pictures ----------
  let wake = () => {};
  const pics = {};
  // Pictures are unpacked in the background and handed to the graphics chip at once, not when they are first seen.
  const pic = (src, srgb, then) => pics[src] ??= (() => {
    const t = new T.Texture(), img = new Image();
    t.anisotropy = 4; t.flipY = false; if (srgb) t.colorSpace = T.SRGBColorSpace;
    img.src = src;
    img.decode().then(() => createImageBitmap(img)).then(bitmap => {
      t.image = bitmap; t.needsUpdate = true; renderer.initTexture(t); then?.(bitmap); wake();
    }).catch(() => console.warn('This picture could not be shown:', src.slice(0, 80)));
    return t;
  })();

  const drawn = paint => {
    const c = document.createElement('canvas'); c.width = 780; c.height = 1688;
    const t = new T.CanvasTexture(c); t.anisotropy = 4; t.flipY = false;
    t.redraw = () => { const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 390, 844); paint(g); t.needsUpdate = true; renderer.initTexture(t); };
    return t;
  };
  const text = (g, s, x, y, size, weight = 800, color = '#fff', align = 'center', family = 'Gabarito') => {
    g.font = `${weight} ${size}px ${family}, sans-serif`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y);
  };
  const status = (g, color) => {
    const time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]\.?m\.?/i, '');
    text(g, time, 30, 26, 15, 700, color, 'left', 'Figtree');
    g.fillStyle = color; g.beginPath(); g.roundRect(334, 14, 25, 13, 4); g.fill();
  };
  const homeScreen = drawn(g => {
    const [w0, w1, w2, w3] = palette.wall;
    g.fillStyle = w0; g.fillRect(0, 0, 390, 844);
    g.fillStyle = w1; g.beginPath(); g.arc(300, 250, 250, 0, 7); g.fill();
    g.fillStyle = w2; g.beginPath(); g.arc(300, 250, 150, 0, 7); g.fill();
    g.fillStyle = w3; g.beginPath(); g.ellipse(60, 900, 420, 330, 0, 0, 7); g.fill();
    status(g, '#fff');
    const d = new Date();
    text(g, d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]\.?m\.?/i, ''), 28, 142, 82, 900, '#fff', 'left');
    text(g, d.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' }), 32, 176, 20, 600, '#fff', 'left', 'Figtree');
    g.fillStyle = '#ffffff2b'; g.beginPath(); g.roundRect(18, 686, 354, 132, 38); g.fill();
    content.featured.forEach((a, i) => text(g, a.short, 81 + i * 114, 804, 14, 600, '#fff', 'center', 'Figtree'));
    content.apps.forEach((a, i) => text(g, a.short, 55 + i * 70, 556, 12.5, 600, '#fff', 'center', 'Figtree'));
  });
  const contactScreen = drawn(g => {
    const { ink, accent, deep, wall } = palette;
    g.fillStyle = wall[1]; g.fillRect(0, 0, 390, 844);
    g.fillStyle = accent; g.beginPath(); g.arc(195, 210, 112, 0, 7); g.fill();
    status(g, ink);
    text(g, 'DP', 195, 250, 116, 900, deep);
    text(g, 'Dhruv Patel', 195, 384, 46, 900, ink);
    text(g, content.intro.tagline, 195, 416, 19, 600, ink, 'center', 'Figtree');
    [['Email', accent, deep], ['LinkedIn', deep, ink], ['GitHub', deep, ink]].forEach(([n, b, c], i) => {
      g.fillStyle = b; g.beginPath(); g.roundRect(28, 456 + i * 84, 334, 70, 24); g.fill(); text(g, n, 195, 499 + i * 84, 24, 700, c, 'center', 'Figtree');
    });
  });
  const redraw = () => { homeScreen.redraw(); contactScreen.redraw(); wake(); };
  redraw();
  Promise.all(['900 40px Gabarito', '800 40px Gabarito', '700 20px Figtree', '600 20px Figtree'].map(f => document.fonts.load(f, 'Dhruv é'))).then(redraw, () => {});
  setInterval(redraw, 60000);

  // ---------- cast ----------
  const phone = makePhone(), win = makeWindow();
  const back = makeBackdrop();
  scene.add(back.mesh, phone.group, win.group);
  phone.group.rotation.order = 'YXZ';
  const screen = phone.screen.material.uniforms, wide_ = win.view.material.uniforms;
  screen.a.value = screen.b.value = homeScreen;

  const TILE_ORDER = [0, 1, 2, 3, 4, 1, 4, 0, 2, 3], tileInk = new T.Color(), nameInk = new T.Color();
  const letters = [...'DhruvPatel'].map((c, i) => {
    const l = makeLetter(c, '#fff');
    l.word = i < 5 ? 0 : 1; l.slot = { x: 55 + (i % 5) * 70, y: i < 5 ? 322 : 400, size: 56 };
    scene.add(l.group); return l;
  });
  // Each letter's place inside its word, in units of the letter size.
  const words = [0, 1].map(w => {
    let x = 0; const own = letters.filter(l => l.word === w);
    own.forEach(l => { l.dx = x + l.centre.x; x += l.width - .022; });
    own.forEach(l => l.dx -= x / 2);
    return x;
  });
  const icon = (x, y, size) => { const g = makeIcon(); g.slot = { x, y, size }; scene.add(g); return g; };
  const dock = [81, 195, 309].map(x => icon(x, 745, 72));
  const others = [0, 1, 2, 3, 4].map(i => icon(55 + i * 70, 506, 56));
  // The sides of an icon take the colour of its picture's top edge.
  const spot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const dress = (g, src) => {
    if (g.src === src) return; g.src = src;
    const face = pic(src, true, img => { spot.drawImage(img, img.width / 2, img.height * .03, 1, 1, 0, 0, 1, 1); face.edge = `rgb(${[...spot.getImageData(0, 0, 1, 1).data].slice(0, 3)})`; if (g.src === src) g.edge.set(face.edge); });
    g.front.map = face; g.front.needsUpdate = true; if (face.edge) g.edge.set(face.edge);
  };
  let slots = [];

  // ---------- layout, in pixels ----------
  let W, H, full, tall, poses, name0, name6, tops, seats = [];
  const steps = $$('.step'), pin = $('.pin'), copies = $$('.step .copy').map(box => ({ box, shown: -1, shift: 0 }));
  let ratio = Math.min(devicePixelRatio, 2);
  function layout() {
    if (!root.classList.contains('gl')) return;
    // H is the part that always shows, also while the browser's address bar is out. The stage is as tall as the screen
    // without that bar.
    W = canvas.clientWidth; H = pin.clientHeight; full = canvas.clientHeight; tall = W <= 820;
    renderer.setPixelRatio(ratio); renderer.setSize(W, full, false);
    camera.aspect = W / full;
    // Far enough back that one unit is one pixel. The middle of the stage is the middle of the part that always shows.
    camera.position.z = full / 2 / Math.tan(camera.fov * Math.PI / 360);
    camera.setViewOffset(W, full, 0, (full - H) / 2, W, full); camera.updateProjectionMatrix();
    const w = Math.min(W, 1560), L = (W - w) / 2, X = f => L + w * f;
    if (!tall) {
      const E = Math.min(w * .222, H * .335), left = X(0) + Math.min(70, Math.max(20, W * .045)) - .04 * E;
      name0 = { E, at: [[left + words[0] * E / 2, H * .13 + E * .34], [left + words[1] * E / 2, H * .13 + E * 1.18]] };
      const F = Math.min(w * .12, H * .25), foot = H * .93 - F * .34;
      name6 = { E: F, at: [[left + .04 * (E - F) + words[0] * F / 2, foot], [left + .04 * (E - F) + (words[0] + .2) * F + words[1] * F / 2, foot]] };
      const big = Math.min(H * .86, w * .62), mid = Math.min(H * .7, w * .46), side = Math.min(w * .46, H * .92);
      poses = [
        { x: X(.79), y: H * .53, h: Math.min(H * .86, w * .6), rx: .06, ry: -.42, rz: -.07 },
        { x: X(.72), y: H * .53, h: big, rx: .04, ry: -.32, rz: 0 },
        { x: X(.875), y: H * .56, h: mid, rx: .02, ry: -.36, rz: 0, win: { x: X(.665), y: H * .49, w: side, ry: -.2 } },
        { x: X(.125), y: H * .56, h: mid, rx: .02, ry: .36, rz: 0, win: { x: X(.335), y: H * .49, w: side, ry: .2 } },
        { x: X(.875), y: H * .56, h: mid, rx: .02, ry: -.36, rz: 0, win: { x: X(.665), y: H * .49, w: side, ry: -.2 } },
        { x: X(.23), y: H * .53, h: big, rx: .04, ry: .38, rz: 0 },
        { x: X(.82), y: H * .54, h: Math.min(H * .84, w * .56), rx: .06, ry: -.42, rz: -.07 }
      ];
    } else {
      const pad = Math.min(70, Math.max(20, W * .045)), E = Math.min((W - pad * 2) / words[0] * 1.02, H * .2), left = pad - .04 * E;
      name0 = { E, at: [[left + words[0] * E / 2, 88 + E * .34], [left + words[1] * E / 2, 88 + E * 1.18]] };
      const F = (W - pad * 2) / (words[0] + words[1] + .2) * 1.01, foot = H - 26 - F * .34;
      name6 = { E: F, at: [[pad - .04 * F + words[0] * F / 2, foot], [pad - .04 * F + (words[0] + .2) * F + words[1] * F / 2, foot]] };
      // The phone gets whatever height the text underneath leaves free.
      const free = k => copies[k].box.offsetHeight, room = (k, most) => Math.min(most, H - free(k) - Math.max(22, H * .035) - 100);
      const home = room(1, H * .59), rest = room(5, H * .42), below = 96 + free(6) + 16, last = Math.min(H * .6, W * 1.1, foot - F * .34 - 22 - below);
      root.style.setProperty('--under-name', `${88 + E * 1.86}px`);
      const start = 88 + E * 1.86 + free(0) + 30, first = Math.min(H * .72, W * 1.3);
      const p = Math.min(room(2, H * .48), room(3, H * .48), room(4, H * .48), W * 1.02), wn = Math.min(W * .9, p * 1.2);
      const app = (d) => ({ x: W * (.5 + d * Math.min(.29, .49 - p * .245 / W)), y: 78 + p * .5, h: p, rx: .02, ry: -d * .3, rz: 0, win: { x: W * (.5 - d * .06), y: 78 + p * .38, w: wn, ry: -d * .14 } });
      poses = [
        { x: W * .5, y: start + first / 2, h: first, rx: .04, ry: -.34, rz: -.06 },
        { x: W * .5, y: 74 + home / 2, h: home, rx: .03, ry: -.24, rz: 0 },
        app(1), app(-1), app(1),
        { x: W * .5, y: 74 + rest / 2, h: rest, rx: .05, ry: .4, rz: 0 },
        { x: W * .5, y: below + last / 2, h: last, rx: .05, ry: -.35, rz: -.06 }
      ];
    }
    paint(); seat(); wake();
  }
  // Where the sections start, and where the five small icons go in their list.
  function seat() {
    tops = steps.map(x => x.offsetTop);
    seats = slots.map(x => { const r = x.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 - copies[5].shift, size: r.width }; });
  }
  const HOLD = k => k ? tops[k] + steps[k].offsetHeight - H : 0;     // where section k lets go

  // ---------- colours ----------
  const raw = hex => new T.Color(hex).convertLinearToSRGB();
  let colors;
  function paint() {
    colors = palette.sections.map(raw);
    tileInk.set(palette.deep); nameInk.set(palette.accent);
    letters.forEach((l, i) => l.tile.material.color.set(palette.tiles[TILE_ORDER[i]]));
    phone.glass.color.set(palette.back); phone.ink.color.set(palette.accent); win.frame.color.set(palette.deep);
    content.featured.forEach((a, i) => { dress(dock[i], iconOf(a)); pic(see(a.phone)); pic(see(a.desktop)); });
    content.apps.slice(0, 5).forEach((a, i) => dress(others[i], iconOf(a)));
    slots = $$('.slot');
    redraw();
  }
  document.addEventListener('content', () => layout());

  // ---------- one frame ----------
  const a = new T.Vector3(), b = new T.Vector3(), q1 = new T.Quaternion(), eul = new T.Euler(), lerpK = ['x', 'y', 'h', 'rx', 'ry', 'rz'];
  // A point on the screen, pushed z towards you without appearing to move.
  const px = (out, x, y, z = 0) => { const f = 1 - z / camera.position.z; return out.set((x - W / 2) * f, (H / 2 - y) * f, z); };
  const onPhone = (out, slot, lift) => phone.group.localToWorld(out.set(slot.x - SCREEN.w / 2, SCREEN.h / 2 - slot.y, FRONT + slot.size * (.085 + lift)));
  let y = scrollY, spin = 0, spinV = 0, rest = 0, held = false, born = 0, tiltX = 0, tiltY = 0, aimX = 0, aimY = 0;

  function place(y, t, dt) {
    // Where are we?
    const sheetTop = cover[0], last = tops.length - 1, ending = y >= sheetTop - 1;
    let k = 0, p = 0;
    if (ending) k = last;
    else {
      while (k < last - 1 && y >= tops[k + 1]) k++;
      if (k < last - 1) p = clamp((y - HOLD(k)) / (tops[k + 1] - HOLD(k)));
    }
    if (calm.matches) { p = Math.round(p); if (p) { k++; p = 0; } }
    const s = k + p, e = ease(p), P = poses[k], N = poses[Math.min(k + 1, last)];
    const out = ending ? calm.matches ? 1 : clamp((y - tops[last] + H * .7) / (H * .75)) : 0;   // letters leaving the phone at the end
    const atEnd = y >= tops[last] - 2, intro = calm.matches ? 1 : clamp((t - born) / 1500);

    // Phone
    const pose = {}; for (const c of lerpK) pose[c] = mix(P[c], N[c], e);
    let ry = pose.ry, rx = pose.rx, rz = pose.rz;
    const turn = ease(clamp((p - .1) / .8));
    if (k === 2) ry -= turn * Math.PI * 2;                    // one full turn between the first two apps
    if (k === 3) { rx += turn * Math.PI * 2; }                // and a flip, end over end, before the third
    if (k === 0) { ry += Math.sin(p * Math.PI) * .5; }
    const up = 1 - Math.pow(1 - intro, 4), bob = calm.matches ? 0 : Math.sin(t / 1100) * (s < .5 || atEnd ? 1 : 0);
    phone.group.scale.setScalar(pose.h / 870);
    px(phone.group.position, pose.x, pose.y + (1 - up) * H * .9 + bob * 7, k > 1 && k < 5 ? 70 * (k === 4 ? 1 - e : 1) : k === 1 ? 70 * e : 0);
    phone.group.rotation.set(rx + tiltY * .1, ry + tiltX * .16 + spin - (1 - up) * 3.2 + bob * .025, rz);
    phone.group.updateMatrixWorld();

    // What the phone shows
    const apps = content.featured.map(a => pic(see(a.phone)));
    let A = homeScreen, B = homeScreen, open = 0, icon = 0;
    if (k === 1) { B = apps[0]; open = ease(clamp((p - .12) / .5)); }
    else if (k === 2 || k === 3) A = apps[k - 2 + (turn > .5 ? 1 : 0)];
    else if (k === 4) { B = apps[2]; icon = 2; open = 1 - ease(clamp((p - .3) / .45)); }
    else if (ending) A = contactScreen;
    screen.a.value = A; screen.b.value = B; screen.open.value = open;
    screen.from.value.set(dock[icon].slot.x, SCREEN.h - dock[icon].slot.y);

    // Icons sit on the home screen and sink away while an app is open.
    const seated = ending ? 0 : k === 0 ? 1 : k === 1 ? 1 - clamp(p / .16) : k === 4 ? clamp((p - .68) / .2) : k === 5 ? 1 : 0;
    const settle = (g, slot, amount, lift = 0) => {
      g.visible = amount > .001; if (!g.visible) return;
      onPhone(g.position, slot, lift); g.quaternion.copy(phone.group.quaternion);
      g.scale.set(1, 1, Math.max(.05, amount)).multiplyScalar(slot.size * phone.group.scale.x * (slot.big ? 1 : .4 + .6 * amount));
    };
    dock.forEach(g => settle(g, g.slot, seated));
    // The five other apps leave the phone and land in the list.
    others.forEach((g, i) => {
      const f = k === 4 ? ease(clamp((p - .74 - i * .025) / .16)) : k === 5 ? 1 : 0;
      const r = seats[i];
      settle(g, g.slot, r ? seated : 0);
      if (!g.visible || !f) return;
      px(b, r.x, r.y + copies[5].shift, 0);
      const arc = Math.sin(f * Math.PI);
      g.position.lerp(b, f); g.position.z += arc * 160;
      q1.setFromEuler(eul.set(.08, tall ? -.2 : -.32, 0)); g.quaternion.slerp(q1, f);
      g.rotateY(arc * -1.2);
      g.scale.setScalar(mix(g.scale.x, r.size * .92, f));
    });

    // The computer window slides out from behind the phone.
    const wp = p < .5 ? P : N, wa = !wp.win ? 0 : ease(p < .5 ? 1 - clamp(p / .3) : clamp((p - .66) / .34));
    win.group.visible = wa > .002;
    if (win.group.visible) {
      const app = p < .5 ? k : k + 1, w = wp.win;
      wide_.a.value = pic(see(content.featured[app - 2].desktop));
      px(win.group.position, mix(pose.x, w.x, wa), mix(pose.y, w.y, wa), -90);
      win.group.rotation.set(.02 + tiltY * .05, w.ry * wa + tiltX * .08, 0);
      win.group.scale.setScalar(w.w / win.width * mix(.3, 1, wa));
    }

    // The name stays readable all the way: each word shrinks into a row of icons, and at the end grows back out.
    letters.forEach((l, i) => {
      const n = ending ? name6 : name0, at = n.at[l.word], lag = (ending ? i % 5 : 4 - i % 5) * (tall ? .007 : .02) + (ending ? (tall ? 1 - l.word : l.word) * .2 : (1 - l.word) * .025);
      // 0 is part of the name, 1 is an icon on the phone
      const f = ending ? 1 - clamp((out - .04 - lag) / .56) : k === 0 ? clamp((p - .03 - lag) / .76) : 1;
      const g = l.group, fe = ease(f);
      if (f >= 1 && !ending) settle(g, l.slot, seated);
      else {
        g.visible = f < 1;
        px(a, at[0] + l.dx * n.E, at[1] - (l.centre.y - .34) * n.E);
        onPhone(b, l.slot, 0);
        g.position.lerpVectors(a, b, fe); g.position.z += Math.sin(fe * Math.PI) * 130;
        g.quaternion.identity().slerp(phone.group.quaternion, fe);
        g.scale.setScalar(n.E * Math.pow(l.slot.size * phone.group.scale.x / n.E, fe) * (ending ? clamp((1 - f) * 6) : 1));
      }
      const m = ease(clamp((f - .38) / .28));     // the coloured tile fades in behind the letter
      l.tile.visible = m > 0; l.tile.scale.set(mix(.8, 1, m), mix(.8, 1, m), 1);
      l.tile.material.transparent = m < 1; l.tile.material.opacity = clamp(m * 3);
      l.tile.position.z = -.12 * (1 - m);
      l.glyph.scale.setScalar(mix(1, .68, m)); l.glyph.position.z = .09 * m;
      l.glyph.material.color.copy(nameInk).lerp(tileInk, clamp((m - .12) * 4));
    });

    // The next colour floods out from behind the phone.
    const r = ease(clamp((p - .2) / .55)), u = back.uniforms;
    u.c0.value = colors[k]; u.c1.value = colors[Math.min(k + 1, last)];
    u.mid.value.set(pose.x * ratio, (full - pose.y) * ratio);
    u.r.value = r ? r * Math.hypot(W, full) * 1.02 * ratio : -9;

    // The words stand still beside the phone and fade on the same clock, so the two can't drift apart.
    copies.forEach((c, i) => {
      const d = s - i, o = i === last ? +ending : ending ? 0 : clamp(1 - Math.abs(d) / (d > 0 ? .24 : .26));
      if (o === c.shown && (!o || o === 1)) return;
      if (o) c.shift = i === last ? 0 : -d * (tall ? 40 : 160);
      c.shown = o; c.box.style.opacity = o; c.box.style.visibility = o ? 'visible' : 'hidden';
      c.box.style.transform = `translateY(${c.shift.toFixed(2)}px)`;
    });
    return { lively: !calm.matches && (s < .9 || atEnd), at: `${s} ${out}` };
  }

  // ---------- run ----------
  let raf = 0, before = 0, busy = 0, last = '', frames = 0, spent = 0;
  wake = (changed = true) => { if (changed) last = ''; busy = performance.now() + 700; if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
  // A device that can't keep up gets fewer pixels, down to one for each point of the page.
  function pace(gap) {
    if (gap > 250 || (spent += gap, ++frames < 45)) return;
    if (spent / frames > 21 && ratio > 1) { ratio = Math.max(1, ratio * .8); renderer.setPixelRatio(ratio); renderer.setSize(W, full, false); last = ''; }
    frames = spent = 0;
  }
  function frame(t) {
    raf = 0;
    if (!root.classList.contains('gl')) return;
    pace(t - before);
    const dt = Math.min(.05, (t - before) / 1000 || .016); before = t;
    const target = scrollY, k = calm.matches || Math.abs(target - y) > H * 6 ? 1 : 1 - Math.exp(-dt * (tall ? 16 : 11));
    y = Math.abs(target - y) < .3 ? target : mix(y, target, k);
    const m = 1 - Math.exp(-dt * 6);
    tiltX = mix(tiltX, aimX, m); tiltY = mix(tiltY, aimY, m);
    if (!held) {
      // Let go, and the phone always turns its screen back to you and stops, in about a second.
      spinV += ((rest - spin) * 30 - spinV * 11) * dt; spin += spinV * dt;
      if (Math.abs(spinV) < .02 && Math.abs(rest - spin) < .004) { spin = 0; spinV = 0; rest = 0; }
    }
    const { lively, at } = place(y, t, dt);
    // Nothing to draw while the experience page covers the stage, or while nothing on the stage has moved.
    const covered = cover[0] <= scrollY && cover[1] >= scrollY + innerHeight;
    const next = lively ? `${t}` : `${at} ${spin} ${tiltX.toFixed(3)} ${tiltY.toFixed(3)}`;
    if (!covered && next !== last) { renderer.render(scene, camera); last = next; }
    root.classList.add('ready');
    const more = y !== target || held || spin || t < busy || (lively && !covered);
    if (more && !document.hidden) raf = requestAnimationFrame(frame);
  }
  addEventListener('scroll', () => wake(false), { passive: true });
  document.addEventListener('visibilitychange', () => wake());
  let lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', () => {
    // A phone's address bar sliding away is not worth a new layout.
    if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 110 && innerWidth <= 820) return;
    lastW = innerWidth; lastH = innerHeight;
    // A phone turned on its side gets the plain page.
    if (!document.activeElement?.matches('input,textarea')) root.classList.toggle('gl', roomy());
    layout();
  });

  // ---------- touch and mouse ----------
  const middle = new T.Vector3();
  const overPhone = e => {
    if (e.target.closest?.('a,button,.sheet,header,dialog,.editor')) return false;
    const h = 870 * phone.group.scale.x / 2;
    middle.copy(phone.group.position);
    return Math.abs(e.clientX - W / 2 - middle.x) < h * .56 && Math.abs(H / 2 - e.clientY - middle.y) < h;
  };
  let px0 = 0, t0 = 0;
  addEventListener('pointerdown', e => {
    if (e.button || !overPhone(e)) return;
    held = true; px0 = e.clientX; t0 = e.timeStamp; spinV = 0; body('grabbing', true); wake();
    try { e.target.setPointerCapture(e.pointerId); } catch {}      // so that letting go outside the page still counts
  });
  const release = () => {
    if (!held) return;
    held = false; body('grabbing', false);
    if (performance.now() - t0 > 120) spinV = 0;                   // it was already still
    const turn = Math.PI * 2;
    rest = Math.round((spin + clamp(spinV * .35, -turn, turn)) / turn) * turn;
    wake();
  };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { aimX = e.clientX / W * 2 - 1; aimY = e.clientY / H * 2 - 1; }
    if (held && !e.buttons) release();
    if (held) {
      const d = (e.clientX - px0) / 130, dt = Math.max(8, e.timeStamp - t0) / 1000;
      spin += d; spinV = clamp(mix(spinV, d / dt, .5), -14, 14); px0 = e.clientX; t0 = e.timeStamp;
    } else if (e.pointerType === 'mouse') body('grab', overPhone(e));
    wake(false);
  }, { passive: true });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) addEventListener(n, release);
  const body = (c, on) => document.body.classList.toggle(c, on);

  canvas.addEventListener('webglcontextlost', () => root.classList.remove('gl', 'ready'));
  layout(); y = scrollY;
  // Draw everything once before the stage is shown, so that nothing has to be prepared in the middle of a scroll.
  scene.traverse(o => { o.visible = true; }); renderer.render(scene, camera);
  born = performance.now(); wake();
  document.fonts.ready.then(layout);
  new ResizeObserver(() => { seat(); wake(); }).observe(sheet);
}
