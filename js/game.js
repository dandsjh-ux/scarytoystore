// The Toy Shop After Dark: an on-rails, tap-to-walk find-the-toy hunt for Year 1.
import * as THREE from '../lib/three.module.min.js';
{
const $ = id => document.getElementById(id);
const LINES = (window.CT && window.CT.LINES) || {};
const CLIPS = new Set(window.CT_CLIPS || []);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

const TOYS = [
  ['teddy', 'teddy bear'], ['doll', 'rag doll'], ['robot', 'robot'], ['horse', 'rocking horse'],
  ['soldier', 'toy soldier'], ['jack', 'jack-in-the-box'], ['top', 'spinning top'], ['ball', 'ball'],
  ['train', 'train'], ['car', 'car'], ['duck', 'rubber duck'], ['drum', 'drum'], ['yoyo', 'yo-yo'],
  ['kite', 'kite'], ['clown', 'clown'], ['dino', 'dinosaur'], ['blocks', 'blocks'], ['boat', 'boat'],
  ['musicbox', 'music box'], ['rocket', 'rocket'],
].map(([id, name]) => ({ id, name }));

// ---------------------------------------------------------------- renderer
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07050a);
scene.fog = new THREE.FogExp2(0x07050a, 0.07);
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 60);
camera.rotation.order = 'YXZ';
scene.add(camera);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 82 : 70; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- materials & helpers
function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
const stripeTex = (cols, vertical = false, n = 8) => tex(128, 128, (g, w, h) => {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; vertical ? g.fillRect(i * w / n, 0, w / n + 1, h) : g.fillRect(0, i * h / n, w, h / n + 1); }
});
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .75, metalness: o.m ?? 0, map: o.map || null, side: o.side || THREE.FrontSide, flatShading: !!o.flat });
const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d), sph: (r, s = 18) => new THREE.SphereGeometry(r, s, Math.round(s * .7)),
  cyl: (a, b, h, s = 18) => new THREE.CylinderGeometry(a, b, h, s), cone: (r, h, s = 18) => new THREE.ConeGeometry(r, h, s),
};
function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
}

// ---------------------------------------------------------------- the shop
const occluders = [];
const wood = M(0x4a2f22, { map: tex(128, 128, (g, w, h) => { g.fillStyle = '#6b4632'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,15,8,${rand(.15, .4)})`; g.beginPath(); const y = rand(0, h); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rand(-6, 6), w * .6, y + rand(-6, 6), w, y + rand(-4, 4)); g.stroke(); } }, 2, 1) });
const woodDark = M(0x24160f);
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 26.5), M(0xffffff, { r: .55, map: tex(128, 128, (g, w, h) => {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#3a2228' : '#141013'; g.fillRect(x * 64, y * 64, 64, 64); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rand(0, .25)})`; g.fillRect(rand(0, w), rand(0, h), rand(1, 4), rand(1, 4)); }
  }, 9, 13) }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -.75; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 26.5), M(0x120c0e)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.8, -.75); scene.add(ceil);
  const paper = tex(128, 256, (g, w, h) => {
    g.fillStyle = '#18221d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f2c25'; g.fillRect(0, 0, 18, h); g.fillRect(64, 0, 18, h);
    g.strokeStyle = 'rgba(120,150,120,.12)'; g.lineWidth = 2;
    for (let y = 20; y < h; y += 60) { g.beginPath(); g.moveTo(41, y); g.lineTo(55, y + 20); g.lineTo(41, y + 40); g.lineTo(27, y + 20); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(105, y + 30); g.lineTo(119, y + 50); g.lineTo(105, y + 70); g.lineTo(91, y + 50); g.closePath(); g.stroke(); }
    for (let i = 0; i < 4; i++) { const gr = g.createRadialGradient(rand(0, w), rand(0, h), 2, rand(0, w), rand(0, h), rand(20, 60)); gr.addColorStop(0, 'rgba(60,40,20,.35)'); gr.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  }, 1, 1);
  const wall = (w, x, z, ry) => { const t = paper.clone(); t.needsUpdate = true; t.repeat.set(w / 1.6, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.8), M(0xffffff, { map: t })); m.position.set(x, 1.9, z); m.rotation.y = ry; scene.add(m); occluders.push(m); };
  wall(18, 0, -14, 0); wall(18, 0, 12.5, Math.PI); wall(26.5, -9, -.75, Math.PI / 2); wall(26.5, 9, -.75, -Math.PI / 2);
  // skirting
  for (const [w, x, z, ry] of [[18, 0, -13.98, 0], [18, 0, 12.48, Math.PI], [26.5, -8.98, -.75, Math.PI / 2], [26.5, 8.98, -.75, -Math.PI / 2]]) add(scene, G.box(w, .25, .04), woodDark, x, .12, z, 0, ry);
  // moonlit window and door on the front wall
  const win = new THREE.Group(); win.position.set(-5, 2, 12.45); win.rotation.y = Math.PI; scene.add(win);
  add(win, new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ color: 0x3d5d7a }));
  for (const x of [-1.2, 0, 1.2]) add(win, G.box(.08, 1.7, .08), woodDark, x, 0, .02);
  for (const y of [-.8, 0, .8]) add(win, G.box(2.5, .08, .08), woodDark, 0, y, .02);
  const door = new THREE.Group(); door.position.set(3.2, 1.2, 12.45); door.rotation.y = Math.PI; scene.add(door);
  add(door, G.box(1.4, 2.4, .06), woodDark); add(door, new THREE.PlaneGeometry(.9, .7), new THREE.MeshBasicMaterial({ color: 0x2c4660 }), 0, .55, .04);
  add(door, G.sph(.05), M(0xb08d3a, { m: .8, r: .3 }), .55, 0, .06);
  // counter, till and sign at the back
  add(scene, G.box(4.2, 1.05, 1), wood, 0, .52, -12).userData.occ = 1;
  add(scene, G.box(4.4, .06, 1.15), woodDark, 0, 1.07, -12);
  add(scene, G.box(.6, .35, .45), M(0x3a3a40, { m: .6, r: .4 }), -1.2, 1.27, -12.1);
  add(scene, G.sph(.1, 12), M(0xb08d3a, { m: .9, r: .3 }), 1.1, 1.15, -11.8);
  const signTex = tex(512, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.font = 'bold 96px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff2a40'; g.shadowBlur = 24; g.fillStyle = '#ff5566'; g.fillText('T O Y S', w / 2, h / 2 + 6); });
  signMat = new THREE.MeshBasicMaterial({ map: signTex, color: 0xffffff });
  add(scene, new THREE.PlaneGeometry(3, .75), signMat, 0, 3, -13.95);
}
var signMat;

// shelf units: a unit runs along its local x and faces local +z
const spots = [];
function shelfUnit(cx, cz, ry, len) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; scene.add(g);
  const H = 2.1, D = .6;
  occluders.push(add(g, G.box(len, H, .05), woodDark, 0, H / 2, -D / 2 + .025));
  for (const s of [-1, 1]) occluders.push(add(g, G.box(.06, H, D), wood, s * len / 2, H / 2, 0));
  for (const y of [.06, .72, 1.38, 2.06]) occluders.push(add(g, G.box(len, .05, D), wood, 0, y, 0));
  g.updateMatrixWorld(true);
  const normal = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
  for (const y of [.085, .745, 1.405]) for (let x = -len / 2 + .75; x < len / 2 - .4; x += 1.4) {
    spots.push({ pos: g.localToWorld(new THREE.Vector3(x, y, .02)), ry, normal });
  }
  // dusty decoy boxes on top
  for (let x = -len / 2 + .6; x < len / 2 - .4; x += rand(1.2, 2.2)) add(g, G.box(rand(.3, .6), rand(.2, .45), .35), M(pick([0x5a3b4a, 0x3b4a5a, 0x4a4a2e, 0x5a2e2e])), x, 2.25, 0, 0, rand(-.2, .2), 0);
}
shelfUnit(-3.51, -2.5, -Math.PI / 2, 10); shelfUnit(-2.89, -2.5, Math.PI / 2, 10);
shelfUnit(2.89, -2.5, -Math.PI / 2, 10); shelfUnit(3.51, -2.5, Math.PI / 2, 10);
shelfUnit(-8.65, -6, Math.PI / 2, 7); shelfUnit(-8.65, 2, Math.PI / 2, 7);
shelfUnit(8.65, -6, -Math.PI / 2, 7); shelfUnit(8.65, 2, -Math.PI / 2, 7);
shelfUnit(-5.6, -13.65, 0, 5); shelfUnit(5.6, -13.65, 0, 5);

