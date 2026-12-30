// The 3D view: the printed parts as solids, the bought parts as a see-through preview.
import { installViewportTools, type OutlineEvents } from './viewport-tools.ts';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PartsLayout } from './model.ts';
import { canSection } from './model.ts';

// A mesh as the engine or a file hands it over (BuiltMesh in model.ts): corners, and three corners a triangle.
interface MeshData { positions: THREE.TypedArray; indices: THREE.TypedArray }
// A wheel with its insert, as it stands on the car (see setWheels).
interface CarWheel {
  // turn: steered, in degrees, about an upright pin at tx, ty.
  turn?: number; tx?: number; ty?: number;
  x: number; y: number; z: number;
  side: number;
  tyreW: number; tyreD: number; wheelD: number;
  pocketD: number; pocketDepth: number;
  mesh: MeshData | null;
  mirror: boolean;
  tilt?: number; py?: number; pz?: number;
}
// What the view tells the app: a feature picked or dragged, and a distance measured.
interface ViewportEvents {
  onPick?: (id: string, add: boolean) => void;
  onMove?: (id: string | null | undefined, dx: number, dy: number) => void;
  onMeasure?: (distance: number | null) => void;
  onOutline?: OutlineEvents;
}
type ViewportTools = ReturnType<typeof installViewportTools>;
type ShowOptions = { chassis?: boolean; pod?: boolean; parts?: boolean; track?: boolean; body?: boolean; solid?: boolean; wing?: boolean };
// What createViewport hands the app.
export interface Viewport {
  canvas: HTMLCanvasElement;
  setEditor: ViewportTools['set'];
  projectPoint: ViewportTools['project'];
  set(scene: { chassis?: MeshData | null; pod?: MeshData | null; parts?: PartsLayout | null; target?: number }): void;
  setBody(mesh: MeshData | null | undefined): void;
  show(options: ShowOptions): void;
  setWheels(list: CarWheel[] | null | undefined): void;
  showWheels(on: boolean): void;
  setInsert(mesh: MeshData | null | undefined): void;
  setWing(mesh: MeshData | null | undefined, at?: number[]): void;
  mode(m: string): void;
  frame(r: number, c: number[]): void;
  colours(): void;
  resize(): void;
  wheelsKey?: string | null; // set by the app: the wheels shown, so they are only made again when they change
  bodyKey?: string | null; // set by the app: the body shown, likewise
}

const css = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
// Colours may be written as color-mix(); let the browser resolve them.
function resolve(value: string): THREE.Color {
  const probe = document.createElement('span');
  probe.style.color = value;
  document.body.append(probe);
  const out = getComputedStyle(probe).color;
  probe.remove();
  const m = /rgba?\(([^)]+)\)/.exec(out);
  if (m) {
    const [r, g, b] = m[1].split(/[ ,/]+/).map(Number);
    return new THREE.Color(r / 255, g / 255, b / 255);
  }
  const c = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/.exec(out);
  return c ? new THREE.Color(+c[1], +c[2], +c[3]) : new THREE.Color('#888');
}

