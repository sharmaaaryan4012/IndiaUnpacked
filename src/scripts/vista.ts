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
function rashtrapatiBhavan() {
  const g = new THREE.Group();
  const sand = mat(C.sand), red = mat(C.red), dm = mat(C.dome, 0.6);
  g.add(box(34, 1.2, 16, red));                 // red sandstone plinth
  g.add(box(30, 3, 9, sand, 0, 1.2, 0));        // main block
  g.add(box(6, 3, 15, sand, -12, 1.2, 0));      // wings
  g.add(box(6, 3, 15, sand, 12, 1.2, 0));
  g.add(box(12, 3.4, 3, sand, 0, 1.2, 5.2));    // forecourt colonnade
  for (let i = -5; i <= 5; i++) g.add(cyl(0.22, 0.22, 3.2, mat(0xf2dcc0), 8, i * 1.1, 1.2, 6.9));
  g.add(cyl(3.2, 3.4, 2.4, sand, 32, 0, 4.2, 0)); // drum
  g.add(dome(3.3, dm, 0, 6.6, 0));
  g.add(cyl(0.15, 0.15, 1.6, mat(C.gold, 0.4), 8, 0, 9.8, 0));
  for (const x of [-12, 12]) for (const z of [-5.5, 5.5]) { g.add(cyl(0.7, 0.7, 1, sand, 12, x, 4.2, z)); g.add(dome(0.75, dm, x, 5.2, z)); }
  return g;
}
function secretariat(z: number) {
  const g = new THREE.Group();
  const sand = mat(C.sand), red = mat(C.red), dm = mat(C.dome, 0.6);
  g.add(box(24, 0.8, 7, red, 0, 0, z));
  g.add(box(22, 3, 5, sand, 0, 0.8, z));
  g.add(box(4, 4.6, 6, sand, 0, 0.8, z));
  g.add(cyl(1.4, 1.5, 1.2, sand, 20, 0, 5.4, z));
  g.add(dome(1.5, dm, 0, 6.6, z));
  return g;
}
function newParliament() {
  const g = new THREE.Group();
  const sand = mat(C.sand), red = mat(C.red);
  const tri = (r: number, h: number, m: THREE.Material, y = 0) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 3), m);
    o.position.y = y + h / 2; o.castShadow = o.receiveShadow = true; return o;
  };
  g.add(tri(11.5, 1, red));
  g.add(tri(10.5, 3.6, sand, 1));
  g.add(tri(6.5, 1.2, mat(0xf2dcc0), 4.6));      // central lounge block
  g.add(cyl(0.12, 0.12, 2.2, mat(C.gold, 0.4), 6, 0, 5.8, 0)); // emblem mast
  g.rotation.y = Math.PI / 6;
  return g;
}
function samvidhanSadan() {
  const g = new THREE.Group();
  const sand = mat(C.sand), red = mat(C.red), col = mat(0xf2dcc0);
  g.add(cyl(9, 9.2, 0.9, red, 40));
  g.add(cyl(8, 8, 2.8, sand, 40, 0, 0.9, 0));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    g.add(cyl(0.18, 0.18, 2.6, col, 6, Math.cos(a) * 8.6, 0.9, Math.sin(a) * 8.6));
  }
  g.add(cyl(8.9, 8.9, 0.3, sand, 40, 0, 3.5, 0));
  g.add(cyl(3, 3, 1.6, sand, 24, 0, 3.7, 0));
  return g;
}
function indiaGate() {
  const g = new THREE.Group();
  const s = mat(0xe9cfa6);
  g.add(box(6, 0.6, 3, mat(C.red)));
  g.add(box(1.6, 6, 2.4, s, -2, 0.6, 0));
  g.add(box(1.6, 6, 2.4, s, 2, 0.6, 0));
  g.add(box(5.8, 1.6, 2.6, s, 0, 6.6, 0));
  g.add(cyl(0.9, 1.1, 0.8, s, 16, 0, 8.2, 0));
  return g;
}
function supremeCourt() {
  const g = new THREE.Group();
  const sand = mat(C.sand), red = mat(C.red), dm = mat(C.dome, 0.6);
  g.add(box(8, 0.8, 8, red));
  g.add(box(7, 3.2, 7, sand, 0, 0.8, 0));
  g.add(cyl(2.3, 2.4, 1.4, sand, 24, 0, 4, 0));
  g.add(dome(2.5, dm, 0, 5.4, 0));
  // The two wings splay out like the beam of a balance.
  for (const s of [-1, 1]) {
    const w = box(10, 2.6, 4, sand, 0, 0.8, 0);
    const pivot = new THREE.Group();
    w.position.x = s * 8;
    pivot.add(w); pivot.rotation.y = s * -0.32;
    g.add(pivot);
  }
  return g;
}
function kartavyaBhavan(wings: number) {
  // The new common secretariat blocks: long sandstone-clad offices around green courtyards.
  const g = new THREE.Group();
  const m = mat(0xd9c2a0, 0.7), red = mat(C.red), glass = mat(0x2c5f63, 0.3, 0x0b2a2c);
  for (let i = 0; i < wings; i++) {
    const x = (i - (wings - 1) / 2) * 13;
    g.add(box(12, 0.5, 9, red, x, 0, 0));
    g.add(box(11, 3.6, 2.2, m, x, 0.5, -3.2), box(11, 3.6, 2.2, m, x, 0.5, 3.2));
    g.add(box(2.2, 3.6, 4.2, m, x - 4.4, 0.5, 0), box(2.2, 3.6, 4.2, m, x + 4.4, 0.5, 0));
    g.add(box(11.2, 0.5, 2.3, glass, x, 3.4, -3.2), box(11.2, 0.5, 2.3, glass, x, 3.4, 3.2));
  }
  return g;
}
function sevaTeerth() {
  const g = new THREE.Group();
  const m = mat(C.modern, 0.5), glass = mat(0x2c5f63, 0.3, 0x0b2a2c);
  g.add(box(14, 0.6, 8, mat(C.red)));
  g.add(box(12, 3.4, 6, m, 0, 0.6, 0));
  g.add(box(12.2, 0.6, 6.2, glass, 0, 2.2, 0));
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
  scene.fog = new THREE.Fog(0x0d1116, 200, 360);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
  const home = { pos: new THREE.Vector3(-2, 140, 190), target: new THREE.Vector3(-2, 0, 12) };
  camera.position.copy(home.pos);

  const controls = new OrbitControls(camera, o.canvas);
  controls.target.copy(home.target);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.minDistance = 25;
  controls.maxDistance = 240;
  controls.autoRotate = false;
  let idle = !reduce; // gentle sway until the visitor touches the scene
  controls.enablePan = false;

  // Dusk light: a low warm sun from the west, cool sky fill.
  scene.add(new THREE.HemisphereLight(0xb8cde0, 0x2a1d12, 1.5));
  scene.add(new THREE.AmbientLight(0x404a55, 0.6));
  const sun = new THREE.DirectionalLight(0xffc38a, 2.4);
  sun.position.set(-70, 60, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 80, bottom: -80, far: 260 });
  scene.add(sun);

  // Ground, Kartavya Path, lawns and canals.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 300), mat(C.ground, 1));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  const flat = (w: number, d: number, m: THREE.Material, x: number, z: number, y = 0.02) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p);
  };
  flat(100, 3, mat(C.road, 1), 6, 0, 0.03);                 // Kartavya Path
  flat(80, 9, mat(C.lawn, 1), 6, -7.5); flat(80, 9, mat(C.lawn, 1), 6, 7.5);
  flat(70, 1.4, mat(C.water, 0.2), 8, -12.5, 0.04); flat(70, 1.4, mat(C.water, 0.2), 8, 12.5, 0.04);
  flat(3, 70, mat(C.road, 1), -36, 0, 0.03);
  flat(3, 40, mat(C.road, 1), 54, 18, 0.03); // Tilak Marg towards the Supreme Court
  flat(2.4, 90, mat(C.road, 1), -8, 0, 0.03); // Rafi Marg
  flat(2.4, 90, mat(C.road, 1), 16, 0, 0.03); // Janpath
  flat(170, 2.4, mat(C.road, 1), -4, -26, 0.03); flat(170, 2.4, mat(C.road, 1), -4, 38, 0.03);
  // Avenue trees along the lawns.
  const treeGeo = new THREE.ConeGeometry(0.9, 2.6, 6);
  const trees = new THREE.InstancedMesh(treeGeo, mat(C.tree), 120);
  const mtx = new THREE.Matrix4();
  let t = 0;
  for (let x = -30; x <= 42 && t < 120; x += 3) for (const z of [-17, 17]) { mtx.makeTranslation(x, 1.3, z); trees.setMatrixAt(t++, mtx); }
  trees.count = t; trees.castShadow = true;
  scene.add(trees);

  const place = (g: THREE.Object3D, id: string, x: number, z: number, ry = 0) => {
    g.position.set(x, 0, z); g.rotation.y += ry; g.userData.id = id;
    g.traverse((c) => { c.userData.id = id; });
    scene.add(g); return g;
  };
  const builds: Record<string, THREE.Object3D> = {
    'rashtrapati-bhavan': place(rashtrapatiBhavan(), 'rashtrapati-bhavan', -66, 0, Math.PI / 2),
    'north-south-block': (() => {
      const g = new THREE.Group(); g.add(secretariat(-11)); g.add(secretariat(11));
      return place(g, 'north-south-block', -46, 0);
    })(),
    'new-parliament': place(newParliament(), 'new-parliament', -24, -32),
    'samvidhan-sadan': place(samvidhanSadan(), 'samvidhan-sadan', -42, -38),
    'seva-teerth': place(sevaTeerth(), 'seva-teerth', -46, 30),
    'kartavya-bhavan-3': place(kartavyaBhavan(1), 'kartavya-bhavan-3', -18, 24),
    'kartavya-bhavan-1-2': place(kartavyaBhavan(2), 'kartavya-bhavan-1-2', 4, 24),
    'india-gate': place(indiaGate(), 'india-gate', 46, 0, Math.PI / 2),
    'supreme-court': place(supremeCourt(), 'supreme-court', 62, 30),
    'pm-residence': place(marker(), 'pm-residence', -86, 46),
  };

  // ---------- Detail: lamps, fountains, lit windows, avenues, the Jaipur Column and the canopy ----------
  {
    const m4 = new THREE.Matrix4();
    // Street lamps along Kartavya Path, glowing at dusk.
    const lampXs: number[] = []; for (let x = -30; x <= 42; x += 6) lampXs.push(x);
    const lampZ = [-3, 3, -10.5, 10.5];
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 6), mat(0x3a3f44, 0.6), lampXs.length * lampZ.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd59a }), lampXs.length * lampZ.length);
    let li = 0;
    for (const x of lampXs) for (const z of lampZ) { m4.makeTranslation(x, 1.2, z); poles.setMatrixAt(li, m4); m4.makeTranslation(x, 2.5, z); bulbs.setMatrixAt(li, m4); li++; }
    scene.add(poles, bulbs);
    // Fountains in the canals.
    for (let x = -22; x <= 38; x += 12) for (const z of [-12.5, 12.5]) {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.3, 16), mat(0xd9c2a0));
      basin.position.set(x, 0.15, z); scene.add(basin);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 10), new THREE.MeshStandardMaterial({ color: 0xcfe8ea, emissive: 0x3f7f86, transparent: true, opacity: 0.85 }));
      jet.position.set(x, 1.1, z); scene.add(jet);
    }
    // Jaipur Column in the forecourt of Rashtrapati Bhavan.
    const jc = new THREE.Group();
    jc.add(box(2.2, 0.8, 2.2, mat(C.red)), cyl(0.32, 0.42, 9, mat(C.sand), 12, 0, 0.8, 0), cyl(0.7, 0.3, 0.6, mat(C.gold, 0.4), 12, 0, 9.8, 0));
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshStandardMaterial({ color: C.gold, emissive: 0x6b3d00 }));
    star.position.y = 11; jc.add(star); jc.position.set(-55, 0, 0); scene.add(jc);
    // The canopy east of India Gate.
    const cp = new THREE.Group(); const cs = mat(0xe9cfa6);
    cp.add(box(4, 0.4, 4, mat(C.red)));
    for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) cp.add(cyl(0.22, 0.22, 3, cs, 8, x, 0.4, z));
    cp.add(box(3.8, 0.5, 3.8, cs, 0, 3.4, 0)); cp.add(dome(1.6, cs, 0, 3.9, 0));
    cp.position.set(53, 0, 0); scene.add(cp);
    // Lit windows: warm bands on the long faces of the office buildings.
    const lit = new THREE.MeshStandardMaterial({ color: 0x2a1f12, emissive: 0xffb04d, emissiveIntensity: 0.55, roughness: 0.6 });
    lit.userData.noGlow = true;
    for (const id of ['rashtrapati-bhavan', 'north-south-block', 'seva-teerth', 'kartavya-bhavan-3', 'kartavya-bhavan-1-2', 'supreme-court', 'new-parliament']) {
      const g = builds[id]; g.updateMatrixWorld(true);
      g.traverse((c) => {
        const mesh = c as THREE.Mesh;
        if (!mesh.isMesh || !(mesh.geometry instanceof THREE.BoxGeometry)) return;
        const { width: w, height: h, depth: d } = mesh.geometry.parameters;
        if (h < 2.4 || Math.max(w, d) < 5) return;
        const along = w >= d;
        for (const side of [-1, 1]) for (const fy of [0.35, 0.7]) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(along ? w * 0.82 : 0.06, 0.32, along ? 0.06 : d * 0.82), lit);
          band.position.set(along ? 0 : side * (w / 2 + 0.03), -h / 2 + h * fy, along ? side * (d / 2 + 0.03) : 0);
          band.userData.id = id;
          mesh.add(band);
        }
      });
    }
    // Avenues of rounder trees along the cross roads and around the estates.
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.2, 0), mat(0x2b5b3c), 400);
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.2, 1.2, 5), mat(0x4a3826), 400);
    let ti = 0;
    const plant = (x: number, z: number, s = 1) => {
      if (ti >= 400) return;
      m4.makeScale(s, s, s).setPosition(x, 1.9 * s, z); crowns.setMatrixAt(ti, m4);
      m4.makeTranslation(x, 0.6, z); trunks.setMatrixAt(ti, m4); ti++;
    };
    for (let z = -44; z <= 44; z += 4) for (const x of [-10.5, -5.5, 13.5, 18.5]) if (Math.abs(z) > 4) plant(x, z, 0.9 + ((x * 7 + z) % 3) * 0.08);
    for (let x = -88; x <= -76; x += 3) for (let z = -14; z <= 14; z += 3) plant(x, z, 0.8);   // Amrit Udyan
    for (let x = 30; x <= 80; x += 5) for (const z of [-28, 40]) plant(x, z, 1);
    for (let z = -20; z <= 20; z += 5) plant(66, z, 1.1);
    crowns.count = trunks.count = ti; crowns.castShadow = true;
    scene.add(crowns, trunks);
  }

  // HTML labels that follow their buildings.
  const labelEls = new Map<string, HTMLButtonElement>();
  for (const l of o.landmarks) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'vista-label'; b.dataset.id = l.id;
    b.innerHTML = `<span class="k">${l.kicker}</span>${l.title}`;
    b.addEventListener('click', () => select(l.id));
    o.labels.appendChild(b); labelEls.set(l.id, b);
  }
  const anchor = (id: string) => {
    const g = builds[id]; const bb = new THREE.Box3().setFromObject(g);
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
  let downAt = 0;
  o.canvas.addEventListener('pointerdown', () => { downAt = performance.now(); idle = false; });
  o.canvas.addEventListener('wheel', () => { idle = false; }, { passive: true });
  o.canvas.addEventListener('pointermove', (e) => {
    const id = pick(e);
    if (id !== hover) { if (hover !== selected) glow(hover, false); hover = id; if (id) glow(id, true); o.canvas.style.cursor = id ? 'pointer' : 'grab'; }
  });
  o.canvas.addEventListener('pointerup', (e) => { if (performance.now() - downAt < 250) select(pick(e)); });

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
      flyTo(target.clone().add(dir.multiplyScalar(id === 'pm-residence' ? 36 : 48)), target);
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
    // Phones: look along the diagonal so the whole axis fits a tall screen.
    if (portrait) { home.pos.set(100, 150, 112); home.target.set(-12, 0, 8); }
    else if (w < 1150) { home.pos.set(-2, 98, 132); home.target.set(-6, 0, 10); }
    else { home.pos.set(-2, 140, 190); home.target.set(-2, 0, 12); }
    if (!selected && !fly) { camera.position.copy(home.pos); controls.target.copy(home.target); }
    // On wide screens, shift the scene right so the headline has clear space on the left.
    if (w >= 1150) camera.setViewOffset(w, h, -w * 0.13, -h * 0.06, w, h);
    else if (portrait) camera.setViewOffset(w, h, -w * 0.06, h * 0.2, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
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
    renderer.render(scene, camera);
    const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
    // Place labels, nudging any that would overlap an earlier one upward so names never stack.
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    for (const [id, el] of labelEls) {
      v.copy(anchors.get(id)!).project(camera);
      const off = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
      const lw = el.offsetWidth, lh = el.offsetHeight;
      const x = ((v.x + 1) / 2) * w;
      let y = ((1 - v.y) / 2) * h;
      for (let k = 0; k < 2; k++) {
        const hit = placed.find((p) => Math.abs(p.x - x) < (p.w + lw) / 2 + 2 && Math.abs(p.y - y) < (p.h + lh) / 2 + 2);
        if (!hit) break;
        y = hit.y - (hit.h + lh) / 2 - 3;
      }
      if (!off) placed.push({ x, y, w: lw, h: lh });
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      el.style.visibility = off ? 'hidden' : 'visible';
    }
  };
  requestAnimationFrame(tick);

  return { select, reset: () => select(null) };
}