// cobwebs in the corners
{
  const pts = [];
  for (let a = 0; a < 7; a++) { const t = a / 6 * Math.PI / 2; pts.push(0, 0, 0, Math.cos(t) * 1.3, -Math.sin(t) * 1.3, 0); }
  for (let r = .25; r < 1.3; r += .22) for (let a = 0; a < 6; a++) { const t1 = a / 6 * Math.PI / 2, t2 = (a + 1) / 6 * Math.PI / 2; pts.push(Math.cos(t1) * r, -Math.sin(t1) * r, 0, Math.cos(t2) * (r + .03), -Math.sin(t2) * (r + .03), 0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xcfc8c0, transparent: true, opacity: .22 });
  for (const [x, z, ry] of [[-8.97, -13.97, Math.PI / 4], [8.97, -13.97, -Math.PI / 4 + Math.PI / 2], [-8.97, 12.47, -Math.PI / 4 + Math.PI], [8.97, 12.47, Math.PI / 4 + Math.PI]]) {
    const w = new THREE.LineSegments(geo, mat); w.position.set(x, 3.78, z); w.rotation.y = ry; w.rotation.z = 0; scene.add(w);
    const w2 = w.clone(); w2.rotation.y += Math.PI / 2; scene.add(w2);
  }
}

// lights
const hemi = new THREE.HemisphereLight(0x3a4466, 0x140a0c, .55); scene.add(hemi);
const moon = new THREE.DirectionalLight(0x6f8fd0, .5); moon.position.set(-5, 3, 14); moon.target.position.set(0, 0, 0); scene.add(moon, moon.target);
const lamps = [], BULB = new THREE.Color(0xffd9a0);
for (const z of [6, -3, -10]) {
  const g = new THREE.Group(); g.position.set(0, 3.8, z); scene.add(g);
  add(g, G.cyl(.01, .01, .8, 4), woodDark, 0, -.4, 0);
  add(g, new THREE.ConeGeometry(.35, .3, 18, 1, true), M(0x2e3b2e, { side: THREE.DoubleSide, m: .4, r: .5 }), 0, -.9, 0);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  add(g, G.sph(.07, 10), bulbMat, 0, -1, 0);
  const light = new THREE.PointLight(0xffb070, 20, 12, 1.5); light.position.y = -1.05; g.add(light);
  lamps.push({ g, light, bulbMat, base: 20, phase: rand(0, 9), out: 0 });
}
const torch = new THREE.SpotLight(0xfff0d0, 60, 18, .55, .5, 1.2);
torch.position.set(.15, -.15, 0); camera.add(torch); camera.add(torch.target); torch.target.position.set(0, -.1, -3);

// dust in the air
const dust = (() => {
  const n = 350, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = rand(-9, 9); p[i * 3 + 1] = rand(0, 3.8); p[i * 3 + 2] = rand(-14, 12.5); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbbaa99, size: .025, transparent: true, opacity: .55, depthWrite: false }));
  scene.add(pts); return pts;
})();

