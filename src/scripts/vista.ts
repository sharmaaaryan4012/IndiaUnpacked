// Central Vista at dusk: stylised low-poly models built in code, laid out schematically along Kartavya Path.
// West (Raisina Hill) is -x, east (India Gate) is +x, north is -z.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

type Landmark = { id: string; title: string; kicker: string };
export interface VistaOptions {
  canvas: HTMLCanvasElement;
  labels: HTMLElement;
  landmarks: Landmark[];
  onSelect: (id: string | null) => void;
}

const C = {
  ground: 0x1a232c, road: 0x3a4046, lawn: 0x2c5a3d, water: 0x3f8f92,
  sand: 0xe0bd93, red: 0xb5603f, dome: 0xd9a77a, modern: 0xa9b6bf, gold: 0xf0b04b, glass: 0x5cc8b8, tree: 0x2f6a45,
};

const mat = (color: number, rough = 0.85, emissive = 0x000000) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, emissive, flatShading: true });

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y + h / 2, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
function cyl(rt: number, rb: number, h: number, m: THREE.Material, seg = 24, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  o.position.set(x, y + h / 2, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
function dome(r: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}

// ---------- Buildings ----------
// Rows of lit windows on both long faces of a block, as one instanced mesh per facade.
const WIN = new THREE.MeshStandardMaterial({ color: 0x2a1f12, emissive: 0xffb45e, emissiveIntensity: 0.7, roughness: 0.5 });
WIN.userData.noGlow = true;
function windows(w: number, d: number, y0: number, floors: number, cx = 0, cz = 0, step = 0.95) {
  const cols = Math.max(1, Math.floor((w - 1) / step));
  const geo = new THREE.BoxGeometry(0.34, 0.46, 0.05);
  const mesh = new THREE.InstancedMesh(geo, WIN, cols * floors * 2);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (const side of [-1, 1]) for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    // Leave a few windows dark so the facade reads as lived-in, not a pattern.
    const lit = ((c * 7 + f * 3 + (side > 0 ? 5 : 0)) % 5) !== 0;
    m4.makeTranslation(cx - w / 2 + 0.5 + (c + 0.5) * ((w - 1) / cols), y0 + 0.55 + f * 0.95, cz + side * (d / 2 + 0.03));
    if (!lit) m4.scale(new THREE.Vector3(0.001, 0.001, 0.001));
    mesh.setMatrixAt(k++, m4);
  }
  return mesh;
}
// A two-tone Lutyens block: red sandstone base course, buff upper storeys, thin cornice.
function lutyens(w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.add(box(w, h * 0.32, d, mat(C.red), x, y, z));
  g.add(box(w, h * 0.68, d, mat(C.sand), x, y + h * 0.32, z));
  g.add(box(w + 0.3, 0.18, d + 0.3, mat(0xf2dcc0), x, y + h - 0.05, z));
  return g;
}
function colonnade(n: number, spacing: number, h: number, x0: number, y: number, z: number, alongX = true) {
  const g = new THREE.Group(); const col = mat(0xf2dcc0);
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * spacing;
    g.add(cyl(0.2, 0.22, h, col, 10, alongX ? x0 + o : x0, y, alongX ? z : z + o));
  }
  g.add(box(alongX ? n * spacing : 0.9, 0.35, alongX ? 0.9 : n * spacing, col, x0, y + h, z));
  return g;
}
function chhatri(x: number, y: number, z: number, r = 0.7) {
  const g = new THREE.Group(); const s = mat(C.sand), dm = mat(C.dome, 0.6);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cyl(0.07, 0.07, 0.9, s, 6, x + a * r * 0.6, y, z + b * r * 0.6));
  g.add(box(r * 1.7, 0.12, r * 1.7, s, x, y + 0.9, z));
  g.add(dome(r * 0.75, dm, x, y + 1.02, z));
  return g;
}

