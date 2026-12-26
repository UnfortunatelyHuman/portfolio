// The 3D things on the page: letters, app tiles, the phone and the computer window.
import * as T from './vendor/three.min.js';
import { glyphs } from './glyphs.js';

export const SCREEN = { w: 390, h: 844 };       // screen size in phone units
const BODY = { w: 416, h: 870, r: 66, d: 40 };
export const FRONT = BODY.d / 2 + 1.5;          // height of the screen above the phone's middle

const roundRect = (w, h, r) => {
  const s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};
const slab = (w, h, r, d, bevel, round = 5) => {
  const g = new T.ExtrudeGeometry(roundRect(w - bevel * 2, h - bevel * 2, r - bevel), { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: round, curveSegments: round * 4 });
  g.translate(0, 0, -d / 2 + bevel);
  return g;
};
// A flat rounded face whose picture fills it edge to edge. Picture rows are counted from the top.
const face = (w, h, r) => {
  const g = new T.ShapeGeometry(roundRect(w, h, r), 20), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, .5 - p.getY(i) / h);
  return g;
};
const std = (color, roughness = .45, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });

// ---------- letters ----------
const outline = ch => {
  const paths = glyphs[ch].d.match(/M[^M]+/g).map(d => {
    const p = new T.Path();
    for (const [, c, n] of d.matchAll(/([MLQ])([^MLQ]+)/g)) {
      const v = n.trim().split(/[ ,]+/).map(x => x / 1000);
      if (c === 'M') p.moveTo(...v); else if (c === 'L') p.lineTo(...v); else p.quadraticCurveTo(...v);
    }
    return p;
  });
  // The biggest contour is the letter, the others are its holes.
  const area = p => Math.abs(T.ShapeUtils.area(p.getPoints(6)));
  paths.sort((a, b) => area(b) - area(a));
  const s = new T.Shape(); s.curves = paths[0].curves; s.currentPoint = paths[0].currentPoint;
  s.holes = paths.slice(1);
  return s;
};
const centre = ch => { const [a, b, c, d] = glyphs[ch].box; return { x: (a + c) / 2000, y: (b + d) / 2000 }; };
const TILE = slab(1, 1, .27, .17, .045, 3);      // small on screen, and there are eighteen of them

export function makeLetter(ch, tileColor) {
  const c = centre(ch), g = new T.ShapeGeometry(outline(ch), 16);
  g.translate(-c.x, -c.y, 0);
  const group = new T.Group();
  const glyph = new T.Mesh(g, new T.MeshBasicMaterial());      // flat, exactly the colour it is given
  const tile = new T.Mesh(TILE, std(tileColor, .4));
  group.add(tile, glyph);
  return { group, glyph, tile, centre: c, width: glyphs[ch].w / 1000 };
}

export function makeIcon() {
  const group = new T.Group(), body = new T.Mesh(TILE, std('#ffffff', .4));
  const front = new T.Mesh(face(.985, .985, .262), new T.MeshBasicMaterial({ transparent: true }));
  front.position.z = .0865;
  group.add(body, front);
  return Object.assign(group, { front: front.material, edge: body.material.color });
}

// ---------- screens ----------
// Shows picture a; picture b opens over it out of an app icon, the way apps open on a phone.
export function makeScreen(w, h, r, hole) {
  const m = new T.ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, open: { value: 0 }, from: { value: new T.Vector2() }, size: { value: new T.Vector2(w, h) }, hole: { value: hole ? 6.5 : -1 }, gloss: { value: 1 } },
    vertexShader: `varying vec2 u; varying vec3 n, e;
      void main(){ u = uv; n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); e = p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D a, b; uniform float open, hole, gloss; uniform vec2 from, size; varying vec2 u; varying vec3 n, e;
      float box(vec2 p, vec2 s, float r){ vec2 q = abs(p) - s + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      void main(){
        vec2 p = vec2(u.x, 1. - u.y) * size;
        vec3 c = texture2D(a, u).rgb * (1. - .35 * open);
        if (open > 0.) {
          vec2 mid = mix(from, size * .5, open), half_ = mix(vec2(33.), size * .5 + 2., open);
          float zoom = half_.x * 2. / size.x;
          vec2 q = vec2((p.x - mid.x) / (half_.x * 2.) + .5, (mid.y + half_.y - p.y) / (zoom * size.y));
          float inside = smoothstep(.8, -.8, box(p - mid, half_, mix(17., 54., open)));
          c = mix(c, texture2D(b, clamp(q, 0., 1.)).rgb, inside * smoothstep(0., .12, open));
        }
        float d = length(p - vec2(size.x * .5, size.y - 17.));
        c = mix(c, vec3(.03, .02, .04), smoothstep(hole + .7, hole - .7, d));
        vec3 r = reflect(normalize(e), normalize(n));
        float s = r.x * .8 + r.y * .5;
        c += gloss * .11 * (smoothstep(.16, .2, s) - smoothstep(.36, .4, s)) + gloss * .07 * (smoothstep(.43, .46, s) - smoothstep(.5, .53, s));
        gl_FragColor = vec4(c, 1.);
      }`
  });
  return new T.Mesh(face(w, h, r), m);
}