// ---------------------------------------------------------------- the 20 toys
const eyeM = c => new THREE.MeshBasicMaterial({ color: c });
const skin = M(0xf0c8a8), black = M(0x111111, { r: .4 }), white = M(0xf2efe8), red = M(0xc8202c), gold = M(0xd8a83a, { m: .7, r: .35 });
const BUILD = {
  teddy(g) {
    const fur = M(0x8a5a35, { r: 1 }), tan = M(0xd2a77a, { r: 1 });
    add(g, G.sph(.3), fur, 0, .38, 0).scale.set(1, 1.1, .9);
    for (const s of [-1, 1]) { add(g, G.sph(.1), fur, s * .3, .42, .06).scale.set(1, 1.8, 1); add(g, G.sph(.13), fur, s * .16, .1, .1); }
    const h = new THREE.Group(); h.position.y = .78; g.add(h);
    add(h, G.sph(.22), fur); for (const s of [-1, 1]) add(h, G.sph(.08), fur, s * .17, .17, 0);
    add(h, G.sph(.09), tan, 0, -.04, .18); add(h, G.sph(.035), black, 0, 0, .27);
    const e = eyeM(0xffcc55); add(h, G.sph(.035), e, -.08, .06, .18); add(h, G.cyl(.04, .04, .02), black, .08, .06, .19, Math.PI / 2);
    return { head: h, eyes: [e] };
  },
  doll(g) {
    add(g, G.cone(.26, .5), red, 0, .34, 0); add(g, G.cyl(.09, .11, .2), red, 0, .6, 0);
    for (const s of [-1, 1]) { add(g, G.cyl(.035, .035, .16), white, s * .08, .06, 0); add(g, G.cyl(.025, .03, .32), skin, s * .16, .5, 0, 0, 0, s * .4); }
    const h = new THREE.Group(); h.position.y = .86; g.add(h);
    add(h, G.sph(.17), skin); add(h, G.sph(.19), M(0xe8c040, { r: 1 }), 0, .04, -.04).scale.set(1, .9, .9);
    for (const s of [-1, 1]) add(h, G.sph(.07), M(0xe8c040, { r: 1 }), s * .19, -.05, -.02);
    const e = eyeM(0xddeeff); for (const s of [-1, 1]) add(h, G.sph(.03), e, s * .06, .02, .155);
    add(h, G.box(.1, .012, .01), black, 0, -.07, .16);
    return { head: h, eyes: [e] };
  },
  robot(g) {
    const met = M(0x8a929c, { m: .8, r: .35 });
    add(g, G.box(.4, .4, .3), met, 0, .45, 0);
    add(g, G.box(.2, .12, .02), M(0x223344), 0, .5, .16);
    for (const [x, c] of [[-.05, 0xff3344], [.05, 0x33ff66]]) add(g, G.sph(.025, 8), eyeM(c), x, .5, .175);
    for (const s of [-1, 1]) { add(g, G.box(.12, .22, .14), met, s * .1, .12, 0); add(g, G.box(.08, .3, .08), met, s * .25, .45, 0); }
    const h = new THREE.Group(); h.position.y = .78; g.add(h);
    add(h, G.box(.3, .24, .26), met); add(h, G.box(.2, .04, .01), black, 0, -.07, .13);
    const e = eyeM(0x55ddff); for (const s of [-1, 1]) add(h, G.box(.07, .05, .01), e, s * .07, .03, .135);
    add(h, G.cyl(.01, .01, .14, 6), met, 0, .19, 0); add(h, G.sph(.03, 8), eyeM(0xff3344), 0, .27, 0);
    return { head: h, eyes: [e] };
  },
  horse(g) {
    const r = new THREE.Group(); g.add(r);
    const body = M(0xf0e6d6), mane = M(0x3a2318, { r: 1 });
    for (const s of [-1, 1]) { const k = add(r, new THREE.TorusGeometry(.5, .025, 6, 24, Math.PI), M(0x9b2a2a), s * .14, .52, 0, 0, Math.PI / 2, Math.PI); k.scale.set(1, .9, 1); }
    add(r, G.cyl(.14, .14, .55), body, 0, .48, 0, Math.PI / 2);
    for (const [x, z] of [[-.1, .2], [.1, .2], [-.1, -.2], [.1, -.2]]) add(r, G.cyl(.035, .03, .3), body, x, .25, z);
    add(r, G.cyl(.08, .1, .3), body, 0, .66, .26, -.6);
    const h = new THREE.Group(); h.position.set(0, .82, .36); r.add(h);
    add(h, G.box(.14, .14, .26), body, 0, 0, .06); add(h, G.box(.04, .2, .2), mane, 0, .05, -.08);
    const e = eyeM(0xff5533); for (const s of [-1, 1]) add(h, G.sph(.022, 8), e, s * .072, .03, .07);
    add(r, G.box(.04, .12, .2), mane, 0, .55, -.3, .8);
    return { head: h, eyes: [e], rock: r };
  },
  soldier(g) {
    const blue = M(0x1c2a5a);
    for (const s of [-1, 1]) { add(g, G.cyl(.05, .05, .3), blue, s * .07, .15, 0); add(g, G.cyl(.04, .04, .3), red, s * .17, .5, 0); }
    add(g, G.cyl(.13, .13, .32), red, 0, .46, 0); add(g, G.box(.27, .04, .27), white, 0, .38, 0);
    add(g, G.box(.03, .55, .03), M(0x3a2a1a), .22, .5, .06);
    const h = new THREE.Group(); h.position.y = .72; g.add(h);
    add(h, G.sph(.1), skin); add(h, G.cyl(.12, .11, .28), black, 0, .2, 0);
    for (const s of [-1, 1]) add(h, G.sph(.025, 8), M(0xd23a3a), s * .06, -.03, .085);
    const e = eyeM(0xffffff); for (const s of [-1, 1]) add(h, G.sph(.018, 8), e, s * .04, .02, .09);
    return { head: h, eyes: [e] };
  },
  jack(g) {
    const faces = [0xd23a3a, 0x2a62c9, 0xe8c040, 0xe8c040, 0x2f9a4a, 0x8a3ac9].map(c => M(c));
    add(g, G.box(.4, .4, .4), faces, 0, .2, 0);
    add(g, G.box(.42, .03, .42), M(0xe8c040), 0, .42, -.2, -1.9).position.set(0, .55, -.22);
    add(g, G.cyl(.02, .02, .14, 6), gold, .27, .25, 0, 0, 0, Math.PI / 2); add(g, G.box(.03, .14, .03), gold, .34, .3, 0);
    const pop = new THREE.Group(); pop.position.y = .45; g.add(pop);
    add(pop, G.cyl(.05, .05, .2, 8), M(0x888888, { m: .8 }), 0, 0, 0);
    const h = new THREE.Group(); h.position.y = .2; pop.add(h);
    add(h, G.sph(.13), white); add(h, G.sph(.035), red, 0, -.01, .13); add(h, G.cone(.1, .2), M(0x8a3ac9), 0, .2, 0);
    const e = eyeM(0xff2222); for (const s of [-1, 1]) add(h, G.sph(.022, 8), e, s * .05, .04, .11);
    add(h, new THREE.TorusGeometry(.06, .012, 6, 12, Math.PI), red, 0, -.04, .11, 0, 0, Math.PI);
    return { head: h, eyes: [e], pop };
  },
  top(g) {
    const sp = new THREE.Group(); g.add(sp);
    const prof = [[0, 0], [.08, .06], [.22, .2], [.28, .3], [.22, .4], [.06, .46], [.03, .5], [.03, .6], [0, .6]].map(([x, y]) => new THREE.Vector2(x, y));
    add(sp, new THREE.LatheGeometry(prof, 24), M(0xffffff, { map: stripeTex(['#d23a3a', '#f2e6c0', '#2a62c9', '#e8c040'], false, 8), r: .4 }));
    const e = eyeM(0xffee88); for (const a of [0, 2.1, 4.2]) add(sp, G.sph(.025, 8), e, Math.sin(a) * .285, .3, Math.cos(a) * .285);
    return { spin: sp, eyes: [e] };
  },
  ball(g) {
    const b = new THREE.Group(); g.add(b);
    add(b, G.sph(.3, 24), M(0xffffff, { map: stripeTex(['#d23a3a', '#f2efe8', '#2a62c9', '#e8c040'], true, 8), r: .35 }), 0, .3, 0);
    return { bounce: b, eyes: [] };
  },
  train(g) {
    const green = M(0x2a7a46), blk = M(0x1a1a1a, { m: .5 });
    add(g, G.box(.3, .1, .7), blk, 0, .14, 0);
    add(g, G.cyl(.13, .13, .4), green, 0, .3, .1, Math.PI / 2);
    add(g, G.box(.3, .36, .26), green, 0, .37, -.2); add(g, G.box(.34, .05, .3), red, 0, .57, -.2);
    add(g, G.cyl(.04, .06, .16), blk, 0, .5, .22);
    for (const z of [-.22, .02, .22]) for (const s of [-1, 1]) add(g, G.cyl(.08, .08, .04, 14), red, s * .17, .09, z, 0, 0, Math.PI / 2);
    add(g, G.cyl(.12, .12, .02), M(0xe8dcc0), 0, .3, .31, Math.PI / 2);
    const e = eyeM(0xffffff); for (const s of [-1, 1]) add(g, G.sph(.02, 8), e, s * .045, .33, .325);
    add(g, new THREE.TorusGeometry(.04, .008, 6, 10, Math.PI), black, 0, .27, .32, 0, 0, Math.PI);
    return { creep: g, eyes: [e] };
  },
  car(g) {
    const blue = M(0x2459c9, { m: .3, r: .4 });
    add(g, G.box(.42, .16, .8), blue, 0, .17, 0); add(g, G.box(.38, .16, .4), blue, 0, .33, -.05);
    add(g, G.box(.36, .12, .01), M(0x9ac0e0, { m: .5, r: .2 }), 0, .33, .152);
    for (const z of [-.25, .25]) for (const s of [-1, 1]) add(g, G.cyl(.09, .09, .06, 14), M(0x111111), s * .22, .09, z, 0, 0, Math.PI / 2);
    const e = eyeM(0xfff2a0); for (const s of [-1, 1]) add(g, G.cyl(.04, .04, .02, 10), e, s * .13, .19, .4, Math.PI / 2);
    add(g, G.box(.2, .03, .01), black, 0, .12, .401);
    return { creep: g, eyes: [e] };
  },
  duck(g) {
    const y = M(0xf2cc20, { r: .35 });
    const h = new THREE.Group(); g.add(h);
    add(h, G.sph(.24), y, 0, .2, 0).scale.set(1, .75, 1.25);
    add(h, G.cone(.06, .1), y, 0, .3, -.3, -1.2);
    add(h, G.sph(.14), y, 0, .46, .12);
    add(h, G.cone(.06, .14), M(0xf07020), 0, .44, .28, Math.PI / 2);
    const e = eyeM(0x222222); for (const s of [-1, 1]) add(h, G.sph(.025, 8), eyeM(0xffffff), s * .07, .5, .23);
    return { creep: h, eyes: [] };
  },
  drum(g) {
    add(g, G.cyl(.3, .3, .32, 24), M(0xffffff, { map: tex(256, 64, (c, w, h) => { c.fillStyle = '#c8202c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2efe8'; c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= w; x += 32) c.lineTo(x, x % 64 ? h - 8 : 8); c.stroke(); }) }), 0, .18, 0);
    add(g, G.cyl(.3, .3, .01, 24), M(0xeadfc4), 0, .345, 0);
    for (const y of [.03, .34]) add(g, new THREE.TorusGeometry(.3, .02, 6, 28), gold, 0, y, 0, Math.PI / 2);
    const sticks = new THREE.Group(); sticks.position.y = .36; g.add(sticks);
    for (const s of [-1, 1]) { const st = new THREE.Group(); st.position.x = s * .12; sticks.add(st); add(st, G.cyl(.012, .012, .36, 6), M(0xd8b080), 0, .02, .12, 1.3, 0, s * .3); add(st, G.sph(.03, 8), M(0xd8b080), 0, -.02, .28); }
    return { sticks, eyes: [] };
  },
  yoyo(g) {
    const y = new THREE.Group(); g.add(y);
    const sp = new THREE.Group(); sp.position.y = .22; y.add(sp);
    for (const s of [-1, 1]) add(sp, G.cyl(.2, .2, .07, 24), M(0x2f9a4a, { r: .3 }), 0, 0, s * .05, Math.PI / 2);
    add(sp, G.cyl(.04, .04, .05, 10), white, 0, 0, 0, Math.PI / 2);
    const e = eyeM(0xffee88); for (const s of [-1, 1]) add(sp, G.sph(.025, 8), e, s * .06, .05, .09);
    add(y, G.cyl(.004, .004, .5, 4), white, 0, .47, 0); add(y, new THREE.TorusGeometry(.04, .01, 6, 12), white, 0, .74, 0);
    return { yo: y, spin: sp, eyes: [e] };
  },
  kite(g) {
    const k = new THREE.Group(); k.position.y = .45; k.rotation.x = -.15; g.add(k);
    const cols = [0xd23a3a, 0x2a62c9, 0xe8c040, 0x2f9a4a], P = [[0, .38], [.26, 0], [0, -.45], [-.26, 0]];
    for (let i = 0; i < 4; i++) {
      const a = P[i], b = P[(i + 1) % 4], geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, a[0], a[1], 0, b[0], b[1], 0], 3)); geo.computeVertexNormals();
      add(k, geo, M(cols[i], { side: THREE.DoubleSide }));
    }
    add(k, G.box(.01, .84, .01), M(0x6b4632), 0, -.03, -.01);
    const e = eyeM(0xffffff); for (const s of [-1, 1]) add(k, G.sph(.028, 8), e, s * .08, .08, .01);
    const tail = new THREE.Group(); tail.position.y = -.45; k.add(tail);
    for (let i = 0; i < 4; i++) add(tail, G.box(.08, .04, .01), M(cols[i]), Math.sin(i) * .03, -.1 - i * .1, 0, 0, 0, .6);
    return { flutter: k, tail, eyes: [e] };
  },
  clown(g) {
    add(g, G.sph(.22), M(0xffffff, { map: stripeTex(['#8a3ac9', '#e8c040'], true, 8) }), 0, .3, 0).scale.set(1, 1.2, .9);
    add(g, new THREE.TorusGeometry(.14, .05, 8, 16), white, 0, .55, 0, Math.PI / 2);
    for (const s of [-1, 1]) { add(g, G.sph(.07), white, s * .24, .3, .08); add(g, G.sph(.07), red, s * .12, .05, .1).scale.set(1, .6, 1.5); }
    const h = new THREE.Group(); h.position.y = .72; g.add(h);
    add(h, G.sph(.16), white); add(h, G.sph(.045), red, 0, -.01, .16);
    for (const s of [-1, 1]) add(h, G.sph(.08), M(0xf07020, { r: 1 }), s * .16, .03, -.02);
    add(h, G.cone(.12, .28), M(0xffffff, { map: stripeTex(['#d23a3a', '#f2efe8'], false, 6) }), 0, .25, 0, -.15);
    const e = eyeM(0xff3333); for (const s of [-1, 1]) add(h, G.sph(.024, 8), e, s * .06, .05, .14);
    add(h, new THREE.TorusGeometry(.07, .014, 6, 14, Math.PI), red, 0, -.04, .135, 0, 0, Math.PI);
    return { head: h, eyes: [e] };
  },
  dino(g) {
    const gr = M(0x3f9a3a, { r: .6 });
    add(g, G.sph(.22), gr, 0, .3, 0).scale.set(.9, .9, 1.4);
    add(g, G.cone(.13, .5), gr, 0, .26, -.45, -1.75);
    for (const [x, z] of [[-.12, .12], [.12, .12], [-.12, -.12], [.12, -.12]]) add(g, G.cyl(.055, .06, .18), gr, x, .09, z);
    for (let i = 0; i < 5; i++) add(g, G.cone(.04, .1, 4), M(0xe8c040), 0, .5 - Math.abs(i - 1.5) * .03, .15 - i * .12);
    const h = new THREE.Group(); h.position.set(0, .5, .26); g.add(h);
    add(h, G.box(.2, .16, .26), gr, 0, 0, .06);
    for (let i = 0; i < 4; i++) add(h, G.cone(.014, .04, 4), white, -.06 + i * .04, -.09, .17, Math.PI);
    const e = eyeM(0xffe020); for (const s of [-1, 1]) add(h, G.sph(.025, 8), e, s * .1, .04, .1);
    return { head: h, eyes: [e] };
  },
  blocks(g) {
    const blk = (l, c) => [0, 1, 2, 3, 4, 5].map(() => M(0xffffff, { map: tex(64, 64, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#fff'; x.font = 'bold 44px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(l, w / 2, h / 2 + 2); }) }));
    add(g, G.box(.24, .24, .24), blk('A', '#d23a3a'), -.13, .12, 0, 0, .2);
    add(g, G.box(.24, .24, .24), blk('B', '#2a62c9'), .14, .12, .02, 0, -.15);
    const top = add(g, G.box(.24, .24, .24), blk('C', '#2f9a4a'), 0, .36, 0, 0, .1);
    return { top, eyes: [] };
  },
  boat(g) {
    const r = new THREE.Group(); g.add(r);
    const hull = new THREE.Shape(); hull.moveTo(-.4, .12); hull.lineTo(.4, .12); hull.lineTo(.3, 0); hull.lineTo(-.3, 0); hull.closePath();
    const hg = new THREE.ExtrudeGeometry(hull, { depth: .24, bevelEnabled: false }); hg.translate(0, 0, -.12); hg.rotateY(Math.PI / 2);
    add(r, hg, M(0x8a4a2a));
    add(r, G.cyl(.012, .012, .6, 6), M(0x6b4632), 0, .42, 0);
    const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0, .18, .02, 0, .68, .02, 0, .18, .3], 3)); sail.computeVertexNormals();
    add(r, sail, M(0xf2efe8, { side: THREE.DoubleSide }));
    add(r, G.box(.01, .06, .1), red, 0, .72, -.05);
    const e = eyeM(0xffffff); for (const s of [-1, 1]) add(r, G.sph(.018, 8), e, s * .03, .08, .41);
    return { boat: r, eyes: [e] };
  },
  musicbox(g) {
    const pink = M(0xe58fb0);
    add(g, G.box(.44, .24, .34), pink, 0, .12, 0);
    add(g, G.box(.46, .03, .36), gold, 0, .25, 0);
    add(g, G.box(.44, .3, .03), pink, 0, .39, -.18, -.15);
    add(g, G.box(.38, .24, .005), M(0xb8c8d8, { m: .9, r: .1 }), 0, .39, -.16, -.15);
    const d = new THREE.Group(); d.position.y = .27; g.add(d);
    add(d, G.cyl(.012, .012, .1, 6), gold, 0, .05, 0);
    add(d, G.cyl(.1, .02, .05, 16), M(0xf6d0e0), 0, .12, 0);
    add(d, G.cyl(.02, .03, .1, 8), M(0xf6d0e0), 0, .19, 0);
    add(d, G.box(.18, .01, .01), skin, 0, .22, 0, 0, 0, .2);
    add(d, G.sph(.04, 10), skin, 0, .28, 0);
    const e = eyeM(0xff99cc); for (const s of [-1, 1]) add(d, G.sph(.008, 6), e, s * .015, .285, .037);
    return { dancer: d, eyes: [e] };
  },
  rocket(g) {
    const sh = new THREE.Group(); g.add(sh);
    add(sh, G.cyl(.14, .16, .5), white, 0, .32, 0); add(sh, G.cone(.14, .26), red, 0, .7, 0);
    for (let i = 0; i < 3; i++) { const f = new THREE.Group(); f.rotation.y = i * Math.PI * 2 / 3; sh.add(f); add(f, G.box(.02, .2, .14), red, 0, .14, .18); }
    add(sh, G.cyl(.1, .08, .08), M(0x333333, { m: .6 }), 0, .04, 0);
    add(sh, new THREE.TorusGeometry(.06, .015, 6, 16), M(0x888888, { m: .8 }), 0, .42, .15);
    const e = eyeM(0x77ccff); add(sh, G.cyl(.05, .05, .01, 14), e, 0, .42, .15, Math.PI / 2);
    return { shake: sh, eyes: [e] };
  },
};