// ---------- Buildings ----------
function rashtrapatiBhavan() {
  const g = new THREE.Group();
  g.add(box(38, 1.2, 19, mat(C.red)));                                   // plinth
  g.add(lutyens(32, 3.6, 7, 0, 1.2, 1.5));                              // east range
  g.add(lutyens(7, 3.6, 18, -13.5, 1.2, 0), lutyens(7, 3.6, 18, 13.5, 1.2, 0)); // north and south wings
  g.add(lutyens(13, 4.4, 11, 0, 1.2, -1));                              // central block
  g.add(colonnade(12, 1.05, 3.4, 0, 1.2, 5.8));                          // the great east colonnade
  g.add(box(14, 0.5, 2.4, mat(0xf2dcc0), 0, 4.9, 5.4));
  g.add(cyl(3.3, 3.5, 1.4, mat(C.sand), 40, 0, 5.6, -1));               // drum
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; g.add(cyl(0.12, 0.12, 1.3, mat(0xf2dcc0), 6, Math.cos(a) * 3.55, 5.6, -1 + Math.sin(a) * 3.55)); }
  g.add(box(7.6, 0.2, 7.6, mat(0xf2dcc0), 0, 6.9, -1));
  g.add(dome(3.3, mat(C.dome, 0.55), 0, 7.1, -1));
  g.add(cyl(0.12, 0.12, 1.4, mat(C.gold, 0.4), 8, 0, 10.3, -1));
  for (const x of [-13.5, 13.5]) for (const z of [-7.5, 7.5]) g.add(chhatri(x, 4.8, z));
  for (const x of [-9, 9]) g.add(chhatri(x, 4.8, 3.5, 0.6));
  g.add(windows(32, 7, 2.3, 2, 0, 1.5), windows(13, 11, 2.3, 3, 0, -1));
  return g;
}
function secretariat(z: number) {
  const g = new THREE.Group();
  g.add(box(28, 0.8, 8, mat(C.red), 0, 0, z));
  g.add(lutyens(26, 3.4, 6, 0, 0.8, z));
  g.add(lutyens(4.5, 3.8, 7.5, -11, 0.8, z), lutyens(4.5, 3.8, 7.5, 11, 0.8, z)); // end pavilions
  g.add(lutyens(6, 5.2, 7.5, 0, 0.8, z));                                        // central tower
  g.add(colonnade(6, 0.9, 2.4, 0, 0.8, z + (z < 0 ? 3.9 : -3.9)));
  g.add(cyl(1.5, 1.6, 1.1, mat(C.sand), 24, 0, 6, z));
  g.add(dome(1.6, mat(C.dome, 0.55), 0, 7.1, z));
  g.add(cyl(0.08, 0.08, 0.9, mat(C.gold, 0.4), 6, 0, 8.6, z));
  for (const x of [-11, 11]) g.add(chhatri(x, 4.6, z, 0.55));
  g.add(windows(26, 6, 1.9, 2, 0, z));
  return g;
}
function newParliament() {
  const g = new THREE.Group();
  const tri = (r: number, h: number, m: THREE.Material, y = 0) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 3), m);
    o.position.y = y + h / 2; o.castShadow = o.receiveShadow = true; return o;
  };
  g.add(tri(12, 1, mat(C.red)));
  g.add(tri(11, 1.4, mat(C.red), 1));
  g.add(tri(10.8, 2.6, mat(C.sand), 2.4));
  g.add(tri(11.2, 0.2, mat(0xf2dcc0), 5));
  // Entrance porticos centred on each of the three faces, standing proud of the wall.
  // A three-sided cylinder has its corners at angles 0, 120 and 240 degrees, so the faces are at 60, 180 and 300.
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 3 + (i * 2 * Math.PI) / 3;
    const inR = 10.8 * Math.cos(Math.PI / 3);
    const p = new THREE.Group();
    p.add(box(5, 4.2, 1.6, mat(C.sand), 0, 1, 0.6));
    p.add(colonnade(5, 1, 3.4, 0, 1, 1.9));
    p.position.set(Math.sin(a) * inR, 0, Math.cos(a) * inR); p.rotation.y = a; g.add(p);
  }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(4.2, 32, 10, 0, Math.PI * 2, 0, Math.PI / 5), mat(C.dome, 0.5));
  cap.position.y = 2.2; cap.castShadow = true; g.add(cap);
  g.add(cyl(0.1, 0.1, 2.6, mat(C.gold, 0.4), 6, 0, 5.2, 0));
  g.rotation.y = Math.PI / 6;
  return g;
}
function samvidhanSadan() {
  const g = new THREE.Group();
  const col = mat(0xf2dcc0);
  g.add(cyl(9, 9.2, 0.9, mat(C.red), 48));
  g.add(cyl(8, 8, 2.8, mat(C.sand), 48, 0, 0.9, 0));
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; g.add(cyl(0.16, 0.16, 2.6, col, 6, Math.cos(a) * 8.6, 0.9, Math.sin(a) * 8.6)); }
  g.add(cyl(8.95, 8.95, 0.3, col, 48, 0, 3.5, 0));
  g.add(cyl(5.5, 5.5, 1.2, mat(C.sand), 40, 0, 3.8, 0));
  g.add(cyl(3, 3, 1.4, mat(C.sand), 32, 0, 5, 0));
  g.add(dome(2.2, mat(C.dome, 0.55), 0, 6.4, 0));
  return g;
}
function indiaGate() {
  const g = new THREE.Group();
  const s = mat(0xe9cfa6);
  g.add(box(8, 0.6, 4, mat(C.red)));
  g.add(box(2, 6.4, 2.8, s, -2.4, 0.6, 0), box(2, 6.4, 2.8, s, 2.4, 0.6, 0));
  g.add(box(6.8, 1.8, 3, s, 0, 7, 0));
  g.add(box(5.6, 0.8, 2.6, s, 0, 8.8, 0));
  g.add(cyl(0.9, 1.1, 0.7, s, 20, 0, 9.6, 0));
  // The arch opening reads through as a dark recess.
  g.add(box(2.8, 5, 2.9, mat(0x1b2128, 1), 0, 0.6, 0));
  return g;
}
function supremeCourt() {
  const g = new THREE.Group();
  g.add(box(9, 0.8, 9, mat(C.red)));
  g.add(lutyens(8, 3.6, 8, 0, 0.8, 0));
  g.add(colonnade(6, 1, 3, 0, 0.8, 4.5));
  g.add(cyl(2.4, 2.5, 1.4, mat(C.sand), 32, 0, 4.4, 0));
  g.add(dome(2.6, mat(C.dome, 0.55), 0, 5.8, 0));
  g.add(cyl(0.08, 0.08, 1, mat(C.gold, 0.4), 6, 0, 8.4, 0));
  // Two wings angle back from the central block like the beam of a balance, attached at its sides.
  for (const sgn of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sgn * 4, 0, 0);
    pivot.rotation.y = sgn * -0.42;
    const wing = lutyens(11, 3, 4, sgn * 5.5, 0.8, 0);
    wing.add(windows(11, 4, 1.7, 2, sgn * 5.5, 0));
    pivot.add(box(11.4, 0.8, 4.6, mat(C.red), sgn * 5.5, 0, 0), wing);
    g.add(pivot);
  }
  return g;
}
function kartavyaBhavan() {
  // One building of the Common Central Secretariat: four ranges around a green courtyard.
  const g = new THREE.Group();
  const w = 13, d = 10, t = 2.4, h = 3.8;
  g.add(box(w + 1, 0.5, d + 1, mat(C.red)));
  const court = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t, d - 2 * t), mat(C.lawn, 1));
  court.rotation.x = -Math.PI / 2; court.position.y = 0.52; g.add(court);
  for (const z of [-(d - t) / 2, (d - t) / 2]) { g.add(lutyens(w, h, t, 0, 0.5, z)); g.add(windows(w, t, 1.4, 3, 0, z)); }
  for (const x of [-(w - t) / 2, (w - t) / 2]) g.add(lutyens(t, h, d - 2 * t, x, 0.5, 0));
  g.add(colonnade(8, 1.3, 1.6, 0, 0.5, d / 2 + 0.35));
  return g;
}
function ghostBhavan() {
  // A planned Common Central Secretariat building: the same courtyard massing, drawn as a translucent outline.
  const g = new THREE.Group();
  const w = 13, d = 10, t = 2.4, h = 4.3;
  const fill = new THREE.MeshStandardMaterial({ color: C.sand, transparent: true, opacity: 0.14, depthWrite: false, roughness: 1 });
  const edge = new THREE.LineBasicMaterial({ color: 0xe9cfa6, transparent: true, opacity: 0.6 });
  const parts: [number, number, number, number][] = [[w, t, 0, -(d - t) / 2], [w, t, 0, (d - t) / 2], [t, d - 2 * t, -(w - t) / 2, 0], [t, d - 2 * t, (w - t) / 2, 0]];
  for (const [sx, sz, x, z] of parts) {
    const geo = new THREE.BoxGeometry(sx, h, sz);
    const m = new THREE.Mesh(geo, fill); m.position.set(x, h / 2, z); g.add(m);
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edge); l.position.copy(m.position); g.add(l);
  }
  const plate = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 1, 0.05, d + 1)), edge);
  plate.position.y = 0.05; g.add(plate);
  return g;
}
function sevaTeerth() {
  const g = new THREE.Group();
  const m = mat(C.modern, 0.5), glass = mat(0x2c5f63, 0.3, 0x0b2a2c);
  g.add(box(15, 0.6, 9, mat(C.red)));
  g.add(box(13, 1.2, 7, mat(C.sand), 0, 0.6, 0));
  g.add(box(13, 2.4, 7, glass, 0, 1.8, 0));
  g.add(box(13.4, 0.3, 7.4, m, 0, 4.2, 0));
  for (let i = -6; i <= 6; i += 1.5) g.add(box(0.18, 2.4, 7.1, m, i, 1.8, 0)); // vertical fins
  return g;
}
function marker() {
  // The PM's residence as a walled, wooded estate with a flag: recognisable as a compound, with no building layout shown.
  const g = new THREE.Group();
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(18, 0.3, 14), mat(C.lawn, 1));
  lawn.position.y = 0.15; lawn.receiveShadow = true; g.add(lawn);
  const wall = mat(C.sand);
  g.add(box(18.6, 1.1, 0.4, wall, 0, 0, -7.1), box(18.6, 1.1, 0.4, wall, 0, 0, 7.1));
  g.add(box(0.4, 1.1, 14.2, wall, -9.1, 0, 0), box(0.4, 1.1, 14.2, wall, 9.1, 0, 0));
  g.add(box(3, 1.6, 0.6, mat(C.red), 0, 0, 7.1)); // gate
  const leaf = mat(C.tree);
  const spots = [[-6, -4], [-3, -5], [1, -4.5], [5, -5], [6.5, -1], [-6.5, 0], [-5, 4], [4.5, 3.5], [7, 4.5], [-1.5, 3], [2, 0.5], [-3, -1]];
  for (const [x, z] of spots) {
    const t = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 7), leaf);
    t.position.set(x, 1.9, z); t.castShadow = true; g.add(t);
  }
  g.add(cyl(0.08, 0.08, 6, mat(0xd8d2c6, 0.4), 6, 0, 0.3, 0));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshStandardMaterial({ color: C.gold, side: THREE.DoubleSide, roughness: 0.6 }));
  flag.position.set(0.95, 5.6, 0); g.add(flag);
  g.userData.flag = flag;
  return g;
}