export function createViewport(host: HTMLElement, { onPick, onMove, onMeasure, onOutline }: ViewportEvents = {}): Viewport {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 4000);
  camera.up.set(0, 0, 1);
  camera.position.set(-70, -150, 110);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(40, 0, 6);
  controls.enableDamping = false;
  // Left turns the view; the middle button (the wheel pressed) or the right one moves it; the wheel zooms.
  // Shift, Ctrl or Cmd with the left button moves it too, for a trackpad.
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN };
  controls.screenSpacePanning = true;
  // The wheel pressed would otherwise start the browser's scrolling, and the right button its menu.
  renderer.domElement.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  controls.addEventListener('change', draw);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x555560, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(-80, -120, 220);
  scene.add(sun);
  const back = new THREE.DirectionalLight(0xffffff, 0.6);
  back.position.set(120, 140, 60);
  scene.add(back);

  const mats = {
    chassis: new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.05 }),
    pod: new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05 }),
    part: new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true, opacity: 0.34, depthWrite: false }),
    body: new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
    insert: new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.15 }),
    // On the car: the inserts in their wheels, and the aluminium wheels round them.
    carInsert: new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide }),
    rim: new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.75, side: THREE.DoubleSide }),
    // The rubber tyre round the wheel: dark and matte, a little sheen on the tread.
    tyre: new THREE.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.86, metalness: 0, side: THREE.DoubleSide }),
  };
  const groups = { chassis: new THREE.Group(), pod: new THREE.Group(), parts: new THREE.Group(), body: new THREE.Group(), track: new THREE.Group(), insert: new THREE.Group(), wheels: new THREE.Group(), wing: new THREE.Group() };
  for (const g of Object.values(groups)) scene.add(g);
  let grid: THREE.GridHelper | null = null;
  let shown = 'car', saved: { pos: THREE.Vector3; target: THREE.Vector3; vis: Record<string, boolean> } | null = null;
  groups.insert.visible = false;

  function colours() {
    mats.chassis.color = resolve(css('--c-plate', '#9aa3ad'));
    mats.pod.color = resolve(css('--accent', '#e5484d'));
    mats.insert.color = resolve(css('--c-plate', '#9aa3ad'));
    mats.carInsert.color = resolve(css('--accent', '#e5484d'));
    mats.rim.color = new THREE.Color('#b9bec6');
    mats.part.color = resolve(css('--c-part', '#6fb6ff'));
    mats.body.color = resolve(css('--ink', '#e8e6e1'));
    if (grid) { groups.track.remove(grid); grid.geometry.dispose(); }
    const line = resolve(css('--line', '#343b47'));
    grid = new THREE.GridHelper(300, 30, line, line);
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    grid.rotation.x = Math.PI / 2;
    grid.position.set(40, 0, 0);
    groups.track.add(grid);
    draw();
  }

  function clear(group: THREE.Group) {
    for (const child of [...group.children]) {
      if (child === grid) continue;
      group.remove(child);
      (child as THREE.Mesh).geometry?.dispose();
    }
  }
  function setMesh(group: THREE.Group, mesh: MeshData | null | undefined, material: THREE.Material) {
    clear(group);
    if (!mesh) return;
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
    geo.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
    geo = toCreasedNormals(geo, (32 * Math.PI) / 180);
    group.add(new THREE.Mesh(geo, material));
  }

  // A cylinder whose axis lies along the car's Y (wheels, axles, gear) or at an angle in the XY plane.
  function cyl(d: number, len: number, x: number, y: number, z: number, angle = 90) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, d / 2, len, 40), mats.part);
    mesh.rotation.z = ((angle - 90) * Math.PI) / 180; // three's cylinder runs along Y
    mesh.position.set(x, y, z);
    return mesh;
  }

  // A part along Y leaned by `deg` about the car's X axis through (py, pz): a front wheel with camber, its stub and bearing.
  function lean(mesh: THREE.Mesh, deg: number | undefined, py: number | undefined, pz: number | undefined) {
    if (!deg) return mesh;
    // A tilt always comes with its pivot (py, pz).
    const a = (deg * Math.PI) / 180, dy = mesh.position.y - py!, dz = mesh.position.z - pz!;
    mesh.position.y = py! + dy * Math.cos(a) - dz * Math.sin(a);
    mesh.position.z = pz! + dy * Math.sin(a) + dz * Math.cos(a);
    mesh.rotation.x = a;
    return mesh;
  }
  function setParts(p: PartsLayout | null | undefined) {
    clear(groups.parts);
    if (!p) return;
    const g = groups.parts;
    for (const w of p.wheels) {
      const m = lean(cyl(w.d, w.w, w.x, w.y, w.z), w.tilt, w.py, w.pz);
      if (!w.turn) { g.add(m); continue; }
      const h = new THREE.Group();
      h.position.set(w.tx!, w.ty!, 0); h.rotation.z = (w.turn * Math.PI) / 180;
      m.position.x -= w.tx!; m.position.y -= w.ty!;
      h.add(m); g.add(h);
    }
    for (const a of p.axles) {
      if (a.inner == null) g.add(lean(cyl(a.d, a.half * 2, a.x, 0, a.z), a.lean, a.py, a.z));
      else for (const s of [1, -1]) g.add(lean(cyl(a.d, a.half - a.inner, a.x, (s * (a.half + a.inner)) / 2, a.z), s * (a.camber || 0), s * (a.pivot || 0), a.z));
    }
    // The can with its round sides, along its shaft: the section extruded, then turned so the extrusion runs along x.
    const sec = canSection(p.motor), shape = new THREE.Shape(sec.map(([u, v]) => new THREE.Vector2(u, v)));
    const can = new THREE.ExtrudeGeometry(shape, { depth: p.motor.length, bevelEnabled: false, curveSegments: 1 });
    can.translate(0, 0, -p.motor.length / 2);
    can.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
    const m = new THREE.Mesh(can, mats.part);
    m.rotation.z = (p.motor.angle * Math.PI) / 180;
    m.position.set(p.motor.x, p.motor.y, p.motor.z);
    g.add(m);
    // The motor's solder tabs.
    for (const t of p.tabs ?? []) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(t.length, t.width, t.height), mats.part);
      b.rotation.z = (t.angle * Math.PI) / 180;
      b.position.set(t.x, t.y, t.z);
      g.add(b);
    }
    const sl = Math.hypot(p.shaft.x1 - p.shaft.x0, p.shaft.y1 - p.shaft.y0);
    g.add(cyl(p.shaft.d, sl, (p.shaft.x0 + p.shaft.x1) / 2, (p.shaft.y0 + p.shaft.y1) / 2, p.shaft.z, p.motor.angle));
    g.add(cyl(p.pinion.d, p.pinion.length, p.pinion.x, p.pinion.y, p.pinion.z, p.pinion.angle));
    if (p.back) g.add(cyl(p.back.d, Math.hypot(p.back.x1 - p.back.x0, p.back.y1 - p.back.y0), (p.back.x0 + p.back.x1) / 2, (p.back.y0 + p.back.y1) / 2, p.back.z, p.motor.angle));
    g.add(cyl(p.gear!.d, p.gear!.width, p.gear!.x, p.gear!.y, p.gear!.z)); // partsLayout always places the gear
    if (p.gearBoss) g.add(cyl(p.gearBoss.d, p.gearBoss.width, p.gearBoss.x, p.gearBoss.y, p.gearBoss.z));
    for (const b of p.bushes ?? []) g.add(lean(cyl(b.d, b.w, b.x, b.y, b.z), b.tilt, b.py, b.pz));
    // Drive shafts, couplers and belt runs along the car; pulleys and a front crown across it.
    for (const r of p.rods ?? []) g.add(cyl(r.d, Math.abs(r.x1 - r.x0), (r.x0 + r.x1) / 2, r.y, r.z, 0));
    for (const q of p.discs ?? []) g.add(lean(cyl(q.d, q.w, q.x, q.y, q.z), q.tilt, q.py, q.pz));
    if (p.guide) {
      // A guide pin (HO) goes straight down into the slot; a blade reaches back along it.
      const pin = p.guide.length <= 3;
      const blade = new THREE.Mesh(pin ? new THREE.BoxGeometry(p.guide.length, p.guide.length, 4) : new THREE.BoxGeometry(p.guide.length, 1.8, 7), mats.part);
      blade.position.set(pin ? p.guide.x : p.guide.x - 2, p.guide.y, (pin ? -1.5 : -3.5) + (p.guide.up ?? 0));
      if (p.guide.turn) { const a = (p.guide.turn * Math.PI) / 180, back = blade.position.x - p.guide.x; blade.rotation.z = a; blade.position.x = p.guide.x + back * Math.cos(a); blade.position.y = p.guide.y + back * Math.sin(a); }
      g.add(blade);
    }
    for (const s of p.shoes ?? []) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(s.length, s.width, 0.3), mats.part);
      shoe.position.set(s.x, s.y, s.z);
      g.add(shoe);
    }
  }

  // A slot car tyre in section, from the wheel (radius R) out to the tread (radius T), `half` its half width:
  // flat sidewalls within the tyre's width, rounded shoulders and a slightly crowned tread whose middle is the full diameter.
  function tyreProfile(R: number, T: number, half: number) {
    const wall = T - R, rr = Math.max(0.05, Math.min(wall * 0.45, half * 0.35)), crown = Math.min(0.12, wall * 0.04);
    const tread = (y: number) => T - crown * (y / half) ** 2, E = tread(half - rr); // the tread's radius, and at its edges
    const pts: [number, number][] = [];
    // Round the section: the inner sidewall up from the wheel, a shoulder, the tread across, a shoulder, the outer sidewall down.
    for (let i = 0; i <= 6; i++) pts.push([R + (E - rr - R) * (i / 6), -half]);
    for (let i = 1; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push([E - rr + rr * Math.sin(a), -(half - rr + rr * Math.cos(a))]); }
    for (let i = 1; i < 10; i++) { const y = -(half - rr) + (2 * (half - rr) * i) / 10; pts.push([tread(y), y]); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push([E - rr + rr * Math.cos(a), half - rr + rr * Math.sin(a)]); }
    for (let i = 0; i <= 6; i++) pts.push([R + (E - rr - R) * (1 - i / 6), half]);
    return pts.map(([r, y]) => new THREE.Vector2(r, y));
  }

  // The wheels with their inserts, as they stand on the car. Each: { x, y, z, side (+1 right, -1 left), tyreW,
  // wheelD, pocketD, pocketDepth, mesh (the insert, back at z = 0 and face up), mirror }.
  function setWheels(list: CarWheel[] | null | undefined) {
    clear(groups.wheels);
    for (const w of list ?? []) {
      // A front wheel with camber leans, with its insert, about the middle of its upright (py, pz).
      const holder = w.tilt || w.turn ? new THREE.Group() : groups.wheels, oy = w.turn ? w.ty! : w.tilt ? w.py! : 0, oz = !w.turn && w.tilt ? w.pz! : 0, ox = w.turn ? w.tx! : 0;
      if (w.turn) { holder.position.set(ox, oy, 0); holder.rotation.z = (w.turn * Math.PI) / 180; groups.wheels.add(holder); } else
      if (w.tilt) { holder.position.set(0, oy, oz); holder.rotation.x = (w.tilt * Math.PI) / 180; groups.wheels.add(holder); }
      // The aluminium wheel: a disc as wide as the tyre with a pocket in its outer face, turned about the axle (three's Y).
      const R = w.wheelD / 2, P = Math.min(w.pocketD / 2, R - 0.1), half = w.tyreW / 2, pd = Math.min(w.pocketDepth, w.tyreW - 0.2);
      const prof = ([[0.01, -half], [R, -half], [R, half], [P, half], [P, half - pd], [0.01, half - pd]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y));
      const rim = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), mats.rim);
      rim.scale.y = w.side;
      rim.position.set(w.x - ox, w.y - oy, w.z - oz);
      holder.add(rim);
      // The tyre: rubber from the wheel out to the tyre's own diameter, as wide as the tyre.
      if (w.tyreD / 2 > R + 0.05) {
        const tyre = new THREE.Mesh(new THREE.LatheGeometry(tyreProfile(R, w.tyreD / 2, half), 64), mats.tyre);
        tyre.position.copy(rim.position);
        holder.add(tyre);
      }
      if (!w.mesh) continue;
      // The insert: its back on the bottom of the pocket, its face out.
      let geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(w.mesh.positions, 3));
      geo.setIndex(new THREE.BufferAttribute(w.mesh.indices, 1));
      geo = toCreasedNormals(geo, (32 * Math.PI) / 180);
      const ins = new THREE.Mesh(geo, mats.carInsert);
      if (w.mirror) ins.scale.x = -1;
      ins.rotation.x = w.side > 0 ? -Math.PI / 2 : Math.PI / 2;
      ins.position.set(w.x - ox, w.y + w.side * (half - pd) - oy, w.z - oz);
      holder.add(ins);
    }
    draw();
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  }
  function draw() {
    renderer.render(scene, camera);
  }
  const editor = installViewportTools({scene,camera,renderer,controls,groups,draw,onPick,onMove,onMeasure,onOutline});
  new ResizeObserver(resize).observe(host);
  colours();

  return {
    canvas: renderer.domElement,
    setEditor: editor.set,
    projectPoint: editor.project,
    set({ chassis, pod, parts, target }: Parameters<Viewport['set']>[0]) {
      setMesh(groups.chassis, chassis, mats.chassis);
      setMesh(groups.pod, pod, mats.pod);
      setParts(parts);
      // While an insert is shown, the car's camera is kept for when the car comes back.
      if (target && shown === 'insert' && saved) saved.target.set(target, 0, 6);
      else if (target) controls.target.set(target, 0, 6), controls.update();
      draw();
    },
    // The body from Anvil, see-through, or nothing.
    setBody(mesh: MeshData | null | undefined) {
      setMesh(groups.body, mesh, mats.body);
      draw();
    },
    show({ chassis = true, pod = true, parts = true, track = true, body = true, solid = false, wing = true }: ShowOptions) {
      groups.body.visible = body;
      // The body as a see-through ghost, or solid, to judge how chassis and body fit.
      if (mats.body.transparent === solid) {
        Object.assign(mats.body, { transparent: !solid, opacity: solid ? 1 : 0.22, depthWrite: solid });
        mats.body.needsUpdate = true;
      }
      groups.chassis.visible = chassis;
      groups.pod.visible = pod;
      groups.parts.visible = parts;
      groups.track.visible = track;
      groups.wing.visible = wing;
      draw();
    },
    setWheels,
    showWheels(on: boolean) { groups.wheels.visible = on && shown === 'car'; draw(); },
    // A wheel insert, shown on its own (mode 'insert') with the camera close in; 'car' brings the car back.
    setInsert(mesh: MeshData | null | undefined) {
      setMesh(groups.insert, mesh, mats.insert);
      draw();
    },
    // The rear wing where it stands on the car.
    setWing(mesh: MeshData | null | undefined, at: number[] = [0, 0, 0]) {
      setMesh(groups.wing, mesh, mats.insert);
      groups.wing.position.set(at[0], at[1], at[2]);
      draw();
    },
    mode(m: string) {
      if (m === shown) return;
      if (m === 'insert') {
        saved = { pos: camera.position.clone(), target: controls.target.clone(), vis: Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, g.visible])) };
        for (const [k, g] of Object.entries(groups)) g.visible = k === 'insert';
      } else {
        groups.insert.visible = false;
        if (saved) {
          camera.position.copy(saved.pos);
          controls.target.copy(saved.target);
          for (const [k, g] of Object.entries(groups)) if (k !== 'insert') g.visible = saved.vis[k];
        }
      }
      shown = m;
      controls.update();
      draw();
    },
    // Puts the camera round a part of radius `r` centred at `c`, from the same side as for an insert.
    frame(r: number, c: number[]) {
      const k = r / 6;
      controls.target.set(c[0], c[1], c[2]);
      camera.position.set(c[0] - 9 * k, c[1] - 16 * k, c[2] + 15 * k);
      controls.update();
      draw();
    },
    colours,
    resize,
  };
}