// build each toy at a common size; the root sits on a shelf spot facing out
const hitboxes = [];
function makeToy(t) {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const parts = BUILD[t.id](inner);
  const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3());
  const s = Math.min(.55 / size.y, .8 / Math.max(size.x, size.z));
  inner.scale.setScalar(s);
  inner.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
  const hb = new THREE.Mesh(G.box(size.x * s + .2, size.y * s + .15, size.z * s + .2), new THREE.MeshBasicMaterial({ visible: false }));
  hb.position.y = size.y * s / 2; hb.userData.toy = t; root.add(hb); hitboxes.push(hb);
  parts.eyes = (parts.eyes || []).map(m => ({ m, base: m.color.clone() }));
  Object.assign(t, { root, inner, parts, hb, phase: rand(0, 10), look: 0, twitch: 0, found: false });
  return root;
}
TOYS.forEach(makeToy);

// picture cards of each toy for the HUD (rendered once with a small separate renderer)
function makeThumbs() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(160, 160, false); r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x443344, 2.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(1, 2, 3); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(30, 1, .05, 20);
  for (const t of TOYS) {
    sc.add(t.root); t.root.position.set(0, 0, 0); t.root.rotation.set(0, -.45, 0);
    const b = new THREE.Box3().setFromObject(t.inner), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()).length();
    cam.position.set(c.x, c.y + sz * .25, c.z + sz * 1.85); cam.lookAt(c);
    r.render(sc, cam); t.thumb = r.domElement.toDataURL('image/png'); sc.remove(t.root);
  }
  r.dispose(); r.forceContextLoss && r.forceContextLoss();
}
makeThumbs();
TOYS.forEach(t => scene.add(t.root));