// ---------- Scene ----------
const PRIORITY = ['new-parliament', 'rashtrapati-bhavan', 'supreme-court', 'india-gate', 'seva-teerth', 'kartavya-bhavan-1', 'kartavya-bhavan-2', 'kartavya-bhavan-3', 'north-south-block', 'samvidhan-sadan', 'kartavya-bhavan-planned', 'pm-residence'];

export function mountVista(o: VistaOptions) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1116);
  scene.fog = new THREE.Fog(0x0d1116, 260, 470);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 800);
  const home = { pos: new THREE.Vector3(72, 236, 316), target: new THREE.Vector3(72, 0, 2) };
  camera.position.copy(home.pos);

  const controls = new OrbitControls(camera, o.canvas);
  controls.target.copy(home.target);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.minDistance = 25;
  controls.maxDistance = 360;
  controls.autoRotate = false;
  let idle = !reduce; // gentle sway until the visitor touches the scene
  controls.enablePan = false;
  // OrbitControls claims every touch gesture (touch-action: none), which traps the page on a phone:
  // a vertical swipe over the scene must still scroll the page. Sideways swipes turn, pinches zoom.
  o.canvas.style.touchAction = 'pan-y';

  // Dusk light: a low warm sun from the west, cool sky fill.
  scene.add(new THREE.HemisphereLight(0xb8cde0, 0x2a1d12, 1.5));
  scene.add(new THREE.AmbientLight(0x404a55, 0.6));
  const sun = new THREE.DirectionalLight(0xffc38a, 2.4);
  sun.position.set(-26, 60, 40); sun.target.position.set(44, 0, 0); scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -165, right: 165, top: 90, bottom: -90, far: 300 });
  scene.add(sun);

  // Ground, Kartavya Path, lawns and canals.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 300), mat(C.ground, 1));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  const roads: { name: string; x0: number; x1: number; z0: number; z1: number }[] = [];
  const roadMat = mat(C.road, 1);
  const flat = (w: number, d: number, m: THREE.Material, x: number, z: number, y = 0.02) => {
    if (m === roadMat) roads.push({ name: `road@${x},${z}`, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p);
  };
  // Site plan (schematic, not survey): Kartavya Path runs west to east from Raisina Hill to India Gate.
  // Every building sits inside a block bounded by roads, with a setback on all sides.
  // West to east: Vijay Chowk, Rafi Marg, Janpath, Man Singh Road, then India Gate. North of the axis between
  // Vijay Chowk and Rafi Marg stand the old Parliament and, directly east of it, the new one. Between Rafi Marg and
  // Janpath lie the Shastri and Krishi Bhawan sites (south of the axis, Nirman and Udyog Bhawan), where Kartavya
  // Bhavan 4, 5 and 9 are planned. Kartavya Bhavan 3, 2 and 1 stand north of the axis between Janpath and Man Singh
  // Road, with Dr Rajendra Prasad Road along their northern edge.
  const VIJAY = -20, RAFI = 42, JANPATH = 77, MANSINGH = 129, TILAK = 149;
  const lawnMat = mat(C.lawn, 1), waterMat = mat(C.water, 0.2);
  flat(204, 3, roadMat, 43, 0, 0.03);                                   // Kartavya Path and the Raisina approach
  flat(147, 9, lawnMat, 56.5, -7.5); flat(147, 9, lawnMat, 56.5, 7.5);  // lawns
  flat(144, 1.4, waterMat, 56, -12.5, 0.04); flat(144, 1.4, waterMat, 56, 12.5, 0.04); // canals
  flat(3, 100, roadMat, VIJAY, 0, 0.03);                                // Vijay Chowk axis
  flat(2.4, 100, roadMat, RAFI, 0, 0.03);                               // Rafi Marg
  flat(2.4, 100, roadMat, JANPATH, 0, 0.03);                            // Janpath
  flat(2.4, 100, roadMat, MANSINGH, 0, 0.03);                           // Man Singh Road
  flat(2.4, 36, roadMat, TILAK, 22, 0.03);                              // Tilak Marg
  flat(98, 2.4, roadMat, 91, -32, 0.03);                                // Dr Rajendra Prasad Road
  flat(256, 2.4, roadMat, 62, 42, 0.03);                                // southern avenue
  const place = (g: THREE.Object3D, id: string, x: number, z: number, ry = 0) => {
    g.position.set(x, 0, z); g.rotation.y += ry; g.userData.id = id;
    g.traverse((c) => { c.userData.id = id; });
    scene.add(g); return g;
  };
  const builds: Record<string, THREE.Object3D> = {
    'rashtrapati-bhavan': place(rashtrapatiBhavan(), 'rashtrapati-bhavan', -70, 0, Math.PI / 2),
    'north-south-block': (() => {
      const g = new THREE.Group(); g.add(secretariat(-11)); g.add(secretariat(11));
      return place(g, 'north-south-block', -40, 0);
    })(),
    'samvidhan-sadan': place(samvidhanSadan(), 'samvidhan-sadan', -2, -38),
    'new-parliament': place(newParliament(), 'new-parliament', 24, -40),
    'seva-teerth': place(sevaTeerth(), 'seva-teerth', -40, 30),
    // Three separate buildings in a row, numbered 3, 2, 1 from Janpath eastward, each facing the Path.
    'kartavya-bhavan-3': place(kartavyaBhavan(), 'kartavya-bhavan-3', 87, -22),
    'kartavya-bhavan-2': place(kartavyaBhavan(), 'kartavya-bhavan-2', 103, -22),
    'kartavya-bhavan-1': place(kartavyaBhavan(), 'kartavya-bhavan-1', 119, -22),
    // Planned: three outlines on the old Bhawan sites either side of the Path (the exact plots are not published).
    'kartavya-bhavan-planned': (() => {
      const g = new THREE.Group();
      for (const [x, z] of [[52, -22], [67, -22], [59.5, 22]]) { const b = ghostBhavan(); b.position.set(x, 0, z); g.add(b); }
      return place(g, 'kartavya-bhavan-planned', 0, 0);
    })(),
    'india-gate': place(indiaGate(), 'india-gate', 139, 0, Math.PI / 2),
    'supreme-court': place(supremeCourt(), 'supreme-court', 170, 22),
    'pm-residence': place(marker(), 'pm-residence', -92, 50),
  };

  // ---------- Detail: lamps, fountains, lit windows, avenues, the Jaipur Column and the canopy ----------
  {
    const m4 = new THREE.Matrix4();
    // Street lamps along Kartavya Path, glowing at dusk.
    const lampXs: number[] = []; for (let x = -16; x <= 126; x += 6) lampXs.push(x);
    const lampZ = [-3, 3, -10.5, 10.5];
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 6), mat(0x3a3f44, 0.6), lampXs.length * lampZ.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd59a }), lampXs.length * lampZ.length);
    let li = 0;
    for (const x of lampXs) for (const z of lampZ) { m4.makeTranslation(x, 1.2, z); poles.setMatrixAt(li, m4); m4.makeTranslation(x, 2.5, z); bulbs.setMatrixAt(li, m4); li++; }
    scene.add(poles, bulbs);
    // Fountains in the canals.
    for (const x of [-12, 2, 16, 30, 48, 62, 72, 84, 96, 110, 124]) for (const z of [-12.5, 12.5]) {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.3, 16), mat(0xd9c2a0));
      basin.position.set(x, 0.15, z); scene.add(basin);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 10), new THREE.MeshStandardMaterial({ color: 0xcfe8ea, emissive: 0x3f7f86, transparent: true, opacity: 0.85 }));
      jet.position.set(x, 1.1, z); scene.add(jet);
    }
    // Jaipur Column in the forecourt of Rashtrapati Bhavan.
    const jc = new THREE.Group();
    jc.add(box(2.2, 0.8, 2.2, mat(C.red)), cyl(0.32, 0.42, 9, mat(C.sand), 12, 0, 0.8, 0), cyl(0.7, 0.3, 0.6, mat(C.gold, 0.4), 12, 0, 9.8, 0));
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshStandardMaterial({ color: C.gold, emissive: 0x6b3d00 }));
    star.position.y = 11; jc.add(star); jc.position.set(-57, 0, 0); scene.add(jc);
    // The canopy east of India Gate.
    const cp = new THREE.Group(); const cs = mat(0xe9cfa6);
    cp.add(box(4, 0.4, 4, mat(C.red)));
    for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) cp.add(cyl(0.22, 0.22, 3, cs, 8, x, 0.4, z));
    cp.add(box(3.8, 0.5, 3.8, cs, 0, 3.4, 0)); cp.add(dome(1.6, cs, 0, 3.9, 0));
    cp.position.set(146, 0, 0); scene.add(cp);
    // Trees are only planted where they clear every building, road and canal.
    const fps = Object.values(builds).flatMap((g) => (g === builds['north-south-block'] || g === builds['kartavya-bhavan-planned'] ? g.children : [g]))
      .map((o) => new THREE.Box3().setFromObject(o));
    const blocked = (x: number, z: number, r: number) =>
      fps.some((b) => x + r > b.min.x - 0.6 && x - r < b.max.x + 0.6 && z + r > b.min.z - 0.6 && z - r < b.max.z + 0.6) ||
      roads.some((q) => x + r > q.x0 - 0.4 && x - r < q.x1 + 0.4 && z + r > q.z0 - 0.4 && z - r < q.z1 + 0.4) ||
      (x > -17 && x < 129 && Math.abs(Math.abs(z) - 12.5) < r + 0.8) ||
      [[-57, 0], [146, 0]].some(([a, b]) => Math.hypot(x - a, z - b) < r + 2.5);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.2, 0), mat(0x2b5b3c), 900);
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.2, 1.2, 5), mat(0x4a3826), 900);
    const cones = new THREE.InstancedMesh(new THREE.ConeGeometry(0.9, 2.6, 6), mat(C.tree), 200);
    let ti = 0, ci = 0;
    const plant = (x: number, z: number, s = 1) => {
      if (ti >= 900 || blocked(x, z, 1.2 * s)) return;
      m4.makeScale(s, s, s).setPosition(x, 1.9 * s, z); crowns.setMatrixAt(ti, m4);
      m4.makeTranslation(x, 0.6, z); trunks.setMatrixAt(ti, m4); ti++;
    };
    const cone = (x: number, z: number) => {
      if (ci >= 200 || blocked(x, z, 0.9)) return;
      m4.makeTranslation(x, 1.3, z); cones.setMatrixAt(ci++, m4);
    };
    for (let x = -16; x <= 128; x += 3) for (const z of [-16.8, 16.8]) cone(x, z);               // lawn edges
    for (const rx of [VIJAY, RAFI, JANPATH, MANSINGH]) for (let z = -48; z <= 48; z += 4) for (const d of [-3, 3]) plant(rx + d, z, 0.95);
    for (let x = 44; x <= 140; x += 5) for (const d of [-3, 3]) plant(x, -32 + d, 1);
    for (let x = -64; x <= 188; x += 5) for (const d of [-3, 3]) plant(x, 42 + d, 1);
    for (let z = 6; z <= 38; z += 4) for (const d of [-3, 3]) plant(TILAK + d, z, 1);
    // Lutyens' Delhi is a city of trees: fill the open blocks with a loose, seeded grove.
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [x0, x1, z0, z1] of [[-16, 40, 18, 38], [44, 128, 18, 38], [131, 147, 8, 38], [131, 188, -38, -8], [151, 188, 30, 40], [44, 76, -48, -34]])
      for (let x = x0 + 2; x <= x1 - 2; x += 5) for (let z = z0 + 2; z <= z1 - 2; z += 5) plant(x + (rnd() - 0.5) * 2.4, z + (rnd() - 0.5) * 2.4, 0.85 + rnd() * 0.3);
    for (let x = -97; x <= -84; x += 3) for (let z = -15; z <= 15; z += 3) plant(x, z, 0.8);      // Amrit Udyan
    crowns.count = trunks.count = ti; cones.count = ci;
    crowns.castShadow = cones.castShadow = true;
    scene.add(crowns, trunks, cones);
    const trees = cones;
    // Development check: footprints that collide with each other or sit on a road.
    if (import.meta.env.DEV) (window as any).__vistaAudit = () => {
      const fp: { name: string; x0: number; x1: number; z0: number; z1: number }[] = [];
      for (const [id, g] of Object.entries(builds)) {
        // Measure each separate child group so twin buildings are checked one by one.
        const parts = id === 'north-south-block' || id === 'kartavya-bhavan-planned' ? g.children : [g];
        parts.forEach((part, k) => {
          const b = new THREE.Box3().setFromObject(part);
          fp.push({ name: parts.length > 1 ? `${id}#${k}` : id, x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z });
        });
      }
      for (const [name, o] of [['jaipur-column', jc], ['canopy', cp]] as const) { const b = new THREE.Box3().setFromObject(o); fp.push({ name, x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z }); }
      const hit = (a: any, b: any, pad = 0) => a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.z0 - pad < b.z1 && a.z1 + pad > b.z0;
      const out: string[] = [];
      for (let i = 0; i < fp.length; i++) for (let j = i + 1; j < fp.length; j++) if (hit(fp[i], fp[j], 1)) out.push(`${fp[i].name} x ${fp[j].name}`);
      // India Gate, its canopy and the Jaipur Column stand on the ceremonial axis itself.
      const onAxis = (n: string, r: { name: string }) => ['india-gate', 'canopy', 'jaipur-column'].includes(n) && r.name === 'road@43,0';
      for (const f of fp) for (const r of roads) if (hit(f, r, 0.5) && !onAxis(f.name, r)) out.push(`${f.name} on ${r.name}`);
      const tm = new THREE.Matrix4(), tp = new THREE.Vector3();
      for (const inst of [trees, crowns]) for (let k = 0; k < inst.count; k++) {
        inst.getMatrixAt(k, tm); tp.setFromMatrixPosition(tm);
        const t = { x0: tp.x - 1, x1: tp.x + 1, z0: tp.z - 1, z1: tp.z + 1 };
        for (const f of fp) if (hit(t, f)) out.push(`tree@${tp.x.toFixed(0)},${tp.z.toFixed(0)} in ${f.name}`);
        for (const r of roads) if (hit(t, r)) out.push(`tree@${tp.x.toFixed(0)},${tp.z.toFixed(0)} on ${r.name}`);
      }
      return { footprints: fp.map((f) => `${f.name}: x ${f.x0.toFixed(1)}..${f.x1.toFixed(1)} z ${f.z0.toFixed(1)}..${f.z1.toFixed(1)}`), problems: out };
    };
  }

  // HTML labels that follow their buildings.
  const labelEls = new Map<string, HTMLButtonElement>();
  for (const l of o.landmarks) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'vista-label'; b.dataset.id = l.id;
    const n = l.id === 'kartavya-bhavan-planned' ? '4 · 5 · 9' : /^kartavya-bhavan-(\d)$/.exec(l.id)?.[1];
    if (l.id === 'kartavya-bhavan-planned') b.classList.add('planned');
    b.innerHTML = `<span class="k">${l.kicker}</span><span class="t">${l.title}</span>${n ? `<span class="n" aria-hidden="true">${n}</span>` : ''}`;
    b.setAttribute('aria-label', l.title);
    if (n) b.dataset.num = n;
    b.addEventListener('click', () => select(l.id));
    o.labels.appendChild(b); labelEls.set(l.id, b);
  }
  // The three Kartavya Bhavans stand close together: each gets its number right above it, under one shared name.
  const kbCaption = document.createElement('div');
  kbCaption.className = 'vista-group'; kbCaption.textContent = 'Kartavya Bhavan'; kbCaption.setAttribute('aria-hidden', 'true');
  o.labels.appendChild(kbCaption);
  const anchor = (id: string) => {
    const g = builds[id]; const bb = new THREE.Box3();
    // The planned outlines take their label over the pair north of the Path.
    if (id === 'kartavya-bhavan-planned') for (const c of g.children) { if (c.position.z < 0) bb.expandByObject(c); }
    else bb.setFromObject(g);
    return new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y + 2, (bb.min.z + bb.max.z) / 2);
  };
  const anchors = new Map(Object.keys(builds).map((id) => [id, anchor(id)]));

  // Picking.
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let hover: string | null = null, selected: string | null = null;
  const pick = (e: PointerEvent) => {
    const r = o.canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(Object.values(builds), true)[0];
    return (hit?.object.userData.id as string) ?? null;
  };
  const glow = (id: string | null, on: boolean) => {
    if (!id) return;
    builds[id].traverse((c) => {
      const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && 'emissive' in m && !m.userData.noGlow) { m.userData.base ??= m.emissive.getHex(); m.emissive.setHex(on ? 0x5a3416 : m.userData.base); }
    });
  };
  // A tap is a short press that barely moves; anything else is the visitor turning the scene.
  // Hover only means something with a mouse: on touch it would leave a building lit after the finger lifts.
  let down: { id: number; x: number; y: number; t: number } | null = null, multi = false;
  const touching = new Set<number>();
  o.canvas.addEventListener('pointerdown', (e) => {
    idle = false; touching.add(e.pointerId);
    if (touching.size > 1) multi = true;
    if (e.isPrimary) { down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; multi = touching.size > 1; }
  });
  const lift = (e: PointerEvent) => { touching.delete(e.pointerId); };
  o.canvas.addEventListener('pointercancel', (e) => { lift(e); down = null; });
  o.canvas.addEventListener('wheel', () => { idle = false; }, { passive: true });
  o.canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const id = pick(e);
    if (id !== hover) { if (hover !== selected) glow(hover, false); hover = id; if (id) glow(id, true); o.canvas.style.cursor = id ? 'pointer' : 'grab'; }
  });
  o.canvas.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse' || !hover) return;
    if (hover !== selected) glow(hover, false);
    hover = null;
  });
  o.canvas.addEventListener('pointerup', (e) => {
    lift(e);
    const d = down; down = null;
    if (!d || d.id !== e.pointerId || multi) return;
    const slop = e.pointerType === 'mouse' ? 5 : 12;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > slop || performance.now() - d.t > 500) return;
    const id = pick(e);
    // Tapping empty ground only steps back out when a building is open; it never jumps the camera otherwise.
    if (id) { if (id !== selected) select(id); }
    else if (selected) select(null);
  });

  // Camera flights.
  let fly: { from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; t0: number; dur: number } | null = null;
  function flyTo(pos: THREE.Vector3, target: THREE.Vector3) {
    if (reduce) { camera.position.copy(pos); controls.target.copy(target); return; }
    fly = { from: camera.position.clone(), to: pos, tFrom: controls.target.clone(), tTo: target, t0: performance.now(), dur: 1400 };
  }
  function select(id: string | null) {
    if (selected) glow(selected, false);
    selected = id;
    for (const [k, el] of labelEls) el.classList.toggle('on', k === id);
    if (id) {
      glow(id, true);
      const a = anchors.get(id)!;
      const target = new THREE.Vector3(a.x, 2, a.z);
      const dir = new THREE.Vector3(0.45, 0.62, 1).normalize();
      const near = o.canvas.clientWidth < 700 ? 1.45 : 1;
      flyTo(target.clone().add(dir.multiplyScalar((id === 'pm-residence' ? 36 : 48) * near)), target);
      idle = false;
    } else {
      flyTo(home.pos.clone(), home.target.clone());
    }
    o.onSelect(id);
  }

  // Resize, visibility and the render loop.
  const size = () => {
    const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const portrait = w < h * 0.9;
    camera.fov = portrait ? 50 : 38;
    camera.updateProjectionMatrix();
    // Phones and tablets: pull back just far enough that every building is on screen, whatever the shape of the screen.
    // Phones look along the diagonal so the long axis fills a tall frame.
    if (w < 1150) frame(new THREE.Vector3(50, 0, 4), portrait ? 1.0 : 0.72);
    else { home.pos.set(72, 236, 316); home.target.set(72, 0, 2); }
    controls.maxDistance = Math.max(360, home.pos.distanceTo(home.target) * 1.15);
    // Fog scales with the framing, so a camera pulled back to fit a small screen still sees the city.
    const span = home.pos.distanceTo(home.target);
    (scene.fog as THREE.Fog).near = Math.max(260, span * 0.95); (scene.fog as THREE.Fog).far = Math.max(470, span * 1.75);
    camera.far = Math.max(800, span * 2.5);
    if (!selected && !fly) { camera.position.copy(home.pos); controls.target.copy(home.target); }
    wide = w >= 1150;
    if (!wide) camera.clearViewOffset();
    offset(true);
    camera.updateProjectionMatrix();
  };
  // Every building's footprint, used to frame the whole Vista on small screens.
  const corners: THREE.Vector3[] = [];
  for (const g of Object.values(builds)) {
    const b = new THREE.Box3().setFromObject(g);
    for (const x of [b.min.x, b.max.x]) for (const y of [0, b.max.y]) for (const z of [b.min.z, b.max.z]) corners.push(new THREE.Vector3(x, y, z));
  }
  const probe = new THREE.PerspectiveCamera();
  const q = new THREE.Vector3();
  // Try a few headings from the south-east (Rashtrapati Bhavan stays in view up the axis) and keep the one
  // that lets the camera sit closest, so the buildings are as large as the screen allows.
  function frame(target: THREE.Vector3, rise: number) {
    let best = Infinity; const pick = new THREE.Vector3();
    for (let deg = 10; deg <= 80; deg += 5) {
      const a = (deg * Math.PI) / 180, dir = new THREE.Vector3(Math.sin(a), rise, Math.cos(a)).normalize();
      const d = reach(dir, target);
      if (d < best) { best = d; pick.copy(dir); }
    }
    home.target.copy(target); home.pos.copy(target).addScaledVector(pick, best);
  }
  function reach(dir: THREE.Vector3, target: THREE.Vector3) {
    probe.copy(camera); probe.clearViewOffset();
    const fits = (d: number) => {
      probe.position.copy(target).addScaledVector(dir, d); probe.lookAt(target); probe.updateMatrixWorld();
      return corners.every((c) => { q.copy(c).project(probe); return Math.abs(q.x) < 0.92 && q.y < 0.86 && q.y > -0.8; });
    };
    let lo = 60, hi = 900;
    for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
    return hi;
  }
  // On wide screens the scene sits right of the headline; with a building open it slides left of the card.
  let wide = false, offX = -0.18;
  function offset(snap = false) {
    if (!wide) return;
    const goal = selected ? 0.12 : -0.18;
    offX = snap ? goal : offX + (goal - offX) * 0.08;
    const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
    camera.setViewOffset(w, h, w * offX, -h * 0.1, w, h);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(o.canvas);
  size();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(o.canvas);

  const v = new THREE.Vector3();
  const ease = (x: number) => 1 - Math.pow(1 - x, 3);
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    if (!visible) return;
    if (fly) {
      const k = Math.min(1, (now - fly.t0) / fly.dur), e = ease(k);
      camera.position.lerpVectors(fly.from, fly.to, e);
      // Arc the camera upward mid-flight so it sweeps over the buildings.
      camera.position.y += Math.sin(e * Math.PI) * 14;
      controls.target.lerpVectors(fly.tFrom, fly.tTo, e);
      if (k >= 1) fly = null;
    }
    if (idle && !fly) {
      const a = 0.16 * Math.sin(now / 5200);
      const off = home.pos.clone().sub(home.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
      camera.position.copy(home.target).add(off);
    }
    const flag = builds['pm-residence'].userData.flag as THREE.Mesh | undefined;
    if (flag && !reduce) flag.rotation.y = 0.25 * Math.sin(now / 700);
    controls.update();
    offset();
    renderer.render(scene, camera);
    const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
    // Place labels in order of importance. A label that would collide with one already placed
    // is hidden rather than stacked; it reappears when its building is hovered or selected.
    const placed: { l: number; t: number; r: number; b: number }[] = [];
    // Keep labels clear of the headline copy that floats over the scene on wide screens.
    const copy = o.canvas.closest('.hero')?.querySelector<HTMLElement>('.hero-copy');
    if (copy && getComputedStyle(copy).position === 'absolute' && Number(getComputedStyle(copy).opacity) > 0.5) {
      const c = o.canvas.getBoundingClientRect();
      for (const el of copy.children) {
        const r = el.getBoundingClientRect();
        placed.push({ l: r.left - c.left, t: r.top - c.top, r: r.right - c.left, b: r.bottom - c.top });
      }
    }
    // Nor under the controls that float over it (the Full view button, the card on tablets).
    const c0 = o.canvas.getBoundingClientRect();
    for (const el of o.canvas.closest('.scene')?.querySelectorAll<HTMLElement>('[data-vista-avoid]') ?? []) {
      if (el.hidden || getComputedStyle(el).position !== 'absolute') continue;
      const r = el.getBoundingClientRect();
      placed.push({ l: r.left - c0.left, t: r.top - c0.top, r: r.right - c0.left, b: r.bottom - c0.top });
    }
    const rank = (id: string) => (id === selected || id === hover ? -1 : PRIORITY.indexOf(id));
    const ordered = [...labelEls].sort((a, b) => rank(a[0]) - rank(b[0]));
    const phone = w < 640;
    const hits = (r: { l: number; t: number; r: number; b: number }) => placed.some((p) => r.l < p.r && r.r > p.l && r.t < p.b && r.b > p.t);
    const badges: { l: number; r: number; t: number }[] = [];
    let kbOpen = false;
    for (const [id, el] of ordered) {
      v.copy(anchors.get(id)!).project(camera);
      const off = v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02;
      const ax = ((v.x + 1) / 2) * w, ay = ((1 - v.y) / 2) * h;
      const force = id === hover || id === selected;
      const badge = !!el.dataset.num && !force;
      if (el.dataset.num && force) kbOpen = true;
      el.classList.toggle('num', badge);
      const lw = el.offsetWidth, lh = el.offsetHeight;
      // Only ever lift a label straight up (its stem stretches), so it always stands over its own building.
      const tries: [number, number][] = [[0, 0], [0, -lh - 6], [0, -2 * (lh + 6)]];
      let x = ax, y = ay, clash = !force;
      if (!force) for (const [dx, dy] of tries) {
        const r = { l: ax + dx - lw / 2 - 4, t: ay + dy - lh - 4, r: ax + dx + lw / 2 + 4, b: ay + dy + 4 };
        if (!hits(r) && r.l >= 0 && r.r <= w && r.t >= 0) { x = ax + dx; y = ay + dy; clash = false; break; }
      }
      const show = !off && (!clash || force);
      if (show) placed.push({ l: x - lw / 2 - 4, t: y - lh - 4, r: x + lw / 2 + 4, b: y + 4 });
      if (show && badge) badges.push({ l: x - lw / 2, r: x + lw / 2, t: y - lh });
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      el.style.setProperty('--stem', `${Math.round(5 + ay - y)}px`);
      el.style.visibility = show ? 'visible' : 'hidden';
      el.classList.toggle('hot', id === hover);
    }
    // One shared name over the row of numbered Kartavya Bhavans.
    let cap = false;
    if (badges.length > 1 && !kbOpen && !phone) {
      const cx = (Math.min(...badges.map((b) => b.l)) + Math.max(...badges.map((b) => b.r))) / 2;
      const cy = Math.min(...badges.map((b) => b.t)) - 4;
      const cw = kbCaption.offsetWidth, ch = kbCaption.offsetHeight;
      const r = { l: cx - cw / 2 - 4, t: cy - ch - 4, r: cx + cw / 2 + 4, b: cy };
      if (!hits(r)) { cap = true; placed.push(r); kbCaption.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -100%)`; }
    }
    kbCaption.style.visibility = cap ? 'visible' : 'hidden';
  };
  requestAnimationFrame(tick);

  return { select, reset: () => select(null) };
}