// The colour behind everything, with the next colour growing as a circle from the phone.
export function makeBackdrop() {
  const uniforms = { c0: { value: new T.Color() }, c1: { value: new T.Color() }, mid: { value: new T.Vector2() }, r: { value: -9 } };
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform vec3 c0, c1; uniform vec2 mid; uniform float r; void main(){ gl_FragColor = vec4(mix(c1, c0, smoothstep(r - .7, r + .7, distance(gl_FragCoord.xy, mid))), 1.); }'
  }));
  mesh.renderOrder = -1; mesh.frustumCulled = false;
  return { mesh, uniforms };
}

// ---------- phone ----------
export function makePhone() {
  const group = new T.Group();
  const frame = std('#c9ced6', .24, 1);
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m; };
  add(slab(BODY.w, BODY.h, BODY.r, BODY.d, 9), frame);
  add(face(BODY.w - 10, BODY.h - 10, BODY.r - 5), std('#07080b', .2), 0, 0, BODY.d / 2 + .6);
  const screen = makeScreen(SCREEN.w, SCREEN.h, 54, true);
  screen.position.z = FRONT; group.add(screen);
  // side buttons
  add(slab(5, 92, 2.4, 13, 1), frame, BODY.w / 2 + 1, 130);
  add(slab(5, 150, 2.4, 13, 1), frame, BODY.w / 2 + 1, 275);
  // back: coloured glass, cameras and the monogram
  const back = new T.Group(); back.rotation.y = Math.PI; group.add(back);
  const glass = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .35, clearcoat: 1, clearcoatRoughness: .08 });
  const put = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); back.add(m); return m; };
  put(face(BODY.w - 12, BODY.h - 12, BODY.r - 6), glass, 0, 0, BODY.d / 2 + .8);
  put(slab(150, 260, 60, 22, 7), glass, 100, 270, BODY.d / 2 + 4);
  for (const y of [328, 212]) {
    const ring = put(new T.CylinderGeometry(50, 50, 16, 48), frame, 100, y, BODY.d / 2 + 18); ring.rotation.x = Math.PI / 2;
    const lens = put(new T.CylinderGeometry(41, 41, 17, 48), std('#0a0b10', .08, .3), 100, y, BODY.d / 2 + 18.4); lens.rotation.x = Math.PI / 2;
    const eye = put(new T.CylinderGeometry(17, 17, 17.6, 32), std('#33405e', .1, .6), 100, y, BODY.d / 2 + 18.6); eye.rotation.x = Math.PI / 2;
  }
  const ink = std('#fff', .5);
  [['D', -68], ['P', 68]].forEach(([ch, x]) => {
    const c = centre(ch), m = put(new T.ShapeGeometry(outline(ch), 10), ink, x - c.x * 210, -150 - c.y * 210, BODY.d / 2 + 1.6);
    m.scale.setScalar(210);
  });
  return { group, screen, glass, ink };
}

// ---------- computer window ----------
export function makeWindow() {
  const group = new T.Group(), w = 800, h = 500, bar = 30;
  const frame = std('#fff', .4);
  group.add(new T.Mesh(slab(w + 14, h + bar + 14, 26, 22, 5), frame));
  const view = makeScreen(w, h, 16, false);
  view.material.uniforms.gloss.value = .6;
  view.position.set(0, -bar / 2, 11.6); group.add(view);
  ['#ffffff', '#c9ced6', '#9aa3b2'].forEach((c, i) => {
    const m = new T.Mesh(new T.CylinderGeometry(6.5, 6.5, 2, 24), new T.MeshBasicMaterial({ color: c }));
    m.rotation.x = Math.PI / 2; m.position.set(-w / 2 + 20 + i * 22, h / 2 + 1, 11.2); group.add(m);
  });
  return { group, view, frame, width: w + 14 };
}