// ---------------------------------------------------------------- the rails: places to stand and the paths between
const NODES = [[0, 10, 0], [-5.9, 6, 0], [5.9, 6, 0], [0, 4, 0], [-5.9, -2, 0], [0, -3, 0], [5.9, -2, 0], [-5.9, -9, 0], [5.9, -9, 0], [0, -9.5, 0]]
  .map(([x, z], i) => ({ i, pos: new THREE.Vector3(x, 0, z), links: [] }));
for (const [a, b] of [[0, 3], [0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [3, 5], [2, 6], [4, 7], [5, 9], [6, 8], [7, 9], [8, 9]]) { NODES[a].links.push(b); NODES[b].links.push(a); }
for (const s of spots) {
  let best = null, bd = 1e9;
  for (const n of NODES) { const d = n.pos.clone().sub(s.pos).setY(0); if (d.dot(s.normal) < .3) continue; const l = d.length(); if (l < bd) { bd = l; best = n.i; } }
  s.node = best;
}
const markerMat = new THREE.MeshBasicMaterial({ color: 0x7cf3d0, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const markerGold = markerMat.clone(); markerGold.color.set(0xffc94a);
const markers = NODES.map(n => {
  const g = new THREE.Group(); g.position.copy(n.pos); g.position.y = .02; scene.add(g);
  const ring = add(g, new THREE.RingGeometry(.36, .5, 32), markerMat, 0, 0, 0, -Math.PI / 2);
  const dot = add(g, new THREE.CircleGeometry(.18, 20), markerMat, 0, .001, 0, -Math.PI / 2);
  const hit = add(g, G.cyl(.85, .85, .6, 12), new THREE.MeshBasicMaterial({ visible: false }), 0, .3, 0);
  hit.userData.node = n.i; g.visible = false;
  return { g, ring, dot, hit };
});
function bfs(from, to) {
  const prev = { [from]: -1 }, q = [from];
  while (q.length) { const c = q.shift(); if (c === to) break; for (const l of NODES[c].links) if (!(l in prev)) { prev[l] = c; q.push(l); } }
  const path = []; for (let c = to; c !== -1 && c !== undefined; c = prev[c]) path.unshift(c); return path;
}

// ---------------------------------------------------------------- sound (all made in WebAudio)
let AC = null, out = null, noiseBuf = null;
function initAudio() {
  if (AC) { AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180; const g = AC.createGain(); g.gain.value = .05; f.connect(g); g.connect(out);
  for (const fr of [55, 55.7, 82.4]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); }
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .06; lg.gain.value = 90; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
  const n = AC.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const nf = AC.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 500; nf.Q.value = .6; const ng = AC.createGain(); ng.gain.value = .012; n.connect(nf); nf.connect(ng); ng.connect(out); n.start();
}
function tone(f, t0, dur, type = 'sine', vol = .15, f2) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + .05);
}
function noise(t0, dur, vol, type, freq, q = 1, freq2) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t0, rand(0, 1)); s.stop(t0 + dur + .05);
}
const hz = n => 440 * 2 ** (n / 12);
const SFX = {
  step() { if (AC) noise(AC.currentTime, .09, .12, 'lowpass', 260); },
  musicbox() { if (!AC) return; const t = AC.currentTime; [7, 10, 14, 12, 10, 9, 7, 2, 3, 7, 5, 3, 2].forEach((n, i) => { tone(hz(n + 12), t + i * .34, 1.1, 'sine', .05); tone(hz(n + 24), t + i * .34, .4, 'sine', .015); }); },
  sting() { if (!AC) return; const t = AC.currentTime; noise(t, .7, .6, 'highpass', 1200); noise(t, .5, .5, 'lowpass', 200); tone(45, t, .7, 'sine', .7, 30); [220, 233.1, 329.6, 466.2, 698.5].forEach(f => tone(f, t, 1.3, 'sawtooth', .07, f * .94)); },
  creak() { if (AC) noise(AC.currentTime, 1.1, .35, 'bandpass', 420, 18, 760); },
  giggle() { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 6; i++) tone(rand(900, 1100), t + i * .1, .08, 'triangle', .04, rand(1300, 1600)); },
  found() { if (!AC) return; const t = AC.currentTime; [0, 4, 7, 12, 16].forEach((n, i) => { tone(hz(n + 3), t + i * .09, .7, 'triangle', .12); tone(hz(n + 15), t + i * .09, .5, 'sine', .05); }); },
  wrong() { if (!AC) return; const t = AC.currentTime; tone(196, t, .25, 'square', .05); tone(185, t + .2, .4, 'square', .05); },
  buzz() { if (!AC) return; const t = AC.currentTime; tone(60, t, .5, 'square', .03); noise(t, .3, .05, 'bandpass', 3000, 3); },
  roll() { if (AC) noise(AC.currentTime, 2.4, .1, 'lowpass', 140); },
  whoosh() { if (AC) noise(AC.currentTime, .9, .25, 'bandpass', 300, 1.5, 2400); },
};

// ---------------------------------------------------------------- narration (pre-recorded HeyGen clips, device voice as backup)
const narrEl = new Audio(); narrEl.preload = 'auto';
const Narr = { q: [], cur: null };
let voice = null;
function pickVoice() { const v = speechSynthesis.getVoices(); voice = v.find(x => /en-GB/i.test(x.lang) && /female|libby|sonia|serena|kate/i.test(x.name)) || v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; }
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(ids, then) {
  stopSay(); Narr.q.push(...[].concat(ids).map(id => ({ id }))); if (then) Narr.q.push({ fn: then }); pump();
}
function sayAfter(ids) { Narr.q.push(...[].concat(ids).map(id => ({ id }))); if (!Narr.cur) pump(); }
function stopSay() { Narr.q.length = 0; if (Narr.cur) { Narr.cur.stop(); Narr.cur = null; } }
function pump() {
  const it = Narr.q.shift();
  if (!it) { Narr.cur = null; $('cap').textContent = ''; return; }
  if (it.fn) { Narr.cur = null; it.fn(); if (!Narr.cur && Narr.q.length) pump(); return; }
  const text = LINES[it.id] || ''; $('cap').textContent = text;
  let done = false; const tok = {};
  const finish = () => { if (done) return; done = true; clearTimeout(tok.timer); if (Narr.cur === tok) { Narr.cur = null; pump(); } };
  const tts = () => {
    if (!('speechSynthesis' in window)) { tok.timer = setTimeout(finish, 1200 + text.length * 60); return; }
    const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.rate = .9; u.pitch = 1.05; u.onend = finish; u.onerror = finish;
    speechSynthesis.cancel(); speechSynthesis.speak(u); tok.timer = setTimeout(finish, 3000 + text.length * 110);
  };
  tok.stop = () => { done = true; clearTimeout(tok.timer); narrEl.onended = narrEl.onerror = null; narrEl.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  Narr.cur = tok;
  if (CLIPS.has(it.id)) {
    narrEl.onended = finish; narrEl.onerror = () => { if (!done && Narr.cur === tok) tts(); };
    narrEl.src = 'audio/' + it.id + '.mp3';
    narrEl.play().catch(() => { if (!done && Narr.cur === tok) tts(); });
  } else tts();
}
const talking = () => !!Narr.cur;

// ---------------------------------------------------------------- game state
const S = {
  mode: 'spooky', playing: false, node: 0, order: [], level: 0, target: null,
  yaw: 0, yawT: 0, pitch: -.08, pitchT: -.08, move: null, busy: false,
  lastScare: -99, scaredThisLevel: false, nextEvent: 12, levelStart: 0, hintStep: 0, waitHinted: false,
  path: [], shake: 0, flicker: 0, dark: 0, t: 0,
};
const camPos = new THREE.Vector3(0, 1.25, 10);
const EYE = 1.25;

function placeToys(list) {
  const free = shuffle(spots.slice()), used = [];
  for (const t of list) {
    const s = free.find(s => s.node !== null && used.every(u => u.pos.distanceTo(s.pos) > 1.1));
    if (!s) continue; used.push(s); free.splice(free.indexOf(s), 1);
    t.spot = s; t.root.position.copy(s.pos); t.root.rotation.set(0, s.ry + rand(-.35, .35), 0); t.root.scale.setScalar(1); t.root.visible = true;
  }
}
function newGame() {
  S.order = shuffle(TOYS.slice()); S.level = 0; S.node = 0; S.lastScare = -99;
  TOYS.forEach(t => { t.found = false; });
  placeToys(TOYS);
  camPos.set(NODES[0].pos.x, EYE, NODES[0].pos.z); S.yaw = S.yawT = 0; S.pitch = S.pitchT = -.08;
  $('basket').innerHTML = '<i></i>'.repeat(20); $('count').textContent = '0 / 20';
  showMarkers();
}
function startLevel() {
  const t = S.order[S.level]; S.target = t;
  // keep the toy out of sight of where you are standing at the start of a level
  if (t.spot.node === S.node) {
    const other = TOYS.find(o => !o.found && o !== t && o.spot.node !== S.node);
    if (other) { const a = t.spot; t.spot = other.spot; other.spot = a; for (const x of [t, other]) { x.root.position.copy(x.spot.pos); x.root.rotation.y = x.spot.ry; } }
  }
  S.levelStart = S.t; S.hintStep = 0; S.waitHinted = false; S.scaredThisLevel = false; S.path = [];
  $('thumb').src = t.thumb; $('word').textContent = t.name;
  S.busy = false; showMarkers();
  say('find_' + t.id);
}

// ---------------------------------------------------------------- input: drag to look, tap to walk or pick
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, id: e.pointerId, drag: false, yaw: S.yawT, pitch: S.pitchT }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!down || e.pointerId !== down.id || !S.playing) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (!down.drag && Math.hypot(dx, dy) > 10) down.drag = true;
  if (down.drag && !S.move) { S.yawT = down.yaw + dx * .006; S.pitchT = Math.max(-.7, Math.min(.5, down.pitch + dy * .004)); }
});
canvas.addEventListener('pointerup', e => { if (down && !down.drag && S.playing) tap(e.clientX, e.clientY); down = null; });
canvas.addEventListener('pointercancel', () => { down = null; });
addEventListener('keydown', e => {
  if (!S.playing) return;
  if (e.key === 'ArrowLeft') S.yawT += Math.PI / 4; else if (e.key === 'ArrowRight') S.yawT -= Math.PI / 4;
  else if (e.key === 'ArrowUp') S.pitchT = Math.min(.5, S.pitchT + .2); else if (e.key === 'ArrowDown') S.pitchT = Math.max(-.7, S.pitchT - .2);
  else if (e.key === ' ') replay();
});
$('tl').onclick = () => { if (!S.move) S.yawT += Math.PI / 4; };
$('tr').onclick = () => { if (!S.move) S.yawT -= Math.PI / 4; };
const replay = () => { if (S.target && !S.busy) say('find_' + S.target.id); };
$('again').onclick = replay;
$('hintBtn').onclick = () => {
  if (!S.target || S.busy) return;
  S.hintStep++; S.target.glow = 4;
  if (S.hintStep === 1) say('hint_' + S.target.id);
  else { S.path = bfs(S.node, S.target.spot.node); showMarkers(); say(S.path.length > 1 ? ['hint_' + S.target.id, 'follow_gold'] : 'hint_' + S.target.id); }
};

function tap(x, y) {
  if (S.move || S.busy) return;
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const vis = markers.filter(m => m.g.visible).map(m => m.hit);
  const hits = ray.intersectObjects([...hitboxes.filter(h => h.userData.toy.root.visible), ...occluders, ...vis], false);
  const h = hits[0]; if (!h) return;
  if (h.object.userData.node !== undefined) return walkTo(h.object.userData.node);
  const t = h.object.userData.toy; if (!t) return;
  if (h.distance > 7.5) { SFX.wrong(); return say('too_far'); }
  if (t === S.target) return foundIt(t);
  SFX.wrong(); t.twitch = 1.2; if (S.mode === 'spooky') SFX.giggle();
  say(['is_' + t.id, 'keep_looking']);
}

function walkTo(i) {
  const from = camPos.clone(), to = new THREE.Vector3(NODES[i].pos.x, EYE, NODES[i].pos.z);
  const d = to.clone().sub(from); const dur = d.length() / 2.3;
  S.move = { from, to, t: 0, dur, i, stepT: 0 }; { const a = Math.atan2(-d.x, -d.z); S.yawT = S.yaw + Math.atan2(Math.sin(a - S.yaw), Math.cos(a - S.yaw)); } S.pitchT = -.08;
  markers.forEach(m => m.g.visible = false);
}
function arrive(i) {
  S.node = i; S.move = null;
  if (S.path.length) { const k = S.path.indexOf(i); S.path = k >= 0 ? S.path.slice(k) : bfs(i, S.target.spot.node); if (S.path.length < 2) S.path = []; }
  showMarkers();
  // jump scares wait for you at certain stops
  const forced = [2, 6, 11, 16].includes(S.level) && !S.scaredThisLevel;
  if (S.mode === 'spooky' && S.level >= 1 && !S.scaredThisLevel && S.t - S.lastScare > 35 && (forced || Math.random() < .3)) setTimeout(() => { if (!S.busy && !S.move && S.playing) scare(); }, 700);
}
function showMarkers() {
  markers.forEach(m => m.g.visible = false);
  if (!S.playing || S.move) return;
  for (const l of NODES[S.node].links) { const m = markers[l]; m.g.visible = true; const g = S.path[1] === l; m.ring.material = m.dot.material = g ? markerGold : markerMat; }
}

function foundIt(t) {
  S.busy = true; t.found = true; SFX.found(); stopSay();
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  S.fly = { t: 0, toy: t, from: t.root.position.clone(), to: camPos.clone().add(fwd.multiplyScalar(.9)).add(new THREE.Vector3(0, -.35, 0)) };
  const card = $('card'); card.querySelector('img').src = t.thumb; card.querySelector('div').textContent = t.name + '!';
  card.classList.remove('hidden', 'show'); void card.offsetWidth; card.classList.add('show');
  const n = S.level + 1;
  const slot = $('basket').children[S.level]; const img = new Image(); img.src = t.thumb; img.alt = t.name; slot.replaceWith(img);
  $('count').textContent = n + ' / 20';
  say('found_' + t.id, () => {
    card.classList.add('hidden'); S.level++;
    if (S.level >= 20) return win();
    if (S.level % 5 === 0) {
      S.flicker = 2.5; SFX.buzz(); SFX.creak();
      say('milestone_' + S.level, () => startLevel());
      setTimeout(() => placeToys(TOYS.filter(x => !x.found)), 1200);
    } else setTimeout(startLevel, 400);
  });
}
function win() {
  S.playing = false; markers.forEach(m => m.g.visible = false); $('hud').classList.add('hidden');
  $('winToys').innerHTML = TOYS.map(t => `<img src="${t.thumb}" alt="">`).join('');
  $('win').classList.remove('hidden'); say('win');
}

// ---------------------------------------------------------------- jump scares
const scareRig = new THREE.Group(); camera.add(scareRig); scareRig.visible = false;
const scareParts = {};
{
  const face = new THREE.Group(); scareRig.add(face); scareParts.face = face;
  add(face, G.sph(.32, 28), M(0xf4f0ea, { r: .5 })).scale.set(1, 1.15, .85);
  for (const s of [-1, 1]) {
    add(face, G.sph(.085), M(0x0a0608), s * .11, .08, .22).scale.set(1, 1.3, .5);
    add(face, G.sph(.025, 8), eyeM(0xff2020), s * .11, .07, .26);
    add(face, G.sph(.14), M(0xf07020, { r: 1 }), s * .3, .12, -.05);
    add(face, G.sph(.06), M(0xd23a3a), s * .17, -.08, .2).scale.set(1, .6, .4);
  }
  add(face, G.sph(.07), M(0xd23a3a, { r: .3 }), 0, -.02, .29);
  add(face, new THREE.TorusGeometry(.15, .035, 8, 20, Math.PI), M(0x9a0a1a), 0, -.13, .2, 0, 0, Math.PI);
  for (let i = 0; i < 6; i++) add(face, G.cone(.018, .05, 4), white, -.11 + i * .044, -.17 - Math.sin(i / 5 * Math.PI) * .07, .24, Math.PI);
  add(face, G.cone(.2, .45), M(0xffffff, { map: stripeTex(['#8a3ac9', '#e8c040'], false, 6) }), 0, .52, -.05, -.2);
  const spring = add(face, G.cyl(.06, .06, 1.2, 10), M(0x888888, { m: .9, r: .3 }), 0, -.9, 0);
  scareParts.spring = spring;
  const strings = new THREE.Group(); face.add(strings); scareParts.strings = strings;
  for (const x of [-.25, 0, .25]) add(strings, G.cyl(.004, .004, 2, 4), white, x, 1.2, 0);
}
function scare() {
  S.busy = true; S.scaredThisLevel = true; S.lastScare = S.t; stopSay();
  const kind = pick(['jack', 'dark', 'drop']);
  const f = scareParts.face; scareRig.visible = true; scareParts.spring.visible = kind === 'jack'; scareParts.strings.visible = kind === 'drop';
  const sc = { kind, t: 0 }; S.scare = sc;
  if (kind === 'dark') { S.dark = 1; SFX.creak(); f.visible = false; setTimeout(SFX.giggle, 500); }
  else if (kind === 'drop') { f.visible = true; f.position.set(0, 1.6, -.85); SFX.whoosh(); setTimeout(SFX.sting, 180); setTimeout(flash, 180); }
  else { f.visible = true; f.position.set(0, -1.6, -.8); SFX.sting(); flash(); }
}
function flash() { const fl = $('flash'); fl.classList.add('on'); S.shake = .5; setTimeout(() => fl.classList.remove('on'), 120); try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} }
function updateScare(dt) {
  const sc = S.scare; if (!sc) return; sc.t += dt; const f = scareParts.face, t = sc.t;
  if (sc.kind === 'jack') {
    const k = Math.min(1, t / .22); const over = t < .22 ? ease(k) : 1 + Math.sin((t - .22) * 22) * Math.exp(-(t - .22) * 5) * .12;
    f.position.y = -1.6 + 1.72 * over; f.rotation.z = Math.sin(t * 9) * .12;
    if (t > 1.6) f.position.y -= (t - 1.6) * 5;
    if (t > 2) endScare();
  } else if (sc.kind === 'drop') {
    const k = Math.min(1, t / .25); f.position.y = 1.6 - 1.6 * ease(k) + (t > .25 ? Math.sin((t - .25) * 14) * Math.exp(-(t - .25) * 4) * .15 : 0);
    f.rotation.z = Math.sin(t * 3) * .25;
    if (t > 1.8) f.position.y += (t - 1.8) * 6;
    if (t > 2.2) endScare();
  } else {
    if (t > 1.4 && !sc.lit) { sc.lit = 1; S.dark = 0; f.visible = true; f.position.set(0, 0, -.62); f.scale.setScalar(.9); SFX.sting(); flash(); }
    if (sc.lit) { f.rotation.z = Math.sin(t * 20) * .06; if (t > 2.4) f.scale.setScalar(Math.max(.001, .9 - (t - 2.4) * 3)); }
    if (t > 2.8) endScare();
  }
}
function endScare() {
  S.scare = null; scareRig.visible = false; scareParts.face.scale.setScalar(1); scareParts.face.rotation.set(0, 0, 0); S.dark = 0;
  say('scare_' + (1 + Math.floor(Math.random() * 3)), () => { S.busy = false; showMarkers(); });
}

// ---------------------------------------------------------------- small spooky happenings
const rollBall = new THREE.Mesh(G.sph(.16, 16), M(0xffffff, { map: stripeTex(['#d23a3a', '#f2efe8'], true, 6), r: .4 })); rollBall.visible = false; scene.add(rollBall);
function ambientEvent() {
  const opts = ['flicker', 'musicbox', 'creak', 'whisper', 'roll'];
  if (S.mode === 'spooky') opts.push('giggle', 'flicker', 'roll');
  const e = pick(opts);
  if (e === 'flicker') { S.flicker = 1.4; SFX.buzz(); }
  else if (e === 'musicbox') SFX.musicbox();
  else if (e === 'creak') SFX.creak();
  else if (e === 'giggle') SFX.giggle();
  else if (e === 'whisper') { if (!talking() && !S.busy) say('whisper_' + (1 + Math.floor(Math.random() * 4))); }
  else if (e === 'roll' && !S.move) {
    const fwd = new THREE.Vector3(-Math.sin(S.yaw), 0, -Math.cos(S.yaw)), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const c = camPos.clone().setY(.16).add(fwd.multiplyScalar(3));
    if (Math.abs(c.x) > 8 || c.z > 12 || c.z < -13.5) return;
    const dir = Math.random() < .5 ? 1 : -1;
    S.roll = { t: 0, from: c.clone().add(right.clone().multiplyScalar(-2.2 * dir)), to: c.clone().add(right.clone().multiplyScalar(2.2 * dir)) };
    rollBall.visible = true; SFX.roll();
  }
}

// ---------------------------------------------------------------- the loop
const clock = new THREE.Clock();
const tmp = new THREE.Vector3(), fwdV = new THREE.Vector3();
function frame() {
  const dt = Math.min(clock.getDelta(), .05); S.t += dt; const t = S.t;

  // walking along the rails
  if (S.move) {
    const m = S.move; m.t += dt; const k = Math.min(1, m.t / m.dur);
    camPos.lerpVectors(m.from, m.to, ease(k)); camPos.y = EYE + Math.abs(Math.sin(k * m.dur * 6)) * .05;
    m.stepT += dt; if (m.stepT > .42) { m.stepT = 0; SFX.step(); }
    if (k >= 1) { camPos.y = EYE; arrive(m.i); }
  } else if (!S.playing) { S.yawT = Math.sin(t * .15) * .5; }
  let dy = S.yawT - S.yaw; S.yaw += dy * Math.min(1, dt * 6); S.pitch += (S.pitchT - S.pitch) * Math.min(1, dt * 6);
  camera.position.copy(camPos);
  camera.rotation.set(S.pitch, S.yaw, 0);
  if (S.shake > 0) { S.shake = Math.max(0, S.shake - dt); const a = S.shake * .12; camera.rotation.x += rand(-a, a); camera.rotation.y += rand(-a, a); camera.position.x += rand(-a, a) * .3; }
  camera.getWorldDirection(fwdV);

  // lamps: buzz, sway and flicker; everything goes black during a dark scare
  if (S.flicker > 0) S.flicker -= dt;
  const gentle = S.mode === 'gentle';
  for (const L of lamps) {
    L.g.rotation.z = Math.sin(t * .7 + L.phase) * .04;
    let k = .85 + Math.sin(t * 13 + L.phase) * .05 + (Math.random() < .015 ? -.6 : 0);
    if (S.flicker > 0) k = Math.random() < .5 ? 0 : 1;
    if (S.dark) k = 0;
    const v = Math.max(0, k) * (gentle ? L.base * 1.5 : L.base); L.light.intensity = v; L.bulbMat.color.setScalar(.15 + Math.max(0, k) * .85).multiply(BULB);
  }
  torch.intensity = S.dark ? 0 : (gentle ? 70 : 60) * (S.flicker > 0 && Math.random() < .3 ? .2 : 1);
  hemi.intensity = S.dark ? 0 : gentle ? 1.3 : .8; moon.intensity = S.dark ? .05 : .5;
  signMat.color.setScalar(S.dark ? 0 : (Math.sin(t * 2.3) > .93 || (S.flicker > 0 && Math.random() < .5)) ? .2 : 1);

  // the toys: they watch you when you are not looking
  for (const toy of TOYS) {
    if (!toy.root.visible || toy.found && !(S.fly && S.fly.toy === toy)) continue;
    const p = toy.parts, ph = toy.phase + t;
    tmp.copy(toy.root.position).sub(camPos); const dist = tmp.length(); tmp.normalize();
    const watched = tmp.dot(fwdV) > .88 && dist < 9;
    if (!watched || toy.twitch > 0) {
      const loc = toy.root.worldToLocal(camPos.clone()); toy.look = Math.max(-1.2, Math.min(1.2, Math.atan2(loc.x, loc.z)));
    }
    const turner = p.head || p.creep;
    if (turner) turner.rotation.y += (toy.look - turner.rotation.y) * Math.min(1, dt * (watched ? .3 : 1.5));
    if (toy.twitch > 0) { toy.twitch -= dt; toy.inner.rotation.z = Math.sin(t * 40) * .08 * toy.twitch; } else toy.inner.rotation.z = 0;
    if (p.head && Math.sin(ph * .9) > .985) p.head.rotation.z = Math.sin(t * 30) * .15; else if (p.head) p.head.rotation.z *= .9;
    if (p.rock) p.rock.rotation.x = Math.sin(ph * 1.8) * .15;
    if (p.pop) p.pop.position.y = .45 + Math.max(0, Math.sin(ph * 2.2)) * .06;
    if (p.spin) p.spin.rotation.y += dt * (p.yo ? 6 : 9);
    if (p.spin && !p.yo) p.spin.rotation.z = Math.sin(t * 5) * .06;
    if (p.bounce) p.bounce.position.y = Math.abs(Math.sin(ph * 3)) * .12;
    if (p.yo) p.yo.position.y = Math.sin(ph * 2.5) * .06;
    if (p.flutter) { p.flutter.rotation.z = Math.sin(ph * 2) * .08; p.tail.rotation.z = Math.sin(ph * 4) * .3; }
    if (p.sticks) p.sticks.children.forEach((s, i) => s.rotation.x = Math.max(0, Math.sin(ph * 6 + i * Math.PI)) * -.5);
    if (p.top) p.top.rotation.y = .1 + Math.sin(ph * 7) * (Math.sin(ph * .7) > .8 ? .2 : .01);
    if (p.boat) p.boat.rotation.z = Math.sin(ph * 1.5) * .12;
    if (p.dancer) p.dancer.rotation.y += dt * 1.2;
    if (p.shake) p.shake.position.x = Math.sin(t * 50) * (Math.sin(ph * .5) > .9 ? .01 : 0);
    toy.glow = Math.max(0, (toy.glow || 0) - dt);
    for (const e of p.eyes) { const blink = Math.sin(ph * 1.3) > .97 ? .1 : 1; const g = toy.glow > 0 ? 1.6 + Math.sin(t * 10) * .6 : (S.dark ? 1.4 : blink * (.75 + Math.sin(t * 6 + toy.phase) * .25)); e.m.color.copy(e.base).multiplyScalar(g); }
    toy.inner.scale.setScalar(toy.inner.userData.s0 * (toy.glow > 0 ? 1 + Math.sin(t * 10) * .06 : 1));
  }

  // a found toy floats up to you, spins and vanishes
  if (S.fly) {
    const f = S.fly; f.t += dt; const k = Math.min(1, f.t / .9);
    f.toy.root.position.lerpVectors(f.from, f.to, ease(k)); f.toy.root.rotation.y += dt * 6;
    f.toy.root.scale.setScalar(f.t < 1.5 ? 1 + ease(k) * .4 : Math.max(.001, 1.4 - (f.t - 1.5) * 4));
    if (f.t > 1.9) { f.toy.root.visible = false; S.fly = null; }
  }

  // ambient happenings
  if (S.playing && !S.busy && t > S.nextEvent) { S.nextEvent = t + rand(gentle ? 18 : 10, gentle ? 30 : 20); ambientEvent(); }
  if (S.roll) { const r = S.roll; r.t += dt; const k = r.t / 2.2; rollBall.position.lerpVectors(r.from, r.to, k); rollBall.rotation.z -= dt * 8; if (k >= 1) { rollBall.visible = false; S.roll = null; } }
  if (S.playing && S.target && !S.busy && !S.waitHinted && t - S.levelStart > 50 && !talking()) { S.waitHinted = true; say('hint_wait'); }

  // markers pulse
  const pulse = 1 + Math.sin(t * 4) * .12;
  for (const m of markers) if (m.g.visible) { m.ring.scale.setScalar(pulse); m.dot.material.opacity = .6 + Math.sin(t * 4) * .3; }
  // dust drifts
  const dp = dust.geometry.attributes.position; for (let i = 0; i < dp.count; i++) { let y = dp.getY(i) - dt * .03; if (y < 0) y = 3.8; dp.setY(i, y); dp.setX(i, dp.getX(i) + Math.sin(t + i) * dt * .02); } dp.needsUpdate = true;

  updateScare(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
TOYS.forEach(t => t.inner.userData.s0 = t.inner.scale.x);

// ---------------------------------------------------------------- menus
newGame(); markers.forEach(m => m.g.visible = false);
const setMode = m => { S.mode = m; $('mSpooky').setAttribute('aria-pressed', m === 'spooky'); $('mGentle').setAttribute('aria-pressed', m === 'gentle'); scene.fog.density = m === 'gentle' ? .05 : .07; };
$('mSpooky').onclick = () => setMode('spooky'); $('mGentle').onclick = () => setMode('gentle');
function begin() {
  initAudio(); $('menu').classList.add('hidden'); $('win').classList.add('hidden'); $('hud').classList.remove('hidden');
  S.playing = true; S.busy = true; S.nextEvent = S.t + 14;
  say('intro', () => startLevel());
  showMarkers();
}
$('start').onclick = () => { if (S.level >= 20 || S.level > 0) newGame(); begin(); };
$('again2').onclick = () => { newGame(); begin(); };
$('gearBtn').onclick = () => { stopSay(); S.playing = false; markers.forEach(m => m.g.visible = false); $('hud').classList.add('hidden'); $('menu').classList.remove('hidden'); $('start').textContent = 'Keep playing'; $('start').onclick = () => { initAudio(); $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); S.playing = true; S.busy = false; showMarkers(); if (S.target) say('find_' + S.target.id); }; };
$('start').disabled = false; $('start').textContent = 'Start';
requestAnimationFrame(frame);
window.__ct = { S, TOYS, NODES, spots, walkTo, scare, foundIt, camera, frame };
}
