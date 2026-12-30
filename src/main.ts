// SlotForge Frame: the workspace.
import { MXL } from './drive.ts';
import './editor-tools.css';
import { referencePanel, arrangePanel, inspectPanel } from './editor-panel.ts';
import { featureRegions } from './feature-regions.ts';
import { featuresOf, ANCHOR_TYPES, COPY_TYPES, setReference, syncReferences, translateFeature, operateSelection } from './feature-tools.ts';
import './theme.css';
import './style.css';
import './app.css';
import './home.css';
import './help.css';
import './update-basics.css';
import './update-window.css';
import EngineWorker from './geometry/engine.worker.ts?worker&inline';
import { createViewport } from './viewport3d.ts';
import { kickAreas } from './geometry/engine.ts';
import { encodeSTL, layFlat } from './geometry/stl.ts';
import { loadTheme, saveTheme, applyThemeState, toneOf } from './app-theme.ts';
import { createDialogs } from './dialogs.ts';
import { packMesh, unpackMesh, cleanItem } from './library-core.ts';
import { library } from './library.ts';
import { createHelp, topicOfTool } from './help.ts';
import { GUIDE_STEPS, LAST as GLAST, newGuide, goStep, stepOfTool, stepOfCheck, guideMarks, plateSize, setPlateSize, startRect, leastReach, tyreRoom, tyreInner, archAt, cutArch, fitArch, runsForward } from './guide.ts';
import { usualOutline } from './model.ts';
import { frontRaise, rearRaise } from './model.ts';
import { outlineRing, roundOf } from './outline-ring.ts';
import { AREA_TOOLS, createAreasUI } from './areas-ui.ts';
import { createExperimentsUI } from './experiments-ui.ts';
import { createRaidUI, RAID_PAGES } from './raid-ui.ts';
import { isRaid, raidGear, RAIDS } from './raid.ts';
import { steerPoints } from './steer.ts';
import { toShocks, toSteer, fromShocks, looseLean, LOOSE_POST } from './springs.ts';
import { areasOf, syncAreas } from './plate-areas.ts';
import { edgeAt, addPoint, canRemove, tyreRooms, outlineProblems, pullBack, snapPoint, outlineSpots, pointName, widen, startShape, cornerKind, setCorner, setMoves, type Snap, type StartShape } from './outline-edit.ts';
import { designs, newDesignId, startOn, setStartOn, thumbOf as designThumb, renderHome, NEWS_SEEN } from './home.ts';
import { encodeAnvilChassis, readAnvilChassis, anvilChanges, applyAnvilChanges, postTops, placeBody, hullOf, bodyFit, bodyGuess, findArches, archFit, archNote } from './anvil.ts';
import { readSTL } from './geometry/stl-read.ts';
import {
  fixFor, hasRecess, type HoleGroup, postHeight, newId, newDesign, newOnePieceDesign, newRaidDesign, podDesign, podToCar, bracketX, shaftLayout, frontShaftLayout, beltLayout, shaftTail, shaftMeasured, pinionFromCan, frontMotor, backShaft, shaftFour, needsInline, startDrive, drivenFront, solderTabs, motorTabsOf, motorScrews, crownSlot, guideSwing, wheelDOf, cleanPart, builtIn, frontEnd, guidePlate, postsOffTongue, bodyPlate, gearsAtPlaces, gearShift, useFrontBearing, frontTubeSpread, frontTube, frontStubs, holderSize, find, on, round, summary, heights, checks, partsLayout, podLayout, motorOf, gearOf, proposeCross, uprightSpread, useBearing, meshCentre, activeKicks, profileOf, pinionOut, motorAngle, gearAngle, traceWheels, traceArches, applyOutline, centreMounts, podShift, podSideways, podRide, rideClearance, balance,
  encodeProject, decodeProject, createHistory, blankDesign, MATERIALS, FEATURE_NAMES, MULTI, newShape, shapesOf, gearsFor, bearingOf, guideOf, choicesFor, moveRear, couponHoles,
} from './model.ts';
import type { Design, Feature, FeatureType, GuideParams, Check, Point, SeatParams, Scale, ShapeType, BodyGhost } from './model.ts';
import type { AnvilChange, AnvilFile } from './anvil.ts';
import type { Viewport } from './viewport3d.ts';
import type { OnePiecePart } from './onepiece.ts';
import { newCarrera124, blankCarrera, guideArm, headOf, axleBar, chipBoard, postsOffArm, CARRERA_CHIP, CARRERA_ARM, DROP_ARM } from './carrera.ts';
import { newRally, blankRally, isRally, guideSeat, guideSizes, guideRecess, recessFor, fitRecess, spacerFor, fitGuide, meshAlong, keepMesh, canRaise, motorUp, mostClearance, setHeight, moveSpine } from './rally.ts';
import type { ThemeKey } from './app-theme.ts';
import type { Insert, Layer, Pattern, InsertModel, SpokesLayer, XY } from './inserts.ts';
import { TPU, cleanWing, isTail, legMaterialOf, reseat, seatKey, seatWing, stationsOf, swapWing, wingCarChecks, wingMaterial, wingPreset, wingSide } from './wings.ts';
import type { Seat, XZ } from './wings.ts';
import { WING_TOOLS, createWingPanels, dragWing, wingDrawing, wingLine } from './wing-ui.ts';
import { ONE_PIECE_PARTS, ONE_PIECE_NAMES, ONE_PIECE_FIELDS, PETER, changedFromPeter, moveRearAxle, rideHeight, layout as opLayout, MAIN_FIELDS, LINKS, linkOf, isLinked, applyLinks, fitCradle } from './onepiece.ts';
// The pages of a one-piece chassis: the main settings first, then each part with all of its own.
const OP_PAGES: string[] = ['main', ...ONE_PIECE_PARTS], OP_NAMES: Record<string, string> = { main: 'Chassis', ...ONE_PIECE_NAMES };
import { newInserts, ringSizes, RING_COUNT, PRESETS as INSERT_PRESETS, LAYER_TYPES, LAYER_NAMES, MODES, MODE_NAMES, presetFor, scalePattern, patternZone, rezone, newLayer, layerShape, hubProfile, circle as insCircle, directional, mirrored, insertOf, fitToSegment, cleanInsert, MODELS, MODEL_IDS, modelOf, modelInsert, minDepth, modelScale } from './inserts.ts';
// ?inline: the pictures are built into the page, which is the only file the desktop app ships.
import iconUrl from './assets/slotforge-frame.svg?inline';
import wordmarkDark from './assets/frame-dark.svg?inline';
import wordmarkLight from './assets/frame-light.svg?inline';
import markDark from './assets/slotforge-dark.svg?inline';
import markLight from './assets/slotforge-light.svg?inline';
// Kept last: the built page must not begin with this file's wrapper function, which the
// single-file build would mistake for Vite's module loader and cut away.
import './update-ui.ts';

const VERSION = typeof __FRAME_VERSION__ === 'string' ? __FRAME_VERSION__ : 'dev';
const AUTOSAVE = 'slotforge-frame.current';
const CURRENT_ID = 'slotforge-frame.currentId'; // which of Your designs the design in AUTOSAVE is
// The page's own elements (index.html and the skeleton): the caller names the kind it expects.
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[c]);
const ico = (id: string, cls = '') => `<svg class="ico ${cls}"><use href="#i-${id}"/></svg>`;
// A number to show: anything that is not one reads as a dash.
type Shown = number | null | undefined;
const f1 = (v: Shown) => (Number.isFinite(v) ? (v as number).toFixed(1) : '–');
const f2 = (v: Shown) => (Number.isFinite(v) ? String(round(v as number, 2)) : '–');
// Lengths are kept in millimetres. With inches chosen, the fields you type in and the main sizes are shown in inches.
const inches = () => state.design.units === 'in';
const inch3 = (v: Shown) => (Number.isFinite(v) ? String(round((v as number) / 25.4, 3)) : '–');
const len = (v: Shown, f = f1) => (inches() ? inch3(v) : f(v));
const lenUnit = () => (inches() ? 'in' : 'mm');
// Along-the-car positions are kept from the front axle. With the rear axle chosen as zero they are shown, and typed,
// counting forward from the rear axle: the front axle then reads +wheelbase. `origin` is where the rear axle stands
// in the field's own frame (the wheelbase, or for a one-piece chassis its distance from the plate's front).
const rearZero = () => state.design.zero === 'rear';
const zeroAt = (origin: number | true = true) => (origin === true ? state.design.car.wheelbase : origin);
const zl = (label: string) => (!rearZero() ? label : label.replace(/^Ahead of the front axle$/, 'Along, from rear axle').replace(/from (the )?front axle/, 'from $1rear axle').replace(/from the front$/, 'from the rear axle'));
// A length field for an along position, not built by num().
const axv = (v: number, origin: number | true = true) => (rearZero() ? `data-ax="${zeroAt(origin)}" ${lv(zeroAt(origin) - v)}` : lv(v));
const axf = (v: number, origin: number | true = true) => (rearZero() ? `data-ax="${zeroAt(origin)}" value="${f2(zeroAt(origin) - v)}"` : `value="${f2(v)}"`);
// An along position in a readout: from the front axle (behind it is positive) or from the rear axle (ahead of it is positive).
const alongText = (x: number) => (rearZero() ? `${f1(Math.abs(state.design.car.wheelbase - x))} mm ${x <= state.design.car.wheelbase ? 'ahead of' : 'behind'} the rear axle` : `${f1(Math.abs(x))} mm ${x < 0 ? 'ahead of' : 'behind'} the front axle`);
// A length field that is not built by num(): its value, marked when it is in inches.
const lv = (v: Shown) => (inches() ? `data-in="1" value="${inch3(v)}"` : `value="${f2(v)}"`);

// ------------------------------------------------------------ state

// What the geometry worker sends back: built in another thread from the design, so taken as it comes.
type Reply = any; // a worker message
// A part built in the worker for a key (the settings it was built from): its result, or why it failed.
interface PartBuilt { key: string; data?: Reply; error?: string }
type Mesh = ReturnType<typeof unpackMesh>;
interface AppState {
  design: Design;
  meshes: Record<string, Mesh>;
  menu: string | null;
  tool: string;
  view: string;
  focus: string;
  show: { parts: boolean; track: boolean; body: boolean; solid: boolean; inserts: boolean; wing: boolean };
  tab: 'chassis' | 'pod';
  insSel: number;
  insPt: number | null;
  insFolder: string | null;
  insLib: LibItem[] | null;
  insLibBusy?: boolean;
  secs: Record<string, boolean>;
  insView: { wedge: boolean; wheel: boolean; car: boolean; wingCar: boolean };
  insBuilt: PartBuilt | null;
  wingBuilt: PartBuilt | null;
  wingPt: number | null;
  pop: string | null;
  // The left column shows the tools or the parts list.
  railTab: 'tools' | 'parts';
  // Changes from Anvil, shown before they are brought in.
  anvilIn: { fileName: string; file: AnvilFile; changes: AnvilChange[]; picked: Set<AnvilChange['key']> } | null;
  built: Reply | null;
  clash?: Reply | null;
  busy: boolean;
  error: string | null;
  saved: boolean;
  selPoint: number;
  // Outline › Draw: what a dragged point snapped to, and the Start again choice while it is open.
  olSnap: Snap['to'] | null;
  olStart: { kind: StartShape; margin: number; nose: 'point' | 'flat' } | null;
  editorSelection: string[];
  arrange: { dx: number; dy: number; name: string };
  inspection: { axis: string; at: number; flip: boolean; pointMode: boolean; distance: number | null; pair: string; range: number; result: Reply | null; error: string | null; busy: boolean; reset: number };
  sel: Record<string, string>;
  coupon: { key?: string; asked?: string; data?: Reply; error?: string } | null;
  // from: the design before its height was changed; rises: how much the body came up.
  ride: { way: 'stay' | 'up'; follow: boolean; pose: 'run' | 'hang'; from: Design | null; rises: number };
  fitpiece: { key?: string; asked?: string; data?: Reply; error?: string } | null;
  measure: { on: boolean; a: number[] | null; b: number[] | null };
  ui: { trace: { mode: string; extend: number; edge: number; gap: number; band: number; wellSide: number; wellEnd: number; headroom: number }; insZone?: { centre: number; ring: number }; wingReal: { span: number; chord: number; height: number } };
  tracing: boolean;
  theme: ReturnType<typeof loadTheme>;
  home: boolean;
  designId: string;
  everSaved: boolean;
  touched: boolean;
  changedAt: number;
  homeList: KeptEntry[];
  homeLib: { rows: ReturnType<typeof layoutRows> };
  homeFilter: { scale: string; query: string; sort: string };
  homeMenu: string | null;
  homeRename: string | null;
  homePick: string;
  focusNext?: string | null;
  framed?: string | null;
  exported?: boolean;
  carIns?: { key: string; meshes: { rear: Reply; front: Reply } };
}
type LibItem = Awaited<ReturnType<typeof library.list>>[number];
type KeptEntry = Awaited<ReturnType<typeof designs.list>>[number];

const state: AppState = {
  design: newDesign('1/32'),
  meshes: {}, // imported parts' models: { key: { positions, indices } }
  menu: 'fill',
  tool: 'fill',
  view: 'top',
  focus: 'both',
  show: { parts: true, track: true, body: true, solid: false, inserts: true, wing: true },
  tab: 'chassis',
  insSel: 0, // the chosen layer of the insert being edited
  insPt: null, // the chosen point of a drawn layer
  insFolder: null, // the gallery folder shown in the insert panel: 'pat', 'jiv' or 'lib' (null: as the insert is)
  insLib: null, // the inserts in the library, for that gallery
  secs: {}, // which folding sections of the panels are open: { key: true/false }
  insView: { wedge: false, wheel: true, car: false, wingCar: false },
  insBuilt: null, // the insert as built: { key, data } or { key, error }
  wingBuilt: null, // the rear wing as built: { key, data } or { key, error }
  wingPt: null, // the chosen point of your own endplate
  pop: null,
  railTab: 'tools',
  anvilIn: null,
  built: null,
  busy: false,
  error: null,
  saved: true,
  selPoint: 0,
  olSnap: null,
  olStart: null,
  editorSelection: [],
  arrange: {dx:10,dy:0,name:'My assembly'},
  inspection: {axis:'',at:0,flip:false,pointMode:false,distance:null,pair:'pod',range:20,result:null,error:null,busy:false,reset:0},
  sel: {}, // the chosen one of each shaping feature: { rib: id, … }
  ride: { way: 'stay', follow: true, pose: 'run', from: null, rises: 0 }, // Car › Chassis height
  fitpiece: null, // the test piece for bought parts, once built
  coupon: null, // the calibration coupon for this design, once built: { key, data }
  measure: { on: false, a: null, b: null }, // the measuring tool in the top view: two points
  ui: { trace: { mode: 'inside', extend: 0.5, edge: 1.5, gap: 1.5, band: 6, wellSide: 1, wellEnd: 1.5, headroom: 1 }, wingReal: { span: 1800, chord: 300, height: 290 } }, // settings of tools that are not part of the design
  tracing: false,
  theme: loadTheme(),
  // Home: shown or not; the design's place in Your designs; and the page's own choices.
  home: false,
  designId: newDesignId(),
  everSaved: false, // the design has been saved to, or opened from, a file
  touched: false, // changed since it was started: an untouched new design is not kept in Your designs
  changedAt: Date.now(),
  homeList: [],
  homeLib: { rows: [] },
  homeFilter: { scale: 'all', query: '', sort: 'latest' },
  homeMenu: null,
  homeRename: null,
  homePick: '1/32',
};
const history = createHistory<string>();
let lastSnap = JSON.stringify(state.design);
let viewport: ReturnType<typeof createViewport> | null = null, dialogs: ReturnType<typeof createDialogs> | null = null;

// Menus and their tools. A tool edits one feature (or one part of the design).
// A menu: its id, name and icon, and its tools (id, name, icon).
type Menu = [id: string, name: string, icon: string, tools: [id: string, name: string, icon: string][]];
const MENUS = [
  ['car', 'Car', 'car', [['wheels', 'Wheels and axles', 'axle'], ['rules', 'Rules', 'final']]],
  ['outline', 'Outline', 'outline', [['outline', 'Draw', 'pen'], ['edge', 'Edge', 'wall'], ['trace', 'From body', 'body']]],
  ['shape', 'Shape', 'shape', [['kickup', 'Kick-up', 'kick'], ['kickfront', 'Front kick-up', 'kick'], ['profile', 'Side profile', 'profile'], ['rib', 'Rib / strake', 'rib'], ['wall', 'Edge wall', 'wall'], ['tunnel', 'Tunnel', 'tunnel'], ['panel', 'Upright panel', 'panel'], ['level', 'Level / pocket', 'level'], ['split', 'Split part', 'split']]],
  ['fill', 'Inside', 'fill', [['fill', 'Layout and areas', 'fill'], ['hand', 'By hand', 'select'], ['rail', 'Rail', 'pen'], ['window', 'Window', 'cut'], ['cutout', 'Cut-out', 'pen']]],
  ['features', 'Features', 'feature', [['guide', 'Guide holder', 'guide'], ['shoes', 'Pickup shoes', 'lug'], ['frontAxle', 'Front axle', 'axle'], ['frontEnd', 'Sliding front end', 'split'], ['bodyMounts', 'Body mounts', 'post'], ['bodyPlate', 'Body plate', 'level'], ['tab', 'Body support', 'wall'], ['podMounts', 'Pod mounts', 'lug'], ['podOpening', 'Pod opening', 'cut'], ['holder', 'Magnet / ballast', 'pocket'], ['wire', 'Wire guide', 'wire'], ['chip', 'Chip mount', 'level'], ['arrange', 'Arrange features', 'feature']]],
  ['pod', 'Pod', 'pod', [['drivetrain', 'Drivetrain', 'gear'], ['base', 'Base plate', 'level'], ['motorSeat', 'Motor seat', 'motor'], ['uprights', 'Axle uprights', 'bearing'], ['lugs', 'Mount lugs', 'lug']]],
  ['onepiece', 'One piece', 'pod', OP_PAGES.map((part) => [`op-${part}`, OP_NAMES[part], ({ main: 'shape', plate: 'level', guide: 'guide', front: 'axle', motor: 'motor', gear: 'gear', rear: 'bearing', mounts: 'post' } as Record<string, string>)[part]])],
  ['raid', 'Raid', 'car', RAID_PAGES.map(([id, name, icon]) => [`raid-${id}`, name, icon] as [string, string, string])],
  ['body', 'Body', 'body', [['body', 'Body and Anvil', 'body']]],
  ['inserts', 'Inserts', 'insert', [['insertRear', 'Rear insert', 'insert'], ['insertFront', 'Front insert', 'insert'], ['insertRing', 'Calibration ring', 'coupon']]],
  ['wings', 'Wings', 'wing', [['wing', 'Start and place', 'wing'], ['wingShape', 'Shape', 'profile'], ['wingPlates', 'Endplates', 'wing'], ['wingLegs', 'Legs and fixing', 'lug'], ['wingPrint', 'Print', 'print']]],
  ['experiments', 'Experiments', 'final', [['centre', 'Moving centre', 'split'], ['springs', 'Sprung pod', 'pod'], ['shocks', 'Shock absorbers', 'axle'], ['steer', 'Steering', 'guide'], ['lighten', 'Lighten it', 'fill'], ['flex', 'Flex test', 'ruler']]],
  ['print', 'Print', 'print', [['printer', 'Printer', 'print'], ['coupon', 'Calibration coupon', 'coupon'], ['fitpiece', 'Fit test piece', 'coupon'], ['inspect', 'Clearance inspection', 'ruler']]],
] as Menu[];
const POD_TOOLS = new Set(['drivetrain', 'base', 'motorSeat', 'uprights', 'lugs']);
// A one-piece design has no drawn chassis and no pod: the One piece menu takes their place.
const DRAWN_MENUS = new Set(['outline', 'shape', 'fill', 'features', 'pod', 'experiments']);
// A new design from one of Home's tiles: a scale, or Carrera's 1:24 cars.
const startDesign = (pick: string | undefined): Design => (isRaid(pick) ? newRaidDesign(pick) : isRally(pick) ? newRally(pick) : pick === 'c124' ? newCarrera124() : newDesign((pick as Scale) || '1/32'));
const ownPod = (d: Design) => !d.pod.imported && !builtIn(d) && find(d.pod, 'base')?.params.own === true;
const menusFor = (d: Design) => MENUS.filter(([id]) => (d.raid ? !DRAWN_MENUS.has(id) && id !== 'onepiece' : id !== 'raid' && (d.onePiece ? !DRAWN_MENUS.has(id) : id !== 'onepiece')));
const opMode = () => state.menu === 'onepiece' && !!state.design.onePiece;
const opPart = () => (state.tool?.startsWith('op-') ? state.tool.slice(3) : 'main');
// The shaping feature being edited: the chosen one, or the first of its kind.
function chosen(type: string) {
  const list: Feature[] = shapesOf(state.design, type as FeatureType);
  return list.find((f) => f.id === state.sel[type]) ?? list[0] ?? null;
}
const featureOf = (tool: string): Feature | null => ((MULTI as readonly string[]).includes(tool) ? chosen(tool) : find(state.design.chassis, tool as FeatureType) ?? find(state.design.pod, tool as FeatureType) ?? null);
const menuOf = (tool: string) => MENUS.find((m) => m[3].some((t) => t[0] === tool))?.[0];

// ------------------------------------------------------------ engine

const worker = new EngineWorker();
const pending = new Map<number, { resolve: (value: Reply) => void; reject: (e: Error) => void }>();
let callId = 0, engineReady = false;
worker.onmessage = ({ data }: MessageEvent<Reply>) => {
  if (data.ready) { engineReady = true; return; }
  if (data.failed) { state.error = 'The geometry engine could not start: ' + data.failed; renderView(); return; }
  const p = pending.get(data.id);
  if (!p) return;
  pending.delete(data.id);
  data.error ? p.reject(Error(data.error)) : p.resolve(data.value);
};
const call = (method: string, args: unknown) => new Promise<Reply>((resolve, reject) => {
  const id = ++callId;
  pending.set(id, { resolve, reject });
  worker.postMessage({ id, method, args });
});

// The motor as a box, for the body's fit check: a motor up front has to fit under the bonnet.
function motorBox(d: Design) {
  const m = partsLayout(d).motor, a = (m.angle * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a), positions: number[] = [];
  for (const [i, j, k] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) {
    const u = (i * m.length) / 2, v = (j * m.width) / 2;
    positions.push(m.x + c * u - sn * v, m.y + sn * u + c * v, m.z + (k * m.height) / 2);
  }
  return { positions: new Float32Array(positions), indices: new Uint32Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]) };
}
let buildToken = 0, buildTimer = 0;
function rebuild(delay = 60) {
  invalidateInspection();
  clearTimeout(buildTimer);
  state.busy = true;
  renderStatus();
  buildTimer = setTimeout(async () => {
    const token = ++buildToken;
    try {
      const value = await call('build', state.design);
      if (token !== buildToken) return;
      // With a body loaded: does it run into the chassis or the pod anywhere, in 3D?
      const shell = bodyPlaced().placed;
      const clash = shell ? await call('bodyClash', { body: { positions: shell.positions, indices: shell.indices }, parts: [value.chassis, value.pod, motorBox(state.design)] }).catch(() => null) : null;
      if (token !== buildToken) return;
      state.built = value;
      state.clash = clash;
      state.error = null;
    } catch (e) {
      if (token !== buildToken) return;
      state.error = (e as Error).message;
    }
    state.busy = false;
    syncViewport();
    renderView();
    // The guide's marks follow Final check, which the build adds to.
    if (guided()) { renderMenus(); renderGuide(); }
    renderPanel();
    renderStatus();
    keepSoon(200);
    if (state.home) renderHomePage();
  }, delay);
}

// ------------------------------------------------------------ changes, undo, files

// The project as text: the design, plus the models of any imported parts it uses.
const packed = new Map<string, ReturnType<typeof packMesh>>(); // packed once per imported model, not on every change
function projectText() {
  const meshes: Record<string, ReturnType<typeof packMesh> | undefined> = {};
  for (const key of [state.design.chassis.imported?.mesh, state.design.pod.imported?.mesh, state.design.body?.mesh]) {
    if (!key || !state.meshes[key]) continue;
    if (!packed.has(key)) packed.set(key, packMesh(state.meshes[key]));
    meshes[key] = packed.get(key);
  }
  return JSON.stringify({ ...JSON.parse(encodeProject(state.design)), meshes });
}
// Reads a project: checks the design, and hands the models of its imported parts to the engine.
// An imported part whose model is missing or damaged is dropped; `lost` names it.
async function readProject(text: string) {
  const design = decodeProject(text), lost: string[] = [];
  let packed: Record<string, any> = {}; // read from a file
  try { packed = JSON.parse(text).meshes ?? {}; } catch { /* decodeProject already refused bad text */ }
  for (const part of ['chassis', 'pod'] as const) {
    const imp = design[part].imported;
    if (!imp) continue;
    try {
      await useMesh(imp.mesh, unpackMesh(packed[imp.mesh]));
    } catch {
      delete design[part].imported;
      lost.push(part);
    }
  }
  // The body is only looked at, never built with, so its model stays in the page.
  if (design.body) {
    try {
      state.meshes[design.body.mesh] = unpackMesh(packed[design.body.mesh]);
    } catch {
      delete design.body;
      lost.push('body');
    }
  }
  return { design, lost };
}
async function useMesh(key: string, mesh: Mesh) {
  await call('setMesh', { key, positions: mesh.positions, indices: mesh.indices });
  state.meshes[key] = mesh;
}
let autosaveFailed = false;
function autosave() {
  keepSoon();
  try {
    localStorage.setItem(CURRENT_ID, state.designId);
    localStorage.setItem(AUTOSAVE, projectText());
    autosaveFailed = false;
  } catch {
    // Storage is blocked or full (large imported models). Drop the stale copy and say so once.
    try { localStorage.removeItem(AUTOSAVE); } catch { /* nothing more to do */ }
    if (!autosaveFailed) toast('This design is too large to keep between sessions. Save it to a file before you close the app.', true);
    autosaveFailed = true;
  }
}
// Re-drawing replaces the buttons. While the mouse is down (a field just lost focus to a click),
// wait for the click to land first.
let pointerDown = false, renderDue = false;
function renderSoon() {
  if (pointerDown) renderDue = true;
  else render();
}
// Models no design can reach any more are handed back.
function dropUnusedMeshes() {
  const used = new Set([state.design.chassis.imported?.mesh, state.design.pod.imported?.mesh, state.design.body?.mesh].filter(Boolean));
  for (const key of Object.keys(state.meshes))
    if (!used.has(key)) {
      delete state.meshes[key];
      packed.delete(key);
      call('dropMesh', { key }).catch(() => {});
    }
}

// The design less its inserts: when only an insert changed, the chassis and the pod need no new build.
const carPart = (d: Design) => JSON.stringify({ ...d, inserts: null, wing: null, wings: null, guide: null });
const outlineIn = (snap: string): Point[] | null => find((JSON.parse(snap) as Design).chassis, 'outline')?.params.points ?? null;
const mountsIn = (snap: string) => find((JSON.parse(snap) as Design).chassis, 'bodyMounts')?.params.posts ?? null;
function commit() {
  syncReferences(state.design);
  // (Areas and outline both other than they were: another chassis was put in its place, whose edge is right already.)
  if (areasOf(state.design)) moveSpine(state.design, JSON.parse(lastSnap));
  if (areasOf(state.design)) syncAreas(state.design, JSON.stringify(areasOf(JSON.parse(lastSnap))) === JSON.stringify(areasOf(state.design)) ? outlineIn(lastSnap) : null, mountsIn(lastSnap));
  const before = carPart(JSON.parse(lastSnap));
  history.push(lastSnap);
  lastSnap = JSON.stringify(state.design);
  state.saved = false;
  state.touched = true;
  state.changedAt = Date.now();
  autosave();
  renderSoon();
  if (carPart(state.design) !== before) rebuild();
  rebuildInsert();
  rebuildWing();
}
function clampSelection() {
  const pts = find(state.design.chassis, 'outline')!.params.points;
  state.selPoint = Math.max(0, Math.min(state.selPoint, pts.length - 1));
}
function restore(snap: string | null | undefined) {
  if (!snap) return;
  // Undo changes the design, not where you are in the guide.
  const guide = state.design.guide;
  state.design = JSON.parse(snap);
  if (guide) state.design.guide = guide;
  else delete state.design.guide;
  lastSnap = snap;
  areasUI.undone();
  Object.assign(state.ride, { from: null, rises: 0 });
  state.saved = false;
  state.touched = true;
  state.changedAt = Date.now();
  clampSelection();
  autosave();
  render();
  rebuild();
}
// `from`: where the design comes from, for its place in Your designs: { id, saved, everSaved, updated } of an entry
// in the list or of a file just opened ({ saved: true, everSaved: true }); a new design has none.
// `from`: { id, saved, everSaved, updated }.
function replaceDesign(design: Design, from: { id?: string; saved?: boolean; everSaved?: boolean; updated?: number } = {}) {
  raidUI.level(); // the sliders of another raid chassis
  state.design = design;
  state.designId = from.id ?? newDesignId();
  state.everSaved = !!from.everSaved;
  state.touched = !!(from.id || from.everSaved);
  state.changedAt = from.updated ?? Date.now();
  kept = null;
  lastSnap = JSON.stringify(design);
  state.built = null;
  state.saved = from.saved ?? true;
  state.selPoint = 0;
  state.sel = {};
  Object.assign(state.ride, { from: null, rises: 0 });
  areasUI.clear();
  state.editorSelection = [];
  history.clear(); // undo never reaches back into another design
  dropUnusedMeshes();
  autosave();
  render();
  rebuild(0);
}

// ------------------------------------------------------------ Your designs (Home)

// What a card in Your designs says about the open design.
function designInfo() {
  const d = state.design, bad = checkRows().filter((r) => !r.ok && !r.soft).length;
  return {
    kind: d.raid ? 'Raid chassis' : d.onePiece ? 'One-piece chassis' : builtIn(d) ? 'Motor mount built in' : 'Chassis + pod',
    detail: detailOf(d),
    bad: state.error ? 0 : bad, error: !!state.error, busy: !!state.busy && !state.built,
    saved: state.saved && state.everSaved, everSaved: state.everSaved,
  };
}
// What a design is, in a few words: its layout and motor (the cards on Home, and the name of a design not yet named).
const detailOf = (d: Design) => (d.raid ? `Side plates · motor ${d.drivetrain.layout === 'inline' ? 'lengthwise' : 'across'}` : d.onePiece ? `One piece · ${changedFromPeter(d.onePiece).length ? "from Peter's" : "Peter's design"}` : d.pod.imported ? 'Imported pod' : `${layoutName(d)} · ${motorOf(d).name.replace(/\s*\(.*\)$/, '')}`);
const openEntry = () => ({ id: state.designId, name: state.design.name, scale: state.design.scale, updated: state.changedAt, info: designInfo(), thumb: designThumb(state.design, state.built, (w: 'front' | 'rear') => wheelDOf(state.design, w)) });

// The open design is kept in Your designs a moment after each change, and when it has been built again
// (its picture and Final check). An untouched new design is not kept.
let keepTimer = 0, kept: { id: string; sig: string; thumb: ReturnType<typeof openEntry>['thumb'] } | null = null, keepFailed = false, keeping = Promise.resolve(true);
function keepSoon(delay = 700) {
  clearTimeout(keepTimer);
  keepTimer = setTimeout(() => void keepNow(), delay);
}
function keepNow() {
  clearTimeout(keepTimer);
  keeping = keeping.then(async () => {
    if (!state.touched) return true;
    const entry = { ...openEntry(), text: projectText() };
    // Built pictures wait for the build: an entry without one keeps the one it had.
    if (!entry.thumb && kept?.id === entry.id) entry.thumb = kept.thumb;
    const sig = JSON.stringify(entry);
    if (kept?.sig === sig) return true;
    try {
      await designs.put(entry);
      kept = { id: entry.id, sig, thumb: entry.thumb };
      try { localStorage.setItem(CURRENT_ID, entry.id); } catch { /* the next start keeps it under a new id */ }
      keepFailed = false;
      if (state.home) refreshHome();
      return true;
    } catch (e) {
      if (!keepFailed) toast(`This design could not be kept in Your designs: ${(e as Error).message} Save it to a file.`, true);
      keepFailed = true;
      return false;
    }
  });
  return keeping;
}
// Before another design takes its place: kept, or (if it cannot be) asked about when not saved to a file.
async function letGo(question: string) {
  if (await keepNow()) return true;
  return state.saved || confirm(question);
}

const layoutRows = (items: LibItem[]) => {
  const n = (k: string) => items.filter((x) => x.kind === k).length;
  return [['Chassis', n('chassis')], ['Pods', n('pod')], ['Wheel inserts', n('insert'), `+ ${Object.keys(INSERT_PRESETS).length + MODEL_IDS.length} built in`], ['Rear wings', n('wing')], ['Motors, gears, bearings', `${n('motor')} · ${n('gear')} · ${n('bearing')}`], ['Rule sets', n('rules')]];
};
let homeLoad = 0;
async function refreshHome() {
  const token = ++homeLoad;
  const [list, lib] = await Promise.all([designs.list().catch(() => []), library.list().catch(() => [])]);
  if (token !== homeLoad) return;
  state.homeList = list;
  state.homeLib = { rows: layoutRows(lib) };
  renderHomePage();
}
function renderHomePage() {
  const box = $('#home');
  if (!box || !state.home) return;
  if (state.homeRename && $('#homename')) return; // not while a name is being typed
  const open = openEntry();
  // The open design's card shows it as it is now; the others as they were kept.
  const list = [...state.homeList.filter((x) => x.id !== open.id), ...(state.touched ? [open] : [])];
  const p = state.design.printer;
  const q = document.activeElement?.id === 'homeq' ? (document.activeElement as HTMLInputElement).selectionStart : null;
  box.innerHTML = renderHome({
    open: { ...open, stats: homeStats() }, list, filter: state.homeFilter, menu: state.homeMenu, version: VERSION, library: state.homeLib,
    pick: state.homePick, newsSeen: newsSeen(),
    printer: { name: p.name || 'My printer', line: `${MATERIALS[p.material].name} · ${f2(p.nozzle)} nozzle · holes +${f2(p.holeFix)} mm` },
  });
  if (state.homeRename) {
    const card = box.querySelector(`.dc [data-act=homeopen][data-id="${CSS.escape(state.homeRename)}"]`)?.closest('.dc')?.querySelector('.dc-body b');
    if (card) {
      card.outerHTML = `<input class="name" id="homename" data-id="${esc(state.homeRename)}" value="${card.classList.contains('auto') ? '' : esc(card.textContent)}" placeholder="${esc(card.textContent)}" aria-label="Design name" spellcheck="false">`;
      const inp = $<HTMLInputElement>('#homename');
      inp.focus();
      inp.select();
    }
  }
  if (q !== null) { const inp = $<HTMLInputElement>('#homeq'); inp.focus(); inp.setSelectionRange(q, q); }
}
function showHome(on: boolean) {
  state.home = on;
  state.homeMenu = state.homeRename = null;
  state.pop = null;
  bodyForNew = false;
  $('#app').classList.toggle('at-home', on);
  $('#home').hidden = !on;
  renderTop();
  if (on) {
    renderHomePage();
    keepNow().then(refreshHome);
  } else {
    render();
    // The 3D view was hidden: let it take its size again.
    dispatchEvent(new Event('resize'));
  }
}
let bodyForNew: string | false = false; // the body file being chosen starts a new design at this scale (Home › From a body)
// The open design's numbers, on Home's Continue card.
function homeStats(): [string, string][] {
  const d = state.design;
  if (d.onePiece) return [];
  const s = summary(d), u = lenUnit();
  return [[`wheelbase ${u}`, len(s.wheelbase)], [`width ${u}`, len(s.width)], [`clearance ${u}`, len(s.clearance, f2)], [`guide lead ${u}`, len(s.guideLead)]];
}
const newsSeen = () => { try { return localStorage.getItem(NEWS_SEEN) === VERSION; } catch { return false; } };
// guided: the new design opens in the guided setup (Home › Guided setup).
async function startNew(make: () => Design, guided = false) {
  if (!(await letGo('Start a new design? Changes that are not saved to a file will be lost.'))) return false;
  const d = make();
  if (guided && !d.onePiece && !d.raid) d.guide = newGuide(true);
  replaceDesign(d);
  return true;
}
// Another design of Your designs, by its id: opened in place of this one.
async function openKept(id: string) {
  if (id === state.designId) return showHome(false);
  const entry = await designs.get(id);
  if (!entry) { toast('That design is no longer in Your designs.', true); return refreshHome(); }
  if (!(await letGo('Open another design? Changes that are not saved to a file will be lost.'))) return;
  try {
    const { design, lost } = await readProject(entry.text);
    design.name = entry.name || design.name;
    replaceDesign(design, { id: entry.id, saved: !!entry.info?.saved, everSaved: !!entry.info?.everSaved, updated: entry.updated });
    showHome(false);
    if (lost.length) toast(`The imported ${lost.join(' and ')} had no usable model and was left out.`, true);
  } catch (e) {
    toast(`That design could not be opened: ${(e as Error).message}`, true);
  }
}
async function renameKept(id: string, value: string) {
  state.homeRename = null;
  const name = value.trim().slice(0, 80);
  if (name && id === state.designId) {
    if (name !== state.design.name) { state.design.name = name; commit(); }
  } else if (name) {
    const entry = await designs.get(id);
    if (entry && entry.name !== name) {
      // The name is kept in the design itself too, so a file saved from the list carries it.
      let text = entry.text;
      try { text = JSON.stringify({ ...JSON.parse(text), name }); } catch { /* the list's name is enough */ }
      await designs.put({ ...entry, name, text }).catch((e) => toast(e.message, true));
    }
  }
  refreshHome();
}
async function keptEntry(id: string) {
  if (id === state.designId) { await keepNow(); return { ...openEntry(), text: projectText() }; }
  return designs.get(id);
}

function download(bytes: BlobPart | Uint8Array, name: string, type = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const fileBase = () => state.design.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'chassis';

function toast(text: string, bad = false) {
  const el = Object.assign(document.createElement('div'), { className: 'toast' + (bad ? ' bad' : ''), textContent: text });
  $('#toasts').append(el);
  setTimeout(() => el.remove(), bad ? 7000 : 3500);
}

// ------------------------------------------------------------ paths into the design

// A path names any value in the design (or in a tool's own settings) by its keys, as the page's fields carry it:
// what it reaches can be of any kind.
type Bag = Record<string, any>;
function resolvePath(path: string): [Bag | undefined, string] {
  const keys = path.split('.');
  let node: Bag | undefined;
  if (keys[0] === 'f') {
    const id = keys[1];
    const feat = [...state.design.chassis.features, ...state.design.pod.features].find((x) => x.id === id);
    node = feat?.params;
    keys.splice(0, 2);
  } else if (keys[0] === 'ui') node = state; // a tool's own settings, kept out of the design
  else node = state.design;
  for (let i = 0; i < keys.length - 1 && node; i++) node = node[keys[i]];
  return [node, keys[keys.length - 1]];
}
const getPath = (path: string) => {
  const [node, key] = resolvePath(path);
  return node?.[key];
};
function setPath(path: string, value: unknown) {
  const [node, key] = resolvePath(path);
  if (node) node[key] = value;
}

// ------------------------------------------------------------ small HTML pieces

const P = (feat: { id: string }, key: string) => `f.${feat.id}.${key}`;
// A number field's options: measured along the car from `ax` (see zeroAt), shown negated, counted from 1, a whole
// number, its limits, a length in another unit, a tag and a link button after its name, disabled.
interface NumOptions { ax?: number | true; neg?: number | boolean; one?: number | boolean; int?: number | boolean; max?: number; min?: number; len?: number | boolean; link?: string; tag?: string; dis?: boolean; value?: number }
function num(label: string, path: string, unit = 'mm', o: NumOptions = {}) {
  let v = o.value ?? getPath(path);
  const ax = rearZero() && o.ax !== undefined ? zeroAt(o.ax) : undefined;
  if (ax !== undefined) { label = zl(label); v = ax - v; o = { ...o, neg: 0 }; }
  const axa = ax !== undefined ? `data-ax="${ax}" ` : '';
  if (o.neg) v = -v;
  if (o.one) v += 1; // shown counting from 1, kept counting from 0
  const inch = inches() && (unit === 'mm' || o.len);
  // A link button stands beside the name, not on a row of its own.
  if (o.link) { label = `<span class="lt">${label}${o.link}</span>`; }
  if (inch) return `<label class="fx">${label}${o.tag ?? ''}<span class="num"><input data-path="${path}" ${axa}data-in="1" ${o.neg ? 'data-neg="1"' : ''} ${o.max !== undefined ? `data-max="${o.max}"` : ''} ${o.min !== undefined ? `data-min="${o.min}"` : ''} value="${inch3(v)}" inputmode="decimal" spellcheck="false" ${o.dis ? 'disabled' : ''}>${unit ? '<small>in</small>' : ''}</span></label>`;
  return `<label class="fx">${label}${o.tag ?? ''}<span class="num"><input data-path="${path}" ${axa}${o.neg ? 'data-neg="1"' : ''} ${o.int ? 'data-int="1"' : ''} ${o.one ? 'data-one="1"' : ''} ${o.max !== undefined ? `data-max="${o.max}"` : ''} ${o.min !== undefined ? `data-min="${o.min}"` : ''} value="${f2(v)}" inputmode="decimal" spellcheck="false" ${o.dis ? 'disabled' : ''}>${unit ? `<small>${unit}</small>` : ''}</span></label>`;
}
const chk = (label: string, path: string) => `<label class="chk"><input type="checkbox" data-path="${path}" ${getPath(path) ? 'checked' : ''}>${label}</label>`;
function sel(label: string, path: string, options: Record<string, string>) {
  const cur = getPath(path);
  return `<label class="f">${label}<select class="num" data-path="${path}">${Object.entries(options).map(([v, t]) => `<option value="${esc(v)}" ${v === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
}
function tiles(path: string, list: (string | number)[][], cols = 4) {
  const cur = getPath(path);
  return `<div class="tiles ${cols === 3 ? 't3' : ''}">${list.map(([v, label, svg]) => `<button class="tile ${v === cur ? 'on' : ''}" data-act="tile" data-path="${path}" data-v="${v}"><svg viewBox="0 0 34 24">${svg}</svg>${label}</button>`).join('')}</div>`;
}
// A panel's title, with the "? Help F1" pill when Help has an article for the tool.
const helpPill = () => (topicOfTool(state.tool) ? '<button type="button" class="help-pill" data-act="helphere" title="Help for this tool (F1)"><span class="q">?</span>Help<kbd>F1</kbd></button>' : '');
const head = (eyebrow: string, title: string, text = '') => `<div class="head"><span class="eyebrow">${eyebrow}</span><div class="cond">${title}</div>${text ? `<div class="muted">${text}</div>` : ''}${helpPill()}</div>`;
// A part of a panel that folds: its number and name, and when folded its values in a short line. Open or folded
// stays as you left it while the app runs; o.open is how it starts. o.sw: the path of an on/off switch in its
// header (off, the section shows as off and stays folded).
interface SecOptions { open?: boolean; sw?: string; n?: number | null }
function sec(key: string, title: string, sum: string | null | undefined, body: string, o: SecOptions = {}) {
  const sw = o.sw ? !!getPath(o.sw) : true, open = sw && (state.secs[key] ?? o.open ?? !!o.sw);
  return `<div class="sec ${open ? 'open' : ''} ${sw ? '' : 'off'}">
    <div class="sec-hd"><button class="sec-t" data-act="sec" data-k="${esc(key)}" ${sw ? '' : 'disabled'}>${o.n != null ? `<span class="sec-n">${o.n}</span>` : ''}<b>${title}</b><span class="sec-sum">${sum ?? ''}</span>${o.sw ? '' : '<span class="sec-cv">›</span>'}</button>${o.sw ? `<label class="sw" title="${sw ? 'Turn off' : 'Turn on'}"><input type="checkbox" data-path="${o.sw}" ${sw ? 'checked' : ''}><i></i></label>` : ''}</div>
    <div class="sec-bd">${body}</div></div>`;
}
// A section of the open panel: numbered in order, open or folded as you left it on this page (the first one
// starts open unless o.open says otherwise).
let secN = 0;
// Sections are not steps, so they carry no number; the first one starts open.
const S = (id: string, title: string, sum: string | null | undefined, body: string, o: SecOptions = {}) => { secN += 1; return sec(`${state.tool}:${id}`, title, sum, body, { open: secN === 1, ...o, n: null }); };
// The panel's longer explanations, in a folded section at the end.
const about = (...notes: (string | false | null | undefined)[]) => { const b = notes.filter(Boolean).join(''); return b ? sec(`${state.tool}:about`, 'How it works', '', b, { open: false }) : ''; };
const kv = (rows: unknown[][]) => `<div class="kv">${rows.map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join('')}</div>`;
const srcTag = (ok: unknown) => `<span class="src ${ok ? '' : 'un'}">${ok ? 'published' : 'unconfirmed'}</span>`;
function enable(feat: Feature, text: string) {
  return `<label class="chk"><input type="checkbox" data-act="toggle" data-f="${feat.id}" ${on(feat) ? 'checked' : ''}>${text}</label>`;
}

// ------------------------------------------------------------ the body from Anvil

// The body where it sits on the car, and its outline from above; worked out again only when something moved.
let bodyCache: { key: string | null; placed: ReturnType<typeof placeBody> | null; hull: ReturnType<typeof hullOf>; arches: ReturnType<typeof findArches> | null } = { key: null, placed: null, hull: [], arches: null };
// How many body-mount spots go to Anvil.
const anvilSpots = () => { if (state.design.raid) return state.design.raid.body.posts.length; const m = find(state.design.chassis, 'bodyMounts'); return on(m) ? m.params.posts.length : 0; };
function bodyPlaced() {
  const b = state.design.body, mesh = b && state.meshes[b.mesh];
  if (!mesh) return (bodyCache = { key: null, placed: null, hull: [], arches: null });
  const key = JSON.stringify([b, state.design.car.wheelbase]);
  if (bodyCache.key !== key) {
    const placed = placeBody(mesh, b, state.design.car.wheelbase);
    bodyCache = { key, placed, hull: hullOf(placed.positions), arches: findArches(placed) };
  }
  return bodyCache;
}
const bodyNotes = () => {
  const { hull, arches } = bodyPlaced();
  if (!hull.length || !state.built) return [];
  const axles = archNote(state.design, arches);
  // A body that stands on the chassis is meant to have the plate under its edge, or beyond it.
  const fit = bodyFit(hull, state.built.top.chassis, state.design).filter((r) => !(state.design.body?.onPlate && /^The chassis (sticks out of|stays inside) the body/.test(r.title)));
  if (state.design.body?.onPlate) fit.unshift({ ok: true, title: 'The body stands on the chassis', text: 'The plate was traced to lie under the body. Its edge may show beside the body, as you set it.' });
  const hit = state.clash, where = hit?.at ? `${alongText(hit.at[0])}, ${f1(Math.abs(hit.at[1]))} mm ${Math.abs(hit.at[1]) < 0.3 ? 'from' : hit.at[1] > 0 ? 'right of' : 'left of'} the centre line, ${f1(hit.at[2])} mm above the track` : '';
  const solid = !hit ? [] : hit.area >= 1
    ? [{ ok: false, title: 'The body runs into the chassis', text: `Body and chassis are in each other's way over ${f1(hit.area)} mm², by up to ${f1(hit.depth)} mm. The worst place is ${where}. Lower or switch off what stands there (a kick-up, a post, a wall), pull the outline in, or raise the body.` }]
    : [{ ok: true, title: 'The body clears the chassis', text: 'Checked in 3D: nothing of the chassis or the pod reaches into the body.' }];
  return [...fit, ...solid, ...(axles ? [axles] : [])];
};

// ------------------------------------------------------------ skeleton

function skeleton() {
  $('#app').innerHTML = `
    <header class="pb" id="top"></header>
    <div id="home" hidden></div>
    <div class="ws">
      <aside class="rail" id="rail">
        <nav class="tools" id="menus" aria-label="Tools"></nav>
        <nav class="guidelist" id="guide" aria-label="Guided setup steps" hidden></nav>
        <div class="partsbox"><div class="parttabs" id="tabs"></div><div class="steps" id="steps"></div></div>
      </aside>
      <div class="view" id="view">
        <div class="grid"></div>
        <div id="gl" hidden></div>
        <svg class="draw" id="topview"></svg>
        <div class="float views" id="viewbar"></div>
        <div class="float drawbar" id="drawbar" hidden></div>
        <div class="float errbar" id="err" hidden></div>
        <div class="float checks" id="lights"></div>
        <div class="float inset" id="insec" hidden></div>
      </div>
      <aside class="side">
        <div class="panel" id="panel"></div>
        <div class="gfoot" id="gfoot" hidden></div>
      </aside>
    </div>
    <footer class="status" id="status"></footer>`;
  viewport = createViewport($('#gl'), {onPick: pickEditorFeature, onMove: moveEditorFeature, onMeasure: distance => {state.inspection.distance=distance;renderPanel();}, onOutline: OUTLINE_3D});
}

// ------------------------------------------------------------ settings

// Settings (desktop app): Updates, the shared SlotForge update card (update-ui.ts).
// The update window itself opens by itself when a newer version is published.
let settingsBox: HTMLDialogElement | null = null;
const updatesHolder = Object.assign(document.createElement('div'), { className: 'st-updates' });
function settingsDialog() {
  if (settingsBox) return settingsBox;
  settingsBox = document.createElement('dialog');
  settingsBox.className = 'update-dialog settings-dialog';
  settingsBox.setAttribute('aria-labelledby', 'settings-title');
  settingsBox.innerHTML = `<div class="dialog-heading"><div><p class="help-crumb">SlotForge Frame</p><h2 id="settings-title">Settings</h2></div>
    <button type="button" class="btn quiet" aria-label="Close">✕</button></div><div class="settings-body"></div>`;
  settingsBox.querySelector<HTMLElement>('.btn.quiet')!.onclick = () => settingsBox!.close();
  const start = Object.assign(document.createElement('section'), { className: 'st-start' });
  start.innerHTML = `<h3>Start on</h3><p>What Frame shows when it opens.</p>
    <div class="st-choice" role="radiogroup" aria-label="Start on">
      <label><input type="radio" name="starton" value="home"><span><b>Home</b><small>Carry on, start a new design, or pick one of yours</small></span></label>
      <label><input type="radio" name="starton" value="last"><span><b>The last design</b><small>Straight back into what you had open</small></span></label>
    </div>`;
  start.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).name === 'starton') { setStartOn((e.target as HTMLInputElement).value); toast((e.target as HTMLInputElement).value === 'last' ? 'Frame will open on the last design.' : 'Frame will open on Home.'); } });
  settingsBox.querySelector('.settings-body')!.append(start);
  if ((globalThis as Window & typeof globalThis).slotforgeDesktop?.updateCheck) settingsBox.querySelector('.settings-body')!.append(updatesHolder);
  document.body.append(settingsBox);
  return settingsBox;
}

// ------------------------------------------------------------ top bar, menus

function renderTop() {
  const d = state.design, tone = toneOf(state.theme);
  const brand = `<div class="brand" aria-label="SlotForge Frame">
      <img class="brand-icon" src="${iconUrl}" alt="">
      <span class="brand-copy"><span class="brand-wordmark"><img class="wm-dark" src="${wordmarkDark}" width="446" height="87" alt=""><img class="wm-light" src="${wordmarkLight}" width="446" height="87" alt=""></span><small>BUILT FROM THE GROUND UP</small></span>
    </div>`;
  const toneSwitch = `<div class="tone-switch" role="group" aria-label="Theme">
        <button data-act="tone" data-tone="light" aria-pressed="${tone === 'light'}">${ico('sun')}<span>Light</span></button>
        <button data-act="tone" data-tone="dark" aria-pressed="${tone === 'dark'}">${ico('moon')}<span>Dark</span></button>
      </div>`;
  if (state.home) {
    $('#top').innerHTML = `${brand}
    <span class="vline"></span>
    <nav class="modes" aria-label="Where you are">
      <button class="mode on" data-act="home" aria-current="page">${ico('home')}<span>Home</span></button>
      <button class="mode" data-act="carryon" title="Back to ${esc(shownName(d))}">${ico('pen')}<span>Editor</span></button>
      <button class="mode" data-act="library" data-kind="chassis">${ico('library')}<span>Library</span></button>
    </nav>
    <div class="end">
      <button class="btn ghost" data-act="open" title="Open a .frame file, or an .anvilchassis from Anvil (Ctrl+O)">${ico('open')}Open…</button>
      <span class="vline"></span>
      ${toneSwitch}
      <button class="btn ghost help-btn" data-act="help" title="Help &amp; Guides"><span class="help-q">?</span>Help</button>
      <button class="btn icon ghost" data-act="settings" title="Settings">${ico('settings')}</button>
    </div>`;
    return;
  }
  const kind = d.raid ? 'Raid chassis' : d.onePiece ? 'One-piece chassis' : builtIn(d) ? 'Motor mount built in' : 'Chassis + pod';
  const line = d.raid ? `Motor ${d.drivetrain.layout === 'inline' ? 'lengthwise' : 'across'} · ${d.raid.drive === 'both' ? '4WD' : 'rear drive'}` : d.onePiece ? `One piece · ${changedFromPeter(d.onePiece).length ? "from Peter's design" : "Peter's design"}` : d.pod.imported ? 'Imported pod: ' + d.pod.imported.name : layoutName(d) + ' · ' + motorOf(d).name;
  const full = `${d.scale} · ${kind} · ${line}${d.chassis.imported ? ' · imported chassis: ' + d.chassis.imported.name : ''}`;
  $('#top').innerHTML = `
    ${brand}
    <span class="vline"></span>
    <button class="btn icon ghost homebtn" data-act="home" title="Home: your designs, and new ones">${ico('home')}</button>
    <div class="who" title="${esc(full)}">
      <input class="name" id="name" value="${named(d) ? esc(d.name) : ''}" placeholder="${esc(autoName(d))}" aria-label="Design name" spellcheck="false">
      <span class="note">${esc(full)}</span>
    </div>
    <div class="end">
      <span class="pop"><button class="btn quiet" data-act="pop" data-pop="file" title="New, Open, Import and the Library">${ico('file')}File${ico('chev', 'cv')}</button>${state.pop === 'file' ? `<div class="popmenu filemenu">
        <span class="plbl">New chassis</span>
        <button data-act="new" data-scale="1/32">${ico('car')}1/32 chassis</button><button data-act="new" data-scale="1/24">${ico('car')}1/24 chassis</button><button data-act="new" data-scale="c124">${ico('car')}Carrera 124</button><button data-act="newrally">${ico('car')}Rally or raid<small>1/32 and 1/24, on Home</small></button>${(['raid94', 'raid107'] as const).map((k) => `<button data-act="homenew" data-scale="${k}">${ico('car')}${RAIDS[k].name}<small>side plates and shock absorbers</small></button>`).join('')}<button data-act="new" data-scale="1/64">${ico('car')}1/64 (HO) chassis</button><button data-act="newonepiece">${ico('pod')}1/43 one piece<small>Peter's 1:43 Chassis</small></button>
        <span class="psep"></span>
        <button data-act="open">${ico('open')}Open…<small>a .frame file, or an .anvilchassis from Anvil</small><kbd>Ctrl O</kbd></button>
        <span class="psep"></span><span class="plbl">Import</span>
        <button data-act="fromanvil">${ico('send')}Changes from SlotForge Anvil<small>the posts, guide and wheelbase you moved there</small></button>
        <button data-act="importstl">${ico('outline')}STL as a chassis or pod<small>into the library, to use in this design</small></button>
        <button data-act="bodyload">${ico('body')}Body STL<small>shown over the chassis, to check the fit</small></button>
        <span class="psep"></span>
        <button data-act="library" data-kind="pod">${ico('library')}Library<small>parts, components, printers and rule sets</small></button></div>` : ''}</span>
      <button class="btn quiet" data-act="save" title="${state.saved ? 'Saved to a file' : 'Not saved to a file'}">${ico('save')}Save${state.saved ? '' : '<i class="unsaved" aria-label="not saved to a file"></i>'}</button>
      <span class="vline"></span>
      <button class="btn icon quiet" data-act="undo" title="Undo (Ctrl+Z)" ${history.canUndo ? '' : 'disabled'}>${ico('undo')}</button>
      <button class="btn icon quiet" data-act="redo" title="Redo (Ctrl+Y)" ${history.canRedo ? '' : 'disabled'}>${ico('redo')}</button>
      <span class="vline"></span>
      <button class="chkchip ${state.tool === 'check' || state.tool === 'g-check' ? 'on' : ''}" id="chk" data-act="tool" data-tool="check" title="Final check: what to look at before you print"></button>
      <span class="pop"><button class="btn primary" data-act="pop" data-pop="export">${ico('export')}Export</button>${state.pop === 'export' ? `<div class="popmenu">
        <button data-act="export" data-what="chassis">${ico('outline')}Chassis STL<small>${weight('chassis')}</small></button>
        ${state.design.onePiece || state.design.raid || builtIn(state.design) || ownPod(state.design) ? '' : `<button data-act="export" data-what="pod">${ico('pod')}Pod STL<small>${weight('pod')}</small></button>
        <button data-act="export" data-what="both">${ico('export')}Both, as two files</button>`}
        <button data-act="exportinserts">${ico('insert')}Wheel inserts, set of 4</button>
        <button data-act="exportwing">${ico('wing')}Rear wing</button>
        <button data-act="toanvil">${ico('export')}For SlotForge Anvil<small>.anvilchassis · ${anvilSpots()} body-mount spot${anvilSpots() === 1 ? '' : 's'}${state.design.body ? ' · with the body' : ''}</small></button></div>` : ''}</span>
      <span class="vline"></span>
      ${toneSwitch}
      <button class="btn icon quiet help-btn" data-act="help" title="Help &amp; Guides (F1: help for this tool)"><span class="help-q">?</span></button>
      <button class="btn icon quiet" data-act="settings" title="Settings">${ico('settings')}</button>
    </div>`;
  renderCheckChip();
}
// The check result, once: in the top bar. A click opens Final check.
function renderCheckChip() {
  const el = document.getElementById('chk');
  if (!el) return;
  // The same words as Final check: problems first; otherwise ready, with what is still to test-fit.
  const rows = checkRows(), bad = rows.filter((r) => !r.ok && !r.soft).length, soft = rows.filter((r) => !r.ok && r.soft).length;
  const [k, t] = state.error ? ['bad', 'Cannot be built'] : state.busy ? ['no', 'Building…'] : bad ? ['bad', `${bad} problem${bad > 1 ? 's' : ''}`] : soft ? ['w', `Ready to print<small>· ${soft} to test-fit</small>`] : ['ok', 'Ready to print'];
  el.className = `chkchip ${k} ${state.tool === 'check' || state.tool === 'g-check' ? 'on' : ''}`;
  el.innerHTML = `<i class="dot ${k}"></i><span>${t}</span>`;
}
// A design keeps "New chassis" until you name it; until then it is called after what it is.
const named = (d: Design) => !!d.name && d.name !== 'New chassis';
const autoName = (d: Design) => `${d.scale} ${detailOf(d)}`;
const shownName = (d: Design) => (named(d) ? d.name : autoName(d));
const layoutName = (d: Design) => ({ inline: 'Inline', sidewinder: 'Sidewinder', anglewinder: 'Anglewinder' })[d.drivetrain.layout];
function weight(part: 'chassis' | 'pod') {
  const b = state.built, v = b?.print?.[part] ? b.print[part].volume + (b.extras ?? []).filter((e: { part?: string; own?: boolean }) => (e.part ?? 'chassis') === part && !e.own).reduce((t: number, e: { mesh: { volume: number } }) => t + e.mesh.volume, 0) : b?.[part]?.volume;
  return v ? `${((v / 1000) * MATERIALS[state.design.printer.material].density).toFixed(1)} g` : '';
}

// The menus, in groups down the left; the open menu's tools under it. The guided setup lists its steps there
// instead (renderGuide), with the step's tools under the step you are at.
const MENU_GROUPS: [string, string[]][] = [['Car', ['car']], ['Chassis', ['outline', 'shape', 'fill', 'features']], ['Drive', ['pod', 'onepiece', 'raid']], ['Extras', ['body', 'inserts', 'wings']], ['Try out', ['experiments']], ['Output', ['print']]];
// What a tool is set to, beside its name: the feature's own short line.
function toolLine(tool: string) {
  const f = featureOf(tool);
  if (!f || state.design.onePiece || state.design.raid) return '';
  return on(f) ? describe(f, state.design) : 'off';
}
const toolButton = ([id, name, icon]: string[], line = '') => `<button class="tbtn tool ${state.tool === id ? 'on' : ''}" data-act="tool" data-tool="${id}" ${state.tool === id ? 'aria-current="true"' : ''}>${ico(icon)}<span>${name}</span>${line ? `<small title="${esc(line)}">${esc(line)}</small>` : ''}</button>`;
// The left column's two tabs: the tools, and the parts list (an insert's layers, a wing's parts), each with the full height.
function railTabs() {
  const d = state.design, what = insMode() ? 'Layers' : 'Parts';
  const count = insMode() || wingMode() || d.onePiece || d.raid ? '' : `<span class="ct">${d.chassis.features.length} · ${d.pod.features.length}</span>`;
  return `<div class="railtabs" role="tablist" aria-label="Tools or parts"><button role="tab" aria-selected="${state.railTab !== 'parts'}" class="${state.railTab !== 'parts' ? 'on' : ''}" data-act="railtab" data-v="tools">Tools</button><button role="tab" aria-selected="${state.railTab === 'parts'}" class="${state.railTab === 'parts' ? 'on' : ''}" data-act="railtab" data-v="parts">${what}${count}</button></div>`;
}
// The menus that open: those of the top bar, and the view's Show menu (drawn with the view's bar).
function redrawPops(was: string | null) {
  renderTop();
  if (was === 'show' || state.pop === 'show') renderView();
}
function closePop() { const was = state.pop; state.pop = null; redrawPops(was); }
function renderMenus() {
  $('#rail').classList.toggle('parts', !guided() && state.railTab === 'parts');
  if (guided()) {
    $('#menus').innerHTML = modeSwitch();
    return;
  }
  // A menu the design does not have (the chassis menus of a one-piece design, or the other way round) gives way.
  if (state.menu && !menusFor(state.design).some((m) => m[0] === state.menu)) setTool(state.design.raid ? 'raid-main' : state.design.onePiece ? 'op-main' : 'outline');
  const have = menusFor(state.design);
  const groups = MENU_GROUPS.map(([g, ids]) => {
    const ms = have.filter((m) => ids.includes(m[0]));
    if (!ms.length) return '';
    return `<div class="rgrp"><span class="gl">${g}</span>${ms.map(([id, name, icon, tools]) => {
      const open = state.menu === id;
      const extra = id === 'pod' ? `<button class="tbtn tool" data-act="library" data-kind="pod">${ico('library')}<span>Use a library pod</span></button>`
        : id === 'outline' || id === 'onepiece' ? `<button class="tbtn tool" data-act="library" data-kind="chassis">${ico('library')}<span>Use a library chassis</span></button>` : '';
      return `<button class="tbtn menu ${open ? 'on' : ''}" data-act="menu" data-menu="${id}" aria-expanded="${open}">${ico(icon)}<span>${name}</span><i class="chev"></i></button>` +
        (open ? `<div class="sub" id="sub">${tools.map((t) => toolButton(t, t[0] === 'fill' ? '' : toolLine(t[0]))).join('')}${extra}</div>` : '');
    }).join('')}</div>`;
  }).join('');
  $('#menus').innerHTML = modeSwitch() + railTabs() + `<div class="rlist">${groups}</div>`;
}

// ------------------------------------------------------------ panels


// ------------------------------------------------------------ wheel inserts
// The Inserts menu has a workspace of its own: the insert's face in the view, its section in the inset,
// its layers in the list on the right, and the insert alone in 3D.
const insMode = () => state.menu === 'inserts';
// Which insert the tools edit: the front's own, or the rear's (shared while both are the same).
const insKey = () => (state.tool === 'insertFront' && !state.design.inserts.same ? 'front' : 'rear');
const insCur = () => state.design.inserts[insKey()];
const IP = (key: string) => `inserts.${insKey()}.${key}`;
const PRESET_NAMES = Object.keys(INSERT_PRESETS);

let insToken = 0, insTimer = 0;
function rebuildInsert(delay = 40) {
  if (!insMode()) return;
  clearTimeout(insTimer);
  insTimer = setTimeout(async () => {
    const token = ++insToken, ins = insCur(), key = JSON.stringify([ins, state.design.printer.nozzle, state.design.car.axleD]);
    if (state.insBuilt?.key !== key) {
      try {
        const data = await call('insert', { insert: ins, nozzle: state.design.printer.nozzle, axleD: state.design.car.axleD });
        if (token !== insToken) return;
        state.insBuilt = { key, data };
      } catch (e) {
        if (token !== insToken) return;
        state.insBuilt = { key, error: (e as Error).message };
      }
    }
    syncViewport();
    renderStatus();
    renderSteps();
  }, delay);
}

// The face of an insert as SVG: its base, then each layer through a mask (white: its area, black: what it keeps).
// `id` keeps the masks of several drawings on one page apart.
function insertFace(ins: Pattern, id = 'f', o: { sel?: number } = {}) {
  const b = ins.base, R = b.od / 2, defs = [], out = [], box = R + 30, m = modelOf(ins as Insert);
  // A ready-made model: its back as seen from the front, with its openings, scaled to the diameter.
  if (m) {
    const k = modelScale(m, b);
    out.push(`<path class="ins-base" fill-rule="evenodd" d="${ringPath(m.rings.map((r) => r.map(([x, y]) => [x * k, y * k])))}"/>`);
    if (b.hole > 0) out.push(`<circle class="ins-cut" r="${b.hole / 2}"/>`);
    return { defs: '', body: out.join('') };
  }
  // A spider is only its pattern: nothing beyond the ends of its spokes.
  const reachOut = b.form === 'stem' ? Math.max(0, ...ins.layers.filter((l) => l.type === 'spokes' && l.mode === 'cut' && l.count > 0).map((l) => (l as SpokesLayer).rim)) : 0;
  out.push(`<circle class="ins-base" r="${reachOut || R}"/>`);
  if (b.dish > 0) {
    // A dish or cone darkens toward the middle; a dome lightens.
    defs.push(b.faceForm === 'dome' ? `<radialGradient id="${id}dish" cx=".42" cy=".38"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity=".15"/></radialGradient>`
      : `<radialGradient id="${id}dish"><stop offset="0" stop-color="#000" stop-opacity="${b.faceForm === 'cone' ? '.45' : '.32'}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`);
    out.push(`<circle r="${Math.max(0.1, R - b.lip)}" fill="url(#${id}dish)"/>`);
  }
  // A face sunk below the outer ring, or an edge wall: the ring stands above it.
  if ((b.sink > 0 || b.rimUp > 0) && b.lip > 0) out.push(`<path class="ins-raise" fill-rule="evenodd" d="${ringPath([insCircle(0, 0, R), insCircle(0, 0, Math.max(0.05, R - b.lip))])}"/>`);
  // The raised centre stands above the face; the layers after it work on it too.
  const hub = hubProfile(b);
  if (hub) out.push(`<circle class="ins-raise" r="${hub.r}"/>`);
  const apart: XY[][][] = [];
  ins.layers.forEach((L, i) => {
    const s = layerShape(L, R);
    if (s.apart) apart.push(s.apart);
    if (s.top?.length) apart.push(s.top);
    if (!s.add.length) return;
    // Rounded corners: blurred and cut back sharp again, which rounds them as the engine does.
    // A ring, bolts and nuts have no round: undefined, never above 0.01.
    const rnd = (L as { round: number }).round > 0.01 ? `<filter id="${id}r${i}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${(L as { round: number }).round * 0.55}"/><feComponentTransfer><feFuncR type="discrete" tableValues="0 1"/><feFuncG type="discrete" tableValues="0 1"/><feFuncB type="discrete" tableValues="0 1"/><feFuncA type="discrete" tableValues="0 1"/></feComponentTransfer></filter>` : '';
    defs.push(`${rnd}<mask id="${id}m${i}" maskUnits="userSpaceOnUse" x="${-box}" y="${-box}" width="${2 * box}" height="${2 * box}"><g ${rnd ? `filter="url(#${id}r${i})"` : ''}><path fill="#fff" d="${ringPath(s.add)}"/>${s.sub.length ? `<path fill="#000" d="${ringPath(s.sub)}"/>` : ''}</g></mask>`);
    out.push(`<rect class="ins-${L.mode}" mask="url(#${id}m${i})" x="${-box}" y="${-box}" width="${2 * box}" height="${2 * box}"/>`);
    if (o.sel === i) out.push(`<path class="ins-selline" d="${ringPath(s.add)}${s.sub.length ? ringPath(s.sub) : ''}"/>`);
  });
  // A spinner printed apart sits on the face all the same.
  for (const rs of apart) out.push(`<path class="ins-raise" d="${ringPath(rs)}"/>`);
  if (b.hole > 0) out.push(`<circle class="ins-cut" r="${b.hole / 2}"/>`);
  return { defs: defs.join(''), body: out.join('') };
}
// ------------------------------------------------------------ the top view's camera
// Zoom and position over the drawing's own fitted view (Fit puts them back): one camera for each kind of drawing
// (chassis, one-piece chassis, wheel insert, wing), so another one starts fitted.
const topCam = { key: '', k: 1, dx: 0, dy: 0, fit: [0, 0, 1, 1] };
const camKey = () => (insMode() ? 'insert' : wingMode() ? 'wing' : state.design.raid ? 'raid' : state.design.onePiece ? 'onepiece' : 'chassis');
function placeView(svg: Element, vb: number[]) {
  const key = camKey();
  if (topCam.key !== key) Object.assign(topCam, { key, k: 1, dx: 0, dy: 0 });
  topCam.fit = vb.slice();
  applyCam(svg);
}
function applyCam(svg: Element) {
  const [x, y, w, h] = topCam.fit, W = w / topCam.k, H = h / topCam.k;
  svg.setAttribute('viewBox', [x + w / 2 + topCam.dx - W / 2, y + h / 2 + topCam.dy - H / 2, W, H].join(' '));
}
// The car's own places: x runs back along the car, y to its right. Seen from above with the nose at the left, right is
// up, while a drawing's y runs down: what is drawn in the car's places goes in `carMap`, and the pointer comes back
// through `carAt`. Words and dimensions stay outside it, in the drawing's own places.
const carMap = (body: string) => `<g transform="scale(1 -1)">${body}</g>`;
function carAt(e: { clientX: number; clientY: number }) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($<SVGSVGElement>('#topview').getScreenCTM()!.inverse());
  return { x: p.x, y: -p.y };
}
const fitButton = (): string => `<div class="seg"><button data-act="fitview" title="Show the whole drawing again (the wheel zooms; drag with the wheel pressed, or the right button, to move it)">${ico('select')}Fit</button></div>`;

function insertSVG() {
  const ins = insCur(), b = ins.base, R = b.od / 2, L = ins.layers[state.insSel], v = state.insView;
  const span = v.wheel ? b.wheelD / 2 + 4.6 : R + 2.2;
  const svg = $('#topview');
  placeView(svg, [-span * 1.25, -span, span * 2.5, span * 2]);
  const f = insertFace(ins, 'v', { sel: state.insSel });
  const out = [];
  if (v.wheel) out.push(`<circle class="ins-tyre" r="${b.wheelD / 2 + 2.4}"/><circle class="ins-alu" r="${b.wheelD / 2}"/><circle class="ins-pocket" r="${b.pocketD / 2}"/>`);
  out.push(f.body);
  // One segment: the wedge the selected layer is drawn in, the rest dimmed.
  const n = L ? (L.type === 'spokes' && L.crossed ? 2 : 1) * (L.count || 0) : 0;
  if (v.wedge && n > 0 && L.type !== 'ring') {
    const a0 = -Math.PI / 2 - Math.PI / n, a1 = a0 + (2 * Math.PI) / n, r = R + 0.7, p = (a: number) => `${round(r * Math.cos(a), 3)} ${round(r * Math.sin(a), 3)}`;
    out.push(`<path class="ins-dimout" fill-rule="evenodd" d="M${-span * 2} ${-span * 2}H${span * 2}V${span * 2}H${-span * 2}ZM0 0L${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}Z"/><path class="ins-wedge" d="M0 0L${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}Z"/>`);
  }
  // A drawn layer: the points of the copy that points up, each with a handle.
  if (L?.type === 'draw') {
    const hs = span * 0.011;
    out.push(`<path class="ins-pen" d="M${L.points.map((q) => q.join(' ')).join('L')}Z"/>`);
    L.points.forEach((q, i) => out.push(`<rect class="hd ${i === state.insPt ? 'on' : ''}" data-drag="ipt" data-i="${i}" x="${q[0] - hs}" y="${q[1] - hs}" width="${2 * hs}" height="${2 * hs}"/>`));
  }
  const y = (v.wheel ? b.wheelD / 2 + 2.4 : R) + 0.9, t = span * 0.045;
  out.push(`<path class="ins-dim" d="M${-R} ${y}H${R}M${-R} ${y - 0.3}v.6M${R} ${y - 0.3}v.6"/><text class="ins-dimt" style="font-size:${t}px" x="0" y="${y + t * 1.15}">Ø${f2(b.od)}</text>`);
  svg.innerHTML = `<defs>${f.defs}</defs>${out.join('')}`;
  insertSection();
}
// The wheel cut through its middle: the pocket, the insert in it (face out, to the left), and the axle.
function insertSection() {
  const host = $('#insec');
  if (!host) return;
  const ins = insCur(), b = ins.base, R = b.od / 2, P = b.pocketD / 2, pd = b.pocketDepth, wr = b.wheelD / 2, W = Math.max(6, pd + 4.5);
  const m = modelOf(ins);
  if (m) return modelSection(host, ins, m);
  const back = b.form === 'cup' ? b.skirt : 0, t = b.thick, sink = Math.min(Math.max(0, b.sink), t - 0.4);
  const hub = hubProfile(b), raise = Math.max(0, b.rimUp || 0, b.faceForm === 'dome' ? b.dish - sink : 0, hub ? hub.up - sink : 0, ...ins.layers.filter((l) => l.mode === 'raise').map((l) => l.h - sink));
  const face = pd - back - t; // where the outer ring's top lies, measured in from the wheel's outer face (0)
  let s = `<rect class="ins-tyre" x="0" y="${-wr - 2.2}" width="${W}" height="2.2"/><rect class="ins-tyre" x="0" y="${wr}" width="${W}" height="2.2"/>`;
  s += `<path class="ins-alu" d="M0 ${-wr}H${W}V${wr}H0V${P}H${pd}V${-P}H0Z"/><rect class="ins-cut" x="${pd}" y="${-d2(state.design.car.axleD)}" width="${W - pd + 0.01}" height="${2 * d2(state.design.car.axleD)}"/>`;
  // The insert: the outer ring, the face (sunk or flush), the dish, the skirt and the centre hole.
  const lip = sink > 0 || b.rimUp > 0 ? Math.max(0, b.lip) : 0, top = face, f = top + sink, dome = b.faceForm === 'dome', dish = dome ? Math.max(0, b.dish) : Math.min(b.dish, t - sink - 0.4);
  let path = `M${top + t} ${-R}H${top}V${-R + lip}H${f}`;
  path += dish <= 0.01 ? `V${R - lip}` : b.faceForm === 'cone' ? `L${f + dish} 0L${f} ${R - lip}` : `Q${f + (dome ? -2 : 2) * dish} 0 ${f} ${R - lip}`;
  path += `H${top}V${R}H${top + t}Z`;
  s += `<path class="ins-part" d="${path}"/>`;
  // The raised centre, out of the face to the left.
  if (hub) {
    const at = ([r, h]: number[]) => `${f2(f - h)} ${f2(r)}`, side = hub.pts.map(at), other = [...hub.pts].reverse().map(([r, h]) => at([-r, h]));
    s += `<path class="ins-raise" d="M${f + dish + 0.02} ${f2(hub.r)}L${side.join('L')}L${other.join('L')}L${f + dish + 0.02} ${f2(-hub.r)}Z"/>`;
  }
  if (back) s += `<path class="ins-part" d="M${top + t} ${-R}h${back}v${b.wall}h${-back}ZM${top + t} ${R}h${back}v${-b.wall}h${-back}Z"/>`;
  // An edge wall standing up round the face, and the stem of a spider.
  if (b.rimUp > 0) s += `<path class="ins-part" d="M${top} ${-R}h${-b.rimUp}v${Math.max(0.2, b.lip)}h${b.rimUp}ZM${top} ${R}h${-b.rimUp}v${-Math.max(0.2, b.lip)}h${b.rimUp}Z"/>`;
  if (b.form === 'stem') s += `<rect class="ins-part" x="${top + t - 0.01}" y="${-b.stemD / 2}" width="${b.stemLen}" height="${b.stemD}"/>`;
  const out = 0.5 + (hub ? hub.up - sink : 0);
  if (b.hole > 0) s += `<rect class="ins-cut" x="${top - out}" y="${-b.hole / 2}" width="${t + out + 0.02}" height="${b.hole}"/>`;
  const where = top - raise < -0.01 ? `stands ${f2(raise - top)} out of the wheel` : `${f2(top - raise)} below the wheel's face`;
  host.innerHTML = `<div class="top"><span class="eyebrow">Section</span><span class="muted">${b.form === 'cup' ? 'cup with skirt' : 'flat disc'}</span></div><svg viewBox="${-1} ${-wr - 2.6} ${W + 2} ${2 * wr + 5.2}">${s}</svg>
    <div class="muted ins-sec">Wheel Ø${f2(b.wheelD)} · pocket Ø${f2(b.pocketD)} × ${f2(pd)}<br>Face out to the left: ${where}</div>`;
}
const d2 = (v: number) => v / 2;
// A ready-made model in the wheel: its back on the bottom of the pocket, its face (as drawn) out to the left.
function modelSection(host: HTMLElement, ins: Insert, m: InsertModel) {
  const b = ins.base, R = b.od / 2, P = b.pocketD / 2, pd = b.pocketDepth, wr = b.wheelD / 2, depth = b.depth;
  const top = pd - depth, W = Math.max(6, pd + 4.5), x0 = Math.min(-1, top - 1), fd = m.faceDepth;
  let s = `<rect class="ins-tyre" x="0" y="${-wr - 2.2}" width="${W}" height="2.2"/><rect class="ins-tyre" x="0" y="${wr}" width="${W}" height="2.2"/>`;
  s += `<path class="ins-alu" d="M0 ${-wr}H${W}V${wr}H0V${P}H${pd}V${-P}H0Z"/><rect class="ins-cut" x="${pd}" y="${-d2(state.design.car.axleD)}" width="${W - pd + 0.01}" height="${2 * d2(state.design.car.axleD)}"/>`;
  // The face keeps its height: it is drawn apart from the back, which is what the depth changes.
  s += `<rect class="ins-part" x="${top + fd}" y="${-R}" width="${depth - fd}" height="${2 * R}"/><rect class="ins-raise" x="${top}" y="${-R}" width="${fd}" height="${2 * R}"/>`;
  if (b.hole > 0) s += `<rect class="ins-cut" x="${top - 0.5}" y="${-b.hole / 2}" width="${depth + 0.52}" height="${b.hole}"/>`;
  const where = top < -0.01 ? `stands ${f2(-top)} out of the wheel` : `${f2(top)} below the wheel's face`;
  host.innerHTML = `<div class="top"><span class="eyebrow">Section</span><span class="muted">${esc(m.name)}</span></div><svg viewBox="${x0} ${-wr - 2.6} ${W - x0 + 1} ${2 * wr + 5.2}">${s}</svg>
    <div class="muted ins-sec">Wheel Ø${f2(b.wheelD)} · pocket Ø${f2(b.pocketD)} × ${f2(pd)}<br>Face ${f2(fd)} deep, back ${f2(depth - fd)} · ${where}</div>`;
}
function insertLights() {
  const c = state.insBuilt, notes: Check[] = c?.data?.notes ?? [], bad = notes.filter((n) => !n.ok && !n.soft).length, soft = notes.filter((n) => !n.ok && n.soft).length;
  if (c?.error) return `<span><i class="dot bad"></i>${esc(c.error)}</span>`;
  const shown = notes.filter((n) => !n.ok).slice(0, 2);
  return (shown.length ? shown : notes.slice(0, 1)).map((n) => `<span><i class="dot ${n.ok ? 'ok' : n.soft ? 'w' : 'bad'}"></i>${esc(n.title)}</span>`).join('') +
    `<span><i class="dot ${bad ? 'bad' : soft ? 'w' : 'ok'}"></i>${c?.data ? (bad ? `${bad} problem${bad > 1 ? 's' : ''}` : `${c.data.pieces === 1 ? 'One piece' : ''} · ${(c.data.volume / 1000 * MATERIALS[state.design.printer.material].density).toFixed(2)} g`) : 'Building…'}</span>`;
}
const layerLine = (L: Layer) => L.type === 'spokes' ? `${L.count}${L.split ? ' split' : ''}${L.crossed ? ' crossed' : ''}${L.curve ? ', bent ' + L.curve + '°' : ''}`
  : L.type === 'holes' ? `${L.count} ${L.shape}${L.count === 1 ? '' : 's'} at r ${f2(L.at)}`
  : L.type === 'ring' ? `at r ${f2(L.r)}, ${f2(L.w)} wide`
  : L.type === 'nuts' ? (L.count === 1 ? `centre nut Ø${f2(L.d)} × ${f2(L.h)}` : `${L.count} ${L.nutShape} nuts Ø${f2(L.d)} × ${f2(L.h)}`)
  : L.type === 'bolts' ? `${L.count} stud${L.count === 1 ? '' : 's'} · ${L.nut === 'none' ? 'no nut' : L.nut === 'hex' ? 'hex nut' : L.nut === 'spinner' ? `${L.ears}-ear spinner${L.apart ? ', apart' : ''}` : 'centre lock'}`
  : `${L.count} × your shape · ${L.points.length} points`;
function insertSteps() {
  const ins = insCur(), d = state.design;
  $('#tabs').innerHTML = `<button class="on">Layers · ${ins.layers.length}</button><button data-act="tool" data-tool="${state.tool === 'insertFront' ? 'insertRear' : 'insertFront'}">${state.tool === 'insertFront' ? 'Rear' : 'Front'} insert${d.inserts.same ? ' (same)' : ''}</button>`;
  const m = modelOf(ins);
  if (m) {
    $('#tabs').innerHTML = $('#tabs').innerHTML.replace(/Layers · \d+/, 'Ready-made');
    $('#steps').innerHTML = `<div class="sp cur"><span class="n">1</span><span class="t">${esc(m.title)}<small>Ø${f2(ins.base.od)} × ${f2(ins.base.depth)}${ins.base.hole > 0 ? ` · axle hole Ø${f2(ins.base.hole)}` : ''}</small></span><span></span></div>
      <div class="note">A ready-made design has no layers. Pick one of the <b>Patterns</b> under Design in the panel to make your own.</div>`;
    return;
  }
  $('#steps').innerHTML = ins.layers.map((L, i) => `
    <div class="sp ${i === state.insSel ? 'cur' : ''}" data-act="inssel" data-i="${i}">
      <span class="n">${i + 1}</span><span class="t">${LAYER_NAMES[L.type]} · ${MODE_NAMES[L.mode].toLowerCase()}<small>${esc(layerLine(L))}</small></span><span></span>
      <button data-act="insdel" data-i="${i}" title="Remove this layer">${ico('trash')}</button>
    </div>`).join('') || `<div class="note">No layers: a plain disc. Add one in the panel, or start from a pattern.</div>`;
}
const PANEL_INSERT = (d: Design) => {
  const ins = insCur(), b = ins.base, front = state.tool === 'insertFront', m = modelOf(ins), L = ins.layers[state.insSel], i = state.insSel, LP = (k: string) => IP(`layers.${i}.${k}`);
  const fit = round(b.pocketD - 2 * b.clear, 3), K = (k: string) => `ins:${k}`;
  let h = head('Inserts', front ? 'Front insert' : 'Rear insert', 'A disc that presses into the pocket in the face of an aluminium wheel.');
  h += chk('Same insert front and rear', 'inserts.same') + (front && d.inserts.same ? '<div class="note">The front wheels use the rear insert: changes here change both. Untick to give the front its own.</div>' : '');
  // 1. The design: a gallery in folders.
  const folder = state.insFolder ?? (m ? 'jiv' : 'pat');
  const tab = (f: string, label: string, n?: number) => `<button class="${folder === f ? 'on' : ''}" data-act="insfolder" data-f="${f}">${label}${n != null ? ` <span class="c">${n}</span>` : ''}</button>`;
  let gal;
  if (folder === 'jiv') gal = MODEL_IDS.map((id) => {
    const x = MODELS[id], r = x.R0 + 0.3;
    return `<button class="ins-pre ${m && id === b.model ? 'on' : ''}" data-act="insmodel" data-p="${esc(id)}" title="${esc(x.title)}"><svg viewBox="${-r} ${-r} ${2 * r} ${2 * r}"><path class="ins-base" fill-rule="evenodd" d="${ringPath(x.rings)}"/></svg><span>${esc(x.name)}</span></button>`;
  }).join('');
  else if (folder === 'lib') {
    if (!state.insLib) loadInsLib();
    const list = state.insLib ?? [];
    gal = list.map((x) => `<button class="ins-pre" data-act="inslib" data-id="${esc(x.id)}" title="${esc(x.name)}">${x.thumb ? `<img src="${esc(x.thumb)}" alt="">` : '<svg viewBox="-6 -6 12 12"><circle class="ins-base" r="5.5"/></svg>'}<span>${esc(x.name)}</span></button>`).join('');
    if (!state.insLib) gal = '<div class="muted">Looking in the library…</div>';
    else if (!list.length) gal = '<div class="muted">No inserts of your own in the library yet. <b>Library…</b> under Print &amp; export saves this one.</div>';
  } else gal = PRESET_NAMES.map((n, k) => { const p = presetFor(n, b), fc = insertFace(p, 'p' + k), r = b.od / 2 + 0.3; return `<button class="ins-pre" data-act="inspreset" data-p="${esc(n)}" title="${esc(n)}"><svg viewBox="${-r} ${-r} ${2 * r} ${2 * r}"><defs>${fc.defs}</defs>${fc.body}</svg><span>${esc(n)}</span></button>`; }).join('');
  const layersN = `${ins.layers.length} layer${ins.layers.length === 1 ? '' : 's'}`;
  h += sec(K('design'), 'Design', m ? `Jivko · ${esc(m.name)}` : layersN, `
    <div class="muted">Now: <b class="ink">${m ? `Jivko Design · ${esc(m.name)}` : `your own pattern, ${layersN}`}</b></div>
    <div class="folders">${tab('pat', 'Patterns')}${tab('jiv', 'Jivko Design')}${tab('lib', 'My library')}</div>
    <div class="ins-presets gal">${gal}</div>
    <div class="hint">${folder === 'pat' ? 'A pattern replaces the layers; the wheel and the size stay.' : folder === 'jiv' ? 'Designed by Jivko, and included with the designer’s permission. Scaled across to your insert, the face keeps its height; your wheel, the size and the axle hole stay.' : 'Inserts you saved. Using one replaces this insert.'}</div>`, { n: 1, open: true });
  // 2. The wheel.
  h += sec(K('wheel'), 'Wheel', `Ø${f2(b.wheelD)} · pocket Ø${f2(b.pocketD)} × ${f2(b.pocketDepth)}`, `
    <div class="g2">${num('Wheel Ø', IP('base.wheelD'), 'mm', { min: 4 })}${num('Fit clearance', IP('base.clear'), 'mm')}${num('Pocket Ø', IP('base.pocketD'), 'mm', { min: 2, tag: ' ' + srcTag(false) })}${num('Pocket depth', IP('base.pocketDepth'), 'mm', { min: 0.2, tag: ' ' + srcTag(false) })}</div>
    ${Math.abs(fit - b.od) > 0.011 ? `<div class="note warn">For this pocket the insert should be Ø${f2(fit)}; it is Ø${f2(b.od)}. <button class="btn sm ghost" data-act="insfit">Make it Ø${f2(fit)}</button></div>` : `<div class="note ok">Ø${f2(b.od)}: the pocket less ${f2(b.clear)} mm all round. Measure your wheel’s pocket, and print the calibration ring to tune the fit.</div>`}`, { n: 2 });
  // 3. The shape, or for a ready-made design its size.
  const zone = patternZone(ins);
  if (zone) state.ui.insZone = { centre: round(2 * zone.c, 3), ring: round(zone.R - zone.o, 3) };
  if (m) {
    const min = minDepth(m), k = modelScale(m, b);
    h += sec(K('shape'), 'Size', `Ø${f2(b.od)} × ${f2(b.depth)}${b.hole > 0 ? ` · hole ${f2(b.hole)}` : ''}`, `
      <div class="g2">${num('Diameter', IP('base.od'), 'mm', { min: 2 })}${num('Depth', IP('base.depth'), 'mm', { min })}${num('Axle hole', IP('base.hole'), 'mm', { min: 0 })}</div>
      <div class="hint">Axle hole 0: none. The diameter scales the design across only: the face stays ${f2(m.faceDepth)} mm deep, as drawn, and the depth changes the plain back behind it (at least ${f2(min)} mm in all). At this size the solid hub is Ø${f2(2 * m.hubR * k)}.</div>`, { n: 3, open: true });
  } else {
    h += sec(K('shape'), 'Shape', `${b.form === 'cup' ? 'cup' : 'disc'} Ø${f2(b.od)} × ${f2(b.thick)}${b.hole > 0 ? ` · hole ${f2(b.hole)}` : ''}`, `
      <div class="seg wide">${segBtn(IP('base.form'), 'disc', 'Flat disc')}${segBtn(IP('base.form'), 'cup', 'Cup with skirt')}${segBtn(IP('base.form'), 'stem', 'Spider on a stem')}</div>
      <div class="g2">${num('Diameter', IP('base.od'), 'mm', { min: 2 })}${num('Thickness', IP('base.thick'), 'mm', { min: 0.3 })}${zone ? num('Centre Ø', 'ui.insZone.centre', 'mm', { min: 0 }) + num('Outer ring', 'ui.insZone.ring', 'mm', { min: 0 }) : ''}${num('Centre hole', IP('base.hole'), 'mm', { min: 0 })}${num('Face depth', IP('base.sink'), 'mm', { min: 0 })}${num('Edge wall up', IP('base.rimUp'), 'mm', { min: 0 })}${b.sink > 0 || b.rimUp > 0 ? num('Edge width', IP('base.lip'), 'mm', { min: 0 }) : ''}${b.form === 'cup' ? num('Skirt length', IP('base.skirt'), 'mm', { min: 0.3 }) + num('Skirt wall', IP('base.wall'), 'mm', { min: 0.3 }) : ''}${b.form === 'stem' ? num('Stem Ø', IP('base.stemD'), 'mm', { min: 0.5 }) + num('Stem length', IP('base.stemLen'), 'mm', { min: 0.3 }) : ''}</div>
      ${zone ? '<div class="hint"><b>Diameter</b> scales the whole pattern. Then <b>Centre Ø</b> sets the solid middle inside the openings (the bolts, the nut and the raised centre grow with it) and <b>Outer ring</b> the solid band round them: the openings stretch between the two.</div>' : ''}
      <label class="f">Face</label><div class="seg wide">${segBtn(IP('base.faceForm'), 'round', 'Round dish')}${segBtn(IP('base.faceForm'), 'cone', 'Cone')}${segBtn(IP('base.faceForm'), 'dome', 'Dome')}</div>
      <div class="g2">${num(b.faceForm === 'dome' ? 'Dome height' : b.faceForm === 'cone' ? 'Cone depth' : 'Dish depth', IP('base.dish'), 'mm', { min: 0 })}</div>
      <div class="hint">Centre hole 0: closed. Face depth sinks the face into the insert, inside an edge; Edge wall up stands that edge higher, for a deep wheel. A cone falls to the centre (a concave wheel), a dome rises (a moon disc). ${b.form === 'stem' ? 'A spider is only its pattern: the ring beyond the spokes is taken away, and the stem goes into the wheel’s centre bore.' : ''}</div>`, { n: 3 });
    // 4. The raised centre, with its switch in the header.
    const hub = hubProfile(b);
    h += sec(K('hub'), 'Raised centre', b.hubOn ? `${f2(b.hubUp)} · Ø${f2(b.hubD)} · ${b.hubEdge === 'square' ? 'square' : `${b.hubEdge === 'round' ? 'round' : 'chamfer'} ${f2(b.hubEdgeSize)}`}` : 'off', `
      <div class="g2">${num('Height', IP('base.hubUp'), 'mm', { min: 0 })}${num('Diameter', IP('base.hubD'), 'mm', { min: 0.3 })}</div>
      <div class="seg wide">${[['square', 'Square'], ['round', 'Rounded'], ['chamfer', 'Chamfered']].map(([v, t]) => segBtn(IP('base.hubEdge'), v, t)).join('')}</div>
      ${b.hubEdge !== 'square' ? `<div class="g2">${num(b.hubEdge === 'round' ? 'Radius' : 'Chamfer', IP('base.hubEdgeSize'), 'mm', { min: 0 })}</div>` : ''}
      <div class="hint">${hub ? 'Above the face. The layers work on it too: a nut sits on top of it, cut spokes run into it.' : 'Give it a height and a diameter to raise it.'}</div>`, { n: 4, sw: IP('base.hubOn') });
    // 5. The pattern's layers: the list, the chosen one's settings, and new ones.
    let lay = ins.layers.length ? `<div class="lyrs">${ins.layers.map((x, k) => `<div class="lyr ${k === i ? 'on' : ''}" data-act="inssel" data-i="${k}"><span class="n">${k + 1}</span><span class="t">${LAYER_NAMES[x.type]} <small>${esc(layerLine(x))}</small></span><span class="m">${MODE_NAMES[x.mode]}</span><button class="iconbtn" data-act="insdel" data-i="${k}" title="Remove this layer">${ico('x')}</button></div>`).join('')}</div>` : '<div class="note">No layers: a plain disc. Add one below, or start from a pattern under Design.</div>';
    if (L) {
      const depth = L.mode !== 'cut' ? num(L.mode === 'raise' ? 'Height' : 'Depth', LP('h'), 'mm', { min: 0.05 }) : '';
      lay += `<div class="lyr-ed"><div class="t">Layer ${i + 1} · ${LAYER_NAMES[L.type]}</div>${L.type === 'nuts' ? '' : `<div class="seg wide">${MODES.map((x) => segBtn(LP('mode'), x, MODE_NAMES[x])).join('')}</div>`}`;
      if (L.type === 'spokes') lay += `<div class="g2">${num('Spokes', LP('count'), '', { min: 1, max: 48, int: true })}${num('Bend', LP('curve'), '°', { min: -120, max: 120 })}${num('From radius', LP('hub'))}${num('To radius', LP('rim'))}${num('Width at hub', LP('wHub'), 'mm', { min: 0.05 })}${num('Width at rim', LP('wRim'), 'mm', { min: 0.05 })}${num('Split gap', LP('split'), 'mm', { min: 0 })}${depth}${num('Round corners', LP('round'), 'mm', { min: 0 })}${num('Twist', LP('twist'), 'mm', { min: 0 })}</div>
        <div class="seg wide">${segBtn(LP('tip'), 'square', 'Square ends')}${segBtn(LP('tip'), 'round', 'Round ends')}</div>${chk('Crossed: a second set bent the other way, for a mesh', LP('crossed'))}
        <div class="hint">The spokes are what stays; the gaps between them are ${L.mode === 'cut' ? 'cut through' : L.mode === 'recess' ? 'sunk in' : 'raised'}. Split gap 0: single spokes. Round corners rounds the windows between them (Fuchs, Minilite). Twist lowers each spoke's leading edge, as a fan blade. Round ends suit a spider, whose spokes stand free.</div>`;
      if (L.type === 'holes') lay += `<div class="seg wide">${[['round', 'Round'], ['slot', 'Slot'], ['window', 'Window'], ['arc', 'Arc']].map(([v, t]) => segBtn(LP('shape'), v, t)).join('')}</div><div class="g2">${num('Holes', LP('count'), '', { min: 1, max: 48, int: true })}${num('At radius', LP('at'))}${num(L.shape === 'round' ? 'Size' : 'Width', LP('size'), 'mm', { min: 0.1 })}${L.shape !== 'round' ? num('Length', LP('len'), 'mm', { min: 0.1 }) : ''}${depth}${L.shape !== 'round' ? num('Round corners', LP('round'), 'mm', { min: 0 }) : ''}</div>${L.shape === 'arc' ? '<div class="hint">An arc slot follows its circle: the kidney-shaped windows of a Halibrand, or the slots of a steel wheel.</div>' : ''}`;
      if (L.type === 'ring') lay += `<div class="g2">${num('Radius', LP('r'))}${num('Width', LP('w'), 'mm', { min: 0.05 })}${depth}</div>`;
      if (L.type === 'bolts') lay += `<div class="g2">${num('Studs', LP('count'), '', { min: 0, max: 24, int: true })}${num('On radius', LP('pcd'))}${num('Stud size', LP('d'), 'mm', { min: 0.05 })}${depth}</div>${L.count > 0 ? `<div class="seg wide">${segBtn(LP('head'), 'round', 'Round studs')}${segBtn(LP('head'), 'hex', 'Hex bolt heads')}</div>` : ''}
        <div class="seg wide">${[['none', 'No nut'], ['hex', 'Hex nut'], ['lock', 'Centre lock'], ['spinner', 'Spinner']].map(([v, t]) => segBtn(LP('nut'), v, t)).join('')}</div>
        ${L.nut !== 'none' ? `<div class="g2">${num(L.nut === 'spinner' ? 'Middle Ø' : 'Nut size', LP('nutD'), 'mm', { min: 0.2 })}${L.nut === 'spinner' ? num('Ears', LP('ears'), '', { min: 2, max: 4, int: true }) + num('Ear length', LP('earLen'), 'mm', { min: 0.1 }) : ''}</div>` : ''}
        ${L.nut === 'spinner' ? chk('Print the spinner apart, on two pegs', LP('apart')) + (L.apart ? `<div class="g2">${num('Peg Ø', LP('pegD'), 'mm', { min: 0.2 })}${num('Peg length', LP('pegLen'), 'mm', { min: 0.2 })}</div><div class="hint">Apart, the spinner is a part of its own, as high as this layer: print it in another colour or on a resin printer, then push its pegs into the holes in the face and glue it. <b>Export the set of 4</b> writes the spinners as a file of their own.</div>` : '<div class="hint">A knock-off spinner, raised from the face with the insert. Tick above to print it apart.</div>') : ''}
        <div class="hint">Studs 0: a nut only.</div>`;
      if (L.type === 'nuts') lay += `<div class="seg wide">${[1, 3, 4, 5, 6, 8].map((c) => `<button class="${L.count === c ? 'on' : ''}" data-act="tile" data-path="${LP('count')}" data-v="${c}" data-num="1">${c === 1 ? 'Centre nut' : c}</button>`).join('')}</div>
        <div class="g2">${num('Nuts', LP('count'), '', { min: 1, max: 8, int: true })}${L.count > 1 ? num('On radius', LP('pcd'), 'mm', { min: 0 }) : ''}${num(L.nutShape === 'hex' ? 'Size (across flats)' : 'Diameter', LP('d'), 'mm', { min: 0.1 })}${num('Height', LP('h'), 'mm', { min: 0.05 })}</div>
        <div class="seg wide">${segBtn(LP('nutShape'), 'hex', 'Hex nuts')}${segBtn(LP('nutShape'), 'round', 'Round nuts')}</div>
        ${chk('The end of the stud showing', LP('stud'))}${L.stud ? `<div class="g2">${num('Stud Ø', LP('studD'), 'mm', { min: 0.05 })}${num('Stud out of the nut', LP('studH'), 'mm', { min: 0.02 })}</div>` : ''}
        <div class="hint">One nut is a big centre nut; two to eight stand round the middle on the circle you set, the first straight up. They sit on the face, or on the raised centre where they lie on it.</div>`;
      if (L.type === 'draw') lay += `<div class="g2">${num('Copies round', LP('count'), '', { min: 1, max: 48, int: true })}${depth}${num('Round corners', LP('round'), 'mm', { min: 0 })}</div>
        <div class="hint">Drag the points of the shape in the view; it is copied round the insert. <b>One segment</b> (above the view) shows the wedge it should stay in. Or import an SVG: its first shape is fitted into the segment.</div>
        <div class="row">${state.insPt != null ? `<span class="muted">Point ${state.insPt + 1}</span>` : ''}<button class="btn sm ghost" data-act="insptadd">${ico('plus')}Add a point</button><button class="btn sm ghost" data-act="insptdel" ${L.points.length > 3 ? '' : 'disabled'}>${ico('trash')}Remove point</button><button class="btn sm ghost" data-act="inssvg">${ico('import')}Import SVG…</button></div>`;
      lay += `<div class="row"><button class="btn sm ghost" data-act="insmove" data-v="-1" ${i > 0 ? '' : 'disabled'}>Move up</button><button class="btn sm ghost" data-act="insmove" data-v="1" ${i < ins.layers.length - 1 ? '' : 'disabled'}>Move down</button></div></div>`;
    }
    lay += `<div class="ins-add"><span class="muted">Add</span>${LAYER_TYPES.map((t) => `<button class="btn sm ghost" data-act="insadd" data-t="${t}">${ico('plus')}${LAYER_NAMES[t]}</button>`).join('')}</div>
      <div class="hint">Layers are made in order, top of the list first: a layer further down works on what the ones before it left.</div>`;
    h += sec(K('layers'), 'Pattern layers', ins.layers.length ? `${ins.layers.length} · ${[...new Set(ins.layers.map((x) => LAYER_NAMES[x.type].toLowerCase()))].join(', ')}` : 'none', lay, { n: 5, open: true });
  }
  // The last: printing and export.
  h += sec(K('print'), 'Print & export', `${m || !ins.faceDown ? 'face up' : 'face down'} · set of 4`, `
    ${m ? '<div class="hint">Printed as it stands: the flat back on the bed, the face up.</div>' : chk('Print face down (the face needs to be flat)', IP('faceDown'))}
    ${directional(ins) ? chk('Mirror the left-hand pair', IP('mirror')) : ''}
    <div class="hint">${!directional(ins) ? 'The set is two rear and two front inserts on one plate.' : ins.mirror !== false ? 'This pattern turns one way, so the set has two of it and two mirrored, one for each side of the car.' : 'This pattern turns one way; all four are the same, so the two sides of the car turn opposite ways.'} Small details print best with a 0.25 mm nozzle, or on a resin printer.</div>
    <div class="row"><button class="btn primary" data-act="exportinserts">${ico('export')}Export the set of 4</button><button class="btn sm ghost" data-act="tool" data-tool="insertRing">${ico('coupon')}Calibration ring</button></div>
    <div class="row"><button class="btn sm ghost" data-act="inscar">${ico('car')}See it on the car</button><button class="btn sm ghost" data-act="library" data-kind="insert">${ico('library')}Library…</button></div>`, { n: m ? 4 : 6 });
  return h;
};
// The inserts you saved in the library, for the gallery's My library folder: fetched when the folder opens.
function loadInsLib() {
  if (state.insLibBusy) return;
  state.insLibBusy = true;
  library.list().then((list) => { state.insLib = list.filter((x: LibItem) => x.kind === 'insert' && !x.builtin); })
    .catch(() => { state.insLib = []; })
    .finally(() => { state.insLibBusy = false; if (state.tool === 'insertRear' || state.tool === 'insertFront') renderPanel(); });
}
// ------------------------------------------------------------ one-piece chassis
const OP_TEXT: Record<string, string> = {
  main: 'The sizes most chassis need. The settings that follow these, and every other size, are on the part pages.',
  plate: 'The floor: narrow at the front and the back, the side pans full width in the middle, and the walls along the sides.',
  guide: 'A round post for the guide, joined to the motor bay by a spine with room for the front axle.',
  front: 'Two eyes each side, each with a round seat and two small key slots so a bushing cannot turn. Rails join them to the side walls.',
  motor: 'An inline motor lying in an oval cradle; the floor is open under it, so the motor sits low. A wall at each end, with a slot for the shaft.',
  gear: 'Room for the crown gear on the rear axle, with a ramp down from the motor bay and a slot through the floor.',
  rear: 'As the front: two eyes each side. The wheelbase sets where they are, and the gear well and the end of the plate move with them.',
  mounts: 'Holes through the side pans for the body; one pair can stand on a boss.',
};
// Peter's settings read by the names in a path ("rear.wheelbase").
type PeterByName = Record<string, Record<string, number | number[]>>;
// A setting's name, with its part when the name alone does not say it: "Rear axle: axle height".
const opLabel = (path: string) => { if (path === 'mounts.at') return 'Body mount holes'; const [pt, k] = path.split('.'), main = MAIN_FIELDS.find(([q]) => q === path); return main ? main[1] : `${ONE_PIECE_NAMES[pt]}: ${(ONE_PIECE_FIELDS[pt]?.find((f) => f[0] === k)?.[1] ?? k).replace(/^./, (c) => c.toLowerCase())}`; };
const PANEL_ONEPIECE = (d: Design) => {
  const P = d.onePiece;
  if (!P) return PANELS.check(d);
  const part = opPart(), changed = changedFromPeter(P), inPage = (c: string) => (part === 'main' ? MAIN_FIELDS.some(([q]) => q === c) || c === 'mounts.at' : c.startsWith(part + '.')), mine = changed.filter(inPage);
  let h = head('One piece', OP_NAMES[part], OP_TEXT[part]);
  h += `<div class="note ${changed.length ? 'warn' : 'ok'}">${changed.length ? `Changed from Peter's design: ${changed.length} setting${changed.length > 1 ? 's' : ''}.` : "Exactly Peter's design."} <button class="btn sm ghost" data-act="opreset" ${changed.length ? '' : 'disabled'}>Back to Peter's</button></div>`;
  // Settings measured from the plate's front turn to the rear axle with it chosen as zero (the rear axle stands at front.at + wheelbase).
  const opAx = P.front.at + P.rear.wheelbase;
  // One setting: measured from the rear axle when that is the zero, greyed out while it follows another, with its link button.
  const field = (path: string, label: string) => {
    const [pt, k] = path.split('.'), link = linkOf(path), linked = isLinked(P, path), along = (/from the front$/.test(label) && pt !== 'front') || path === 'motor.from';
    const tag = link ? ` <button class="linkbtn ${linked ? 'on' : ''}" data-act="oplink" data-path="${path}" aria-pressed="${linked}" title="${linked ? `Follows ${esc(opLabel(link[1]))}. Click to set it yourself.` : `Set by hand. Click to make it follow ${esc(opLabel(link[1]))} again.`}">${ico('link')}</button>` : '';
    return num(path === 'motor.from' && rearZero() ? 'Cradle starts, from the rear axle' : label, `onePiece.${pt}.${k}`, 'mm', { ...(along ? { ax: opAx } : { min: 0 }), link: tag, dis: linked });
  };
  // The motor: picking one fits the cradle to it. The motors are the library's, built-in and your own.
  if (part === 'main' || part === 'motor') h += sel('Motor', 'drivetrain.motor', choicesFor(d, 'motor')) + `<div class="row"><button class="btn sm ghost" data-act="library" data-kind="motor">${ico('library')}Motors in the library</button></div>`;
  if (part === 'main') {
    h += `<div class="g2">${MAIN_FIELDS.map(([path, label]) => field(path, label)).join('')}</div>`;
    h += `<label class="f">${zl('Body mount holes, from the front')}</label><div class="g2">${P.mounts.at.map((_, i) => num(`Hole ${i + 1}`, `onePiece.mounts.at.${i}`, 'mm', { ax: opAx })).join('')}</div>`;
    const links = LINKS.filter(([to]) => isLinked(P, to)).length;
    h += `<div class="note">${links} setting${links === 1 ? '' : 's'} on the part pages follow${links === 1 ? 's' : ''} these, marked ${ico('link')}: the side walls and the motor cradle start with the side pans, the rear plate, axle height and seats are the front's, and the guide spine is as high as the post.</div>`;
  } else {
    // The part's main and linked settings first; the rest folded away under More settings.
    const top = ONE_PIECE_FIELDS[part].filter(([k]) => MAIN_FIELDS.some(([q]) => q === `${part}.${k}`) || linkOf(`${part}.${k}`)), more = ONE_PIECE_FIELDS[part].filter((f) => !top.includes(f));
    const open = more.some(([k]) => mine.includes(`${part}.${k}`));
    if (top.length) h += `<div class="g2">${top.map(([k, label]) => field(`${part}.${k}`, label)).join('')}</div>`;
    if (more.length) h += S('more', 'More settings', `${more.length} setting${more.length === 1 ? '' : 's'}${more.some(([k]) => mine.includes(`${part}.${k}`)) ? ' · changed' : ''}`, `<div class="g2">${more.map(([k, label]) => field(`${part}.${k}`, label)).join('')}</div>`, { open });
  }
  if (part === 'mounts') {
    h += `<label class="f">${zl('Holes, from the front')}</label><div class="g2">${P.mounts.at.map((_, i) => num(`Hole ${i + 1}`, `onePiece.mounts.at.${i}`, 'mm', { ax: opAx })).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="opmount" data-v="1" ${P.mounts.at.length < 6 ? '' : 'disabled'}>${ico('plus')}Add a hole</button><button class="btn sm ghost" data-act="opmount" data-v="-1" ${P.mounts.at.length ? '' : 'disabled'}>${ico('trash')}Remove the last</button></div>
      <label class="f">Boss under</label><div class="seg wide"><button class="${P.mounts.boss < 0 ? 'on' : ''}" data-act="setfix" data-path="onePiece.mounts.boss" data-v="-1">None</button>${P.mounts.at.map((_, i) => `<button class="${P.mounts.boss === i ? 'on' : ''}" data-act="setfix" data-path="onePiece.mounts.boss" data-v="${i}">Hole ${i + 1}</button>`).join('')}</div>`;
  }
  if (part === 'rear') h += `<div class="note">At 1/43 a ${f2(P.rear.wheelbase)} mm wheelbase is ${f2((P.rear.wheelbase * 43) / 1000)} m on the real car. The rear axle stands at the middle of the rear tyres (Car › Wheels and axles), and the chassis rides ${f2(rideHeight(P, d.car.rear.tyreD))} mm above the track.</div>`;
  if (part === 'motor') h += `<div class="note">Peter drew the cradle for a short slimline motor (FF-030). Picking a motor sets the cradle's length, width and height and the shaft slot to it, with the room Peter's cradle gives an FF-030; the back wall stays put, so a longer motor reaches further forward. You can still change every size by hand.</div>`;
  if (mine.length) h += `<div class="note">Peter's: ${mine.map((c) => { const [pt, k] = c.split('.'); return `${esc(opLabel(c))} ${Array.isArray((PETER as unknown as PeterByName)[pt][k]) ? ((PETER as unknown as PeterByName)[pt][k] as number[]).join(', ') : f2((PETER as unknown as PeterByName)[pt][k] as number)}`; }).join(' · ')} ${part === 'main' ? '' : `<button class="btn sm ghost" data-act="opreset" data-part="${part}">Back to Peter's for this part</button>`}</div>`;
  h += `<div class="note">${esc(P.name)}${P.name === PETER.name ? " was designed by Peter (SlotForum) and is included with the designer's permission." : ", from Peter's 1:43 Chassis by Peter (SlotForum)."}</div>`;
  return h;
};
// The parts of a one-piece chassis, in the list on the right.
function opSteps() {
  const P = state.design.onePiece!, changed = changedFromPeter(P);
  $('#tabs').innerHTML = `<button class="on">Parts · ${ONE_PIECE_PARTS.length}</button>`;
  $('#steps').innerHTML = OP_PAGES.map((part, i) => {
    const n = changed.filter((c) => (part === 'main' ? MAIN_FIELDS.some(([q]) => q === c) || c === 'mounts.at' : c.startsWith(part + '.'))).length;
    return `<div class="sp ${opPart() === part && opMode() ? 'cur' : ''}" data-act="tool" data-tool="op-${part}"><span class="n">${i ? i : '•'}</span><span class="t">${OP_NAMES[part]}<small>${n ? `${n} changed from Peter's` : "as Peter's"}</small></span><span></span></div>`;
  }).join('');
}
// A one-piece chassis from above, as it stands on the car (front axle at x = 0), with the chosen part marked.
function onePieceSVG() {
  const d = state.design, P = d.onePiece!, L = opLayout(P), built = state.built?.top, parts = partsLayout(d), s = summary(d);
  const X = (y: number) => y - P.front.at, half = Math.max(s.width / 2, P.plate.panW / 2);
  const vb = [s.minX - 12, -half - 14, s.maxX - s.minX + 24, 2 * half + 28];
  const out: string[] = [];
  if (built) out.push(`<path class="plate fill" fill-rule="evenodd" d="${ringPath(built.chassis)}"/>`);
  if (state.show.parts) {
    out.push('<g class="lay-parts" pointer-events="none">');
    for (const a of parts.axles) out.push(`<line class="part line" x1="${a.x}" y1="${-a.half}" x2="${a.x}" y2="${a.half}"/>`);
    for (const w of parts.wheels) out.push(`<rect class="part" x="${w.x - w.d / 2}" y="${w.y - w.w / 2}" width="${w.d}" height="${w.w}" rx="2"/>`);
    out.push(rotRect(parts.motor.x, parts.motor.y, parts.motor.length, parts.motor.width, 0, 'part'));
    out.push(`<line class="part line" x1="${parts.shaft.x0}" y1="0" x2="${parts.shaft.x1}" y2="0"/>`);
    out.push(`<rect class="part gear" x="${parts.gear!.x - parts.gear!.d / 2}" y="${parts.gear!.y - parts.gear!.width / 2}" width="${parts.gear!.d}" height="${parts.gear!.width}" rx=".6"/>`);
    out.push('</g>');
  }
  if (opMode()) {
    const part = opPart(), r = (y0: number, y1: number, x0: number, x1: number) => `<rect class="op-sel" x="${X(y0)}" y="${x0}" width="${y1 - y0}" height="${x1 - x0}"/>`, c = (y: number, x: number, dd: number) => `<circle class="op-sel" cx="${X(y)}" cy="${x}" r="${dd / 2}"/>`;
    const pl = P.plate, f = P.front, re = P.rear, m = P.motor, mt = P.mounts, both = (fn: (sg: number) => string) => [fn(1), fn(-1)].join('');
    const mark = ({
      main: r(pl.arcAt, L.panTo, -pl.frontW / 2, pl.frontW / 2) + r(pl.panFrom, L.panTo, -pl.panW / 2, pl.panW / 2) + r(L.panTo, pl.length, -pl.rearW / 2, pl.rearW / 2),
      plate: r(pl.arcAt, L.panTo, -pl.frontW / 2, pl.frontW / 2) + r(pl.panFrom, L.panTo, -pl.panW / 2, pl.panW / 2) + r(L.panTo, pl.length, -pl.rearW / 2, pl.rearW / 2),
      guide: c(P.guide.at, 0, P.guide.d) + r(P.guide.at, L.bellFrom - m.frontWall, -P.guide.spineW / 2, P.guide.spineW / 2),
      front: both((sg) => r(L.frontY - f.outer / 2, L.frontY + f.outer / 2, sg > 0 ? f.inner : -f.inner - f.thick, sg > 0 ? f.inner + f.thick : -f.inner)),
      motor: r(L.bellFrom, L.bayTo + m.rearWall, -m.width / 2, m.width / 2),
      gear: r(L.wellFrom, pl.length - pl.back, -(pl.rearW / 2 - pl.wall), pl.rearW / 2 - pl.wall),
      rear: both((sg) => r(L.rearY - re.outer / 2, L.rearY + re.outer / 2, sg > 0 ? re.inner : -re.inner - re.thick, sg > 0 ? re.inner + re.thick : -re.inner)),
      mounts: mt.at.map((y) => both((sg) => c(y, sg * mt.x, mt.hole + 1))).join(''),
    } as Record<string, string>)[part];
    out.push(mark);
  }
  const dy = half + 7, words = `<path class="dim" d="M0 ${dy}H${d.car.wheelbase}M0 ${dy - 1}v2M${d.car.wheelbase} ${dy - 1}v2"/><text class="lbl" x="${d.car.wheelbase / 2}" y="${dy + 4}" text-anchor="middle">wheelbase ${f2(d.car.wheelbase)}</text>`;
  const svg = $('#topview');
  placeView(svg, vb);
  svg.innerHTML = carMap(out.join('')) + words;
  if (opMode()) onePieceSide();
}
// A raid chassis from above, and from the side in the inset. The list of its pages, with what differs from a new one.
function raidSteps() {
  const n = raidUI.changedPages(state.design);
  $('#tabs').innerHTML = `<button class="on">Parts · ${RAID_PAGES.length - 1}</button>`;
  $('#steps').innerHTML = RAID_PAGES.map(([id, name], i) => `<div class="sp ${state.tool === `raid-${id}` ? 'cur' : ''}" data-act="tool" data-tool="raid-${id}"><span class="n">${i || '•'}</span><span class="t">${name}<small>${n[id] ? `${n[id]} changed` : 'as it started'}</small></span><span></span><span></span></div>`).join('');
}
function raidSVG() {
  const d = state.design, built = state.built?.top, parts = partsLayout(d), s = summary(d), half = s.width / 2, wb = d.car.wheelbase, out: string[] = [];
  const vb = [s.minX - 14, -half - 14, s.maxX - s.minX + 28, 2 * half + 28];
  if (built) out.push(`<path class="plate fill" fill-rule="evenodd" d="${ringPath(built.chassis)}"/>`);
  if (state.show.parts) {
    const bar = (x: number, y: number, w: number, h: number, cls = 'part') => `<rect class="${cls}" x="${round(x - w / 2, 2)}" y="${round(y - h / 2, 2)}" width="${round(w, 2)}" height="${round(h, 2)}" rx=".6"/>`, m = parts.motor, flat = m.angle === 0 || m.angle === 180;
    out.push('<g class="lay-parts" pointer-events="none">');
    for (const a of parts.axles) out.push(`<line class="part line" x1="${a.x}" y1="${-a.half}" x2="${a.x}" y2="${a.half}"/>`);
    for (const w of parts.wheels) out.push(`<rect class="part" x="${w.x - w.d / 2}" y="${w.y - w.w / 2}" width="${w.d}" height="${w.w}" rx="2"/>`);
    out.push(bar(m.x, m.y, flat ? m.length : m.width, flat ? m.width : m.length), `<line class="part line" x1="${parts.shaft.x0}" y1="${parts.shaft.y0}" x2="${parts.shaft.x1}" y2="${parts.shaft.y1}"/>`);
    if (parts.gear) out.push(bar(parts.gear.x, parts.gear.y, parts.gear.d, parts.gear.width, 'part gear'));
    for (const q of parts.discs ?? []) out.push(bar(q.x, q.y, q.d, q.w, 'part gear'));
    out.push('</g>');
  }
  const dy = half + 7, svg = $('#topview');
  placeView(svg, vb);
  svg.innerHTML = carMap(out.join('')) + `<path class="dim" d="M0 ${dy}H${wb}M0 ${dy - 1}v2M${wb} ${dy - 1}v2"/><text class="lbl" x="${wb / 2}" y="${dy + 4}" text-anchor="middle">wheelbase ${f2(wb)}</text>`;
  raidInset();
}
function raidInset() {
  const host = $('#insec');
  if (host && state.design.raid && !partMode() && state.view === 'top') host.innerHTML = `<div class="top"><span class="eyebrow">From the side</span><span class="muted">${f2(state.design.car.clearance)} up</span></div>${raidUI.sideDrawing(state.design)}`;
}
// The one-piece chassis from the side, in the inset: the axles, the motor and the ride height.
function onePieceSide() {
  const host = $('#insec');
  if (!host) return;
  const d = state.design, P = d.onePiece!, L = opLayout(P), ride = rideHeight(P, d.car.rear.tyreD), parts = partsLayout(d), X = (y: number) => y - P.front.at;
  const pl = P.plate, top = Math.max(P.front.height + P.front.outer / 2, pl.wallH) + ride + 1;
  let s = `<path class="track" d="M${X(-2)} 0H${X(pl.length + 2)}"/>`;
  for (const w of parts.wheels.filter((q) => q.y > 0)) s += `<circle class="part" cx="${w.x}" cy="${-w.z}" r="${w.d / 2}"/>`;
  s += `<rect class="plate fill" x="${X(0)}" y="${-(ride + pl.panT)}" width="${pl.length}" height="${pl.panT}"/>`;
  s += `<rect class="plate fill" x="${X(pl.wallFrom)}" y="${-(ride + pl.wallH)}" width="${pl.length - pl.wallFrom}" height="${pl.wallH}"/>`;
  s += `<rect class="plate fill" x="${X(P.guide.at - P.guide.d / 2)}" y="${-(ride + P.guide.h)}" width="${P.guide.d}" height="${P.guide.h}"/>`;
  for (const [y, e] of [[L.frontY, P.front], [L.rearY, P.rear]] as const) s += `<circle class="plate fill" cx="${X(y)}" cy="${-(ride + e.height)}" r="${e.outer / 2}"/><circle class="hole" cx="${X(y)}" cy="${-(ride + e.height)}" r="${e.hole / 2}"/>`;
  const m = parts.motor;
  s += `<rect class="part" x="${m.x - m.length / 2}" y="${-(m.z + m.height / 2)}" width="${m.length}" height="${m.height}" rx="1"/>`;
  const W = X(pl.length + 3) - X(-3);
  host.innerHTML = `<div class="top"><span class="eyebrow">From the side</span><span class="muted">${f2(ride)} up</span></div><svg viewBox="${X(-3)} ${-top - 9} ${W} ${top + 11}">${s}</svg>
    <div class="muted ins-sec">Axles ${f2(P.front.height)} / ${f2(P.rear.height)} above the underside · tyres Ø${f2(d.car.front.tyreD)} / Ø${f2(d.car.rear.tyreD)}</div>`;
}

const PANEL_RING = (d: Design) => {
  const ins = d.inserts, sizes = ringSizes(ins.ring), mid = (RING_COUNT - 1) / 2;
  const ends = ins.same ? [['rear', 'Which one fitted?']] : [['rear', 'Which one fitted the rear wheels?'], ['front', 'Which one fitted the front wheels?']];
  return head('Inserts', 'Calibration ring', `${RING_COUNT} plain discs round a middle size you set. Press each into your wheel: the one that goes in firmly and stays is the size to print.`) +
    S('discs', 'The discs', `${RING_COUNT} from Ø${f2(sizes[0])} to Ø${f2(sizes.at(-1))}`, `<div class="g2">${num('Middle disc (your best guess)', 'inserts.ring.centre', 'mm', { min: 2, max: 50 })}${num('Step between discs', 'inserts.ring.step', 'mm', { min: 0.01, max: 0.5 })}</div>
    <div class="row"><button class="btn sm ghost" data-act="insringfrom" data-k="rear">Use the ${ins.same ? 'insert' : 'rear insert'}'s size (Ø${f2(ins.rear.base.od)})</button>${ins.same ? '' : `<button class="btn sm ghost" data-act="insringfrom" data-k="front">Use the front's (Ø${f2(ins.front.base.od)})</button>`}</div>
    <div class="kv">${sizes.map((s, i) => `<span>Disc ${i + 1}${i === mid ? ' (middle)' : ''}</span><b>Ø${f2(s)}</b>`).join('')}</div>
    <button class="btn primary" data-act="exportring">${ico('export')}Export the calibration ring</button>`, { open: true }) +
    S('fitted', 'Which one fitted', '', `${ends.map(([k, t]) => `<label class="f">${t}</label><div class="seg wide">${sizes.map((s, i) => `<button data-act="insring" data-k="${k}" data-v="${s}" title="Ø${f2(s)}">${i + 1}</button>`).join('')}</div>`).join('')}`, { open: true }) + `
    <div class="note">Picking one sets ${ins.same ? 'the inserts' : 'that insert'} to the size of that disc, and the clearance to match the pocket. The list shows the sizes the ring is made with: set the middle size before you export it, and leave it while you try the discs.</div>`;
};


// ------------------------------------------------------------ rear wings
// The Wings menu has a workspace of its own, as Inserts does: the wing from behind and from the side
// in the view, its parts in the list on the right, and the wing alone in 3D.
const wingMode = () => state.menu === 'wings';
const partMode = () => insMode() || wingMode();
// Where the wing sits: on the body where there is one, with what was read from it. Worked out again only when
// the wing, the body or the wheelbase changed.
let seatCache: { key: string; seat: Seat } | null = null;
function wingSeat(): Seat {
  const d = state.design, body = bodyPlaced(), key = JSON.stringify([seatKey(d.wing), body.key, d.car.wheelbase]);
  if (seatCache?.key !== key) seatCache = { key, seat: seatWing(d.wing, body.placed, d.car.wheelbase) };
  return reseat(seatCache.seat, d.wing);
}
const wingKey = () => JSON.stringify([state.design.wing, state.design.printer.nozzle, state.design.rules.maxWidth, bodyPlaced().key, state.design.car.wheelbase]);
// Its checks: how it is built, and how it sits on the car.
function wingNotes(): Check[] {
  const d = state.design, c = state.wingBuilt, s = summary(d), rear = d.car.rear, inside = tyreInner(d, 'rear');
  const built: Check[] = c?.error ? [{ ok: false, title: 'The rear wing could not be built', text: c.error }] : c?.data?.notes ?? [];
  const nose = Math.min(s.minX, ...bodyPlaced().hull.map((p) => p[0]));
  return [...built, ...(d.wing.on ? wingCarChecks(d.wing, wingSeat(), { rear: d.car.wheelbase, tyreD: rear.tyreD, tyreIn: inside, tyreOut: inside + rear.tyreW, maxHeight: d.rules.maxHeight, maxLength: d.rules.maxLength, front: nose }) : [])];
}
let wingToken = 0, wingTimer = 0, wingAsked = '';
function rebuildWing(delay = 40) {
  if (!wingMode() && !state.design.wing.on) return;
  clearTimeout(wingTimer);
  wingTimer = setTimeout(async () => {
    const token = ++wingToken, key = wingKey();
    if (state.wingBuilt?.key !== key) {
      wingAsked = key;
      const seat = wingSeat();
      try {
        const data = await call('wing', { wing: seat.wing, ground: seat.ground, nozzle: state.design.printer.nozzle, maxWidth: state.design.rules.maxWidth });
        if (token !== wingToken) return void (wingAsked === key && (wingAsked = ''));
        state.wingBuilt = { key, data };
      } catch (e) {
        if (token !== wingToken) return void (wingAsked === key && (wingAsked = ''));
        state.wingBuilt = { key, error: (e as Error).message };
      }
      wingAsked = '';
      // Changed or undone while it was being built: build what is there now.
      if (key !== wingKey()) rebuildWing(0);
    }
    syncWing();
    renderStatus();
    renderCheckChip();
    // The notes in the panel come from the build. A field being typed in keeps its panel until it is left.
    if ((wingMode() || state.tool === 'check' || state.tool === 'g-check') && !pointerDown && !document.activeElement?.closest('#panel input, #panel select')) renderPanel();
  }, delay);
}
// The built wing in 3D: alone in Wings, or where it stands on the car.
function syncWing() {
  const d = state.design, mesh = state.wingBuilt?.data?.mesh ?? null;
  if (wingMode()) viewport!.setInsert(mesh);
  viewport!.setWing(d.wing.on || (wingMode() && state.insView.wingCar) ? mesh : null, [d.car.wheelbase + d.wing.px, d.wing.py, wingSeat().z]);
}
// The body from the side, as an outline: its highest and lowest place at every millimetre along the car.
let bodyLine: { key: string | null; line: XZ[] } = { key: null, line: [] };
function bodySide(): XZ[] {
  const { placed, key } = bodyPlaced();
  if (!placed) return [];
  if (bodyLine.key === key) return bodyLine.line;
  const p = placed.positions, t = placed.indices, hi = new Map<number, number>(), lo = new Map<number, number>();
  const see = (x: number, z: number) => { const k = Math.round(x); if (!(z <= hi.get(k)!)) hi.set(k, z); if (!(z >= lo.get(k)!)) lo.set(k, z); };
  for (let i = 0; i < t.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = t[i + e] * 3, b = t[i + ((e + 1) % 3)] * 3, n = Math.max(1, Math.ceil(Math.abs(p[b] - p[a])));
    for (let q = 0; q <= n; q++) see(p[a] + ((p[b] - p[a]) * q) / n, p[a + 2] + ((p[b + 2] - p[a + 2]) * q) / n);
  }
  const xs = [...hi.keys()].sort((a, b) => a - b);
  bodyLine = { key, line: [...xs.map((x): XZ => [x, hi.get(x)!]), ...xs.reverse().map((x): XZ => [x, lo.get(x)!])] };
  return bodyLine.line;
}
// While something is dragged the drawing keeps its scale, so that what is dragged stays under the mouse.
let wingHold: { layout: ReturnType<typeof wingDrawing>['layout']; handle: string } | null = null;
function wingSVG() {
  const d = state.design, svg = $('#topview'), s = summary(d), r = (w: 'front' | 'rear') => d.car[w].tyreD / 2;
  const drawn = wingDrawing({
    seat: wingSeat(), tool: state.tool, point: state.wingPt, drag: wingHold?.handle ?? null,
    car: { rear: d.car.wheelbase, clearance: d.car.clearance, wheels: [{ x: 0, r: r('front') }, { x: d.car.wheelbase, r: r('rear') }], plate: [s.minX, s.maxX], body: bodySide() },
  }, wingHold?.layout);
  if (!wingHold) placeView(svg, drawn.layout.viewBox);
  svg.innerHTML = drawn.html;
  return drawn.layout;
}
// Its weight, in the material of each part.
function wingGrams() {
  const c = state.wingBuilt?.data, d = state.design;
  if (!c) return null;
  const of = (id: string) => (id === 'tpu' ? TPU : (MATERIALS as Record<string, { name: string; density: number }>)[id]) ?? TPU, g = (v: number, id: string) => `${((v / 1000) * of(id).density).toFixed(2)} g in ${of(id).name}`;
  const body = wingMaterial(d.wing, d.printer.material), leg = legMaterialOf(d.wing, d.printer.material), legs = c.legVolume ?? 0;
  return { wing: g(c.volume - legs, body), legs: g(legs, leg), total: ((c.volume - legs) / 1000) * of(body).density + (legs / 1000) * of(leg).density };
}
function wingLights() {
  const c = state.wingBuilt, notes = wingNotes();
  if (c?.error) return `<span><i class="dot bad"></i>${esc(c.error)}</span>`;
  const bad = notes.filter((n) => !n.ok && !n.soft).length, soft = notes.filter((n) => !n.ok && n.soft).length, shown = notes.filter((n) => !n.ok).slice(0, 2);
  return (shown.length ? shown : notes.slice(0, 1)).map((n) => `<span><i class="dot ${n.ok ? 'ok' : n.soft ? 'w' : 'bad'}"></i>${esc(n.title)}</span>`).join('') +
    `<span><i class="dot ${bad ? 'bad' : soft ? 'w' : 'ok'}"></i>${c?.data ? (bad ? `${bad} problem${bad > 1 ? 's' : ''}` : `${wingGrams()!.total.toFixed(2)} g`) : 'Building…'}</span>`;
}
function wingSteps() {
  const w = state.design.wing;
  $('#tabs').innerHTML = `<button class="on">Rear wing · ${WING_TOOLS.length} steps</button>`;
  $('#steps').innerHTML = WING_TOOLS.map(([t, name], i) => `<div class="sp ${state.tool === t ? 'cur' : ''}" data-act="tool" data-tool="${t}"><span class="n">${i + 1}</span><span class="t">${name}<small>${esc(wingLine(t, w))}</small></span><span></span><span></span></div>`).join('');
}
const wingPanels = createWingPanels({ esc, ico, f1, f2, num, chk, sel, tiles, segBtn: (...a) => segBtn(...a), S, about, head, kv });
const wingPanel = (tool: string) => (d: Design) => wingPanels[tool](d, { notes: wingNotes(), seat: wingSeat(), grams: wingGrams(), scale: d.scale, printer: d.printer.material, point: state.wingPt, spares: d.wings, hasBody: !!bodyPlaced().placed, real: state.ui.wingReal });
// Picks an SVG drawing and hands over its outline.
function pickOutline(use: (pts: number[][], name: string) => void) {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.svg,image/svg+xml' });
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try { use(svgOutline(await file.text()), file.name); } catch (e) { toast((e as Error).message, true); }
  };
  input.click();
}
async function saveWing(test = false) {
  const { wing, ground } = wingSeat(), base = `${fileBase()} ${test ? 'wing test piece' : 'rear wing'}`;
  try {
    const p = await call('wingPrint', { wing, ground, test });
    if (test) {
      download(encodeSTL(layFlat(p.mesh), 'SlotForge Frame wing test piece'), `${base}.stl`, 'model/stl');
      return toast('Exported a test piece: one leg, and the piece of the wing it goes into.');
    }
    if (wing.apartFiles && p.files.length > 1) {
      // Every part once, with how often to print it in its name.
      const files: { name: string; mesh: Mesh; n: number }[] = [], same = (a: Mesh, b: Mesh) => a.positions.length === b.positions.length && a.positions.every((v, i) => Math.abs(v - b.positions[i]) < 0.002);
      for (const f of p.files as { name: string; mesh: Mesh }[]) { const twin = files.find((q) => same(q.mesh, f.mesh)); if (twin) twin.n += wing.copies; else files.push({ ...f, n: wing.copies }); }
      for (const f of files) download(encodeSTL(f.mesh, `SlotForge Frame ${f.name}`), `${base}, ${f.name}${f.n > 1 ? ` (print ${f.n})` : ''}.stl`, 'model/stl');
      return toast(`Exported the rear wing as ${files.length} files.`);
    }
    download(encodeSTL(layFlat(p.mesh), 'SlotForge Frame rear wing'), `${base}.stl`, 'model/stl');
    toast(p.pieces > 1 ? `Exported the rear wing in ${p.pieces} parts, laid out for printing.` : isTail(wing) ? 'Exported the tail in one piece, its underside down.' : 'Exported the rear wing in one piece, upside down for printing.');
  } catch (e) { toast((e as Error).message, true); }
}

// The seat settings the rear uprights and the front bearing uprights share. `th` is the key of the upright's thickness.
// A flanged bearing or bushing: any bearing can have one, set here or in the library.
const flangeRows = (f: Feature, p: SeatParams, b: ReturnType<typeof bearingOf>, front = false) => {
  const same = (k: 'flangeD' | 'flangeT') => b?.confirmed !== false && Math.abs((b?.[k] ?? -1) - p[k]) < 0.011;
  return chk('Flanged: the flange rests against the upright', P(f, 'flange')) + (p.flange ? `
      <div class="g2">${num('Flange diameter', P(f, 'flangeD'), 'mm', { min: 1, tag: ' ' + srcTag(same('flangeD')) })}${num('Flange thickness', P(f, 'flangeT'), 'mm', { min: 0.1, tag: ' ' + srcTag(same('flangeT')) })}</div>
      ${sel('Flange on the', P(f, 'flangeAt'), { out: 'Wheel side (takes the side load)', in: front ? 'Inside, towards the middle' : 'Motor side', both: 'Both sides (two flanges, the upright between them)' })}
      ${chk('Sink the flange into the upright', P(f, 'flangeRecess'))}
      ${p.flangeAt === 'both' ? '<div class="note">With <b>two flanges</b> the upright is held between them: make it as thick as the gap between the flanges. A snap-in holder lets the bearing go in from above.</div>' : ''}
      <div class="note">${p.flangeRecess ? `The flange sits in a recess ${f2(p.flangeT)} mm deep and Ø${f2(p.flangeD)} wide, flush with the face; the holder grows round it when it is bigger than the seat.` : `The flange stands ${f2(p.flangeT)} mm out of the face${p.flangeAt === 'out' ? (front ? ', towards the wheel' : ', so the gear moves out by as much') : front ? ', towards the middle' : ', towards the motor'}.`} The body goes in the seat as before.</div>` : '');
};
// An eccentric bushing, and a shoulder for a bearing without a flange.
const moreRows = (f: Feature, p: SeatParams, front = false) => `<div class="g2">${num('Eccentric offset (0: none)', P(f, 'ecc'), 'mm', { min: 0, max: 2 })}</div>
      ${p.ecc > 0 ? chk('A mark on each upright to set the bushing against', P(f, 'eccMark')) + `<div class="note">An <b>eccentric bushing</b> turns in its seat to set the axle ${f2(p.ecc)} mm higher or lower. Turn both the same way (their marks mirror each other), then glue them.</div>` : ''}
      ${chk(front ? 'A shoulder on the inside (for a bearing without a flange)' : 'A shoulder on the motor side (for a bearing without a flange)', P(f, 'shoulder'))}`;
const SEAT_TILES = [
  ['straight', 'Straight', '<path d="M8 21V11a9 9 0 0 1 18 0v10M5 21h24"/><path d="M13 7h8v8h-8z"/>'],
  ['sphere', 'Spherical', '<path d="M8 21V11a9 9 0 0 1 18 0v10M5 21h24"/><circle cx="17" cy="11" r="4.5"/><path d="M14.5 11h5"/>'],
];
const HOLDER_TILES = [
  ['closed', 'Closed', '<path d="M8 21V11a9 9 0 0 1 18 0v10M5 21h24"/><circle cx="17" cy="11" r="4"/>'],
  ['snap', 'Snap-in', '<path d="M8 21V11a9 9 0 0 1 5-8M26 21V11a9 9 0 0 0-5-8M5 21h24"/><path d="M13.5 8a4 4 0 1 0 7 0"/>'],
  ['clamp', 'Clamp', '<path d="M8 21V11a9 9 0 0 1 18 0v10M5 21h24"/><circle cx="17" cy="11" r="4"/><path d="M17 2v5"/>'],
];
const ballRows = (f: Feature, th: string) => `
      <div class="g2">${num('Ball diameter', P(f, 'ballD'), 'mm', { min: 1.5, tag: ' ' + srcTag(false) })}${num('Ball width (flat to flat)', P(f, 'ballW'), 'mm', { min: 0.5, tag: ' ' + srcTag(false) })}${num('Opening in the lip', P(f, 'opening'), 'mm', { min: 0.5 })}${num('Slits in the outer lip', P(f, 'slits'), '', { min: 0, int: true })}${num('Slit width', P(f, 'slitW'), 'mm', { min: 0.2 })}${num('Wall around the ball', P(f, 'wall'), 'mm', { min: 0.8 })}${num('Upright thickness', P(f, th), 'mm', { min: 1 })}</div>
      <div class="note">A <b>spherical bushing</b> (Slot.it CH14, Sloting Plus SP053025 and the like: a ball with flat sides) snaps into a round socket from the wheel side and tilts with the axle, so the two can never bind. The lip holds the ball: its opening is smaller than the ball, larger than the axle. 3.8 × 2 mm is Sloting Plus's published size; measure your own.</div>`;
const holderNote = (p: SeatParams) => `<div class="note ${p.holder === 'closed' ? 'ok' : 'warn'}">${p.holder === 'closed' ? '<b>Closed holders</b> are the strongest. Ream to fit and add a drop of glue.' : p.holder === 'snap' ? '<b>Snap-in holders</b> are only advised for PETG or nylon; they tend to crack in PLA.' : '<b>Clamp holders</b> are split at the top so they can be pinched or glued shut.'}</div>`;
const tubeNote = (ball: boolean, front: boolean) => `<div class="note">An <b>axle tube</b> (Sloting Plus Combi Plus, or brass tubing) runs through both uprights, so they stand as far apart as the tube is long (end to end). Its diameter is what runs between them. ${ball ? 'Ball ends (Combi Plus Monoblock) sit in the spherical sockets; the length is taken over the balls.' : 'Straight ends (Combi Plus EVO: a Ø4.6–5 mm seat) sit flush with the outside of the uprights; glue them in.'}${front ? '' : ' It cannot be used with an inline motor, whose crown gear sits between the uprights.'}</div>`;

// The uprights panel's rows for other gear sets: spare axle holes, or a sidewinder motor that slides.
function gearPlaceRows(d: Design, f: Feature<'uprights'>) {
  const p = f.params, side = d.drivetrain.layout === 'sidewinder', at = gearsAtPlaces(d) ?? [], wb = d.car.wheelbase;
  let h = `<label class="f">Room for other gear sets</label>` + tiles(P(f, 'gearMove'), [
    ['none', 'None', '<circle cx="17" cy="12" r="4"/>'],
    ['axle', 'Spare axle holes', '<circle cx="11" cy="12" r="3.5"/><circle cx="17" cy="12" r="3.5"/><circle cx="23" cy="12" r="3.5"/>'],
    ['motor', 'Motor slides', '<rect x="7" y="7" width="20" height="10" rx="2"/><path d="M4 12h4M26 12h4M5 10l-2 2 2 2M29 10l2 2-2 2"/>'],
  ], 3);
  if (p.gearMove === 'none') return h;
  if (p.gearMove === 'axle') h += `<div class="seg">${segBtn(P(f, 'axleForm'), 'holes', 'Separate holes')}${segBtn(P(f, 'axleForm'), 'slot', 'A slot with spacers')}</div>` + (p.axleForm === 'slot' ? `<div class="g2">${num('Spacers smaller than the slot, all round', P(f, 'spacerPlay'), 'mm', { min: 0, max: 1 })}</div>` : '');
  if (p.gearMove === 'motor' && !side) return h + '<div class="note warn">Only a sidewinder motor can slide for other gears: it moves across itself, in slots in its bulkheads. Inline and anglewinder motors would have to move along their own shaft; give them spare axle holes instead.</div>';
  h += `<div class="lst"><div class="hdr"><span></span><span>Farther apart (+) or closer (−), mm</span><span></span><span></span></div>
    ${p.offsets.map((o, i) => `<div class="li"><span class="n">${i + 1}</span><span class="num"><input data-path="${P(f, `offsets.${i}`)}" value="${f2(o)}"></span><span></span><button class="iconbtn" data-act="dellist" data-path="${P(f, 'offsets')}" data-i="${i}" title="Remove">${ico('x')}</button></div>`).join('')}</div>
    <div class="row"><button class="btn sm ghost" data-act="addoffset">${ico('plus')}Add a place</button></div>`;
  const others = gearsFor(d).filter((g) => g.id !== d.drivetrain.gear && Math.abs(gearShift(d, g)) > 0.15 && !p.offsets.some((o) => Math.abs(o - gearShift(d, g)) <= 0.15));
  if (others.length) h += `<div class="row">${others.map((g) => `<button class="btn sm ghost" data-act="addoffset" data-v="${gearShift(d, g)}" title="A place for this gear set">${ico('plus')}${esc(g.name.split(' · ')[0])} (${gearShift(d, g) > 0 ? '+' : ''}${f2(gearShift(d, g))})</button>`).join('')}</div>`;
  h += kv(at.map((q) => [`${q.offset > 0 ? '+' : ''}${f2(q.offset)}${p.gearMove === 'axle' ? ` · wheelbase ${f2(wb + q.offset)}` : ''}`, q.gears.length ? q.gears.map((g) => esc(g.name.split(' · ')[0])).join(', ') : 'no gear set in the library']));
  h += p.gearMove === 'axle'
    ? (p.axleForm === 'slot' ? '<div class="note">The seat becomes one slot along the car, from the nearest place to the farthest. For each place a set of spacers fills the slot ahead of and behind the bearing, so it cannot move: any change, however small. <b>Export › Pod STL</b> writes a set of spacers for each place; in 3D the set for the drawn place is fitted. The wheelbase changes with the axle; the checks are made with it where it is drawn.</div>'
      : '<div class="note">Each place gets the same seat as the drawn one, further back (+) or nearer the motor (−); the wheelbase changes with the axle. Seats need about their own size between their centres, so spare holes suit large changes only: for small ones, use a slot with spacers. The checks are made with the axle where it is drawn.</div>')
    : '<div class="note">The motor\'s screw holes and the openings for its bosses become slots across the bulkheads, as far as the places reach. Loosen the screws, slide the motor to the gears you fit, and tighten them.</div>';
  return h;
}
// Pod › Drivetrain: which wheels are driven and where the motor sits, and the settings each brings: the front
// motor and its drive shaft, the shaft supports, the front crown (four-wheel drive by shaft) and the belt.
// The motor's shaft as fitted: its length and where it is measured from, and the pinion on it.
function motorShaft(d: Design) {
  if (d.onePiece || d.raid || d.pod.imported) return '';
  const dt = d.drivetrain, m = motorOf(d), wall = find(d.pod, 'motorSeat')?.params.wall ?? 0, tail = shaftTail(d), back = backShaft(d);
  const pinion = dt.layout !== 'anglewinder' && !frontMotor(d);
  const btn = (act: string, text: string) => `<button class="btn sm ghost" data-act="${act}">${text}</button>`;
  return `<div class="g2">${num('Shaft length', 'drivetrain.shaftLen', 'mm', { value: round(shaftMeasured(d), 2), min: 0.5, max: 40 })}${sel('Measured from', 'drivetrain.shaftFrom', { can: 'The motor', back: 'The back of the bulkhead' })}
    ${pinion ? num('Pinion’s middle, from the can', 'drivetrain.pinionOn', 'mm', { value: round(m.pinionAt ?? m.shaftOut - 2.5, 2), min: 0, max: 40 }) : ''}${num('Room round the shaft end', 'drivetrain.tipRoom', 'mm', { min: 0, max: 5 })}
    ${shaftFour(d) ? '' : num('Shaft out of the endbell (0: none)', 'drivetrain.backLen', 'mm', { min: 0, max: 40 })}</div>
    ${typeof dt.shaftLen === 'number' || typeof dt.pinionOn === 'number' ? `<div class="row">${typeof dt.shaftLen === 'number' ? btn('libshaft', 'Library length') : ''}${typeof dt.pinionOn === 'number' ? btn('pinend', 'Pinion at the end') : ''}</div>` : ''}
    ${kv([['Shaft out of the can', f2(m.shaftOut)], ['From the back of the bulkhead', f2(m.shaftOut - wall)], ['The library’s motor', f2(m.libShaft ?? m.shaftOut)], ...(tail ? [['Past the pinion', f2(tail.to - tail.from)]] : []), ...(back ? [['Out of the endbell', f2(back.out)]] : [])])}`;
}
function driveSections(d: Design) {
  const dt = d.drivetrain, own = !d.pod.imported && !d.onePiece && !d.raid, fm = shaftLayout(d), fs = frontShaftLayout(d), bl = beltLayout(d), sp = dt.shaft;
  const what = { rear: 'rear wheels', front: 'front wheels', both: 'all four' }[dt.driven];
  let body = tiles('drivetrain.driven', [
    ['rear', 'Rear', '<rect x="3" y="9" width="28" height="6" rx="2"/><path d="M25 3v18" stroke-width="3"/><path d="M9 5v14"/>'],
    ['front', 'Front', '<rect x="3" y="9" width="28" height="6" rx="2"/><path d="M9 3v18" stroke-width="3"/><path d="M25 5v14"/>'],
    ['both', 'All four', '<rect x="3" y="9" width="28" height="6" rx="2"/><path d="M9 3v18M25 3v18" stroke-width="3"/>'],
  ], 3);
  if (!own) body += '<div class="note warn">An imported pod drives the rear wheels from its own motor: these choices need a pod Frame builds.</div>';
  if (dt.driven !== 'front') body += '<label class="f">Where the motor sits</label>' + tiles('drivetrain.motorAt', [
    ['pod', 'In the pod', '<rect x="3" y="9" width="28" height="6" rx="2"/><rect x="18" y="7" width="8" height="10" rx="1"/>'],
    ['front', 'Up front', '<rect x="3" y="9" width="28" height="6" rx="2"/><rect x="7" y="7" width="8" height="10" rx="1"/><path d="M15 12h12"/>'],
  ], 3);
  if (dt.driven === 'both') body += '<label class="f">The front wheels are driven by</label>' + tiles('drivetrain.fourBy', [
    ['belt', 'A belt', '<circle cx="8" cy="12" r="4"/><circle cx="26" cy="12" r="4"/><path d="M8 8h18M8 16h18"/>'],
    ['shaft', 'A shaft', '<path d="M6 12h22" stroke-width="2"/><path d="M6 6v12M28 6v12"/>'],
  ], 3);
  if (dt.driven === 'front') body += `<div class="note">The pod is turned round onto the front axle, its motor facing back into the car; the axle bracket (Features › Front axle bracket) carries the rear wheels. Build it as a separate pod or into the chassis (Pod › Base plate). The guide stays ahead of the front axle.</div>`;
  if (fm) body += '<div class="note">The motor sits up front and drives the rear crown through a long shaft, as on Fly, MRRC and Scalextric front-motor cars. The pod keeps only the rear axle and the pinion block.</div>';
  let out = S('drive', 'Driven wheels', `${what}${fm ? ' · motor up front' : ''}${dt.driven === 'both' ? ` · by ${dt.fourBy}` : ''}`, body, { open: true });
  if (fm) {
    out += S('front', 'Front motor and drive shaft', `motor ${f1(fm.motor.x)} along · shaft ${f1(fm.length)} × Ø${f2(sp.shaftD)}`, `
      <div class="g2">${num('Motor’s middle, along the car', 'drivetrain.shaft.motorX', 'mm', { ax: true })}${num('Drive shaft Ø', 'drivetrain.shaft.shaftD', 'mm', { min: 0.5 })}
        ${num('Shaft past the pinion', 'drivetrain.shaft.overhang', 'mm', { min: 0 })}${num('Room round the shaft', 'drivetrain.shaft.room', 'mm', { min: 0 })}</div>
      ${sel('Coupler, motor shaft to drive shaft', 'drivetrain.shaft.coupler', { spring: 'Spring coupler', tube: 'Silicone or rubber tube', solid: 'Solid sleeve' })}
      <div class="g2">${num('Coupler Ø', 'drivetrain.shaft.couplerD', 'mm', { min: 0.5 })}${num('Coupler length', 'drivetrain.shaft.couplerL', 'mm', { min: 0 })}</div>
      ${sel('The pinion block, that keeps the pinion in mesh', 'drivetrain.shaft.pinionBlock', { pod: 'In the pod, with the crown', chassis: 'On the chassis', none: 'None' })}
      ${sp.pinionBlock === 'none' ? '' : `<div class="g2">${num('From the pinion to the block', 'drivetrain.shaft.pinionGap', 'mm', { min: 0 })}</div>`}
      ${kv([['Drive shaft', `${f1(fm.length)} mm`], ['Pinion, along the car', f1(fm.pinX)], ['Shaft above underside', f2(fm.z)]])}
      <div class="hint">The motor's seat is the pod's own (Pod › Motor seat), built on the chassis where the motor is. The pinion stays where an inline motor in the pod puts it, so it meshes with the crown as before (Where they sit). Most builders put the motor just behind the front axle, so the shaft is short and runs under the cockpit floor.</div>`);
  }
  if (fm || fs) {
    const row = (path: string, list: number[]) => list.map((x, i) => `<div class="li one"><span class="n">${i + 1}</span><span class="num"><input data-path="${path}.${i}" ${axf(x)}><small>mm</small></span><button class="iconbtn" data-act="dellist" data-path="${path}" data-i="${i}" title="Remove">${ico('x')}</button></div>`).join('');
    out += S('supports', 'Shaft supports', `${(fm?.supports.length ?? 0) + (fs?.supports.length ?? 0)} · seat Ø${f2(sp.seat)}`, `
      ${fm ? `<div class="lst"><div class="hdr" style="grid-template-columns:18px 1fr 26px"><span></span><span>${zl('Rear shaft: along, from front axle')}</span><span></span></div>${row('drivetrain.shaft.supports', sp.supports)}</div>
      <div class="row"><button class="btn sm ghost" data-act="addsupport" data-v="shaft">${ico('plus')}Support</button></div>` : ''}
      ${fs ? `<div class="lst"><div class="hdr" style="grid-template-columns:18px 1fr 26px"><span></span><span>${zl('Front shaft: along, from front axle')}</span><span></span></div>${row('drivetrain.front4.supports', dt.front4.supports)}</div>
      <div class="row"><button class="btn sm ghost" data-act="addsupport" data-v="front4">${ico('plus')}Support</button></div>` : ''}
      <div class="g2">${num('Seat Ø (bushing or bearing)', 'drivetrain.shaft.seat', 'mm', { min: 0.5 })}${num('Thickness along the shaft', 'drivetrain.shaft.thick', 'mm', { min: 0.5 })}${num('Wall round the seat', 'drivetrain.shaft.wall', 'mm', { min: 0.3 })}</div>
      ${sel('Seat', 'drivetrain.shaft.holder', { closed: 'Closed (ream to fit, glue or press)', snap: 'Snap-in, open at the top' })}
      <div class="hint">Each support is a block on the chassis with a seat for a bushing or a small bearing round the shaft. A Ø2 shaft wants holding at least every 50 mm, or it whips and lifts the pinion off the crown.</div>`);
  }
  if (fs) {
    const g = fs.g;
    out += S('four', 'Front crown and shaft', `${g.pinionT}:${g.gearT} · front ${fs.over >= 0 ? '+' : ''}${fs.over.toFixed(1)} %`, `
      ${sel('Front gear set', 'drivetrain.front4.gear', { '': 'The same as the rear', ...Object.fromEntries(Object.entries(choicesFor({ ...d, drivetrain: { ...dt, layout: 'inline' } }, 'gear'))) })}
      <div class="g2">${num('Shaft out of the endbell', 'drivetrain.shaft.backOut', 'mm', { min: 0 })}${num('From the front pinion to its block', 'drivetrain.front4.pinionGap', 'mm', { min: 0 })}</div>
      ${kv([['Front shaft', `${f1(fs.length)} mm`], ['Front axle above the shaft', f2(fs.offset)], ['The crown asks for', f2(dt.offset)], ['Front runs faster by', `${fs.over.toFixed(1)} %`]])}
      <div class="hint">A second shaft out of the motor's endbell runs forward to a pinion and a crown on the front axle (as on SCX rally cars). The front axle has to sit as far above the shaft as the rear one: set it with the front axle's height in its mounts (Features › Front axle bracket). Gear the front a few percent faster than the rear, so it pulls rather than drags.</div>`);
  }
  if (bl) {
    const b = bl.b;
    out += S('belt', 'Belt', `${b.rearTeeth}t / ${b.frontTeeth}t · ${bl.fit}t belt · front ${bl.over >= 0 ? '+' : ''}${bl.over.toFixed(1)} %`, `
      ${sel('The belt runs on the', 'drivetrain.belt.side', { left: 'Left side', right: 'Right side' })}
      <div class="g2">${num('Rear pulley teeth', 'drivetrain.belt.rearTeeth', '', { int: true, min: 6 })}${num('Front pulley teeth', 'drivetrain.belt.frontTeeth', '', { int: true, min: 6 })}
        ${num('Tooth pitch', 'drivetrain.belt.pitch', 'mm', { min: 0.3 })}${num('Pulley width', 'drivetrain.belt.pulleyW', 'mm', { min: 0.5 })}
        ${num('Flange past the belt', 'drivetrain.belt.flange', 'mm', { min: 0 })}${num('Pulley in from the tyre', 'drivetrain.belt.inset', 'mm', { min: 0 })}
        ${num('Belt width', 'drivetrain.belt.beltW', 'mm', { min: 0.3 })}${num('Belt thickness', 'drivetrain.belt.beltT', 'mm', { min: 0.2 })}
        ${num('Your belt’s teeth (0: worked out)', 'drivetrain.belt.teeth', '', { int: true, min: 0 })}${num('Room round the belt', 'drivetrain.belt.room', 'mm', { min: 0 })}</div>
      ${chk('A tensioner on the belt', 'drivetrain.belt.tensioner')}
      ${b.tensioner ? `<div class="g2">${num('Tensioner, along the car', 'drivetrain.belt.tensAt', 'mm', { ax: true })}${num('Roller Ø', 'drivetrain.belt.tensD', 'mm', { min: 1 })}</div>` : ''}
      ${kv([['Belt needed', `${f1(bl.length)} mm · ${bl.need.toFixed(1)} teeth`], ['Pulleys apart', f1(bl.c)], ['Front runs faster by', `${bl.over.toFixed(1)} %`], ['Pulleys from the centre line', f2(Math.abs(bl.y))]])}
      <div class="hint">A pulley on each axle and a toothed belt between them, on one side of the car, as on Scaleauto, Slot.it and Avant 4WD cars. Belts for slot cars are MXL: ${MXL} mm from tooth to tooth and about 2 mm wide, in 40 to 100 teeth. Pulleys come in 11 to 20 teeth. A smaller front pulley runs the front a little faster, so it pulls rather than drags; one-way front hubs (Slot.it) stop it braking. The front axle runs through, in bearings. These sizes are from parts listings: measure yours.</div>`);
  }
  return out;
}

const PANELS: Record<string, (d: Design) => string> = {
  ...Object.fromEntries(RAID_PAGES.map(([id]) => [`raid-${id}`, (d: Design) => raidUI.panel(id)(d)])),
  centre: (d) => expUI.panels.centre(d),
  flex: (d) => expUI.panels.flex(d),
  springs: (d) => expUI.panels.springs(d),
  shocks: (d) => expUI.panels.shocks(d),
  lighten: (d) => expUI.panels.lighten(d),
  steer: (d) => expUI.panels.steer(d),
  wing: wingPanel('wing'),
  wingShape: wingPanel('wingShape'),
  wingPlates: wingPanel('wingPlates'),
  wingLegs: wingPanel('wingLegs'),
  wingPrint: wingPanel('wingPrint'),
  ...Object.fromEntries(OP_PAGES.map((part) => [`op-${part}`, PANEL_ONEPIECE])),
  insertRear: PANEL_INSERT,
  insertFront: PANEL_INSERT,
  insertRing: PANEL_RING,
  wheels(d) {
    const h = heights(d), c = d.car, w2 = (w: 'front' | 'rear') => `tyre Ø${f2(c[w].tyreD)} × ${f2(c[w].tyreW)} · wheel Ø${f2(wheelDOf(d, w))}`;
    return head('Car', 'Wheels and axles', 'The bought parts the chassis is built around. They show as the blue preview.') +
      S('car', 'Car', `${f2(c.wheelbase)} · clearance ${f2(c.clearance)} · axle ${f2(c.axleD)}${c.frontAxleD > 0 ? ` · front ${f2(c.frontAxleD)}` : ''}${c.openWheels ? ' · open wheels' : ''}`, `<label class="f">The wheels</label>
        <div class="seg olcorner" role="group" aria-label="The wheels">${([[0, 'Covered by the body'], [1, 'Open wheels']] as const).map(([v, t]) => `<button class="${!!c.openWheels === !!v ? 'on' : ''}" data-act="openwheels" data-v="${v}" aria-pressed="${!!c.openWheels === !!v}">${t}</button>`).join('')}</div>
        <div class="hint">${c.openWheels ? 'An open-wheel car, as an F1 or Indy car: the wheels may stand outside the body, and the width over the tyres is shown as something to look at rather than a problem.' : 'The body covers the wheels: Final check says when a tyre reaches past the body.'}</div><div class="g2">${num('Wheelbase', 'car.wheelbase', 'mm', { min: 20, max: 300 })}${num('Ground clearance', 'car.clearance', 'mm', { min: 0 })}${num('Axle diameter', 'car.axleD', 'mm', { min: 0.5 })}${num('Front axle, if thinner (0: the same)', 'car.frontAxleD', 'mm', { min: 0, max: 10 })}${num('Axle holes printed small, to drill (0: as drawn)', 'car.drillUnder', 'mm', { min: 0, max: 1 })}</div>`, { open: true }) +
      rideRows(d) +
      (['front', 'rear'] as const).map((w) => S(w, w === 'front' ? 'Front wheels' : 'Rear wheels', w2(w), `<div class="g2">${num('Tyre Ø', `car.${w}.tyreD`, '', { min: 5, len: 1 })}${num('Wheel Ø (aluminium)', `car.${w}.wheelD`, '', { min: 2, max: d.car[w].tyreD - 1, len: 1 })}${num('Tyre width', `car.${w}.tyreW`, '', { min: 1, len: 1 })}${num('Centre to side', `car.${w}.inOut`, '', { min: 5, len: 1 })}</div>${wheelFit(d, w)}`, { open: true })).join('') + `
      ${S('track', 'Track', `rails ±${f2(d.track.rail)} · ${f2(d.track.railH)} high`, `<div class="g2">${num('Rail centre, from the middle of the slot', 'track.rail', 'mm', { min: 0, max: 40 })}${num('Rail height above the track', 'track.railH', 'mm', { min: 0, max: 3 })}${num('Slot depth (0: not known)', 'track.slot', 'mm', { min: 0, max: 20 })}</div>
        <div class="note">The pickup shoes and the magnets over the rails go here. No HO track maker publishes its rail spacing: measure your track from the middle of the slot to the middle of a rail.</div>`)}
      ${kv([['Front axle above underside', f2(h.frontAxle)], ['Rear axle above underside', f2(h.axle)], ['Overall width', f1(summary(d).width)]])}
      <button class="btn sm ghost" data-act="library" data-kind="car">${ico('library')}Car presets in the library</button>` +
      about('<div class="note">Axle heights follow from tyre size and ground clearance: half the tyre diameter, less the clearance. The wheel Ø is the aluminium wheel’s outside, under the tyre: in 3D the rubber runs from it out to the tyre Ø.</div>');
  },
  rules(d) {
    return head('Car', 'Rules', 'Limits the Final check compares this design with.') + `
      <div class="g2">${num('Widest allowed', 'rules.maxWidth')}${num('Longest allowed (0: no limit)', 'rules.maxLength', 'mm', { min: 0 })}${num('Highest allowed, body on (0: no limit)', 'rules.maxHeight', 'mm', { min: 0 })}${num('Most traction magnets (0: no limit)', 'rules.maxMagnets', '', { int: 1, min: 0, max: 20 })}${num('Longest guide lead', 'rules.guideLeadMax')}${num('Least clearance', 'rules.minClearance')}</div>
      <div class="note">The starting values are the ${d.scale} defaults. Type in your own club's limits, or pick a rule set from the library.</div>
      <button class="btn sm ghost" data-act="library" data-kind="rules">${ico('library')}Rule sets in the library</button>`;
  },
  outline(d) {
    const f = find(d.chassis, 'outline')!, sm = summary(d), pts = f.params.points, p = f.params, n = pts.length;
    if (state.olStart) return outlineStartPanel(d);
    const i = Math.min(state.selPoint, n - 1), q = pts[i], end = q[1] < 1e-6, pr = outlineProblems(d), podTop = state.built?.top?.pod, kind = cornerKind(q);
    const problems = pr.tyres.map((t) => `<div class="note bad"><b>The outline runs into the ${t.room.wheel} tyres' room</b> ${len(t.deep, f1)} ${lenUnit()} too far out: the tyres need 1 mm round them. <button class="btn sm ghost" data-act="olpull">Pull it back</button></div>`).join('')
      + (pr.tooWide ? `<div class="note bad"><b>Wider than your rules allow</b> ${len(pr.tooWide, f1)} against ${len(d.rules.maxWidth, f1)}. <button class="btn sm ghost" data-act="olpull">Pull it back</button></div>` : '')
      + (pr.guideAhead ? `<div class="note bad"><b>The nose reaches past the guide holder</b> by ${len(pr.guideAhead, f1)} ${lenUnit()}: the guide is held at the nose, so the chassis ends at its post (Features › Guide holder). <button class="btn sm ghost" data-act="olpull">Pull it back</button></div>` : '');
    const corner = end ? '' : `
      <label class="f">The corner</label>
      <div class="seg olcorner" role="group" aria-label="The corner">${([['corner', 'Corner'], ['round', 'Round'], ['curve', 'Curve']] as const).map(([k, t]) => `<button class="${kind === k ? 'on' : ''}" data-act="olcorner" data-v="${k}" aria-pressed="${kind === k}">${t}</button>`).join('')}</div>
      ${kind === 'round' ? `<div class="olrange"><input type="range" min="0.5" max="20" step="0.5" value="${roundOf(q)}" data-olr="1" aria-label="Radius"><span class="num"><input data-olr="1" ${lv(roundOf(q))} inputmode="decimal"><small>mm</small></span></div>` : ''}
      <div class="hint">${kind === 'corner' ? 'A sharp corner. Press R, or drag the amber dot on the drawing, to round it.' : kind === 'round' ? 'Rounded by a circle this big, as far as its two lines allow. The amber dot on the drawing sets it too.' : 'The outline bends past the point, from the middle of one line to the middle of the next.'}</div>`;
    const moves = q[4] || 0;
    const point = `
      <div class="olnav"><button class="btn sm ghost" data-act="olsel" data-v="-1" title="The point before">‹ Previous</button><span class="muted">point ${i + 1} of ${n}</span><button class="btn sm ghost" data-act="olsel" data-v="1" title="The point after">Next ›</button></div>
      <div class="g2">
        <label class="fx">${zl('Along, from front axle')}<span class="num"><input data-path="${P(f, `points.${i}.0`)}" data-point="${i}" ${axv(q[0])} inputmode="decimal" spellcheck="false"><small>${lenUnit()}</small></span></label>
        <label class="fx">Width${end ? ' (0: on the centre line)' : ''}<span class="num"><input data-path="${P(f, `points.${i}.1`)}" data-point="${i}" data-dbl="1" data-min="0" ${lv(2 * q[1])} inputmode="decimal" spellcheck="false"><small>${lenUnit()}</small></span></label>
      </div>${corner}
      <label class="f">When the wheelbase changes, it moves with<select class="num" data-olm="1">${[[0, `The nearer axle (now the ${q[0] > d.car.wheelbase / 2 ? 'rear' : 'front'})`], [1, 'The front axle'], [2, 'The rear axle'], [3, 'Both: it stretches with the wheelbase']].map(([v, t]) => `<option value="${v}" ${v === moves ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <div class="row"><button class="btn sm ghost" data-act="delpoint" data-i="${i}" ${canRemove(pts, i) ? '' : 'disabled'}>${ico('trash')}Remove point</button><button class="btn sm ghost" data-act="addpoint" title="Halfway to the next point; or click the edge on the drawing, right where you want it">${ico('plus')}Add one after it</button></div>`;
    const list = `<div class="lst ollist"><div class="hdr ol"><span></span><span>Where</span><span>Along</span><span>Width</span><span></span></div>
      ${pts.map((r, k) => `<div class="li ol ${k === i ? 'sel' : ''}" data-act="olsel" data-i="${k}" role="button" tabindex="-1"><span class="n">${k + 1}</span><span class="nm">${pointName(d, k, podTop)}${cornerKind(r) !== 'corner' ? `<small> · ${cornerKind(r) === 'round' ? `round ${len(roundOf(r), f1)}` : 'curve'}</small>` : ''}</span><span class="v">${len(rearZero() ? d.car.wheelbase - r[0] : r[0], f1)}</span><span class="v">${len(2 * r[1], f1)}</span><button class="iconbtn" data-act="delpoint" data-i="${k}" title="Remove this point" ${canRemove(pts, k) ? '' : 'disabled'}>${ico('x')}</button></div>`).join('')}</div>
      <div class="hint">Click the outline's edge on the drawing to add a point right there. Drag a point on either side; both sides move together. It snaps to the tyres' room, the width limit, the pod and the axles (hold Alt to drag freely). Keys: Delete removes, R rounds, the arrows move it (Shift: 1 mm).</div>`;
    const whole = `
      <div class="olwide"><span>Narrower / wider</span><span class="stepper"><button class="btn sm ghost" data-act="olwiden" data-v="-0.5" title="Every point 0.5 mm in on each side">−</button><span>${len(1, f1)} ${lenUnit()}</span><button class="btn sm ghost" data-act="olwiden" data-v="0.5" title="Every point 0.5 mm out on each side">+</button></span></div>
      <div class="row"><button class="btn sm ghost" data-act="curveall" data-v="${pts.every((r) => r[2] === 1) ? 0 : 1}">${ico('round')}${pts.every((r) => r[2] === 1) ? 'All corners' : 'Curve all'}</button><button class="btn sm ghost" data-act="olstart">${ico('outline')}Start again…</button></div>
      ${kv([['Widest', len(pr.widest, f1)], ['Overall length', f1(sm.length)], ['Width limit', len(d.rules.maxWidth, f1)]])}`;
    return head('Outline', 'Draw the outline', 'Shape it on the drawing, in Top or 3D. Both sides stay alike.') + problems +
      (problems ? '' : `<div class="note ok olok">${ico('check')}<span><b>Clear of the tyres and inside the rules</b> ${len(pr.widest, f1)} wide at most</span></div>`) +
      S('point', `${pointName(d, i, podTop)}`, end ? `on the centre line` : `${len(2 * q[1], f1)} wide`, point, { open: true }) +
      S('points', 'Points along the car', `${n} points${pts.some((r) => cornerKind(r) !== 'corner') ? ` · ${pts.filter((r) => cornerKind(r) !== 'corner').length} rounded` : ''}`, list, { open: true }) +
      S('whole', 'The whole outline', `${len(pr.widest, f1)} wide · ${f1(sm.length)} long`, whole, { open: true }) +
      S('plate', 'Plate', `${f2(p.thickness)} thick · corners ${f2(p.round)}`, `<div class="g2">${num('Plate thickness', P(f, 'thickness'), 'mm', { min: 0.6 })}${num('Corner round, everywhere', P(f, 'round'), 'mm', { min: 0 })}${num('Bevel, top edge', P(f, 'bevelTop'), 'mm', { min: 0, max: 1.5 })}${num('Bevel, bottom edge', P(f, 'bevelBottom'), 'mm', { min: 0, max: 1.5 })}</div>`) +
      about('<div class="note">The outline is one side of the chassis from above; the other side mirrors it, from the nose (point 1) to the tail. A point with no width sits on the centre line. A <b>rounded</b> corner follows a circle of the radius you set; a <b>curved</b> point bends the outline from the middle of the line before it to the middle of the line after it. Neither ever reaches further than the points.</div>');
  },
  trace(d) {
    const b = d.body, placed = bodyPlaced().placed, s = summary(d), t = state.ui.trace, under = t.mode === 'under';
    const intro = head('Outline', 'From body', 'Traces the underside of the body from Anvil: its sides and both bumpers, drawn in at the wheels. The result is an outline you can go on shaping by hand.');
    if (!b || !placed) return intro + `
      <div class="note">Load the body first: export it from Anvil as an STL. It shows as a ghost over the chassis.</div>
      <button class="btn primary" data-act="bodyload">${ico('open')}Load a body STL</button>`;
    return intro + `
      ${kv([['Body', esc(b.name)]])}` +
      S('trace', 'Tracing', `${under ? `under · out ${f2(t.extend)}` : `inside · gap ${f2(t.gap)}`}`, `
      ${sel('The chassis goes', 'ui.trace.mode', { inside: 'Inside the body', under: 'Under the body: the body stands on it' })}
      <div class="g2">${under ? num('Reaches out from under the body', 'ui.trace.extend', 'mm', { min: -10, max: 10 }) : num('Gap to the body', 'ui.trace.gap', 'mm', { min: 0, max: 10 })}${under ? num('Height of the lower edge to follow', 'ui.trace.edge', 'mm', { min: 0.3, max: 80 }) : num('Height of body to look at', 'ui.trace.band', 'mm', { min: 0.5, max: 80 })}${num('Room beside the tyres', 'ui.trace.wellSide', 'mm', { min: 0, max: 10 })}${num('Room ahead of and behind the tyres', 'ui.trace.wellEnd', 'mm', { min: 0, max: 15 })}${under ? '' : num('Keep clear above the plate', 'ui.trace.headroom', 'mm', { min: 0, max: 30 })}</div>`, { open: true }) + `
      <button class="btn primary" data-act="tracebody" ${state.tracing ? 'disabled' : ''}>${ico('body')}${state.tracing ? 'Tracing…' : 'Trace the body'}</button>
      ${kv([['Outline now', `${f1(s.length)} × ${f1(s.plateWidth)} mm, ${find(d.chassis, 'outline')!.params.points.length} points`]])}
      <div class="row"><button class="btn sm ghost" data-act="tool" data-tool="outline">${ico('pen')}Edit the points</button><button class="btn sm ghost" data-act="tool" data-tool="body">${ico('body')}Place the body</button></div>` +
      about(under ? `<div class="note">The plate follows the body's <b>lower edge</b>, where body and chassis meet, and reaches out from under it by the amount you set: 0 is flush with that edge, a negative amount keeps it that far inside. Only the lowest part of the body counts (the height you set, measured up from its lower edge at each place), so a bumper or wing that juts out higher up is not followed. Tracing also sets the body down on the plate (its underside ${f2(rideClearance(d) + find(d.chassis, 'outline')!.params.thickness)} mm above the track). The wheel arches are left open.</div>`
        : '<div class="note">The outline stays the gap away from the body’s <b>inside</b>: its walls, sills and bumpers, as far up as the plate reaches plus what you <b>keep clear above the plate</b>. Raise that when a kick-up or a rib runs into the body. The wheel arches are left open over their whole length.</div>',
      '<div class="note">The <b>height to look at</b> is measured up from the body’s lower edge at each place along the car. Keep it low to follow the sills and bumpers; raise it when the body’s lower edge is not level, or to take in the widest part of the sides.</div>',
      '<div class="note">Tracing replaces the outline you have drawn; <b>Undo</b> brings it back. The guide holder, the kick-up folds and the cross rails move along when they would fall off the new shape. The body must sit right first: see <b>Body › Body and Anvil</b>.</div>');
  },
  kickup(d) { return kickPanel(d, 'kickup'); },
  kickfront(d) { return kickPanel(d, 'kickfront'); },
  profile(d) {
    const f = find(d.chassis, 'profile')!, lift = profileOf(d);
    const s2 = summary(d), pts = f.params.points.slice().sort((a, b) => a[0] - b[0]);
    const top = Math.max(1, ...pts.map((q) => q[1])), low = Math.min(0, ...pts.map((q) => q[1]));
    // A small side view of the height line, stretched upward so that a few millimetres show.
    const k = 14 / Math.max(1, top - low), y = (v: number) => 18 - (v - low) * k;
    const line = [[s2.minX, pts[0]?.[1] ?? 0], ...pts, [s2.maxX, pts.at(-1)?.[1] ?? 0]].map((q) => `${q[0]},${y(q[1])}`).join(' ');
    return head('Shape', 'Side profile', 'The plate follows a height line along the car: a stepped or rising floor. What stands on it stays upright.') + enable(f, 'Use a side profile') + `
      <svg viewBox="${s2.minX - 2} 0 ${s2.maxX - s2.minX + 4} 22" style="width:100%;border:1px solid var(--line);border-radius:9px;background:var(--inset)"><line class="track" x1="${s2.minX}" y1="${y(low) + 2}" x2="${s2.maxX}" y2="${y(low) + 2}"/><polyline class="shp cur" stroke-width="1.2" points="${line}"/>${pts.map((q) => `<circle class="hd" cx="${q[0]}" cy="${y(q[1])}" r="1.2"/>`).join('')}</svg>` +
      S('points', 'Height line', `${pts.length} points · up to ${f2(top)}`, `${pointList(f, 'Along, from front axle', 'Lift above the flat plate')}
      ${lift.points.length ? '' : '<div class="note">Give at least two points, with a lift on one of them. Ahead of the first point and behind the last, the plate keeps the lift it has there.</div>'}`, { open: true }) + `
      <div class="note warn"><b>Needs support when printed</b>, or print it as split parts: a plate that rises leaves the print bed.</div>` +
      about('<div class="note">The pod stays where it is. Raise the plate only ahead of or behind the pod, unless the pod should sit proud of it.</div>');
  },
  split(d) {
    const f = find(d.chassis, 'split')!, parts = state.built?.split, p = f.params;
    const grams = (m: { volume: number } | null | undefined) => (m ? `${((m.volume / 1000) * MATERIALS[d.printer.material].density).toFixed(1)} g` : '–');
    return head('Shape', 'Split part', 'Cuts the chassis across into two print parts that key together with dovetails. Each part can then print in its own best position.') + enable(f, 'Split the chassis for printing') +
      S('cut', 'The cut', `at ${f2(rearZero() ? d.car.wheelbase - p.along : p.along)}`, `<div class="g2">${num('Cut, from front axle', P(f, 'along'), 'mm', { ax: true })}</div>`, { open: true }) +
      S('keys', 'Keys', `${p.tabs} · ${f2(p.neck)} to ${f2(p.head)} · play ${f2(p.play)}`, `<div class="g2">${num('Keys', P(f, 'tabs'), '', { int: 1, min: 1, max: 8 })}${num('Keys spread, each side of centre', P(f, 'spread'), 'mm', { min: 0 })}${num('Key depth', P(f, 'depth'), 'mm', { min: 1 })}
        ${num('Key width at the cut', P(f, 'neck'), 'mm', { min: 1 })}${num('Key width at its head', P(f, 'head'), 'mm', { min: 1 })}${num('Play in the joint', P(f, 'play'), 'mm', { min: 0, max: 1 })}</div>`, { open: true }) + `
      ${on(f) ? kv([['Front part', grams(parts?.front)], ['Rear part', grams(parts?.rear)]]) : ''}` +
      about('<div class="note">The rear part carries the keys; the front part has the sockets. A frame or lattice gets a closed band at the cut to hold them. <b>Export › Chassis STL</b> then writes two files. Glue the joint.</div>',
        '<div class="note">Drag the handle in the top view to move the cut. A key wider at its head than at the cut cannot pull out lengthwise.</div>');
  },
  bodyPlate(d) {
    const f = find(d.chassis, 'bodyPlate')!, p = f.params, bp = bodyPlate(d), ex = state.built?.extras ?? [];
    const grams = (name: string) => { const m = ex.find((e: { name: string; mesh?: { volume: number } }) => e.name === name)?.mesh; return m ? `${((m.volume / 1000) * MATERIALS[d.printer.material].density).toFixed(1)} g` : '–'; };
    return head('Features', 'Body plate', 'A plate of its own that the body mounts on, resting on four posts on the chassis. Its holes are larger than the screws, so the body floats on the chassis, as on Kasaboe\'s Evo chassis.') + enable(f, 'Use a floating body plate') +
      S('plate', 'The plate', `${f2(p.length)} × ${f2(p.width)} × ${f2(p.thick)}`, `
      <div class="g2">${num('Middle, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Length', P(f, 'length'), 'mm', { min: 2 })}${num('Width', P(f, 'width'), 'mm', { min: 2 })}${num('Thickness', P(f, 'thick'), 'mm', { min: 0.2 })}
        ${num('Side bands, each', P(f, 'sideW'), 'mm', { min: 1 })}${num('Cross bar width', P(f, 'crossW'), 'mm', { min: 0 })}${num('Cross bar, from front axle', P(f, 'crossAt'), 'mm', { ax: true })}${num('Corner round', P(f, 'round'), 'mm', { min: 0 })}</div>`, { open: true }) +
      S('mounts', 'Mounts on the chassis', `${f2(p.mountX)} × ${f2(p.mountY)} · floats ${f2(Math.max(0, (p.plateHole - p.screw) / 2))}`, `
      <div class="g2">${num('Mounts apart, along the car', P(f, 'mountX'), 'mm', { min: 0 })}${num('Mounts apart, across', P(f, 'mountY'), 'mm', { min: 0 })}${num('Mount diameter', P(f, 'mountD'), 'mm', { min: 1 })}${num('Mount height above the chassis', P(f, 'mountH'), 'mm', { min: 0 })}
        ${num('Screw', P(f, 'screw'), 'mm', { min: 0.3 })}${num('Screw hole in the mounts', P(f, 'mountHole'), 'mm', { min: 0.3 })}${num('Hole in the plate (float)', P(f, 'plateHole'), 'mm', { min: 0.3 })}</div>
      ${chk('Washers under the screw heads', P(f, 'washers'))}
      ${p.washers ? `<div class="g2">${num('Washer outside', P(f, 'washerOD'), 'mm', { min: 1 })}${num('Washer hole', P(f, 'washerID'), 'mm', { min: 0.3 })}${num('Washer thickness', P(f, 'washerT'), 'mm', { min: 0.2 })}</div>` : ''}`) +
      S('pockets', 'Pockets for lead', p.pocketL > 0 ? `${f2(p.pocketL)} × ${f2(p.pocketW)} × ${f2(p.pocketDeep)}${p.mould ? ' · mould' : ''}` : 'none', `
      <div class="g2">${num('Pocket length', P(f, 'pocketL'), 'mm', { min: 0 })}${num('Pocket width', P(f, 'pocketW'), 'mm', { min: 0 })}${num('Pocket depth', P(f, 'pocketDeep'), 'mm', { min: 0 })}</div>
      <div class="hint">Length 0: no pockets.</div>
      ${p.pocketL > 0 ? chk('Also a casting mould for the pockets\' lead', P(f, 'mould')) : ''}
      ${p.pocketL > 0 && p.mould ? `<div class="g2">${num('Mould wall', P(f, 'mouldWall'), 'mm', { min: 0.8 })}${num('Casting smaller than the pocket, all round', P(f, 'mouldPlay'), 'mm', { min: 0, max: 2 })}</div><div class="note warn"><b>A printed mould melts long before lead does.</b> Use it with a low-melting alloy, for lead shot set in epoxy, or as a pattern for a plaster or silicone mould.</div>` : ''}`) +
      S('posts', 'Holding the body', `${p.posts.length} post${p.posts.length === 1 ? '' : 's'}${p.bracket ? ' · brackets' : ''}`, `
      <div class="lst"><div class="hdr"><span></span><span>${zl('Along, from front axle')}</span><span>Side, from centre</span><span></span></div>
      ${p.posts.map((q, i) => `<div class="li"><span class="n">${i + 1}</span><span class="num"><input data-path="${P(f, `posts.${i}.along`)}" ${axf(q.along)}></span><span class="num"><input data-path="${P(f, `posts.${i}.side`)}" data-min="0" value="${f2(q.side)}"></span><button class="iconbtn" data-act="dellist" data-path="${P(f, 'posts')}" data-i="${i}" title="Remove">${ico('x')}</button></div>`).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="addplatepost">${ico('plus')}Add a body post</button></div>
      ${p.posts.length ? `<div class="g2">${num('Post diameter', P(f, 'postD'), 'mm', { min: 1 })}${num('Post height above the plate', P(f, 'postH'), 'mm', { min: 0 })}${num('Screw hole', P(f, 'postHole'), 'mm', { min: 0 })}</div>` : ''}
      ${chk('Side brackets with pin holes for the body', P(f, 'bracket'))}
      ${p.bracket ? `<div class="g2">${num('Bracket length', P(f, 'bracketL'), 'mm', { min: 1 })}${num('Bracket height', P(f, 'bracketH'), 'mm', { min: 0.5 })}${num('Bracket thickness', P(f, 'bracketT'), 'mm', { min: 0.4 })}${num('Pin hole', P(f, 'pinD'), 'mm', { min: 0 })}${num('Pin holes from the ends', P(f, 'pinEnd'), 'mm', { min: 0 })}${num('Pin holes below the top', P(f, 'pinDown'), 'mm', { min: 0 })}</div>` : ''}`) + `
      ${on(f) ? kv([['Floats each way', bp ? len(bp.float, f2) : '–'], ['Body plate', grams('body plate')], ...(p.washers ? [['Washers, all four', grams('washers')]] : [])]) : ''}` +
      about(`<div class="note">The four mounts stand on the chassis; screw the plate down through its larger holes, with a washer under each head, only so far that it still moves. Body posts and side brackets on the plate hold the body, so it rides with the plate. <b>Export › Chassis STL</b> writes the plate${p.washers ? ' and its washers' : ''} as files of their own. Rubber O-rings can take the place of the washers.</div>`);
  },
  frontEnd(d) {
    const f = find(d.chassis, 'frontEnd')!, p = f.params, fe = frontEnd(d), parts = state.built?.split, wb = d.car.wheelbase;
    const grams = (m: { volume: number } | null | undefined) => (m ? `${((m.volume / 1000) * MATERIALS[d.printer.material].density).toFixed(1)} g` : '–');
    const range = fe ? (fe.fits ? `${len(wb - fe.shorter, f2)} to ${len(wb + fe.longer, f2)} ${lenUnit()}${fe.steps ? ', in steps' : ''}` : 'the screws miss the holes') : '–';
    return head('Features', 'Sliding front end', 'The front axle and the guide on a part of their own, held by two slotted arms that lie in channels on the chassis. Loosen two screws, slide the front, and the wheelbase changes, as on Kasaboe\'s Evo chassis.') + enable(f, 'Use a sliding front end') +
      S('cut', 'The cut', `at ${f2(rearZero() ? wb - p.along : p.along)} · gap ${f2(p.gap)}`, `<div class="g2">${num('Cut, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Room to slide back (gap at the cut)', P(f, 'gap'), 'mm', { min: 0 })}</div>`, { open: true }) +
      S('arms', 'The arms', `${f2(p.armLen)} × ${f2(p.armW)} × ${f2(p.armT)} · at ±${f2(p.armSide)}`, `<div class="g2">${num('Arms, each side of centre', P(f, 'armSide'), 'mm', { min: 1 })}${num('Arm length, behind the cut', P(f, 'armLen'), 'mm', { min: 4 })}${num('Arm width', P(f, 'armW'), 'mm', { min: 1 })}${num('Arm thickness', P(f, 'armT'), 'mm', { min: 0.4 })}${num('Arm root, into the front part', P(f, 'armRoot'), 'mm', { min: 0.5 })}
        ${num('Channel depth in the plate', P(f, 'channel'), 'mm', { min: 0 })}${num('Play round the arms', P(f, 'play'), 'mm', { min: 0, max: 1 })}</div>`) +
      S('slots', 'Slots and screws', `slot ${f2(p.slotLen)} × ${f2(p.slotW)} · ${p.holes} hole${p.holes === 1 ? '' : 's'}`, `<div class="g2">${num('Slot length', P(f, 'slotLen'), 'mm', { min: 1 })}${num('Slot width', P(f, 'slotW'), 'mm', { min: 0.5 })}${num('Slot ends short of the arm end', P(f, 'slotEnd'), 'mm', { min: 0.4 })}${num('Screw hole in the plate', P(f, 'screw'), 'mm', { min: 0.3 })}
        ${num('Holes per arm', P(f, 'holes'), '', { int: 1, min: 1, max: 12 })}${num('Hole pitch', P(f, 'pitch'), 'mm', { min: 0.5 })}${num('First hole behind the cut', P(f, 'holeFrom'), 'mm')}</div>
      ${on(f) ? `<button class="btn sm ghost" data-act="feCentre">Centre the holes under the slots</button>` : ''}`) + `
      ${on(f) ? kv([['Wheelbase it can be set to', range], ['Slides back', fe ? len(fe.shorter, f2) : '–'], ['Slides forward', fe ? len(fe.longer, f2) : '–'], ['Front part', grams(parts?.front)], ['Chassis', grams(parts?.rear)]]) : ''}` +
      about('<div class="note">The front part ends <b>gap</b> ahead of the cut, so it can slide back that far before it meets the chassis. Its arms lie on the plate in channels as long as they need to slide; a frame or lattice gets closed plate there. <b>Export › Chassis STL</b> writes the two parts. M2 screws are usual: 2.2 mm slots and 1.8 mm holes for the screw to cut its thread.</div>',
        '<div class="note">The front axle, the guide and what stands ahead of the cut go with the front part. Drag the handle in the top view to move the cut.</div>');
  },
  fill(d) {
    const f = find(d.chassis, 'fill')!, p = f.params;
    if (p.areas) return areasUI.fillPanel(d);
    const frame = p.style === 'frame', lat = p.style === 'lattice';
    return areasUI.fillPanel(d) + (frame || lat ? S('rails', 'Rails', `${f2(p.railWidth)} · outer ${f2(p.outerRail)} · pad ${f2(p.pad)}`, `
      <div class="g2">${num('Rail width', P(f, 'railWidth'), 'mm', { min: 0.4 })}${num('Outer rail', P(f, 'outerRail'), 'mm', { min: 0.4 })}${num('Outer rail height (0: the plate’s)', P(f, 'outerH'), 'mm', { min: 0, max: 20 })}${num('Pad around features', P(f, 'pad'), 'mm', { min: 0 })}${lat ? num('Cell size', P(f, 'latticeCell'), 'mm', { min: 3 }) : ''}</div>`, { open: true }) : '') + (frame ?
      S('extra', 'Rails to add', [p.spine && 'centre', p.axleRail && 'axle', p.guideRail && 'nose', p.tail && 'tail'].filter(Boolean).join(' · ') || 'none', `
      ${chk('Centre rail', P(f, 'spine'))}
      ${chk('Rail under the front axle, between the brackets', P(f, 'axleRail'))}
      ${chk('Rail across the nose, from the guide holder to both sides', P(f, 'guideRail'))}
      ${chk('Closed plate behind the rear wheels', P(f, 'tail'))}
      ${sel('Nose struts, from the guide', P(f, 'struts'), { none: 'None', axle: 'To the front axle brackets', fan: 'To the brackets and the pod opening' })}`) +
      S('cross', 'Cross and length rails', `${p.cross.length} cross · ${p.length.length} length`, `
      <div class="lst"><div class="hdr" style="grid-template-columns:18px 1fr 26px"><span></span><span>${zl('Cross rails: along, from front axle')}</span><span></span></div>
        ${p.cross.map((x, i) => `<div class="li one"><span class="n">${i + 1}</span><span class="num"><input data-path="${P(f, `cross.${i}`)}" ${axf(x)}><small>mm</small></span><button class="iconbtn" data-act="dellist" data-path="${P(f, 'cross')}" data-i="${i}" title="Remove">${ico('x')}</button></div>`).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="addcross">${ico('plus')}Cross rail</button><button class="btn sm ghost" data-act="propose">${ico('fill')}Propose again</button></div>
      <div class="lst"><div class="hdr" style="grid-template-columns:18px 1fr 26px"><span></span><span>Length rails: side, from centre (both sides)</span><span></span></div>
        ${p.length.map((y, i) => `<div class="li one"><span class="n">${i + 1}</span><span class="num"><input data-path="${P(f, `length.${i}`)}" data-min="0" value="${f2(y)}"><small>mm</small></span><button class="iconbtn" data-act="dellist" data-path="${P(f, 'length')}" data-i="${i}" title="Remove">${ico('x')}</button></div>`).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="addlength">${ico('plus')}Length rail</button></div>
      <div class="hint">Drag a cross rail's handle in the top view to slide it. Every mount keeps a solid pad, joined to the rails.</div>`) : '') + roundPod() +
      (state.built ? kv([['Chassis weight', weight('chassis') + ' in ' + MATERIALS[d.printer.material].name]]) : '');
  },
  hand(d) { return areasUI.handPanel(d); },
  edge(d) { return areasUI.edgePanel(d); },
  guide(d) {
    const f = find(d.chassis, 'guide')!, p = f.params, s = summary(d);
    const gp = guidePlate(d), plate = p.holds === 'plate';
    const plateRows = plate ? S('plate', 'The plate', `${f2(p.plateL)} × ${f2(p.plateW)} × ${f2(p.plateT)} · slot ${f2(p.plateSlot)}`, `
      <div class="g2">${num('Length', P(f, 'plateL'), 'mm', { min: 4 })}${num('Width', P(f, 'plateW'), 'mm', { min: 2 })}${num('Thickness', P(f, 'plateT'), 'mm', { min: 0.6 })}${num('Slot length', P(f, 'plateSlot'), 'mm', { min: 1 })}
        ${num('Slot width', P(f, 'plateSlotW'), 'mm', { min: 0.5 })}${num('Slot ends short of the rear end', P(f, 'plateSlotEnd'), 'mm', { min: 0.4 })}</div>
      <div class="row"><button class="btn sm ghost" data-act="gpLen" data-v="short">Short</button><button class="btn sm ghost" data-act="gpLen" data-v="normal">Normal</button><button class="btn sm ghost" data-act="gpLen" data-v="long">Long</button></div>`, { open: true }) +
      S('holes', 'Screw holes in the chassis', `${p.plateHoles} · pitch ${f2(p.platePitch)} · Ø${f2(p.plateScrew)}`, `
      <div class="g2">${num('Holes', P(f, 'plateHoles'), '', { int: 1, min: 1, max: 12 })}${num('Hole pitch', P(f, 'platePitch'), 'mm', { min: 0.5 })}${num('First hole behind the guide', P(f, 'plateHoleFrom'), 'mm')}${num('Screw hole', P(f, 'plateScrew'), 'mm', { min: 0.3 })}</div>
      <div class="row"><button class="btn sm ghost" data-act="gpCentre">Centre the holes under the slot</button></div>`) +
      (gp ? kv([['Slides back', len(gp.back, f2)], ['Slides forward', len(gp.forward, f2)], ['Guide lead it can be set to', gp.fits ? `${len(s.guideLead! - gp.back, f2)} to ${len(s.guideLead! + gp.forward, f2)} ${lenUnit()}` : 'the screw misses the holes']]) : '')
      : S('boss', 'The boss', `Ø${f2(p.bossD)} × ${f2(p.bossH)} · pad Ø${f2(p.padD)}`, `
      <div class="g2">${num('Boss diameter', P(f, 'bossD'), 'mm', { min: 2 })}${num('Boss height', P(f, 'bossH'), 'mm', { min: 0 })}${num('Pad diameter', P(f, 'padD'), 'mm', { min: 2 })}</div>`, { open: true });
    const FREE: Record<string, string> = { window: 'an opening round it', nose: 'held at the nose', none: 'not kept free' };
    const clipRows = p.holds === 'boss' ? S('clips', 'Braid feeder', FREE[p.free ?? 'window'], tiles(P(f, 'free'), [
        ['window', 'An opening round it', '<rect x="3" y="5" width="28" height="14" rx="2"/><circle cx="20" cy="12" r="2.5"/><path d="M15 6a8 8 0 0 0 0 12"/>'],
        ['nose', 'Held at the nose', '<path d="M17 5h14v14H17"/><circle cx="17" cy="12" r="3.5"/><path d="M11 6a8 8 0 0 0 0 12"/>'],
        ['none', 'Not kept free', '<rect x="3" y="5" width="28" height="14" rx="2"/><circle cx="20" cy="12" r="2.5"/>'],
      ], 3) + (p.free === 'none' ? '' : `
      <div class="g2">${num('Post to the feeder’s face', P(f, 'clipR'), 'mm', { min: 0.3 })}${num('Feeder depth, along the car', P(f, 'clipL'), 'mm', { min: 0.3 })}${num('Feeder width, with the braid', P(f, 'clipW'), 'mm', { min: 0.3 })}${num('The guide turns, each way', P(f, 'clipTurn'), '°', { min: 0, max: 90 })}</div>
      ${kv([['The guide turns, in all', `${f1(2 * (p.clipTurn ?? 40))}°`], ['Ring round the post', `Ø${f2(2 * (guideSwing(d)?.ring.r ?? 0))}`]])}`) + `
      <div class="hint">The raised braid feeder sits just in front of the guide's post, so the plate round the post is a ring, smaller than the gap between them. ${p.free === 'nose' ? 'Held at the nose, as on most makers’ and scratch-built chassis: the chassis ends at that ring, nothing reaches ahead of it, and the feeder and the braid swing in open air.' : p.free === 'none' ? 'Not kept free: the plate is left as drawn.' : 'The plate ahead of the post keeps the room the feeder sweeps free, with a rail round the opening.'} While you shape the outline, the Top view shows that room in amber.</div>`) : '';
    return head('Features', 'Guide holder', 'Where the guide turns. Every value is yours to set.') + enable(f, 'Use a guide holder') +
      S('guide', 'Guide', `${esc(guideOf(d, p.guide)?.name ?? '')} · hole ${f2(p.hole)}`, sel('Guide', P(f, 'guide'), choicesFor(d, 'guide')) + `
      <div class="g2">${num('Ahead of the front axle', P(f, 'along'), 'mm', { neg: 1, ax: true })}${num('Side, from centre', P(f, 'side'))}
        ${num('Hole', P(f, 'hole'), 'mm', { min: 1, tag: ' ' + srcTag(guideOf(d, p.guide)?.confirmed !== false) })}</div>
      <label class="f">The guide is held in</label>` + tiles(P(f, 'holds'), [
        ['boss', 'A boss', '<rect x="3" y="15" width="28" height="4"/><rect x="13" y="7" width="8" height="8"/><path d="M17 4v16"/>'],
        ['plate', 'A guide plate', '<rect x="3" y="15" width="28" height="4"/><rect x="5" y="11" width="24" height="4" rx="2"/><path d="M9 7v13M18 13h8"/>'],
        ['tongue', 'A sprung tongue', '<path d="M3 17h28"/><path d="M8 17c0-6 4-6 6-6h12"/><rect x="11" y="7" width="6" height="6" rx="1"/><path d="M14 4v12"/>'],
        ['arm', 'A hinged arm', '<path d="M5 16l20-4"/><circle cx="26" cy="12" r="3"/><path d="M9 9v13M30 17h2M3 21h3"/>'],
      ], 2), { open: true }) + spacerRows(d, f) + recessRows(d, f) + (p.holds === 'arm' ? armRows(d, f) : '') + plateRows + clipRows + (p.holds === 'tongue' ? S('tongue', 'The tongue', `${f2(p.tongueL)} × ${f2(p.tongueW)} × ${f2(p.tongueT)} · gap ${f2(p.tongueGap)}`, `
      <div class="g2">${num('Length, guide to root', P(f, 'tongueL'), 'mm', { min: 3 })}${num('Width', P(f, 'tongueW'), 'mm', { min: 1 })}${num('Thickness', P(f, 'tongueT'), 'mm', { min: 0.3 })}${num('Gap round it', P(f, 'tongueGap'), 'mm', { min: 0.2 })}</div>
      <div class="note">The boss sits on a tongue joined to the plate behind it, with a gap all round, so the guide can rise over a bump in the track without lifting the car. Thinner than the plate, from below, it bends more easily. Final check says how far it rises for a light push.</div>`, { open: true }) : '') + `
      ${kv([['Guide lead', f1(s.guideLead)], ['Limit', f1(d.rules.guideLeadMax)]])}
      <button class="btn sm ghost" data-act="library" data-kind="guide">${ico('library')}Guides in the library</button>` +
      about('<div class="note">The hole size comes with the guide you pick. It stays marked <b>unconfirmed</b> until someone has measured that guide. Drag the handle in the top view to move the holder.</div>',
        plate ? '<div class="note">The plate lies on the chassis with the guide’s post through its front end; one screw through its slot holds it, into a row of holes in the chassis. Loosen it and slide the guide to set the guide lead. The chassis gets a slot for the post as far as the plate slides. <b>Export › Chassis STL</b> writes the plate as a file of its own; print a short, a normal and a long one if you like.</div>' : '');
  },
  fitpiece(d) {
    if (d.raid) return head('Print', 'Fit test piece', 'For chassis with bought parts of their own places.') + '<div class="note">Not for a raid chassis: print one side plate first and try your bearings in its slots.</div>';
    if (d.onePiece) return head('Print', 'Fit test piece', 'For chassis with bought parts of their own places.') + '<div class="note">Not for a one-piece chassis: that is one small print itself.</div>';
    const key = JSON.stringify([d.chassis.features, d.pod, d.printer, d.drivetrain, d.custom, d.car]);
    if (state.fitpiece?.key !== key && state.fitpiece?.asked !== key) {
      state.fitpiece = { asked: key };
      call('fitPiece', d).then((data) => { state.fitpiece = { key, data }; }, (e) => { state.fitpiece = { key, error: e.message }; }).then(() => { if (state.tool === 'fitpiece') renderPanel(); });
    }
    const c = state.fitpiece?.key === key ? state.fitpiece : null, arm = guideArm(d), lay = podLayout(d);
    const WHAT: Record<string, [string, string]> = {
      motor: ['Motor seat', `The motor should drop in. Too tight or too loose: Pod › Motor seat › Play.`],
      screws: ['Pod screws', `${lay.points.length} holes where the pod's screws go. Lay your own holder on them, if you have one, and set the places in Pod › Mount lugs.`],
      bars: ['Hinge bars', !arm ? '' : arm.p.hingeOwn ? `Three bars: Ø${f2(arm.p.rodD - 0.2)}, ${f2(arm.p.rodD)} and ${f2(arm.p.rodD + 0.2)}. Try your arm’s hooks on them, and type the one they turn on freely in Features › Guide holder › Bars it clips on.` : `Bars as in the chassis, and three loose hooks with one, two and three notches: ${f2(Math.max(0, arm.p.clipPlay - 0.1))}, ${f2(arm.p.clipPlay)} and ${f2(arm.p.clipPlay + 0.1)} play. Type the play of the hook that snaps on and turns freely in Features › Guide holder › Play in the hooks.`],
      pin: ['Hinge pin', arm ? `Three blocks: Ø${f2(arm.p.hingeD)}, ${f2(arm.p.hingeD + 0.1)} and ${f2(arm.p.hingeD + 0.2)}. Type the one in which the pin sits firmly in Features › Guide holder.` : ''],
      guide: ['Guide', 'The guide\'s post should turn freely without wobbling.'],
      board: ['Decoder', 'The two posts for the decoder\'s screws.'],
    };
    return head('Print', 'Fit test piece', 'Your motor, screws, hinge pin, guide and decoder on one small plate. Print it before a whole chassis, to see whether they fit.') +
      S('piece', 'The test piece', c?.data ? `${f1(c.data.size[0])} × ${f1(c.data.size[1])} × ${f1(c.data.size[2])}` : 'building…', (c?.data ? `<div class="crows">${(c.data.items as { what: string }[]).map((q, i) => `<div class="crow"><b class="mono">${i + 1}</b><b>${WHAT[q.what][0]}</b><span>${WHAT[q.what][1]}</span></div>`).join('')}</div>
      ${kv([['Size', `${f1(c.data.size[0])} × ${f1(c.data.size[1])} × ${f1(c.data.size[2])} mm`], ['Weight', `${((c.data.mesh.volume / 1000) * MATERIALS[d.printer.material].density).toFixed(1)} g`]])}<div class="hint">In this order from one end of the plate to the other.</div>` : `<div class="note">${c?.error ? esc(c.error) : 'Building the test piece…'}</div>`) + `
      <button class="btn primary" data-act="exportfitpiece" ${c?.data ? '' : 'disabled'}>${ico('export')}Export the test piece</button>`, { open: true });
  },
  shoes(d) {
    const f = find(d.chassis, 'shoes')!, p = f.params, off = Math.abs(p.side - d.track.rail) > 0.3;
    return head('Features', 'Pickup shoes', 'Two sprung copper shoes that ride on the rails and carry the current, as on HO cars.') + enable(f, 'Use pickup shoes') +
      S('shoe', 'The shoes', `${f2(p.shoeL)} × ${f2(p.shoeW)} · ±${f2(p.side)} from the slot`, `
      <div class="g2">${num('Shoe’s front, along from the front axle', P(f, 'along'), 'mm', { ax: true })}${num('Side, from the slot', P(f, 'side'), 'mm', { min: 0.5 })}
        ${num('Shoe length', P(f, 'shoeL'), 'mm', { min: 2 })}${num('Shoe width', P(f, 'shoeW'), 'mm', { min: 0.5 })}${num('Sunk into the underside', P(f, 'shoeSink'), 'mm', { min: 0, max: 3 })}${num('Room round the shoe', P(f, 'shoePlay'), 'mm', { min: 0, max: 1 })}</div>
      <div class="row"><button class="btn sm ghost" data-act="onRails" data-id="${f.id}">On the rails (±${f2(d.track.rail)})</button></div>
      ${off ? `<div class="note warn">The shoes sit ${f2(p.side)} mm from the slot; the track's rails ${f2(d.track.rail)} mm (Car › Wheels and axles › Track).</div>` : ''}`, { open: true }) +
      S('hold', 'Hook, spring and lead', `hook ${f2(p.hookL)} · spring Ø${f2(p.springD)} × ${f2(p.springDeep)} · lead Ø${f2(p.wireD)}`, `
      <div class="g2">${num('Hook window, at the shoe’s front', P(f, 'hookL'), 'mm', { min: 0 })}${num('Spring Ø', P(f, 'springD'), 'mm', { min: 0 })}${num('Spring pocket depth', P(f, 'springDeep'), 'mm', { min: 0 })}${num('Spring, from the shoe’s front', P(f, 'springAt'), 'mm', { min: 0 })}${num('Lead hole Ø (0: none)', P(f, 'wireD'), 'mm', { min: 0 })}</div>`) +
      about('<div class="note">Each shoe lies in a shallow recess in the underside. Its front end hooks up through a window in the plate, and a coil spring in a pocket behind presses it down onto the rail; where the plate is too thin for the pocket, a boss on top makes room. The lead to the motor goes up through the hole beside the spring.</div>',
        '<div class="note">Not published for any HO car: the shoe and spring sizes start from an Aurora T-Jet (a 3/8" step, a coil about 2.5 mm across) and the rail spacing is your track’s. Measure your own shoes and springs.</div>');
  },
  frontAxle(d) {
    const f = find(d.chassis, 'frontAxle')!, h = heights(podDesign(d)), p = f.params;
    const kind = `<label class="f">The axle runs</label>` + tiles(P(f, 'mount'), [
      ['bracket', 'In the uprights', '<rect x="6" y="6" width="5" height="12"/><rect x="23" y="6" width="5" height="12"/><path d="M3 10h28"/>'],
      ['bearing', 'In bearings', '<rect x="5" y="6" width="7" height="12" rx="3"/><rect x="22" y="6" width="7" height="12" rx="3"/><circle cx="8.5" cy="10" r="2"/><circle cx="25.5" cy="10" r="2"/><path d="M3 10h28"/>'],
      ['bar', 'Under a loose bar', '<path d="M5 18v-6h7v6M22 18v-6h7v6"/><rect x="3" y="6" width="28" height="4" rx="1"/><path d="M8 3v10M26 3v10"/>'],
      ['shock', 'On shock absorbers', '<path d="M6 20V9h8v11M20 20V9h8v11M4 15h26M7 8l6-1M7 5l6-1M21 8l6-1M21 5l6-1"/>'],
      ['steer', 'Steers with the guide', '<rect x="5" y="5" width="5" height="14" transform="rotate(20 7 12)"/><rect x="24" y="5" width="5" height="14" transform="rotate(20 26 12)"/><path d="M17 3v5l-8 6M17 8l8 6"/>'],
    ], 3);
    const raiseNote = Math.abs(p.raise || 0) > 1e-9 ? `<div class="note">The hole is ${f2(Math.abs(p.raise))} mm ${p.raise > 0 ? 'higher' : 'lower'} than the front tyres put it, so the front of the chassis rides ${f2(Math.abs(p.raise))} mm ${p.raise > 0 ? 'lower' : 'higher'}: ${f2(rideClearance(d) - p.raise)} mm above the track. In 3D the chassis stays level and the front wheels move instead.</div>` : '<div class="hint">Moving the hole sets the front ride height, as BRM does with shims or taller holders: up lowers the front of the chassis, down lifts it.</div>';
    const height = S('height', 'Ride height', `hole ${p.raise > 0 ? '+' : ''}${f2(p.raise || 0)} · axle ${f2(h.frontAxle)} up`, `<div class="g2">${num('Move the axle hole up (+) or down (−)', P(f, 'raise'), 'mm', { min: -5, max: 5 })}</div>${raiseNote}`);
    if (p.mount === 'steer') return head('Features', 'Front axle', 'Each front wheel turns on a king pin, with the guide.') + enable(f, 'Use the front axle') + kind + '<div class="row"><button class="btn sm" data-act="steeropen">Rods, arms and king pins</button></div>' + height + kv([['Axle above underside', f2(h.frontAxle)], ['Stub axles', f2(d.car.axleD)]]);
    if (p.mount === 'shock') {
      const b = bearingOf(d, p.bearing);
      return head('Features', 'Front axle', 'Each front wheel on a spring of its own, in a tower on the chassis.') + enable(f, 'Use the front axle') + kind + sel('Bearing', P(f, 'bearing'), choicesFor(d, 'bearing')) + `<div class="g2">${num('Bearing seat', P(f, 'seat'), 'mm', { min: 1, tag: ' ' + srcTag(b?.confirmed !== false && Math.abs((b?.seat ?? 0) - p.seat) < 0.011) })}</div><div class="row"><button class="btn sm" data-act="shocksopen">Springs, towers and travel</button></div>` + height + kv([['Axle above underside', f2(h.frontAxle)], ['Axle diameter', f2(d.car.axleD)]]);
    }
    if (p.mount === 'bar') {
      const b = bearingOf(d, p.bearing);
      return head('Features', 'Front axle', 'The axle in two saddles, under a bar with two screws, as in Carrera’s 1:24 cars.') + enable(f, 'Use the front axle bar') + kind +
        S('place', 'Place', `at ${f2(rearZero() ? d.car.wheelbase - p.along : p.along)} · spread ${f2(p.spread)}`, `<div class="g2">${num('Along, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Spread, centre to centre', P(f, 'spread'), 'mm', { min: 4 })}</div>`, { open: true }) +
        S('seat', 'Bearings', esc(b?.name ?? ''), sel('Bearing', P(f, 'bearing'), choicesFor(d, 'bearing')) + `<div class="g2">${num('Bearing seat', P(f, 'seat'), 'mm', { min: 1, tag: ' ' + srcTag(b?.confirmed !== false && Math.abs((b?.seat ?? 0) - p.seat) < 0.011) })}${num('Saddle thickness', P(f, 'bThick'), 'mm', { min: 0.5 })}${num('Wall round the bearing', P(f, 'wall'), 'mm', { min: 0.2 })}</div><button class="btn sm ghost" data-act="library" data-kind="bearing">${ico('library')}Bearings in the library</button>`, { open: true }) +
        S('cap', 'The bar', `screws ${f2(p.capS)} apart`, `<div class="g2">${num('Screws, ahead of the axle', P(f, 'capAhead'), 'mm', { min: 3 })}${num('Screws, apart', P(f, 'capS'), 'mm', { min: 6 })}${num('Screw size', P(f, 'capScrew'), 'mm', { min: 0.8 })}${num('The axle can rise', P(f, 'capTravel'), 'mm', { min: 0, max: 6 })}${p.capTravel > 0 ? num('Spring Ø above the axle (0: none)', P(f, 'capSpring'), 'mm', { min: 0, max: 10 }) : ''}</div>
        <div class="hint">The screws bite in pillars on the plate. <b>Export › Chassis STL</b> writes the bar as a file of its own; print it the way it is exported, on its flat side.</div>`, { open: true }) + height + kv([['Axle above underside', f2(h.frontAxle)], ['Axle diameter', f2(d.car.axleD)]]);
    }
    if (p.mount === 'bearing') {
      // The same seats as the rear uprights.
      const b = bearingOf(d, p.bearing), ball = p.form === 'sphere';
      return head('Features', 'Front axle', 'Two uprights with a bearing or bushing each, as on metal chassis. They take every seat the rear uprights do.') + enable(f, 'Use front axle uprights') + kind + (drivenFront(d) ? '<div class="note">Front drive: the pod carries the front axle, so these carry the <b>rear</b> wheels, at the rear axle (Pod › Drivetrain).</div>' : '') +
        S('place', 'Place', `at ${f2(rearZero() ? d.car.wheelbase - p.along : p.along)} · spread ${f2(p.spread)}`, `<div class="g2">${num('Along, from front axle', P(f, 'along'), 'mm', { ax: true })}${frontTube(p) ? '' : num('Spread, centre to centre', P(f, 'spread'), 'mm', { min: 4 })}</div>
        ${frontTube(p) ? kv([['Spread, centre to centre (set by the tube)', f2(p.spread)]]) : ''}`, { open: true }) +
        S('seat', 'Seat', ball ? `spherical Ø${f2(p.ballD)}` : `${esc(b?.name ?? '')} · ${p.holder}`, `<label class="f">Seat</label>` + tiles(P(f, 'form'), SEAT_TILES, 2) +
        (ball ? ballRows(f, 'bThick')
        : sel('Bearing', P(f, 'bearing'), choicesFor(d, 'bearing')) + `<label class="f">Holder</label>` + tiles(P(f, 'holder'), HOLDER_TILES, 3) + `
        <div class="g2">${num(p.tube ? 'Seat for the tube ends' : 'Bearing seat', P(f, 'seat'), 'mm', { min: 1, tag: ' ' + srcTag(b?.confirmed !== false && Math.abs((b?.seat ?? 0) - p.seat) < 0.011) })}${num('Upright thickness', P(f, 'bThick'), 'mm', { min: 0.5 })}${num('Wall round the bearing', P(f, 'wall'), 'mm', { min: 0.2 })}</div>
        ${frontTube(p) ? '' : flangeRows(f, p, b, true) + moreRows(f, p, true)}
        ${holderNote(p)}`) + `<div class="row"><button class="btn sm ghost" data-act="library" data-kind="bearing">${ico('library')}Bearings in the library</button></div>`) +
        S('axle', 'Axle', p.independent ? `stub axles · camber ${f2(p.camber)}°` : p.tube ? `tube ${f2(p.tubeLen)}` : 'one axle', `
        ${chk('Each front wheel on its own stub axle', P(f, 'independent'))}
        ${p.independent ? `<div class="g2">${num('Stub length, from the outside of the wheel', P(f, 'stubLen'), 'mm', { min: 3 })}${num('Camber (−: the wheel\'s top leans in)', P(f, 'camber'), '°', { min: -10, max: 10 })}</div>
        ${kv([['Each stub ends, from the centre line', f2(frontStubs(d)!.inner)], ['Inside face of the uprights', f2(p.spread / 2 - p.bThick / 2)]])}
        <div class="note">As BRM's camber holders (S-411k, S-411a) with their stub axles (S-416: 15.5, 17.5 or 20 mm): each wheel turns on its own stub in its own bearing, so the two can run at different speeds. With camber the seat leans about the middle of the upright, and the wheel with it. BRM doesn't publish the angle; 1 to 2° is a common start.</div>`
        : `${chk('One axle tube through both uprights', P(f, 'tube'))}
        ${p.tube ? `<div class="g2">${num('Tube length', P(f, 'tubeLen'), 'mm', { min: 8, tag: ' ' + srcTag(false) })}${num('Tube diameter', P(f, 'tubeD'), 'mm', { min: 0.5, tag: ' ' + srcTag(false) })}</div>${tubeNote(ball, true)}` : ''}`}
        ${chk('Cross brace under the axle', P(f, 'brace'))}${p.brace ? braceRows(f, false) : ''}${chk('Lube hole under each seat', P(f, 'lube'))}`) + height + `
        ${kv([['Axle above underside', f2(h.frontAxle)], ['Axle diameter', f2(d.car.axleD)], ['Bearing', ball ? 'spherical bushing' : b ? `${b.name}` : '–']])}` +
        about('<div class="note">The axle stands at the middle of the front tyres. Plafit’s front holder is a 9 × 9 × 6 mm block round a 6 mm bearing for a 3 mm axle; the starting sizes follow it.</div>');
    }
    return head('Features', 'Front axle bracket', 'Two uprights that carry the front axle.') + enable(f, 'Use front axle brackets') + kind + (drivenFront(d) ? '<div class="note">Front drive: the pod carries the front axle, so these carry the <b>rear</b> wheels, at the rear axle (Pod › Drivetrain).</div>' : '') +
      S('brackets', 'Uprights', `spread ${f2(p.spread)} · ${f2(p.width)} × ${f2(p.thick)}`, `
      <div class="g2">${num('Along, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Spread, centre to centre', P(f, 'spread'), 'mm', { min: 4 })}${num('Upright length', P(f, 'width'), 'mm', { min: 2 })}${num('Upright thickness', P(f, 'thick'), 'mm', { min: 1 })}${num('Grub screw hole', P(f, 'grub'), 'mm', { min: 0 })}</div>`, { open: true }) +
      S('axle', 'Axle', `${p.slot ? 'open slot' : 'closed'} · travel ${f2(p.travel)}${p.independent ? ' · stub axles' : ''}`, `
      ${chk('Open slot, so the axle drops in from above', P(f, 'slot'))}
      <div class="g2">${num('Axle travel, up and down', P(f, 'travel'), 'mm', { min: 0, max: 6 })}</div>
      ${chk('A second grub screw from above (closes the slot)', P(f, 'grubTop'))}
      ${chk('Each front wheel on its own stub axle', P(f, 'independent'))}
      ${p.grubTop && p.slot ? '<div class="note">With a grub screw from above the uprights are closed at the top: the axle goes in from the side.</div>' : ''}
      ${p.independent ? `<div class="note">The uprights are at least 5 mm thick to hold a stub axle. Each stub ends ${f1(p.spread / 2 - Math.max(p.thick, 5) / 2 - 1)} mm from the centre line.</div>` : ''}`) + height + `
      ${kv([['Axle above underside', f2(h.frontAxle)], ['Axle diameter', f2(d.car.axleD)]])}` +
      about('<div class="note">The grub screw hole runs up from underneath to the axle, for setting ride height with an M2 grub screw.</div>');
  },
  bodyMounts(d) {
    const f = find(d.chassis, 'bodyMounts')!, p = f.params, own = p.posts.filter((q) => q.h !== undefined).length;
    return head('Features', 'Body mounts', 'Where the body screws on. A spot off the centre line makes a pair.') + enable(f, 'Use body mounts') +
      S('spots', 'Spots', `${p.posts.length} spot${p.posts.length === 1 ? '' : 's'}${own ? ` · ${own} with ${own === 1 ? 'its' : 'their'} own height` : ''}`, `
      <div class="lst"><div class="hdr ph"><span></span><span>${zl('Along, from front axle')}</span><span>Side, from centre</span><span>Height</span><span></span></div>
      ${p.posts.map((q, i) => `<div class="li ph"><span class="n">${i + 1}</span><span class="num"><input data-path="${P(f, `posts.${i}.along`)}" ${axv(q.along)}></span><span class="num"><input data-path="${P(f, `posts.${i}.side`)}" data-min="0" ${lv(q.side)}></span><span class="num${q.h !== undefined ? ' own' : ''}"><input data-path="${P(f, `posts.${i}.h`)}" data-min="0" data-max="40" aria-label="Height of mount ${i + 1} above the plate" ${lv(postHeight(p, q))}></span><button class="iconbtn" data-act="dellist" data-path="${P(f, 'posts')}" data-i="${i}" title="Remove">${ico('x')}</button></div>`).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="addpost">${ico('plus')}Add a mount</button><button class="btn sm ghost" data-act="centreposts" title="One mount between the guide and the front axle, one behind the rear axle">${ico('post')}Two on the centre line</button>${own ? `<button class="btn sm ghost" data-act="sameposts">All the same height</button>` : ''}</div>
      <div class="hint">Type a height to give one spot its own. The others follow <b>Post height</b> below.</div>`, { open: true }) +
      S('posts', 'Posts', `Ø${f2(p.padD)} × ${f2(p.height)} · hole ${f2(p.hole)}`, `
      <div class="g2">${num('Post diameter', P(f, 'padD'), 'mm', { min: 2 })}${num('Post height above plate', P(f, 'height'), 'mm', { min: 0 })}${num('Screw hole', P(f, 'hole'), 'mm', { min: 0.5 })}${num('Head recess', P(f, 'recessD'), 'mm', { min: 0 })}${num('Recess depth', P(f, 'recessDepth'), 'mm', { min: 0 })}</div>`, { open: true }) +
      S('loose', 'Loose body', p.loose ? `floats ${f2(p.floatBy)} · leans ${f1(looseLean(d))}°` : 'no', `${chk('The body floats, with its screws tight', P(f, 'loose'))}
      ${p.loose ? `<div class="g2">${num('The body floats', P(f, 'floatBy'), 'mm', { min: 0.1, max: 1.5 })}</div>${kv([['Leans, each way', `${f1(looseLean(d))}°`], ['Its edge comes down', `${f1((d.car.rear.inOut + d.car.rear.tyreW / 2) * Math.sin((looseLean(d) * Math.PI) / 180))} mm`], ['For each screw', 'an M2 washer and a printed sleeve']])}<div class="hint">The screw clamps the sleeve on the body’s own post, and the sleeve is a little longer than the mount. So the play is always the same, and the screws cannot work loose. The body’s post has to be at least 4 mm across. The mounts get wider holes and a deeper recess.</div>` : '<div class="hint">Racers loosen the body screws a little, so the body moves by itself. This sets that play exactly.</div>'}`) +
      about('<div class="note">Drag the handles in the top view to move a mount. These spots are what SlotForge Anvil will build its body posts on.</div>');
  },
  podMounts(d) {
    const f = find(d.chassis, 'podMounts')!, l = find(d.pod, 'lugs')!.params, p = f.params, imp = d.pod.imported, lugZ = imp ? state.built?.top?.lugZ : null;
    const high = !imp && find(d.pod, 'base')!.params.onTop === true;
    return head('Features', 'Pod mounts', 'The screw points the pod sits on. Their positions come from the pod.') + `${builtIn(d) ? '<div class="note warn">Not used: the motor mount is built into the chassis (Pod › Base plate).</div>' : ''}` + enable(f, 'Use pod mounts') +
      S('mounts', 'Mounts', `Ø${f2(p.padD)}${p.padH > 0 && !high ? ` · ${f2(p.padH)} above the plate` : ''}`, `
      <div class="g2">${imp ? '' : num('Screw hole', P(f, 'hole'), 'mm', { min: 0.5 }) + num('Slots, longer than round by', P(f, 'slotL'), 'mm', { min: 0, max: 6 })}${num('Pad diameter', P(f, 'padD'), 'mm', { min: 2 })}${high ? '' : num('Height above the plate', P(f, 'padH'), 'mm', { min: 0, max: 15 }) + num('Raised round the pads', P(f, 'mountAround'), 'mm', { min: 0, max: 15 })}</div>
      ${lugZ != null ? `<div class="row"><button class="btn sm ghost" data-act="matchlugs">Match the pod's lugs (${f2(Math.max(0, lugZ - find(d.chassis, 'outline')!.params.thickness))} mm)</button></div>` : ''}
      <div class="hint">${high ? 'The pod lies on top of the plate, so its mounts are level with it.' : imp ? 'Raise the mounts to where the pod\'s lugs lie, so that its underside stays level with the chassis.' : 'The pod\'s lugs move up with the mounts, so the pod stays where it is.'}</div>`, { open: true }) +
      S('rails', 'Rails between the mounts', p.mountRails === 'none' ? 'none' : `${f2(p.mountRailW)} wide · ${f2(p.mountRailH)} above the plate`, `
      <div class="seg">${segBtn(P(f, 'mountRails'), 'none', 'None')}${segBtn(P(f, 'mountRails'), 'sides', 'Along')}${segBtn(P(f, 'mountRails'), 'ends', 'Across')}${segBtn(P(f, 'mountRails'), 'all', 'Both')}</div>
      ${p.mountRails === 'none' ? '' : `<div class="g2">${num('Rail width', P(f, 'mountRailW'), 'mm', { min: 0.4, max: 20 })}${num('Height above the plate', P(f, 'mountRailH'), 'mm', { min: 0, max: 15 })}</div>`}
      <div class="hint">Along joins the mounts on each side, across joins left and right. The rails stop where the pod goes.</div>`, { open: true }) +
      S('recess', 'Screw heads', p.recessDepth > 0 ? `Ø${f2(p.recessD)} × ${f2(p.recessDepth)}` : 'no recess', `
      <div class="g2">${num('Head recess', P(f, 'recessD'), 'mm', { min: 0 })}${num('Recess depth', P(f, 'recessDepth'), 'mm', { min: 0 })}</div>
      <div class="hint">For screws put in from under the chassis. A depth of 0 leaves the underside flat.</div>`, { open: true }) +
      kv([...(imp ? [] : [['Pattern', `${f2(l.patternX)} × ${f2(l.patternY)}`] as [string, string]]), ['Screws', String(imp ? imp.mounts.length : 4)]]) +
      about(imp ? '<div class="note">The places and the screw hole come from the pod: <b>Pod › Imported pod</b>.</div>' : '<div class="note">Change the pattern under <b>Pod › Mount lugs</b>. The hole is a pilot for a 2.2 mm self-tapping screw put in from above. For screws from below it needs room for the screw, such as 2.2 mm for M2.</div>');
  },
  podOpening(d) {
    const f = find(d.chassis, 'podOpening')!, lay = podLayout(d);
    return head('Features', 'Pod opening', 'The cut-out the pod drops into. It follows the pod.') + `${builtIn(d) ? '<div class="note warn">Not used: the motor mount is built into the chassis (Pod › Base plate).</div>' : ''}` + enable(f, 'Cut the pod opening') + `
      <div class="g2">${num('Gap around the pod', P(f, 'gap'), 'mm', { min: 0 })}</div>
      ${kv([['Opening', `${f1(lay.x1 - lay.x0 + 2 * f.params.gap)} × ${f1((lay.widest ?? lay.width) + 2 * f.params.gap)}`]])}
      <div class="note">The gap lets the pod float. More gap gives more movement.</div>`;
  },
  drivetrain(d) {
    const h = heights(podDesign(d)), dt = d.drivetrain, g = gearOf(d), m = motorOf(d);
    const inline = dt.layout === 'inline', fwd = drivenFront(d), forced = needsInline(d) && !d.pod.imported;
    const wheel = fwd ? 'front' : 'rear';
    return head('Pod', 'Drivetrain', 'Which wheels the motor drives, where it sits, and its gears. The pod is built around them.') +
      driveSections(d) +
      S('layout', 'Layout', `${dt.layout} · drives ${dt.drives}`, (forced ? '<div class="note">Inline: the drive shaft runs along the car, so the motor and its pinion lie in line with it.</div>' : tiles('drivetrain.layout', [
      ['inline', 'Inline', '<rect x="5" y="7" width="14" height="10" rx="2"/><path d="M19 12h6M27 3v18"/>'],
      ['sidewinder', 'Sidewinder', '<rect x="8" y="5" width="16" height="8" rx="2"/><path d="M24 9h4M4 19h26"/>'],
      ['anglewinder', 'Anglewinder', '<rect x="7" y="5" width="16" height="8" rx="2" transform="rotate(-22 15 9)"/><path d="M4 20h26"/>'],
    ], 3)) + sel(inline ? 'Gear beside the pinion, on the' : 'The motor drives the', 'drivetrain.drives', inline ? { right: 'Right', left: 'Left' } : { right: `Right ${wheel} wheel`, left: `Left ${wheel} wheel` }), { open: true }) +
      S('parts', 'Motor and gears', `${esc(m.name)} · ${g.pinionT}:${g.gearT}`, sel('Motor', 'drivetrain.motor', choicesFor(d, 'motor')) + chk('Motor turned end for end: the shaft comes out of its endbell', 'drivetrain.reverse') + motorShaft(d) +
      sel('Gear set', 'drivetrain.gear', choicesFor(d, 'gear')) + `<div class="row"><button class="btn sm ghost" data-act="library" data-kind="motor">${ico('library')}Motors in the library</button><button class="btn sm ghost" data-act="library" data-kind="gear">${ico('library')}Gear sets</button></div>`, { open: true }) +
      S('place', 'Where they sit', `offset ${f2(dt.offset)} · ${inline ? `face ${f2(dt.faceGap)}` : `centre ${f2(dt.centre)}`}`, `
      <div class="g2">${num('Offset (axle above shaft)', 'drivetrain.offset')}
        ${inline ? num('Motor face to axle', 'drivetrain.faceGap', 'mm', { min: 2, tag: ' ' + srcTag(false) }) : num(dt.layout === 'sidewinder' ? 'Shaft to axle' : 'Pinion ahead of the axle', 'drivetrain.centre', 'mm', { min: 2, tag: ' ' + srcTag(false) })}
        ${num('Move motor along', 'drivetrain.shiftX')}${num('Move motor sideways', 'drivetrain.shiftY')}
        ${dt.layout === 'anglewinder' ? `<label class="fx">Motor angle to the rear axle<span class="num"><input data-path="drivetrain.angle" data-min="0" data-max="45" value="${f2(motorAngle(d))}" inputmode="decimal" spellcheck="false"><small>°</small></span></label>` : ''}</div>
      ${dt.layout === 'anglewinder' && Math.abs(motorAngle(d) - gearAngle(d)) > 0.5 ? `<div class="note warn">These gears are cut for <b>${gearAngle(d)}°</b>; the motor is set at ${f2(motorAngle(d))}°. <button class="btn sm ghost" data-act="gearangle">Follow the gears</button></div>` : ''}
      <div class="note warn">${inline ? 'The motor-face distance' : 'The shaft-to-axle distance'} is <b>unconfirmed</b>: no maker publishes it. Measure a real pod if you can, and test-fit before racing.</div>`) +
      (inline ? S('slot', 'Crown gear slot', `from ${f2(crownSlot(d).from)} to ${f2(crownSlot(d).to)} off the shaft`, `
      <div class="g2">${num('Starts inside the pinion’s edge', 'drivetrain.slotIn', 'mm', { min: -5, max: 10 })}${num('Slot width', 'drivetrain.slotW', 'mm', { min: 1 })}${num('Room past the gear’s rim', 'drivetrain.slotRoom', 'mm', { min: 0 })}</div>
      ${kv([['Inner edge, from the motor’s shaft', f2(crownSlot(d).from)], ['Outer edge', f2(crownSlot(d).to)]])}
      <div class="hint">Where the crown gear dips below the plate it runs in a slot, in the pod's floor and in the chassis behind it. The crown's teeth reach in past the pinion's edge as deep as they mesh, so the slot starts inside it: if the teeth rub on the slot's inner edge and will not mesh fully, start it further in. Measured across the car from the motor's shaft towards the gear.</div>`) : '') + `
      ${kv([[fwd ? 'Front axle above underside' : 'Rear axle above underside', f2(h.axle)], ['Motor shaft above underside', f2(h.shaft)], ['Motor above underside', f2(h.motorBottom)], ['Gear ratio', `${(g.gearT / g.pinionT).toFixed(2)} : 1`], ['Pinion Ø + gear Ø', f2(g.pinionD + g.gearD)], ...(inline ? [] : [['These gears ask for', f2(meshCentre(g, dt.layout))]]), ...(dt.layout === 'anglewinder' ? [['Angle the gears are cut for', gearAngle(d) + '°'], ['Pinion on the shaft, from the can', f2(pinionOut(d))]] : [])])}`;
  },
  base(d) {
    const f = find(d.pod, 'base')!, lay = podLayout(d), p = f.params;
    const inside = p.builtIn === true;
    return head('Pod', 'Base plate', 'The floor of the pod, and how the motor mount is held.') + `
      <label class="f">How the motor mount is held</label>
      <div class="tiles t3" style="grid-template-columns:1fr 1fr">
        <button class="tile ${inside ? '' : 'on'}" data-act="builtin" data-v="0"><svg viewBox="0 0 34 24"><rect x="3" y="5" width="28" height="14" rx="2"/><rect x="10" y="8" width="14" height="8" rx="1"/><circle cx="8" cy="8" r="1"/><circle cx="26" cy="16" r="1"/></svg>Separate pod</button>
        <button class="tile ${inside ? 'on' : ''}" data-act="builtin" data-v="1"><svg viewBox="0 0 34 24"><rect x="3" y="5" width="28" height="14" rx="2"/><path d="M12 8v8M22 8v8M12 12h10"/></svg>Built into the chassis</button>
      </div>
      ${inside ? '<div class="hint">One part, as on Plafit- and Schöler-style metal chassis: the motor seat and the rear bearing uprights stand on the chassis plate. Mount lugs, pod mounts and the opening’s gap are not used, and Export gives one STL. Everything else in Pod works as before.</div>' : '<div class="hint">A pod of its own, in an opening in the chassis, screwed on with its lugs and free to float.</div>'}
      ${inside ? `<label class="f">What the motor mount stands on</label>
      <div class="tiles t3" style="grid-template-columns:1fr 1fr">
        <button class="tile ${p.onPlate ? '' : 'on'}" data-act="onplate" data-v="0"><svg viewBox="0 0 34 24"><path d="M14 2l-6 20h18l-6-20z"/><rect x="5" y="11" width="24" height="9" rx="1"/></svg>Its own base plate</button>
        <button class="tile ${p.onPlate ? 'on' : ''}" data-act="onplate" data-v="1"><svg viewBox="0 0 34 24"><path d="M14 2l-6 20h18l-6-20z"/><rect x="13" y="9" width="8" height="8" rx="1"/><path d="M5 19h24"/></svg>The chassis plate</button>
      </div>
      <div class="hint">${p.onPlate
        ? 'No base plate: the motor seat stands on the chassis where the motor is, and a bar as long as the bearing holders runs across under the rear axle from one upright to the other. The chassis outline decides the rest, and beside the motor the chassis ends at the seat’s wall, so it can be little wider than the motor; where an upright stands past the outline, the bar’s ends reach out to it.'
        : 'The pod’s base plate, as wide as the bearing uprights and as long as the pod, is joined to the chassis: the chassis is at least that wide there.'}</div>` : ''}` +
      S('plate', p.onPlate && inside ? 'The floor' : 'The plate', inside && p.onPlate ? `${f2(p.thickness)} thick${p.sideways ? ` · ${f2(p.sideways)} sideways` : ''}` : `${f2(p.width)} wide · ${f2(p.thickness)} thick${p.sideways ? ` · ${f2(p.sideways)} sideways` : ''}`, `
      <div class="g2">${inside && p.onPlate ? '' : num('Width', P(f, 'width'), 'mm', { min: 8 })}${num(inside && p.onPlate ? 'Floor thickness, under the seat and the uprights' : 'Thickness', P(f, 'thickness'), 'mm', { min: 0.6 })}${num('Move the pod sideways', P(f, 'sideways'), 'mm', { min: -15, max: 15 })}</div>
      ${(() => { const want = podSideways(d); return Math.abs(want - (p.sideways || 0)) > 0.05 ? `<div class="note warn">The gear runs free of the rear tyre with the pod moved <b>${f1(Math.abs(want))} mm to the ${want < 0 ? 'left' : 'right'}</b>${want === 0 ? ' (back on the centre line)' : ''}. <button class="btn sm ghost" data-act="podfit">Move it there</button></div>` : ''; })()}
      <div class="hint">Sideways moves the whole pod with its motor, gear, bearing holders and screws: to the right (+) or the left (−) of the car. Use it when the gear comes too close to the rear tyre.</div>`, { open: true }) +
      (inside ? '' : S('own', 'Printed, or yours', p.own ? 'a holder I have' : 'printed', `${chk('I have this holder: don’t export the pod', P(f, 'own'))}
      <div class="hint">${p.own ? 'The pod stands for the holder you have, such as Carrera’s own: the chassis is made to fit it and the checks count it, but only the chassis is exported. Set its screw places in Pod › Mount lugs; the chassis gets slots there, so a millimetre more or less still fits.' : 'For a chassis that takes a motor holder you already have, such as Carrera’s own.'}</div>`)) +
      (inside ? '' : S('top', 'On top of the chassis', p.onTop ? `rests ${f2(p.rest)} · drop ${f2(p.drop)}` : 'no: in its opening', `
      ${chk('The pod sits on top of the chassis', P(f, 'onTop'))}
      ${p.onTop ? `<div class="g2">${num('Rests on the chassis by', P(f, 'rest'), 'mm', { min: 0, max: 10 })}${num('Motor and axle, up or down in the pod', P(f, 'drop'), 'mm', { min: -10, max: 10 })}</div>
      ${kv([['The chassis rides above the track', f2(rideClearance(d))], ['Ground clearance asked for', f2(d.car.clearance)]])}
      ${Math.abs(podRide(d)) > 0.005 ? `<div class="note warn">With the motor and axle at <b>${f2(p.drop)} mm</b> the chassis rides ${f2(Math.abs(podRide(d)))} mm ${podRide(d) > 0 ? 'lower' : 'higher'} than the ground clearance you asked for. Set them to <b>${f2(-find(d.chassis, 'outline')!.params.thickness)} mm</b> (the plate's thickness, downward) to keep it. <button class="btn sm ghost" data-act="podlevel">Do that</button></div>` : ''}
      <div class="hint">On top, the pod rests on the chassis rails instead of dropping into its opening, as on the makers' chassis: the rails beside and behind the pod are wider by what it rests on. The motor and the axle then go down through the pod's floor by the plate's thickness, with the motor's screw holes and the bearing seats, so that they sit where they did.</div>` : ''}`)) + `
      ${inside && p.onPlate ? '' : kv([['Length', f1(lay.x1 - lay.x0)], ['Width used', f1(lay.width)], ...(lay.seatFoot ? [['Widest, at the motor', f1(lay.widest)]] : [])])}` +
      about('<div class="note">The base is never narrower than the bearing holders or the motor need. Its length follows the screw pattern.</div>');
  },
  motorSeat(d) {
    const f = find(d.pod, 'motorSeat')!, m = motorOf(d), p = f.params, t = solderTabs(d);
    const END: Record<string, string> = { slots: 'tab slots', open: 'open', closed: 'closed' };
    const sc = motorScrews(d);
    const screwFields = sc.own
      ? `<div class="g2">${num('Screws apart, centre to centre (0: none)', P(f, 'screwPitch'), 'mm', { min: 0 })}${num('Line through them, from level', P(f, 'screwLine'), '°', { min: -90, max: 90 })}${num('Screw hole', P(f, 'screwHole'), 'mm', { min: 0.3 })}${num('Middle, across from the shaft', P(f, 'screwAcross'), 'mm')}${num('Middle, up from the shaft', P(f, 'screwUp'), 'mm')}</div>`
      : `${kv([['Screws apart', sc.pitch > 0 ? f2(sc.pitch) : 'none'], ['Line through them', `${f2(sc.line)}° ${sc.line > 0 ? '(rising to the right)' : sc.line < 0 ? '(falling to the right)' : '(level)'}`]])}<div class="g2">${num('Screw hole', P(f, 'screwHole'), 'mm', { min: 0.3 })}</div>`;
    const at = (i: number) => (t.at[i] ? `${f2(t.at[i][0])} across, ${f2(t.at[i][1])} up` : 'none');
    const tabFields = t.own
      ? `<div class="g2">${num('Tab 1 across', P(f, 'tabA1'))}${num('Tab 1 up', P(f, 'tabU1'))}${num('Tab 2 across', P(f, 'tabA2'))}${num('Tab 2 up', P(f, 'tabU2'))}${num('Tab width', P(f, 'tabW'), 'mm', { min: 0.2 })}${num('Tab height', P(f, 'tabH'), 'mm', { min: 0.2 })}${num('Sticks out of the endbell', P(f, 'tabOut'), 'mm', { min: 0 })}</div>`
      : kv([['Tab 1', at(0)], ['Tab 2', at(1)], ['Size', t.at.length ? `${f2(t.w)} × ${f2(t.h)}, out ${f2(t.out)}` : '—']]);
    return head('Pod', 'Motor seat', 'Two bulkheads hold the motor by its bosses; the shaft-side one takes the motor screws.') + enable(f, 'Build the motor seat') +
      S('seat', 'Bulkheads', `wall ${f2(p.wall)} · play ${f2(p.clear)}`, `<div class="g2">${num('Wall thickness', P(f, 'wall'), 'mm', { min: 0.8 })}${num('Play around the motor', P(f, 'clear'), 'mm', { min: 0 })}</div>`, { open: true }) +
      S('endbell', 'Endbell end', END[p.endbell], tiles(P(f, 'endbell'), [
        ['slots', 'Tab slots', '<path d="M3 4V21H31V4H27V14H23V4H20V10A3 3 0 0 1 14 10V4H11V8H7V4Z"/>'],
        ['open', 'Open end', '<path d="M3 21H31M5 21V14M29 21V14"/>'],
        ['closed', 'Closed', '<path d="M3 4V21H31V4H20V10A3 3 0 0 1 14 10V4Z"/>'],
      ], 3) + `<div class="hint">${p.endbell === 'slots' ? 'A slot for each solder tab, open to the top and right through the bulkhead: the motor drops in with its tabs, and the wires leave out of the back.' : p.endbell === 'open' ? 'No bulkhead at the endbell: the shaft-side bulkhead and the motor screws (and the strap) hold the motor. Room for any tabs and wiring.' : 'The bulkhead with only the opening for the boss: for a motor whose tabs are cut off or bent flat.'}</div>`) +
      S('tabs', 'Solder tabs', t.at.length ? `${t.own ? 'set here' : 'the motor’s'} · ${f2(t.w)} × ${f2(t.h)} · out ${f2(t.out)}` : 'none', `${tabFields}
      ${p.endbell === 'slots' ? `<div class="g2">${num('Room round the tabs', P(f, 'tabPlay'), 'mm', { min: 0 })}</div>` : ''}
      <div class="hint">Each tab's middle from the shaft, looking at the endbell from behind the motor: across, + to the right; up, + above the shaft. ${t.own ? 'Set here for this design.' : 'They are the motor’s, and estimates for the built-in motors: measure yours, and set them here.'}</div>
      <div class="row"><button class="btn sm ghost" data-act="tabsown">${ico('link')}${t.own ? 'Use the motor’s tabs again' : 'Set them here'}</button></div>`) +
      S('screws', 'Motor screw holes', sc.pitch > 0 ? `${sc.own ? 'set here' : 'the motor’s'} · ${f2(sc.pitch)} apart${sc.line ? ` · line ${f2(sc.line)}°` : ''} · Ø${f2(sc.hole)}` : 'none', `${screwFields}
      <div class="hint">Looking at the motor's face, the end the shaft comes out of: the line through the two holes, from level, + rising to the right (a slimline's falls 30° to the right, so its left screw is the higher one); the middle of the pair, moved from the shaft across (+ to the right) and up. ${sc.own ? 'Set here for this design.' : 'They are the motor’s: if yours differs, set them here, or change the motor in the library.'}</div>
      <div class="row"><button class="btn sm ghost" data-act="screwsown">${ico('link')}${sc.own ? 'Use the motor’s screw holes again' : 'Set them here'}</button></div>`) +
      S('strap', 'Strap over the motor', p.strap ? `${f2(p.strapW)} × ${f2(p.strapT)} · gap ${f2(p.strapClear)}` : 'none', `
      ${chk('A strap over the motor, screwed down', P(f, 'strap'))}
      ${p.strap ? `<div class="g2">${num('Strap, from the motor\'s middle', P(f, 'strapAt'), 'mm')}${num('Strap width', P(f, 'strapW'), 'mm', { min: 1 })}${num('Strap thickness', P(f, 'strapT'), 'mm', { min: 0.4 })}${num('Gap above the motor', P(f, 'strapClear'), 'mm', { min: 0 })}${num('Ears past the wall', P(f, 'strapEar'), 'mm', { min: 1 })}${num('Hole in the strap', P(f, 'strapHole'), 'mm', { min: 0.3 })}${num('Screw hole in the pod', P(f, 'strapScrew'), 'mm', { min: 0.3 })}</div>
      ${d.drivetrain.layout === 'inline' ? '' : '<div class="hint">Where the rear axle is too close behind the motor, the strap is held at the front only. From 9 mm wide it then gets two screws.</div>'}
      <div class="hint">The strap is a part of its own: it holds the motor down in its seat, so a motor without screw holes, or one you swap often, stays put. <b>Export › Pod STL</b> writes it as a file of its own.</div>` : ''}`) + `
      ${kv([['Motor', m.name], ['Front boss', 'Ø' + f2(m.bossD)]])}`;
  },
  uprights(d) {
    const f = find(d.pod, 'uprights')!, p = f.params, b = bearingOf(d, p.bearing);
    const ball = p.form === 'sphere';
    const spreadRow = p.tube
      ? kv([['Spread, outside (set by the tube)', f2(uprightSpread(d))]])
      : `<div class="g2">${num('Spread, outside', P(f, 'spread'), 'mm', { min: 8 })}</div>${Math.abs(uprightSpread(d) - p.spread) > 0.01 ? kv([['Spread used (the motor lies between the holders)', f2(uprightSpread(d))]]) : ''}`;
    return head('Pod', 'Axle uprights', 'The two holders for the rear axle. Both seats are cut in one pass, so they are always in line.') + enable(f, 'Build the axle uprights') +
      S('seat', 'Seat', ball ? `spherical Ø${f2(p.ballD)}` : `${esc(b?.name ?? '')} · ${p.holder}`, `<label class="f">Seat</label>` + tiles(P(f, 'form'), SEAT_TILES, 2) +
      (ball ? ballRows(f, 'thick')
      : sel('Bearing', P(f, 'bearing'), choicesFor(d, 'bearing')) + `<label class="f">Holder</label>` + tiles(P(f, 'holder'), HOLDER_TILES, 3) + `
      <div class="g2">${num(p.tube ? 'Seat for the tube ends' : 'Seat diameter', P(f, 'seat'), 'mm', { min: 2, tag: ' ' + srcTag(b?.confirmed !== false && Math.abs((b?.seat ?? 0) - p.seat) < 0.011) })}${num('Wall around seat', P(f, 'wall'), 'mm', { min: 0.8 })}${num('Upright thickness', P(f, 'thick'), 'mm', { min: 1 })}</div>
      ${p.tube ? '' : flangeRows(f, p, b) + moreRows(f, p)}
      ${holderNote(p)}<button class="btn sm ghost" data-act="library" data-kind="bearing">${ico('library')}Bearings in the library</button>`), { open: true }) +
      S('spread', 'Spread and tube', p.tube ? `tube ${f2(p.tubeLen)} × Ø${f2(p.tubeD)}` : `spread ${f2(uprightSpread(d))}`, `
      ${chk('One axle tube through both uprights', P(f, 'tube'))}
      ${p.tube ? `<div class="g2">${num('Tube length', P(f, 'tubeLen'), 'mm', { min: 8, tag: ' ' + srcTag(false) })}${num('Tube diameter', P(f, 'tubeD'), 'mm', { min: 0.5, tag: ' ' + srcTag(false) })}</div>
      ${tubeNote(ball, false)}` : ''}
      ${spreadRow}`) +
      S('height', 'Ride height', `hole ${p.raise > 0 ? '+' : ''}${f2(p.raise || 0)}`, `<div class="g2">${num('Move the axle hole up (+) or down (−)', P(f, 'raise'), 'mm', { min: -5, max: 5 })}</div>
      <div class="${Math.abs(p.raise || 0) > 1e-9 ? 'note' : 'hint'}">${Math.abs(p.raise || 0) > 1e-9 ? `The hole, and the motor with it, is ${f2(Math.abs(p.raise))} mm ${p.raise > 0 ? 'higher' : 'lower'} than the rear tyres put it, so the rear of the chassis rides ${f2(Math.abs(p.raise))} mm ${p.raise > 0 ? 'lower' : 'higher'}: ${f2(rideClearance(d) - p.raise)} mm above the track. In 3D the chassis stays level and the rear wheels move instead.` : 'Moving the hole sets the rear ride height: up lowers the rear of the chassis, down lifts it. The motor moves with the axle, so the gears still mesh.'}</div>`) +
      (d.drivetrain.layout === 'inline' ? '' : S('bar', 'Loose bar', p.bar ? `slides ${f2(p.barSlot)} · screws ${f2(p.barS)} apart` : 'no: part of the pod', `
      ${chk('The two holders on a loose bar', P(f, 'bar'))}
      ${p.bar ? `<div class="g2">${num('It slides, in all', P(f, 'barSlot'), 'mm', { min: 0, max: 5 })}${num('Screws, behind the axle', P(f, 'barBack'), 'mm', { min: 4 })}${num('Screws, apart', P(f, 'barS'), 'mm', { min: 4 })}${num('Screw size', P(f, 'barScrew'), 'mm', { min: 0.8 })}${num('Foot thickness', P(f, 'barT'), 'mm', { min: 1 })}</div>` : ''}
      <div class="hint">${p.bar ? 'Loosen the two screws, lay a strip of paper between the gears, press the axle towards the motor and tighten. The pod gets a tail on the chassis plate behind the axle, where the screws bite. Its thickness is that of the lugs (Pod › Mount lugs).' : 'As in Carrera’s 1:24 cars: slide the axle to set the play between the gears.'}</div>`)) +
      (axleBar(d) ? '' : S('gears', 'Room for other gear sets', p.gearMove === 'none' ? 'none' : `${p.gearMove === 'axle' ? (p.axleForm === 'slot' ? 'axle slot' : 'spare holes') : 'motor slides'} · ${p.offsets.length} place${p.offsets.length === 1 ? '' : 's'}`, gearPlaceRows(d, f))) +
      S('extras', 'Extras', [!axleBar(d) && p.brace && 'brace', !axleBar(d) && p.buttress && 'buttress', !axleBar(d) && p.lube && 'lube holes', p.tabNotch && 'solder tab'].filter(Boolean).join(' · ') || 'none', `${axleBar(d) ? '<div class="hint">The brace, the buttress, the lube holes and spare places for other gears are for holders that are part of the pod. On a loose bar they are not used.</div>' : `${chk('Cross brace under the axle', P(f, 'brace'))}${p.brace ? braceRows(f, true) : ''}${chk('Buttress on the motor side', P(f, 'buttress'))}${chk('Lube hole under each seat', P(f, 'lube'))}`}${chk('Room for the motor’s solder tab', P(f, 'tabNotch'))}`) +
      about(`<div class="note">The printer's fix for sideways holes (${f2(d.printer.boreFix ?? d.printer.holeFix)} mm) is added to the seat when the part is built.</div>`);
  },
  lugs(d) {
    const f = find(d.pod, 'lugs')!, p = f.params;
    return head('Pod', 'Mount lugs', 'The four screw points of the pod. The chassis takes its pod mounts from these.') + `${builtIn(d) ? '<div class="note warn">Not used: the motor mount is built into the chassis (Pod › Base plate).</div>' : ''}` + enable(f, 'Build the lugs') +
      S('lugs', 'Lugs', `${f2(p.patternX)} × ${f2(p.patternY)} · float ${f2(p.float)}`, `
      <div class="g2">${num('Pattern, along', P(f, 'patternX'), 'mm', { min: 10 })}${num(p.frontY > 0 ? 'Rear screws, apart' : 'Pattern, across', P(f, 'patternY'), 'mm', { min: 4 })}${num('Front screws, apart (0: the same)', P(f, 'frontY'), 'mm', { min: 0 })}${num('Rear screws behind the axle', P(f, 'rearBehindAxle'))}${num('Lug diameter', P(f, 'lugD'), 'mm', { min: 2 })}${num('Lug thickness', P(f, 'lugT'), 'mm', { min: 0.8 })}${num('Screw hole', P(f, 'hole'), 'mm', { min: 0.5 })}${num('Float: play on the screws', P(f, 'float'), 'mm', { min: 0, max: 2 })}</div>`, { open: true }) +
      about('<div class="note">Float makes the pod’s screw holes that much larger, so a pod on loosened screws can move. The pod opening’s gap must leave half of it all round.</div>',
        '<div class="note">The default 63.2 × 20 pattern was measured on printed Slot.it-compatible chassis and pods.</div>');
  },
  rib(_d) {
    return multi('rib', 'Shape', 'Ribs and strakes', 'A fin along a line you set, with its own height at each end. On top it stiffens; underneath it is a strake.', (f) => `
      ${pointList(f, 'Along, from front axle', 'Side, from centre')}
      <div class="seg">${segBtn(P(f, 'side'), 'top', 'On top')}${segBtn(P(f, 'side'), 'under', 'Underneath')}</div>
      <div class="g2">${num('Height at the start', P(f, 'h0'), 'mm', { min: 0 })}${num('Height at the end', P(f, 'h1'), 'mm', { min: 0 })}${num('Thickness', P(f, 'width'), 'mm', { min: 0.4 })}${num('Rounded root', P(f, 'root'), 'mm', { min: 0, max: 5 })}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}
      ${f.params.side === 'under' ? '<div class="note warn">A rib underneath hangs below the plate and takes away ground clearance. Behind a kick-up fold it turns upward with the plate.</div>' : ''}`);
  },
  wall(d) {
    const n = find(d.chassis, 'outline')!.params.points.length;
    return multi('wall', 'Shape', 'Edge walls', 'A wall standing on part of the outline: flared sides, lips and end plates.', (f) => `
      <div class="g2">${num('From outline point', P(f, 'from'), '', { int: 1, min: 1, max: n, one: 1 })}${num('To outline point', P(f, 'to'), '', { int: 1, min: 1, max: n, one: 1 })}
        ${num('Height', P(f, 'height'), 'mm', { min: 0.4 })}${num('Thickness', P(f, 'thick'), 'mm', { min: 0.4 })}${num('Lean outward', P(f, 'lean'), '°', { min: -45, max: 60 })}${num('Rounded root', P(f, 'root'), 'mm', { min: 0, max: 5 })}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}
      <div class="note">The outline's points are numbered under <b>Outline › Draw</b>. A wall leaning outward past ${f2(d.printer.overhang)}° needs support when printed.</div>`);
  },
  tunnel() {
    return multi('tunnel', 'Shape', 'Tunnels', 'A hollow box duct along the car, open at both ends.', (f) => `
      <div class="g2">${num('Starts, from front axle', P(f, 'x0'), 'mm', { ax: true })}${num('Ends, from front axle', P(f, 'x1'), 'mm', { ax: true })}${num('Side, from centre', P(f, 'side'), 'mm', { min: 0 })}${num('Width', P(f, 'width'), 'mm', { min: 2 })}${num('Height', P(f, 'height'), 'mm', { min: 2 })}${num('Wall', P(f, 'wall'), 'mm', { min: 0.4 })}</div>
      ${chk('Open floor (cut the plate away inside)', P(f, 'openFloor'))}${chk('Mirrored to the other side', P(f, 'mirror'))}
      <div class="note warn">The roof is a bridge of ${f2(Math.max(0, f.params.width - 2 * f.params.wall))} mm. Your printer's longest bridge is set to ${f2(state.design.printer.bridge)} mm.</div>`);
  },
  panel() {
    return multi('panel', 'Shape', 'Upright panels', 'A wall across the car with windows in it: a rear frame or a fence.', (f) => `
      <div class="g2">${num('Along, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Width across the car', P(f, 'width'), 'mm', { min: 2 })}${num('Height', P(f, 'height'), 'mm', { min: 1 })}${num('Thickness', P(f, 'thick'), 'mm', { min: 0.4 })}${num('Windows', P(f, 'windows'), '', { int: 1, min: 0, max: 20 })}${num('Bar width', P(f, 'bar'), 'mm', { min: 0.4 })}${num('Lean back', P(f, 'lean'), '°', { min: -45, max: 60 })}</div>
      <div class="note">Print a chassis with a tall panel with supports, or lean the panel to ease the overhang.</div>`);
  },
  level() {
    return multi('level', 'Shape', 'Levels and pockets', 'An area raised above the plate, or sunk into it for a magnet or ballast.', (f) => `
      ${boxFields(f)}
      <div class="g2">${num('Raise (+) or sink (−)', P(f, 'offset'))}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}
      <div class="note">A pocket always leaves 0.4 mm of floor. Only the part that lies on the plate is used.</div>`);
  },
  holder(d) {
    const b = state.built ? balance(d, state.built) : null;
    return multi('holder', 'Features', 'Magnet and ballast holders', 'A walled pocket on the plate for a magnet or a weight.', (f) => `
      <label class="f">It holds</label>
      <div class="seg wide">${segBtn(P(f, 'what'), 'weight', 'A weight')}${segBtn(P(f, 'what'), 'ceramic', 'Ceramic magnet')}${segBtn(P(f, 'what'), 'polymer', 'Polymer magnet')}${segBtn(P(f, 'what'), 'neo', 'Neodymium')}</div>
      <div class="seg">${segBtn(P(f, 'shape'), 'round', 'Round')}${segBtn(P(f, 'shape'), 'bar', 'Bar')}</div>
      <div class="g2">${num('Along, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Side, from centre', P(f, 'side'))}
        ${f.params.shape === 'bar' ? num('Length', P(f, 'length'), 'mm', { min: 1 }) + num('Width', P(f, 'width'), 'mm', { min: 1 }) : num('Diameter', P(f, 'd'), 'mm', { min: 1 })}
        ${num('Height of the magnet or weight', P(f, 'deep'), 'mm', { min: 0.2 })}${num('Wall', P(f, 'wall'), 'mm', { min: 0.4 })}${num('Plate left under it (0 = open)', P(f, 'floor'), 'mm', { min: 0, max: 5 })}${num('What goes in it weighs', P(f, 'mass'), 'g', { min: 0, max: 200 })}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}
      <div class="row"><button class="btn sm ghost" data-act="onRails" data-id="${f.id}">Over the rails (±${f2(d.track.rail)})</button></div>
      ${chk('Also a casting mould for the weight', P(f, 'mould'))}
      ${f.params.mould ? `<div class="g2">${num('Mould wall', P(f, 'mouldWall'), 'mm', { min: 0.8 })}${num('Casting smaller than the pocket, all round', P(f, 'mouldPlay'), 'mm', { min: 0, max: 2 })}</div><div class="note warn"><b>A printed mould melts long before lead does.</b> Use it with a low-melting alloy, for lead shot set in epoxy, or as a pattern for a plaster or silicone mould.</div>` : ''}
      <div class="note">Open underneath, a magnet sits closest to the rails. Give its weight and it counts in the centre of gravity.</div>`) + (b ? `<div class="hr"></div>${balanceRows(d, b)}` : '');
  },
  wire(_d) {
    return multi('wire', 'Features', 'Wire guides', 'Two small posts that hold a lead wire between them.', (f) => `
      <div class="g2">${num('Along, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Side, from centre', P(f, 'side'))}${num('Gap for the wire', P(f, 'gap'), 'mm', { min: 0.5 })}${num('Height', P(f, 'height'), 'mm', { min: 0.5 })}${num('Length', P(f, 'length'), 'mm', { min: 1 })}${num('Post thickness', P(f, 'wall'), 'mm', { min: 0.4 })}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}`);
  },
  chip(_d) {
    return multi('chip', 'Features', 'Chip mounts', 'A low tray that a digital chip lies in, open at the sides for its wires.', (f) => `
      ${chk('On two screw posts, above the plate', P(f, 'onPosts'))}
      <div class="g2">${num('Along, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Side, from centre', P(f, 'side'))}${num('Chip length', P(f, 'length'), 'mm', { min: 4 })}${num('Chip width', P(f, 'width'), 'mm', { min: 4 })}${f.params.onPosts
        ? `${num('Post height', P(f, 'postH'), 'mm', { min: 1 })}${num('Posts, apart', P(f, 'postY'), 'mm', { min: 4 })}${num('Posts, behind the front edge', P(f, 'postX'), 'mm', { min: 0 })}${num('Post diameter', P(f, 'postD'), 'mm', { min: 2 })}${num('Screw size', P(f, 'postHole'), 'mm', { min: 0.5 })}`
        : `${num('Wall height', P(f, 'height'), 'mm', { min: 0.5 })}${num('Wall thickness', P(f, 'wall'), 'mm', { min: 0.4 })}${num('Play round the chip', P(f, 'clear'), 'mm', { min: 0 })}`}</div>
      ${chk('Window for the light underneath', P(f, 'led'))}${f.params.led ? `<div class="g2">${num('Behind the front edge', P(f, 'ledX'), 'mm', { min: 0 })}${num('From the middle (−: left)', P(f, 'ledY'))}${num('Window Ø', P(f, 'ledD'), 'mm', { min: 1 })}</div>` : ''}
      ${chk('Window for the switch', P(f, 'sw'))}${f.params.sw ? `<div class="g2">${num('Behind the front edge', P(f, 'swX'), 'mm', { min: 0 })}${num('From the middle (−: left)', P(f, 'swY'))}${num('Window length', P(f, 'swL'), 'mm', { min: 1 })}${num('Window width', P(f, 'swW'), 'mm', { min: 1 })}</div>` : ''}
      <button class="btn sm ghost" data-act="carrerachip" data-id="${f.id}">Carrera 20763: its board, posts and windows</button>
      <div class="note">The track reads a digital car through the light under the decoder, so that window has to stay open. The windows of Carrera’s board are read off a photo, to about a millimetre: check them on yours. For another chip, type in its size.</div>`);
  },
  tab(_d) {
    return multi('tab', 'Features', 'Body supports', 'A tab that reaches out from the edge of the plate for the body to rest on.', (f) => `
      <div class="g2">${num('Along, from front axle', P(f, 'along'), 'mm', { ax: true })}${num('Length', P(f, 'length'), 'mm', { min: 1 })}${num('Reaches past the edge by', P(f, 'reach'), 'mm', { min: 0, max: 20 })}${num('Block on it, high', P(f, 'rise'), 'mm', { min: 0, max: 30 })}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}
      <div class="note">The tab follows the edge of the plate where you put it. Keep it clear of the tyres: the tyre check covers it.</div>`);
  },
  cutout(_d) {
    return multi('cutout', 'Inside', 'Cut-outs', 'Any closed shape, cut through the plate or sunk into it.', (f) => `
      ${pointList(f, 'Along, from front axle', 'Side, from centre')}
      <div class="g2">${num('Sunk in (0 = right through)', P(f, 'sink'), 'mm', { min: 0, max: 20 })}${num('Corner round', P(f, 'round'), 'mm', { min: 0 })}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}`);
  },
  rail(d) {
    const style = find(d.chassis, 'fill')!.params.style;
    return multi('rail', 'Inside', 'Rails', 'A rail along a line you set, added to a frame or lattice.', (f) => `
      ${pointList(f, 'Along, from front axle', 'Side, from centre')}
      <div class="g2">${num('Width', P(f, 'width'), 'mm', { min: 0.4 })}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}`) + (style === 'closed' && !areasOf(d) ? '<div class="note warn">The plate is <b>closed</b>, so rails make no difference. Choose another layout under Layout and areas.</div>' : '');
  },
  window() {
    return multi('window', 'Inside', 'Windows', 'An opening cut through the plate, whatever the fill.', (f) => `
      ${boxFields(f)}
      <div class="g2">${num('Corner round', P(f, 'round'), 'mm', { min: 0 })}</div>
      ${chk('Mirrored to the other side', P(f, 'mirror'))}`);
  },
  body(d) {
    const b = d.body, tops = postTops(d, state.built);
    const fit = bodyNotes(), arches = bodyPlaced().arches, want = arches && archFit(d, arches);
    return head('Body', 'Body and Anvil', 'Chassis and SlotForge Anvil share the body-mount spots: the chassis owns them, Anvil builds the posts on them.') +
      S('to', 'Send to Anvil', `${anvilSpots()} spots · wheelbase ${f1(d.car.wheelbase)}${tops.length ? ` · posts end ${f2(Math.max(...tops))} above the track` : ''}`, `
        ${kv([['Body-mount spots', anvilSpots()], ['Wheelbase', f1(d.car.wheelbase)], ['Posts end at, above the track', tops.length ? (Math.max(...tops) - Math.min(...tops) > 0.05 ? `${f2(Math.min(...tops))} to ${f2(Math.max(...tops))}` : f2(tops[0])) : '—'], ['Where the body sits', b ? 'sent along' : 'no body loaded']])}
        <button class="btn primary" data-act="toanvil">${ico('export')}Export for Anvil</button>
        <div class="hint">In Anvil, open <b>Chassis › Chassis</b> and load the file. The chassis and pod land under the body as they sit here${b ? ', with the body where it is here' : ''}, and Anvil offers <b>Use the chassis's spots</b> under Posts.</div>
        <div class="row"><button class="btn sm ghost" data-act="tool" data-tool="${d.raid ? 'raid-body' : 'bodyMounts'}">${ico('post')}Edit the body mounts</button><button class="btn sm ghost" data-act="fromanvil">${ico('open')}Changes from Anvil</button></div>
        <div class="hint"><b>Changes from Anvil</b> (also <b>File › Changes from SlotForge Anvil</b>) reads a chassis file shared from Anvil and brings in the posts, guide and wheelbase you moved there.</div>`, { open: !b && !guided() }) +
      S('from', 'From Anvil', b ? esc(b.name) : 'no body', `
        ${b ? `${kv([['Body', esc(b.name)]])}
          <div class="g2">${num('Move along the car', 'body.shift')}${num('Underside above the track', 'body.lift', 'mm', { min: 0 })}</div>
          ${sel('Up in the file', 'body.up', { '+z': 'Z up', '-z': 'Z down (lies on its roof)', '+y': 'Y up', '-y': 'Y down', '+x': 'X up', '-x': 'X down' })}
          <div class="row"><button class="btn sm ghost" data-act="bodyquarter">Quarter turn</button><button class="btn sm ghost" data-act="bodyturn">Turn it around</button><button class="btn sm danger" data-act="bodyremove">${ico('trash')}Remove</button></div>
          ${arches ? `${kv([['Front arch, from the front axle', f1(arches[0].x)], ['Rear arch, from the rear axle', f1(arches[1].x - d.car.wheelbase)], ['Arches apart', f1(arches[1].x - arches[0].x)], ['Arch lengths, front and rear', `${f1(arches[0].length)} · ${f1(arches[1].length)}`]])}
          <button class="btn ${Math.abs(want!.wheelbase - d.car.wheelbase) > 0.05 || Math.abs(want!.shift - b.shift) > 0.05 ? 'primary' : 'ghost'}" data-act="fitarches">${ico('axle')}Fit the axles to the arches</button>
          <div class="hint">Sets the wheelbase to ${f1(want!.wheelbase)} mm and moves the body, so both axles sit in the middle of their arch. The rear of the chassis moves along with the rear axle.</div>`
            : '<div class="note">No two wheel arches were found on this body. Set the wheelbase under <b>Car</b> and move the body by hand.</div>'}
          ${fit.length ? `<div class="crows">${fit.map((r) => `<div class="crow">${ico(r.ok ? 'check' : 'warn', r.ok ? 'ok' : 'wa')}<b>${esc(r.title)}</b><span>${esc(r.text)}</span></div>`).join('')}</div>` : ''}`
          : `<div class="note">Export the body from Anvil as an STL and load it here. It shows as a ghost over the chassis, so you can see what fits.</div>`}
        <button class="btn ${b ? 'ghost' : ''}" data-act="bodyload">${ico('open')}${b ? 'Load another body' : 'Load a body STL'}</button>`, { open: true });
  },
  printer(d) {
    const pr = d.printer;
    return head('Print', 'Printer', 'Sizes holes, rails and walls for your printer and material.') +
      S('printer', 'Printer and material', `${MATERIALS[pr.material].name} · nozzle ${f2(pr.nozzle)}`, sel('Material', 'printer.material', Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.name]))) + `
      <div class="g2">${num('Nozzle', 'printer.nozzle', 'mm', { min: 0.1 })}${num('Fix for upright holes', 'printer.holeFix', 'mm', { min: -0.5, max: 1 })}${num('Fix for sideways holes', 'printer.boreFix', 'mm', { min: -0.5, max: 1 })}${num('Minimum wall', 'printer.minWall', 'mm', { min: 0.2 })}</div>
      <div class="row"><button class="btn sm ghost" data-act="tool" data-tool="coupon">${ico('coupon')}Calibration coupon</button><button class="btn sm ghost" data-act="library" data-kind="printer">${ico('library')}Printers in the library</button></div>`, { open: true }) +
      fixGroups(d) +
      S('weight', 'Weight and balance', `chassis ${weight('chassis') || '–'} · pod ${weight('pod') || '–'}`, `${kv([['Chassis', weight('chassis') || '–'], ['Pod', weight('pod') || '–']])}
      ${state.built ? balanceRows(d, balance(d, state.built)) : ''}`, { open: true }) +
      about('<div class="note">Small holes print undersize. The fix is added to every hole’s diameter: one value for holes that stand upright in the print (screws, guide), one for holes that lie sideways (bearing seats, axle slots). The <b>calibration coupon</b> tells you both.</div>');
  },
  coupon(d) {
    const spec = couponHoles(d), key = JSON.stringify(spec);
    // The coupon is built on request, and again when the design's holes change.
    if (state.coupon?.key !== key && state.coupon?.asked !== key) {
      state.coupon = { asked: key };
      call('coupon', d).then((data) => { state.coupon = { key, data }; }, (e) => { state.coupon = { key, error: e.message }; }).then(() => { if (state.tool === 'coupon') renderPanel(); });
    }
    const c = state.coupon?.key === key ? state.coupon : null, lay = c?.data?.layout, t = spec.thickness;
    const fixRow = (path: string, value: number | undefined) => `<div class="seg">${spec.steps.map((s, i) => `<button class="${Math.abs((value ?? 0) - s) < 0.005 ? 'on' : ''}" data-act="setfix" data-path="${path}" data-v="${s}" title="Add ${s.toFixed(1)} mm">${i}</button>`).join('')}</div>`;
    let picture = `<div class="note">${c?.error ? esc(c.error) : 'Building the coupon…'}</div>`;
    if (lay) {
      const out = [`<rect class="plate fill" x="0" y="${-lay.front}" width="${lay.width}" height="${lay.depth + lay.front}" rx="1"/>`];
      spec.rows.forEach((row, r) => {
        out.push(`<text class="dimt" x="3.2" y="${lay.rows[r] + 1.2}">${row.n}</text>`);
        spec.steps.forEach((s, i) => out.push(`<circle class="hole" cx="${lay.cols[i]}" cy="${lay.rows[r]}" r="${(row.d + s) / 2}"/>`));
      });
      spec.steps.forEach((s, i) => out.push(`<text class="dimt" x="${lay.cols[i]}" y="${lay.rowsDeep + 5}">${i}</text>`, `<rect class="pad" x="${lay.cols[i] - (spec.axle.d + s) / 2}" y="${-lay.front}" width="${spec.axle.d + s}" height="${lay.front}"/>`));
      if (spec.seat) spec.steps.forEach((s, i) => out.push(`<rect class="pad" x="${lay.cols[i] - (spec.seat!.d + s) / 2}" y="${lay.depth - spec.seat!.thick}" width="${spec.seat!.d + s}" height="${spec.seat!.thick}"/>`));
      // Drawn as you look down on it, back wall at the top.
      picture = `<svg viewBox="-2 ${-lay.depth - 2} ${lay.width + 4} ${lay.depth + lay.front + 4}" style="width:100%;border:1px solid var(--line);border-radius:9px;background:var(--inset)"><g transform="scale(1,-1)">${out.filter((x) => !x.startsWith('<text')).join('')}</g>${out.filter((x) => x.startsWith('<text')).map((x) => x.replace(/ y="([-\d.]+)"/, (_m, y) => ` y="${-y + 2.4}"`)).join('')}</svg>`;
    }
    return head('Print', 'Calibration coupon', 'A small test piece with every hole size this design uses. Print it once per printer and material, try your parts in it, and tell the app what fitted.') +
      S('coupon', 'The coupon', c?.data ? `${f1(c.data.size[0])} × ${f1(c.data.size[1])} × ${f1(c.data.size[2])} · ${spec.rows.length + 1 + (spec.seat ? 1 : 0)} sizes` : 'building…', picture + `
      ${c?.data ? kv([['Size', `${f1(c.data.size[0])} × ${f1(c.data.size[1])} × ${f1(c.data.size[2])} mm`], ['Weight', `${((c.data.mesh.volume / 1000) * MATERIALS[d.printer.material].density).toFixed(1)} g`]]) : ''}
      <div class="crows">
        ${spec.rows.map((r) => `<div class="crow"><b class="mono">${r.n}</b><b>${esc(r.name)}</b><span>Ø${f2(r.d)} mm, upright</span></div>`).join('')}
        ${spec.seat ? `<div class="crow"><b class="mono">↑</b><b>Back wall: bearing seat</b><span>Ø${f2(spec.seat.d)} mm, sideways, ${spec.seat.holder === 'closed' ? 'closed holder' : spec.seat.holder === 'snap' ? 'snap-in holder' : 'clamp holder'}</span></div>` : ''}
        <div class="crow"><b class="mono">↓</b><b>Front wall: axle slot</b><span>Ø${f2(spec.axle.d)} mm, sideways</span></div>
      </div>
      <button class="btn primary" data-act="exportcoupon" ${c?.data ? '' : 'disabled'}>${ico('export')}Export the coupon</button>`, { open: true }) +
      S('fit', 'What fitted', `upright +${f2(d.printer.holeFix)} · sideways +${f2(d.printer.boreFix ?? d.printer.holeFix)}`, `
      <label class="f">Upright holes: the column where screws and the guide fit best</label>${fixRow('printer.holeFix', d.printer.holeFix)}
      <label class="f">Sideways holes: the column that takes the bearing with a firm push</label>${fixRow('printer.boreFix', d.printer.boreFix ?? d.printer.holeFix)}
      ${kv([['Fix for upright holes', f2(d.printer.holeFix) + ' mm'], ['Fix for sideways holes', f2(d.printer.boreFix ?? d.printer.holeFix) + ' mm']])}`, { open: true }) +
      about(`<div class="note">Each hole is printed six times. The number above a column is the tenths of a millimetre added: column <b>0</b> is the size as typed, column <b>3</b> is 0.3 mm larger. The plate is as thick as the chassis (${f2(t)} mm).</div>`,
        '<div class="note">The fixes belong to this design’s printer settings. Save them as a printer under <b>Library › Printers</b> to use them in other designs.</div>');
  },
  // ---- the guided setup's own steps (guide.ts)
  'g-scale'(d) {
    return `<div class="tiles">${([['1/32', 'Chassis + pod'], ['1/24', 'Chassis + pod'], ['1/43', 'One part'], ['1/64', 'HO']] as const).map(([v, t]) => `<button class="tile ${d.scale === v ? 'on' : ''}" data-act="gscale" data-scale="${v}"><b class="gsc">${v}</b>${t}</button>`).join('')}</div>
      <div class="note">Peter’s 1:43 one piece has pages of its own: <b>File › 1/43 one piece</b>, at the top.</div>`;
  },
  'g-size'(d) {
    if (d.chassis.imported) return importedChassisPanel(d);
    const z = plateSize(d), gap = Math.min(tyreInner(d, 'front'), tyreInner(d, 'rear'));
    return `<div class="g2">${gnum('Ahead of the front axle', 'front', z.front, leastReach(d, 'front'))}${gnum('Behind the rear axle', 'rear', z.rear, leastReach(d, 'rear'))}${gnum('Width', 'width', z.width, 2)}</div>
      ${kv([['Length', `${len(z.front + d.car.wheelbase + z.rear)} ${lenUnit()}`], ['Between the tyres', `${len(2 * gap)} ${lenUnit()}`]])}
      ${z.width / 2 > gap ? '<div class="note">The plate is wider than the gap between the tyres: the next step cuts the arches.</div>' : ''}
      <div class="gbtns"><button class="btn sm ghost" data-act="gplate" data-v="rect">A plain rectangle</button><button class="btn sm ghost" data-act="gplate" data-v="usual">Frame’s usual outline</button></div>
      <div class="note">A new size moves the plate’s ends as a piece and widens it outside the tyres, so a shape you have drawn keeps its corners and the arches stay at the axles.</div>`;
  },
  'g-arches'(d) {
    if (d.chassis.imported) return importedChassisPanel(d);
    const forward = runsForward(find(d.chassis, 'outline')!.params.points);
    return (['front', 'rear'] as const).map((w) => {
      const a = forward ? archAt(d, w) : null, room = tyreRoom(d, w), t = d.car[w];
      return `<div class="gsec"><div class="gsec-t"><b>${w === 'front' ? 'Front' : 'Rear'} arches</b><span>tyre Ø${len(t.tyreD)} · inside face ${len(tyreInner(d, w))} ${lenUnit()} out</span></div>
        ${a ? `<div class="g2">${gnum('Length', `arch.${w}.len`, a.len, 0)}${gnum('Inner edge, from the middle', `arch.${w}.inY`, a.inY, 0.5)}</div>` : `<div class="muted">No arch cut at this axle.</div>`}
        <div class="groom ${room < 0 ? 'bad' : room < 0.5 ? 'w' : 'ok'}"><i class="dot ${room < 0 ? 'bad' : room < 0.5 ? 'w' : 'ok'}"></i>${room < 0 ? `The tyre runs ${len(-room, f2)} ${lenUnit()} into the plate` : `Room beside the tyre: ${len(room, f2)} ${lenUnit()}`}</div>
        ${forward ? `<div class="gbtns"><button class="btn sm ${a || room >= 0 ? 'ghost' : 'primary'}" data-act="garch" data-w="${w}" data-v="fit">${a ? 'Fit to the tyre again' : 'Cut the arches'}</button>${a ? `<button class="btn sm ghost" data-act="garch" data-w="${w}" data-v="none">No arch</button>` : ''}</div>` : ''}</div>`;
    }).join('') + (forward ? '<div class="note">An arch is cut on both sides of the car. Its length runs along the car, centred on the axle; its inner edge is how close the plate comes to the middle there.</div>'
      : '<div class="note">This outline turns back on itself, so its arches cannot be set here. Shape them with the points: <b>Shape</b>, the next step.</div>');
  },
  'g-extras'() {
    const names = Object.fromEntries(MENUS.flatMap((m) => m[3]).map(([id, n, i]) => [id, [n, i]]));
    const groups: [string, string[]][] = [['The plate', ['kickup', 'kickfront', 'profile', 'split', 'frontEnd']], ['On the plate', ['rib', 'wall', 'tunnel', 'panel', 'level', 'rail', 'tab']], ['Holes and pockets', ['window', 'cutout', 'holder', 'wire', 'chip']], ['More parts', ['shoes', 'frontAxle', 'bodyPlate', 'podMounts', 'podOpening']], ['Experiments', ['centre', 'springs', 'shocks', 'steer', 'lighten', 'flex']]];
    return groups.map(([t, list]) => `<div class="gsec"><div class="gsec-t"><b>${t}</b></div><div class="gx">${list.map((id) => `<button class="tbtn" data-act="tool" data-tool="${id}">${ico(names[id][1])}${names[id][0]}</button>`).join('')}</div></div>`).join('');
  },
  'g-check'(d) { return checkPanel(d, true); },
  check(d) { return checkPanel(d, false); },
};

// Final check, in Free and as the guide's last step: the verdict first, with counts; then what to look at
// (problems, then what to test-fit), each with a button to where it is fixed; the passes as a compact list;
// and the export at the end.
function checkPanel(d: Design, inGuide: boolean) {
  const rows = checkRows(), bad = rows.filter((r) => !r.ok && !r.soft), soft = rows.filter((r) => !r.ok && r.soft), ok = rows.filter((r) => r.ok);
  const one = builtIn(d) || !!d.onePiece || !!d.raid;
  const verdict = state.error ? 'Cannot be built' : bad.length ? `${bad.length} problem${bad.length > 1 ? 's' : ''} to fix` : 'Ready to print';
  const go = (r: Check) => (r.fix && !r.tool ? `<button class="btn sm ghost gfix" data-act="wingfix" data-path="${r.fix.path}" data-v="${esc(JSON.stringify(r.fix.value))}">${esc(r.fix.label)}</button>` : '') + (r.act ? `<button class="btn sm ghost gfix" data-act="${r.act.act}">${esc(r.act.label)}</button>` : '') + where(r);
  const where = (r: Check) => {
    if (r.tool) return (r.fix ? `<button class="btn sm ghost gfix" data-act="wingfix" data-path="${r.fix.path}" data-v="${esc(JSON.stringify(r.fix.value))}">${esc(r.fix.label)}</button>` : '') + (inGuide ? '' : `<button class="btn sm ghost gfix" data-act="tool" data-tool="${r.tool}">Go to Wings</button>`);
    const i = stepOfCheck(r.title);
    if (i >= GLAST) return '';
    if (inGuide) return `<button class="btn sm ghost gfix" data-act="gstep" data-i="${i}">Go to step ${i + 1}: ${GUIDE_STEPS[i].name}</button>`;
    const t = FREE_TOOL[GUIDE_STEPS[i].tools[0]] ?? GUIDE_STEPS[i].tools[0];
    return `<button class="btn sm ghost gfix" data-act="tool" data-tool="${t}">Go to ${esc(guideToolName(t))}</button>`;
  };
  const look = (r: Check) => `<div class="crow look ${r.soft ? 'soft' : 'bad'}">${ico('warn', r.soft ? 'wa' : 'bd')}<b>${esc(r.title)}</b><span>${esc(r.text)}</span>${go(r)}</div>`;
  return `<div class="head"><span class="eyebrow">Final check</span><div class="cond">Before you print</div>${helpPill()}</div>
    <div class="fcsum ${state.error || bad.length ? 'bad' : soft.length ? 'w' : 'ok'}"><div class="verdict">${verdict}</div>
      <div class="fccts"><span><i class="dot ok"></i>${ok.length} pass</span>${soft.length ? `<span><i class="dot w"></i>${soft.length} to test-fit</span>` : ''}<span class="${bad.length ? 'badct' : 'muted'}">${bad.length ? '<i class="dot bad"></i>' : ''}${bad.length} problem${bad.length === 1 ? '' : 's'}</span></div></div>
    ${state.error ? `<div class="note bad">${esc(state.error)}</div>` : ''}
    ${bad.length || soft.length ? `<span class="eyebrow fcl">Look at first</span><div class="crows">${[...bad, ...soft].map(look).join('')}</div>` : ''}
    <span class="eyebrow fcl">Passes · ${ok.length}</span>
    <div class="fcpass">${ok.map((r) => `<div class="fcp" title="${esc(r.text)}">${ico('check', 'ok')}<span>${esc(r.title)}</span><small>${esc(r.text)}</small></div>`).join('')}</div>
    ${inGuide ? '' : `<div class="kinds"><div class="kind"><b>Chassis</b>${weight('chassis') || '–'} in ${MATERIALS[d.printer.material].name}</div>${one ? '' : `<div class="kind"><b>Pod</b>${weight('pod') || '–'} in ${MATERIALS[d.printer.material].name}</div>`}</div>`}
    <div class="gbtns fcexp"><button class="btn primary" data-act="export" data-what="${one ? 'chassis' : 'both'}">${ico('export')}Export ${one ? 'the chassis' : 'the chassis and the pod'}</button></div>`;
}

// The panel of a kick-up: the rear one or the front one.
function kickPanel(d: Design, type: 'kickup' | 'kickfront') {
  const f = find(d.chassis, type)!, p = f.params, front = type === 'kickfront', s2 = summary(d);
  const reach = front ? p.fold - s2.minX : s2.maxX - p.fold;
  const rise = Math.max(0, reach) * Math.sin((Math.min(80, p.angle) * Math.PI) / 180);
  return head('Shape', front ? 'Front kick-up' : 'Kick-up', front ? 'Tilts what lies ahead of a fold line upward: a raised nose or splitter.' : 'Tilts what lies behind a fold line upward: a raised rear or diffuser.') + enable(f, front ? 'Use a front kick-up' : 'Use a kick-up') +
    S('fold', 'Fold', `at ${f2(rearZero() ? d.car.wheelbase - p.fold : p.fold)} · ${f2(p.angle)}° · ${p.zone === 'full' ? 'full width' : p.zone === 'centre' ? 'centre' : 'sides'}`, `
    <div class="g2">${num('Fold line, from front axle', P(f, 'fold'), 'mm', { ax: true })}${num('Angle', P(f, 'angle'), '°', { min: 0, max: 80 })}</div>
    <label class="f">What rises</label>
    <div class="seg">${segBtn(P(f, 'zone'), 'full', 'Full width')}${segBtn(P(f, 'zone'), 'centre', 'Centre only')}${segBtn(P(f, 'zone'), 'sides', 'Sides only')}</div>
    ${p.zone === 'full' ? '' : `<div class="g2">${num('Centre zone, each side of centre', P(f, 'zoneHalf'), 'mm', { min: 0.5 })}</div>`}
    ${kv([[front ? 'Rise at the nose' : 'Rise at the tail', f2(rise)]])}`, { open: true }) +
    S('strakes', 'Strakes', `${p.strakes} × ${f2(p.strakeT)}${p.fillFloor ? ' · filled' : ''}`, `
    ${chk('Strakes underneath, filled to floor level', P(f, 'fillFloor'))}
    <div class="g2">${num('Strakes', P(f, 'strakes'), '', { int: 1, min: 0, max: 40 })}${num('Strake thickness', P(f, 'strakeT'), 'mm', { min: 0.4 })}</div>`) + `
    <div class="note warn"><b>Needs support when printed.</b> The raised plate leaves the print bed. Strakes filled to floor level reach the bed and carry it.</div>` +
    about('<div class="note">Body mounts on the raised part stay upright and end at the height set for them. Other holes there turn with the plate. Drag the handle in the top view to move the fold.</div>');
}
// Tools that shape a drawn chassis; an imported chassis keeps its own shape.
const FIXED_TOOLS = new Set(['outline', 'edge', 'trace', 'fill', 'hand', 'kickup', 'kickfront', 'profile', 'rail']);
function importedPodPanel(d: Design) {
  const imp = d.pod.imported!, h = heights(d);
  return head('Pod', 'Imported pod', esc(imp.name)) + `
    <div class="g2">${num('Rear axle, from the pod\'s front', 'pod.imported.axleX')}${num('Axle above the underside', 'pod.imported.axleZ', 'mm', { min: 0 })}${num('Screw hole', 'pod.imported.holeD', 'mm', { min: 0.3 })}</div>
    <div class="lst"><div class="hdr"><span></span><span>Screw point, from the pod's front</span><span>Side, from centre</span><span></span></div>
    ${imp.mounts.map((m, i) => `<div class="li"><span class="n">${i + 1}</span><span class="num"><input data-path="pod.imported.mounts.${i}.0" value="${f2(m[0])}"></span><span class="num"><input data-path="pod.imported.mounts.${i}.1" value="${f2(m[1])}"></span><button class="iconbtn" data-act="dellist" data-path="pod.imported.mounts" data-i="${i}" title="Remove">${ico('x')}</button></div>`).join('')}</div>
    <button class="btn sm ghost" data-act="addmount">${ico('plus')}Add a screw point</button>
    ${sel('Gear on the', 'drivetrain.drives', { right: 'Right', left: 'Left' })}
    ${kv([['Axle height the car gives', f2(h.axle)], ['Pod size', `${f1(imp.box[1] - imp.box[0])} × ${f1(imp.box[2])}`]])}
    <div class="note">The pod sits with its rear axle on the car's rear axle. The chassis opening follows its shape, and the chassis gets a mount at every screw point.</div>
    <button class="btn ghost" data-act="dropimport" data-part="pod">Use a generated pod instead</button>`;
}
function importedChassisPanel(d: Design) {
  const imp = d.chassis.imported!, f = find(d.chassis, 'outline')!;
  return head('Chassis', 'Imported chassis', esc(imp.name)) + `
    <div class="g2">${num('Front axle, from the chassis\'s front', 'chassis.imported.frontX')}${num('Plate thickness, for added features', P(f, 'thickness'), 'mm', { min: 0.4 })}</div>
    ${kv([['Size', `${f1(imp.size[0])} × ${f1(imp.size[1])} × ${f1(imp.size[2])}`]])}
    <div class="note">An imported chassis keeps its shape: outline, fill and kick-up do not apply. You can still add a guide holder, axle brackets, mounts, ribs, walls, tunnels and panels, and cut the pod opening and windows.</div>
    <button class="btn primary" data-act="editimport" ${state.tracing ? 'disabled' : ''}>${ico('pen')}${state.tracing ? 'Working…' : 'Make it editable'}</button>
    <div class="note"><b>Make it editable</b> takes this chassis's shape from above as your own outline, which you then change like any other: points, curves, fill, kick-up. Its thickness is taken over. What stands on it (holes, posts, ribs, brackets) is not carried over: the app builds its own, where you set them. Undo brings the imported chassis back.</div>
    <button class="btn ghost" data-act="dropimport" data-part="chassis">Use a drawn chassis instead</button>`;
}

// How thick the plate of an imported chassis is: the height most of its upward faces lie at.
function tallestPlate(mesh: Mesh) {
  const p = mesh.positions, t = mesh.indices, heights = new Map();
  let low = Infinity;
  for (let i = 2; i < p.length; i += 3) low = Math.min(low, p[i]);
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    if (Math.abs(p[a + 2] - p[b + 2]) > 0.02 || Math.abs(p[a + 2] - p[c + 2]) > 0.02 || p[a + 2] - low < 0.3) continue;
    const area = Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1])) / 2, key = Math.round((p[a + 2] - low) * 10) / 10;
    heights.set(key, (heights.get(key) ?? 0) + area);
  }
  let best = 1.5, most = 0;
  for (const [h, area] of heights) if (area > most) { most = area; best = h; }
  return best;
}

// The panel of a shaping tool: the list of its features, and the chosen one's settings.
// The settings of a guide on a hinged arm.
// ------------------------------------------------------------ the chassis's height
interface Ride { clearance: number; tyre: number; offset: number; spacer: number; drop: number; boss: number; post: number }
const rideNow = (d: Design): Ride => { const g = find(d.chassis, 'guide')!.params; return { clearance: d.car.clearance, tyre: d.car.rear.tyreD, offset: d.drivetrain.offset, spacer: g.spacerH, drop: g.hingeDrop, boss: g.bossH, post: find(d.chassis, 'bodyMounts')!.params.height }; };
// The car from the side, on its track: the chassis, the motor, the wheels, and the guide with what holds it.
function rideSVG(d: Design, drag: boolean) {
  const z0 = d.car.clearance, t = find(d.chassis, 'outline')!.params.thickness, wb = d.car.wheelbase, L = partsLayout(d), pts = find(d.chassis, 'outline')!.params.points, x0 = Math.min(...pts.map((q) => q[0])), x1 = Math.max(...pts.map((q) => q[0]));
  const g = find(d.chassis, 'guide')!, p = g.params, hang = state.ride.pose === 'hang', seat = guideSeat(d, hang), z = guideSizes(d), a = guideArm(d), slot = d.track.slot || 7, off = hang && !drag ? 6 : 0;
  const box = (ax: number, az: number, bx: number, bz: number, cls: string, more = '') => `<rect class="${cls}" x="${f3(Math.min(ax, bx))}" y="${f3(-Math.max(az, bz))}" width="${f3(Math.abs(bx - ax))}" height="${f3(Math.abs(bz - az))}" ${more}/>`;
  const m = L.motor, turn = Math.abs(Math.sin((m.angle * Math.PI) / 180)), long = m.length * (1 - turn) + m.width * turn, top = Math.max(m.z + m.height / 2, d.car.front.tyreD, d.car.rear.tyreD) + 3;
  // Shown from ahead of the guide to behind the rear tyres.
  const v0 = Math.max(x0 - 8, (seat ? p.along : 0) - 18), v1 = wb + d.car.rear.tyreD / 2 + 5;
  let s = box(x0 - 14, -off, x1 + 14, -off - 11, 'rtrack') + box(x0 - 14, -off, x1 + 14, -off - slot, 'rslot');
  for (const [x, w, zc] of [[0, d.car.front, L.axles[0].z], [wb, d.car.rear, L.axles[1].z]] as const) s += `<circle class="rtyre" cx="${x}" cy="${f3(-zc)}" r="${f3(w.tyreD / 2)}"/>` + box(x - 2.4, z0 + t, x + 2.4, zc + 2.4, x ? 'rpod' : 'rmount') + `<circle class="raxle" cx="${x}" cy="${f3(-zc)}" r="1.3"/>`;
  s += box(m.x - long / 2, m.z - m.height / 2, m.x + long / 2, m.z + m.height / 2, motorUp(d) < -0.1 ? 'rmotor bad' : 'rmotor', 'rx="1.2"');
  const bm = find(d.chassis, 'bodyMounts')!;
  if (on(bm)) for (const q of bm.params.posts) s += box(q.along - 2, z0 + t, q.along + 2, z0 + t + (q.h ?? bm.params.height), 'rmount');
  s += `<g ${drag ? 'data-ridedrag="1" class="rgrab"' : ''}>${box(x0, z0, x1, z0 + t, 'rplate')}${drag ? box(x0, z0 - 3, x1, z0 + t + 3, 'rhit') : ''}</g>`;
  if (seat && on(g)) {
    const y = p.along, bl = L.guide?.length ?? 21, sp = ['arm', 'boss', 'tongue'].includes(p.holds) ? p.spacerH : 0, rc = guideRecess(d)?.deep ?? 0, base = a ? z0 + rc : seat.under;
    if (rc && !a) s += box(y - p.recFront, z0, y + p.recBack, base, 'rrecess') + (p.recUp > 0 && p.holds !== 'plate' ? box(y - p.recFront - 1, z0 + t, y + p.recBack + 1, z0 + t + p.recUp, 'rplate') : '');
    const body = box(y - p.bossD / 2, base, y + p.bossD / 2, base - rc + t + p.bossH, a ? 'rarm' : 'rplate') + (sp > 0 ? box(y - p.spacerD / 2, base, y + p.spacerD / 2, base - sp, 'rspacer') : '') + box(y - 6, base - sp, y + 5, base - sp - z.flange, 'rguide') + box(y - bl * 0.6, base - sp - z.flange, y + bl * 0.4, base - sp - z.flange - z.depth, 'rguide');
    s += a ? `<g transform="rotate(${f3(-seat.tilt)} ${f3(a.hinge)} ${f3(-z0)})">${box(y - 5, z0, a.hinge + a.hub, z0 + p.hingeT, 'rarm')}${body}</g><circle class="raxle" cx="${f3(a.hinge)}" cy="${f3(-z0 - 1.5)}" r="1.1"/>` : body;
  }
  const cx = wb * 0.42;
  if (!off && z0 > 0.6) s += `<path class="rdim" d="M${f3(cx)} 0V${f3(-z0)}M${f3(cx - 1.6)} 0h3.2M${f3(cx - 1.6)} ${f3(-z0)}h3.2"/><text x="${f3(cx + 2.6)}" y="${f3(-z0 / 2 + 1.4)}">${lenText(z0)}</text>`;
  return `<svg class="ridesvg" viewBox="${f3(v0)} ${f3(-top)} ${f3(v1 - v0)} ${f3(top + 10 + off)}" role="img" aria-label="The car from the side, on the track">${s}</svg>`;
}
const f3 = (v: number) => String(Math.round(v * 100) / 100);
function rideTable(d: Design) {
  const n = rideNow(d), w = state.ride.from ? rideNow(state.ride.from) : null, g = find(d.chassis, 'guide')!, arm = on(g) && g.params.holds === 'arm', rows: [string, number, number][] = [['Motor above the axle', w ? -w.offset : -n.offset, -n.offset]];
  if (on(g) && ['arm', 'boss', 'tongue'].includes(g.params.holds)) rows.push(['Guide spacer', w?.spacer ?? n.spacer, n.spacer]);
  if (arm) rows.push(['Arm drops, at most', w?.drop ?? n.drop, n.drop]);
  if (on(find(d.chassis, 'bodyMounts'))) rows.push(['Body mounts', w?.post ?? n.post, n.post]);
  return `<table class="ridetab"><tr><th></th><th>before</th><th>now</th></tr>${rows.map(([l, a, b]) => `<tr><td>${l}</td><td>${lenText(a)}</td><td class="${Math.abs(a - b) > 0.005 ? 'ch' : ''}">${lenText(b)}</td></tr>`).join('')}</table>` + (state.ride.rises > 0.05 ? `<div class="hint warn">The body mounts are at their lowest, 2 mm, so the body comes up ${lenText(state.ride.rises)}.</div>` : '');
}
const lenText = (v: number) => (inches() ? `${Math.round((v / 25.4) * 1000) / 1000} in` : `${f2(v)} mm`);
function rideRows(d: Design) {
  if (!canRaise(d) || d.scale === '1/64') return '';
  const r = state.ride, c = d.car, stay = r.way === 'stay', high = mostClearance(r.from && r.way === 'stay' ? r.from : d), most = r.follow ? Math.max(c.clearance, high) : 15, ends = Math.abs(frontRaise(d) - rearRaise(d)) > 0.05;
  return S('height', 'Chassis height', `${lenText(c.clearance)} over the track${motorUp(d) < -0.1 ? ' · motor hangs below' : ''}`, `<div id="ridebox">${rideSVG(d, true)}</div>
    <div class="seg olcorner" role="group" aria-label="What goes up">${([['stay', 'Raise the chassis'], ['up', 'Bigger tyres']] as const).map(([v, l]) => `<button class="${r.way === v ? 'on' : ''}" data-act="rideway" data-v="${v}" aria-pressed="${r.way === v}">${l}</button>`).join('')}</div>
    <div class="olrange">${stay ? `<input type="range" min="0.3" max="${f2(most)}" step="0.1" value="${f2(c.clearance)}" data-ride="cl" aria-label="Clearance"><span class="num"><input data-ride="cl" ${lv(c.clearance)} inputmode="decimal" aria-label="Clearance"><small>${lenUnit()}</small></span>` : `<input type="range" min="${d.scale === '1/24' ? 22 : 16}" max="${d.scale === '1/24' ? 40 : 32}" step="0.5" value="${f2(c.rear.tyreD)}" data-ride="tyre" aria-label="Rear tyres"><span class="num"><input data-ride="tyre" ${lv(c.rear.tyreD)} inputmode="decimal" aria-label="Rear tyres"><small>${lenUnit()}</small></span>`}</div>
    <div class="hint">${stay ? `The tyres and the body stay; the chassis goes up between them, to ${lenText(high)} at most with these tyres and parts. Or drag the chassis in the drawing.` : 'The front and rear tyres grow by as much, and the whole car goes up by half of that, the body too.'}${ends ? ' The axle holes are moved up or down in their mounts, so the front and the rear ride at different heights; that stays.' : ''}</div>
    <label class="chk"><input type="checkbox" data-ride="follow" ${r.follow ? 'checked' : ''}>Let the rest follow</label>
    <div id="ridetab">${rideTable(d)}</div><div class="hint">Each of these stays yours to change: the motor under Pod, the guide and the body mounts under Features.</div>`, { open: true });
}
// The height changed: v is the clearance, or the rear tyres' diameter. live: while it is dragged.
function rideTo(v: number, live: boolean) {
  const d = state.design, r = state.ride;
  if (!Number.isFinite(v)) return renderPanel();
  // Worked out from the design as it was before, at every step: there and back is the same design again.
  r.from ??= structuredClone(d);
  r.rises = setHeight(d, r.from, r.way === 'stay' ? { clearance: Math.min(v, r.follow ? Math.max(mostClearance(r.from), 0.3) : 15) } : { tyre: Math.min(60, v) }, r.follow);
  if (!live) return commit();
  $('#ridebox').innerHTML = rideSVG(d, true);
  $('#ridetab').innerHTML = rideTable(d);
  for (const el of document.querySelectorAll<HTMLInputElement>(`[data-ride="${r.way === 'stay' ? 'cl' : 'tyre'}"]`)) if (el !== document.activeElement || el.type !== 'range') el.value = String(inches() && el.type !== 'range' ? round((r.way === 'stay' ? d.car.clearance : d.car.rear.tyreD) / 25.4, 3) : r.way === 'stay' ? d.car.clearance : d.car.rear.tyreD);
}
// Which upright holes get the printer's fix: each group follows it, has a fix of its own, or has none.
function fixGroups(d: Design) {
  if (d.onePiece) return '';
  const pr = d.printer, c = d.chassis, g = find(c, 'guide'), a = find(c, 'frontAxle'), m = find(c, 'podMounts'), b = find(c, 'bodyMounts'), cap = on(a) && (a.params.mount === 'bar' || a.params.mount === 'shock'), z = guideOf(d, d.raid?.guide)?.hole ?? 0;
  const rows: [HoleGroup, string, number][] = d.raid ? [['body', 'Body posts', d.raid.body.hole], ['guide', 'Guide post', d.raid.arm.on ? z : 0], ['other', 'The other upright holes', 0]] : [
    ['body', 'Body mount screws', on(b) ? b.params.hole : 0], ['pod', 'Pod screws', on(m) ? d.pod.imported?.holeD ?? m.params.hole : 0],
    ['axle', cap ? 'Front axle screws' : 'Front axle grub screws', on(a) ? (cap ? a.params.capScrew : a.params.mount === 'bracket' ? a.params.grub : 0) : 0], ['guide', 'Guide post', on(g) ? g.params.hole : 0], ['other', 'The other upright holes', 0]];
  const mine = rows.filter(([k]) => pr.fixes?.[k] !== undefined).length;
  return S('fixes', 'Which holes get it', mine ? `${mine} of ${rows.length} differ` : 'all of them', rows.map(([k, name, size]) => {
    const own = pr.fixes?.[k], way = own === undefined ? 'printer' : own === 0 ? 'none' : 'own';
    return `<div class="fixrow"><b>${name}</b><span class="mono">${size > 0 ? `${lenText(size)} → ${lenText(size + fixFor(d, k))}` : ''}</span>
      <div class="seg olcorner" role="group" aria-label="${name}">${([['printer', 'Printer’s'], ['own', 'Own'], ['none', 'None']] as const).map(([v, l]) => `<button class="${way === v ? 'on' : ''}" data-act="fixway" data-g="${k}" data-v="${v}" aria-pressed="${way === v}">${l}</button>`).join('')}</div>${way === 'own' ? num('Added to these holes', `printer.fixes.${k}`, 'mm', { min: -0.5, max: 1 }) : ''}</div>`;
  }).join('') + '<div class="hint">With <b>None</b> the hole is drawn at the size you typed. It prints a little smaller, so a screw that has to pass freely may get stuck; one that has to bite holds tighter.</div>', { open: mine > 0 });
}
// The recess in the underside that the guide turns in.
function recessRows(d: Design, f: Feature<'guide'>) {
  const p = f.params, g = guideSeat(d);
  if (!g || (p.holds === 'arm' && p.hingeOwn)) return '';
  const need = recessFor(d), rec = guideRecess(d), top = p.holds === 'boss' || p.holds === 'tongue';
  return S('recess', 'Guide recess', rec ? `${lenText(rec.deep)} deep · ${lenText(rec.left)} left over it` : hasRecess(d) ? 'too deep' : 'none', `
    <div class="g2">${num('Depth (0: none)', P(f, 'recDeep'), 'mm', { min: 0, max: 6 })}${num('Braid under the flange', P(f, 'recBraid'), 'mm', { min: 0, max: 2 })}</div>
    <div class="row"><button class="btn sm ghost" data-act="recessfit">${need > 0 ? `Fit it: ${lenText(need)}` : 'None needed'}</button></div>
    ${hasRecess(d) ? `<div class="g2">${num('Length ahead of the post', P(f, 'recFront'), 'mm', { min: 1, max: 40 })}${num('Length behind the post', P(f, 'recBack'), 'mm', { min: 1, max: 40 })}${num('Width', P(f, 'recW'), 'mm', { min: 2, max: 40 })}${num('The guide turns, each way', P(f, 'recTurn'), '°', { min: 0, max: 90 })}${top ? num('Added on top', P(f, 'recUp'), 'mm', { min: 0, max: 3 }) : ''}</div>` : ''}
    <div class="hint">Room in the underside for the guide's flange and the braid, so the nose can ride lower than they are thick. <b>Fit it</b> works out the depth from the clearance and your guide${top ? ', and adds as much on top so the plate stays as strong' : ''}. The length and width are a start: measure your guide with its braid. Print with support in the recess.</div>`, { open: hasRecess(d) || need > 0 });
}
// The guide's spacer, and how the guide sits in the slot.
function spacerRows(d: Design, f: Feature<'guide'>) {
  const p = f.params, g = guideSeat(d), z = guideSizes(d);
  if (!g || p.holds === 'plate') return '';
  const need = spacerFor(d);
  return S('spacer', 'Guide spacer', `${p.spacerH > 0.05 ? `${lenText(p.spacerH)} high` : 'none'} · ${lenText(Math.max(0, g.inSlot))} in the slot`, `${rideSVG(d, false)}
    ${g.arm ? `<div class="seg olcorner" role="group" aria-label="The car">${([['run', 'On the track'], ['hang', 'Lifted off']] as const).map(([v, l]) => `<button class="${state.ride.pose === v ? 'on' : ''}" data-act="ridepose" data-v="${v}" aria-pressed="${state.ride.pose === v}">${l}</button>`).join('')}</div>` : ''}
    <div class="g2">${num('Height (0: none)', P(f, 'spacerH'), 'mm', { min: 0, max: 15 })}${num('Diameter', P(f, 'spacerD'), 'mm', { min: 4, max: 30 })}</div>
    <div class="row"><button class="btn sm ghost" data-act="spacerfit">${need > 0 ? `Fit it: ${lenText(need)}` : 'None needed'}</button></div>
    <div class="hint">A loose printed ring between the guide and what holds it, for a car that stands high. It puts the guide's flange on the track${g.arm ? ' and keeps the arm level' : ''}. Your guide reaches ${lenText(z.depth)} below its flange, which is ${lenText(z.flange)} thick (Library › Guides)${z.post ? '' : '; how long its post is, is not known, so check that it reaches through'}.</div>`, { open: p.spacerH > 0.05 || need > 0 });
}
// A drawn head starts from the angled one. (A solid arm's neck is added behind it.)
const headStart = (p: GuideParams) => { const q = headOf({ ...p, headForm: 'angled' }); return (p.armShape === 'vee' ? q : q.slice(0, -1)).map(([x, y]) => [round(x, 1), round(y, 1)]); };
function armRows(d: Design, f: Feature<'guide'>) {
  const p = f.params, a = guideArm(d), vee = p.armShape === 'vee', clips = p.hingeBy === 'clips', mine = clips && p.hingeOwn;
  const PRESS: Record<string, string> = vee
    ? { leaf: 'A small coil spring round the screw, between the bar and the arm.', coil: 'A small coil spring round the screw, between the bar and the arm.', cable: 'The two motor leads, led over the front axle, push the arm down.', none: 'Only the arm’s own weight presses the guide into the slot.' }
    : { leaf: 'A V-shaped strip, one leg under the bar over the hinge, the other on the arm, as in Carrera’s cars.', coil: p.armScrew ? 'A small coil spring round the screw, between the bar and the arm.' : 'A coil spring about 4 mm across, in the pocket in the arm, under the bar.', cable: 'The two motor leads, led over the front axle, push the arm down.', none: 'Only the arm’s own weight presses the guide into the slot.' };
  return S('arm', 'The hinged arm', `${vee ? 'V' : 'solid'} · ${clips ? 'clips on' : 'on a pin'} · ${f2(p.hingeL)} long`, `
      <label class="f">Shape</label>` + tiles(P(f, 'armShape'), [
        ['solid', 'Solid', '<path d="M4 12l4-6h6l6 3h10v6H20l-6 3H8z"/><circle cx="10" cy="12" r="2"/>'],
        ['vee', 'V-shaped', '<path d="M4 12l3-4h6l17-4M4 12l3 4h6l17 4M13 8c3 2 3 6 0 8"/><circle cx="9" cy="12" r="2"/>'],
      ], 2) + `<label class="f">Hinge</label>` + tiles(P(f, 'hingeBy'), [
        ['pin', 'A steel pin', '<path d="M4 14h18"/><circle cx="25" cy="14" r="5"/><circle cx="25" cy="14" r="1.6"/>'],
        ['clips', 'Clips on', '<path d="M4 8h16a6 6 0 0 1 9 7M20 15a6 6 0 0 0 1 1"/><circle cx="24" cy="13" r="2.4"/>'],
      ], 2) + `
      <div class="g2">${num('Hinge to guide', P(f, 'hingeL'), 'mm', { min: 10 })}${clips ? num('Bars it clips on, Ø', P(f, 'rodD'), 'mm', { min: 1.6, max: 4 }) + (mine ? '' : num('Play in the hooks', P(f, 'clipPlay'), 'mm', { min: 0, max: 0.8 })) : num('Hinge pin Ø', P(f, 'hingeD'), 'mm', { min: 0.8, max: 4 })}${num('Gap round it', P(f, 'hingeGap'), 'mm', { min: 0.2, max: 3 })}${num('The guide drops, at most', P(f, 'hingeDrop'), 'mm', { min: 0, max: 15 })}${num('The guide rises, at most', P(f, 'hingeRise'), 'mm', { min: 0, max: 10 })}</div>
      ${a ? kv([['Hinge, behind the front axle', f2(a.hinge)]]) : ''}
      ${vee ? '' : chk('Bar over the arm, with a screw', P(f, 'armScrew'))}
      ${a?.screwX != null ? `<div class="g2">${num('Bar and screw, behind the guide', P(f, 'armScrewX'), 'mm', { min: 3 })}${num('Screw size', P(f, 'armScrewD'), 'mm', { min: 1, max: 3 })}${p.press === 'coil' ? num('Room for the spring, pressed in', P(f, 'armSpring'), 'mm', { min: 0.5, max: 10 }) : ''}</div>` : ''}
      <div class="hint">${a?.screwX != null ? 'The bar is part of the chassis. The screw goes down through it, loose, and bites in the arm: the arm drops until the screw’s head meets the bar. Turn it in for less drop; all the way in, it holds the arm up. Washers between bar and arm lock it lower.' : 'Sets how far the guide drops with a screwdriver. Without it, a bar across the arm lands on the plate at the drop you typed.'}</div>
      <label class="f">Pressed down by</label>
      <div class="seg wide">${vee || clips ? '' : segBtn(P(f, 'press'), 'leaf', 'Leaf spring')}${segBtn(P(f, 'press'), 'coil', vee ? 'Springs' : 'Coil spring')}${segBtn(P(f, 'press'), 'cable', 'The cables')}${segBtn(P(f, 'press'), 'none', 'Nothing')}</div>
      <div class="hint">${PRESS[p.press]}</div>
      ${vee && clips ? chk('I have a ready-made arm (64 mm, V-shaped): don’t export mine', P(f, 'hingeOwn')) : !vee && !clips ? chk('I have this arm (Carrera 85372): don’t export it', P(f, 'hingeOwn')) : ''}
      <div class="row"><button class="btn sm ghost" data-act="carreraarm">Carrera’s own sizes</button><button class="btn sm ghost" data-act="droparm">64 mm drop arm</button></div>
      <div class="hint">${mine ? 'The chassis gets raised bars for the hooks of your arm, which point up. ' : ''}Drag the round handle at the hinge in the Top view to move it. Both sets of sizes are read off photos: Carrera’s to about 2 mm, the 64 mm drop arm’s to a few. Print the fit test piece first.</div>`, { open: true }) + armShapeRows(f);
}
// The head round the guide and the legs or the neck behind it.
function armShapeRows(f: Feature<'guide'>) {
  const p = f.params, vee = p.armShape === 'vee', own = p.headForm === 'own', W: Record<string, string> = { angled: 'angled', round: 'round', square: 'square', own: 'drawn' };
  return S('armshape', 'Shape of the head and the legs', `${W[p.headForm]} head · ${f2(p.hingeT)} thick`, `
      <label class="f">Head, round the guide</label>` + tiles(P(f, 'headForm'), [
        ['angled', 'Angled', '<path d="M5 9l5-4h15v14H10l-5-4z"/><circle cx="13" cy="12" r="2"/>'],
        ['round', 'Round', '<path d="M25 5H13a7 7 0 0 0 0 14h12z"/><circle cx="13" cy="12" r="2"/>'],
        ['square', 'Square', '<path d="M6 5h19v14H6z"/><circle cx="13" cy="12" r="2"/>'],
        ['own', 'Drawn', '<path d="M5 12l6-7 5 3 9-3v14l-9-3-5 3z"/><circle cx="13" cy="12" r="2"/>'],
      ], 4) + (own ? `
      <div class="lst"><div class="hdr"><span></span><span>Behind the guide</span><span>Width there</span><span></span></div>
      ${p.headPts.map((q, i) => `<div class="li"><span class="n">${i + 1}</span><span class="num"><input data-path="${P(f, `headPts.${i}.0`)}" value="${f2(q[0])}"></span><span class="num"><input data-path="${P(f, `headPts.${i}.1`)}" data-dbl="1" data-min="0" value="${f2(2 * q[1])}"></span><button class="iconbtn" data-act="dellist" data-path="${P(f, 'headPts')}" data-i="${i}" title="Remove" ${p.headPts.length <= 3 ? 'disabled' : ''}>${ico('x')}</button></div>`).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="headadd">${ico('plus')}Add a point</button><button class="btn sm ghost" data-act="headreset">Start again</button></div>
      <div class="hint">Drag the points in the Top view; both sides stay the same. The first is at the nose, the last where the ${vee ? 'legs begin' : 'neck begins'}. Less than 0 is ahead of the guide.</div>` : `
      <div class="g2">${num('Width round the guide', P(f, 'headW'), 'mm', { min: 6 })}${num('Ahead of the guide (0: by its width)', P(f, 'headFront'), 'mm', { min: 0 })}${num('Behind the guide (0: by its width)', P(f, 'headBack'), 'mm', { min: 0 })}</div>`) + `
      <div class="g2">${num(vee ? 'Head thickness' : 'Thickness', P(f, 'hingeT'), 'mm', { min: 1 })}</div>
      <label class="f">${vee ? 'Legs' : 'Neck'}</label>
      <div class="g2">${vee ? num('Leg width at the head', P(f, 'legW'), 'mm', { min: 1.5 }) + num('Leg width at the hinge (0: the same)', P(f, 'legEndW'), 'mm', { min: 0 }) + num('Leg thickness (0: as the head)', P(f, 'legT'), 'mm', { min: 0 }) + num('Legs apart at the hinge', P(f, 'legS'), 'mm', { min: 6 }) + num('Bowed out halfway', P(f, 'legBow'), 'mm', { min: -15 }) + num('Rounding between the legs', P(f, 'crotchR'), 'mm', { min: 0 }) : num('Width at the hinge', P(f, 'neckW'), 'mm', { min: 4 })}</div>
      ${vee ? '<div class="hint">A negative bow pulls the legs in. A larger rounding makes the arm stiffer; as large as it fits, it becomes a half circle.</div>' : ''}`, { open: true });
}

function multi<T extends FeatureType>(type: T, eyebrow: string, title: string, text: string, body: (f: Feature<T>) => string) {
  const list = shapesOf(state.design, type), cur = chosen(type);
  return head(eyebrow, title, text) + `
    <div class="plist">${list.map((f, i) => `<div class="prow lrow ${f === cur ? 'cur' : ''}" data-act="selshape" data-type="${type}" data-id="${f.id}"><span>${FEATURE_NAMES[type]} ${i + 1}<small>${on(f as Feature) ? esc(describe(f as Feature, state.design)) : 'switched off'}</small></span><button class="iconbtn" data-act="toggle" data-f="${f.id}" title="${on(f as Feature) ? 'Switch off' : 'Switch on'}">${ico('eye')}</button><button class="iconbtn" data-act="delshape" data-id="${f.id}" title="Delete">${ico('trash')}</button></div>`).join('') || '<div class="prow muted">None yet.</div>'}</div>
    <button class="btn sm ghost" data-act="addshape" data-type="${type}">${ico('plus')}Add ${FEATURE_NAMES[type].toLowerCase()}</button>
    ${cur ? S('item', `${FEATURE_NAMES[type]} ${list.indexOf(cur as Feature<T>) + 1}`, on(cur) ? esc(describe(cur, state.design)) : 'switched off', body(cur as Feature<T>), { open: true }) : ''}`;
}
function pointList(f: Feature, a: string, b: string) {
  const pts = (f.params as { points: Point[] }).points;
  return `<div class="lst"><div class="hdr"><span></span><span>${zl(a)}</span><span>${b}</span><span></span></div>
    ${pts.map((p, i) => `<div class="li"><span class="n">${i + 1}</span><span class="num"><input data-path="${P(f, `points.${i}.0`)}" ${axv(p[0])}></span><span class="num"><input data-path="${P(f, `points.${i}.1`)}" ${lv(p[1])}></span><button class="iconbtn" data-act="dellist" data-path="${P(f, 'points')}" data-i="${i}" title="Remove this point" ${pts.length <= 2 ? 'disabled' : ''}>${ico('x')}</button></div>`).join('')}</div>
    <button class="btn sm ghost" data-act="addshapept" data-id="${f.id}">${ico('plus')}Add a point at the end</button>`;
}
// Weight of the printed parts, and where the centre of gravity lies.
const balanceRows = (d: Design, b: ReturnType<typeof balance>) => kv([['Printed parts', `${b.printed.toFixed(1)} g`], ...(b.added > 0 ? [['Magnets and weights', `${b.added.toFixed(1)} g`]] : []), [rearZero() ? 'Centre of gravity, ahead of the rear axle' : 'Centre of gravity, behind the front axle', `${f1(rearZero() ? d.car.wheelbase - b.x : b.x)} mm · ${(rearZero() ? 100 - b.share : b.share).toFixed(0)} % of the wheelbase`], ['Centre of gravity, above the track', `${f1(b.z)} mm`], ...(Math.abs(b.y) > 0.05 ? [['Centre of gravity, to the side', `${f1(Math.abs(b.y))} mm ${b.y > 0 ? 'right' : 'left'}`]] : [])]) +
  '<div class="note">Counts the chassis, the pod and the weights you give. The bought parts are not in it: motor, wheels, axles, gears, guide and body.</div>';
const boxFields = (f: Feature) => `<div class="g2">${num('From, along', P(f, 'x0'), 'mm', { ax: true })}${num('To, along', P(f, 'x1'), 'mm', { ax: true })}${num('From, side', P(f, 'y0'))}${num('To, side', P(f, 'y1'))}</div>`;
const segBtn = (path: string, v: string, label: string) => `<button class="${getPath(path) === v ? 'on' : ''}" data-act="tile" data-path="${path}" data-v="${v}">${label}</button>`;

// Inside › Round the pod: the same for a plain fill and for areas.
function roundPod() {
  const f = find(state.design.chassis, 'fill')!, p = f.params;
  return S('podround', 'Round the pod', p.bulge > 0 ? `bulge, sides at ${f2(p.bulge)}°` : 'hugs the pod', `
      <div class="g2">${num('Bulge sides, angle to the edge (0: hug the pod)', P(f, 'bulge'), '°', { min: 0, max: 85 })}</div>
      <div class="note">Where the pod or its motor reaches past the outline, the plate steps out round it: a flat-topped bulge whose sides fall back to the outline at this angle, staying clear of the tyres. At 0 it only follows the pod's corners.</div>`);
}
const areasUI = createAreasUI({
  design: () => state.design, info: () => state.built?.top?.areas ?? null, tool: () => state.tool, px: () => unitsPerPx(),
  at: (e) => { const p = carAt(e); return [p.x, p.y]; },
  commit: () => commit(), draw: () => { if (state.view === 'top') topSVG(); }, panel: () => renderPanel(), bar: () => renderDrawbar(), toast: (...a) => toast(...a),
  inches: () => inches(),
  grams: (v) => `${((v / 1000) * MATERIALS[state.design.printer.material].density).toFixed(1)} g`, weight: () => (weight('chassis') ? `${weight('chassis')} in ${MATERIALS[state.design.printer.material].name}` : ''), round: () => roundPod(),
  esc, ico, f1, f2, num, chk, sel, tiles, S, head, about, kv, P, zl,
});
const expUI = createExperimentsUI({
  design: () => state.design, built: () => state.built, busy: () => !!state.busy, failed: () => !!state.error, rear: () => rearZero(), tool: () => state.tool,
  commit: () => commit(), panel: () => renderPanel(), view: () => { if (state.view === 'top') topSVG(); }, sync: () => { if (state.view === '3d') syncViewport(); }, toast: (...a) => toast(...a),
  save: (name, mesh) => download(encodeSTL(mesh, `SlotForge Frame ${name}`), `${name}.stl`, 'model/stl'), open: (tool) => { setTool(tool); render(); }, build: (d) => call('build', d) as ReturnType<Parameters<typeof createExperimentsUI>[0]['build']>,
  inches: () => inches(), name: () => shownName(state.design), esc, f1, f2, num, S, head, about, kv, P,
  tilesOf: (list: string[][], now: string, what: string) => `<div class="tiles t3">${list.map(([v, label, svg]) => `<button class="tile ${v === now ? 'on' : ''}" data-act="exp" data-do="${what}" data-v="${v}" aria-pressed="${v === now}"><svg viewBox="0 0 34 24">${svg}</svg>${label}</button>`).join('')}</div>`,
});
const raidUI = createRaidUI({
  design: () => state.design, commit: () => commit(), panel: () => renderPanel(), inset: () => raidInset(), sync: () => { if (state.view === '3d' && viewport) syncViewport(); else raidInset(); }, toast: (...a) => toast(...a),
  build: (d) => call('build', d) as ReturnType<Parameters<typeof createRaidUI>[0]['build']>, esc, f1, f2, num, sel, chk, S, head, about, kv, tiles,
});
let posedAs = '';
// The drawing tools over the top view (Inside › Layout and areas).
function renderDrawbar() {
  const el = $('#drawbar'), html = partMode() || opMode() ? '' : areasUI.bar(state.view === 'top');
  el.hidden = !html;
  el.innerHTML = html;
}

function renderPanel() {
  // A field that is still being typed in gives its value first: taken away by the redraw, it would do so halfway and break it.
  const typing = document.activeElement?.closest?.('#panel') ? document.activeElement as HTMLElement : null;
  typing?.blur();
  const active = state.focusNext ?? typing?.dataset.path;
  state.focusNext = null;
  const d = state.design;
  const panel = d.pod.imported && POD_TOOLS.has(state.tool) ? importedPodPanel
    : d.chassis.imported && FIXED_TOOLS.has(state.tool) ? importedChassisPanel
    : PANELS[state.tool] ?? PANELS.check;
  secN = 0;
  const ref = !partMode() && !d.onePiece && !d.raid && !d.chassis.imported ? referencePanel(featureOf(state.tool), rearZero()) : '';
  $('#panel').innerHTML = `<section>${guided() ? guideHead() : ''}${state.tool==='arrange'?arrangePanel(d,state.editorSelection,state.arrange,rearZero(),S):state.tool==='inspect'?inspectPanel(state,d,S):panel(d)+(ref ? sec(`${state.tool}:ref`, 'Position reference', featureOf(state.tool)?.editor?.anchor ? 'set' : 'as before', ref, { open: false }) : '')}</section>`;
  // In the guided setup the step's name is the panel's title: the tool's own heading gives way when it says the same.
  if (guided()) {
    const h = $('#panel .ghead ~ .head') as HTMLElement | null, step = GUIDE_STEPS[state.design.guide!.step].name.toLowerCase();
    h?.querySelector('.eyebrow')?.setAttribute('hidden', '');
    const c = h?.querySelector<HTMLElement>('.cond');
    if (c && c.textContent!.trim().toLowerCase() === step) c.hidden = true;
  }
  if (active) $(`#panel [data-path="${active}"]`)?.focus();
  // The chassis stands as built again when a tool that moves it is closed.
  if (expUI.pose() !== posedAs) { posedAs = expUI.pose(); if (viewport) syncViewport(); }
}

// ------------------------------------------------------------ feature list, status

function describe(f: Feature, d: Design) {
  const p = f.params as Bag; // read by name: the case says whose settings they are
  switch (f.type) {
    case 'outline': return `${p.points.length} points · plate ${f2(p.thickness)}`;
    case 'podOpening': return builtIn(d) ? 'closed round the built-in mount' : `from pod · gap ${f2(p.gap)}`;
    case 'fill': return p.areas ? areasUI.text(d) : p.style === 'frame' ? `frame · ${p.cross.length} cross · ${p.length.length} length` : p.style;
    case 'guide': return `${guideOf(d, p.guide)?.name ?? ''} · ${p.holds === 'arm' ? `hinged arm ${f2(p.hingeL)}` : p.holds === 'plate' ? `guide plate ${f2(p.plateL)}` : `hole ${f2(p.hole)}`}`;
    case 'frontAxle': return `${p.mount === 'bar' ? 'under a bar · ' : ''}${p.mount === 'bearing' ? `bearings Ø${f2(p.seat)} · ` : ''}spread ${f2(p.spread)}`;
    case 'podMounts': return builtIn(d) ? 'not used: built in' : `4 screws · hole ${f2(p.hole)}`;
    case 'bodyMounts': return `${p.posts.length} spot${p.posts.length === 1 ? '' : 's'}`;
    case 'kickup':
    case 'kickfront': return `${f2(p.angle)}° · ${p.zone === 'full' ? 'full width' : p.zone === 'centre' ? 'centre only' : 'sides only'} · ${p.strakes} strakes`;
    case 'profile': return `${p.points.length} points · up to ${f2(Math.max(...p.points.map((q: Point) => q[1])))} lift`;
    case 'centre': return expUI.describe(f.params);
    case 'podSprings': return expUI.describeSprings(f.params);
    case 'bodyPlate': return `${f2(p.length)} × ${f2(p.width)} · floats ${f2(Math.max(0, (p.plateHole - p.screw) / 2))}`;
    case 'frontEnd': { const fe = frontEnd(d); return fe ? (fe.fits ? `wheelbase ${f2(d.car.wheelbase - fe.shorter)} to ${f2(d.car.wheelbase + fe.longer)}` : 'screws miss the holes') : `cut at ${f2(rearZero() ? d.car.wheelbase - p.along : p.along)}`; }
    case 'split': return `cut at ${f2(rearZero() ? d.car.wheelbase - p.along : p.along)} · ${p.tabs} key${p.tabs === 1 ? '' : 's'}`;
    case 'base': return p.builtIn && p.onPlate ? `on the chassis plate · floor ${f2(p.thickness)} thick` : `width ${f2(p.width)} · ${f2(p.thickness)} thick`;
    case 'motorSeat': return motorOf(d).name;
    case 'uprights': return `${p.form === 'sphere' ? `spherical · ball ${f2(p.ballD)} × ${f2(p.ballW)}` : `${p.holder} · seat ${f2(p.seat)}`}${p.flange && p.form !== 'sphere' && !p.tube ? ` · flange ${f2(p.flangeD)}` : ''}${p.tube ? ` · tube ${f2(p.tubeLen)}` : ''}`;
    case 'lugs': return builtIn(d) ? 'not used: built in' : `${f2(p.patternX)} × ${f2(p.patternY)}`;
    case 'rib': return `${p.side === 'under' ? 'underneath' : 'on top'} · ${f2(p.h0)} to ${f2(p.h1)} high`;
    case 'wall': return `points ${Math.min(p.from, p.to) + 1} to ${Math.max(p.from, p.to) + 1} · ${f2(p.height)} high`;
    case 'tunnel': return `${f2(Math.abs(p.x1 - p.x0))} long · ${f2(p.width)} × ${f2(p.height)}`;
    case 'panel': return `${f2(p.width)} × ${f2(p.height)} · ${p.windows} windows`;
    case 'level': return p.offset >= 0 ? `raised ${f2(p.offset)}` : `pocket ${f2(-p.offset)} deep`;
    case 'window': return `${f2(Math.abs(p.x1 - p.x0))} × ${f2(Math.abs(p.y1 - p.y0))}`;
    case 'rail': return `${p.points.length} points · ${f2(p.width)} wide`;
    case 'holder': return `${p.shape === 'bar' ? `${f2(p.length)} × ${f2(p.width)}` : `Ø${f2(p.d)}`} · ${f2(p.deep)} deep${p.mass > 0 ? ` · ${f2(p.mass)} g` : ''}`;
    case 'wire': return `for a ${f2(p.gap)} mm wire · ${f2(p.height)} high`;
    case 'chip': return p.onPosts ? `${f2(p.length)} × ${f2(p.width)} · on posts ${f2(p.postH)} high` : `${f2(p.length)} × ${f2(p.width)} · wall ${f2(p.height)} high`;
    case 'tab': return `${f2(p.length)} long · reaches ${f2(p.reach)}${p.rise > 0 ? ` · block ${f2(p.rise)} high` : ''}`;
    case 'cutout': return `${p.points.length} points · ${p.sink > 0 ? `sunk ${f2(p.sink)}` : 'through'}`;
    default: return '';
  }
}
function renderSteps() {
  if (insMode()) return insertSteps();
  if (state.design.raid && !partMode()) return raidSteps();
  if (state.design.onePiece && !partMode()) return opSteps();
  if (wingMode()) return wingSteps();
  const d = state.design;
  $('#tabs').innerHTML = (['chassis', 'pod'] as const).map((t) => `<button class="${state.tab === t ? 'on' : ''}" data-act="tab" data-tab="${t}">${t === 'chassis' ? 'Chassis' : 'Pod'} · ${d[t].features.length}</button>`).join('');
  $('#steps').innerHTML = d[state.tab].features.map((f, i) => `
    <div class="sp ${state.tool === (f.type === 'podSprings' ? 'springs' : f.type) && (!MULTI.includes(f.type) || chosen(f.type) === f) ? 'cur' : ''} ${on(f) ? '' : 'off'}" data-act="tool" data-tool="${f.type}" data-id="${f.id}">
      <span class="n">${i + 1}</span><span class="t">${esc(f.editor?.name||FEATURE_NAMES[f.type])}${f.editor?.group?` <small>${esc(f.editor.groupName)}</small>`:''}<small>${on(f) ? esc(describe(f, d)) : 'switched off'}</small></span><span></span>
      ${['outline', 'fill', 'base'].includes(f.type) ? '<span></span>' : `<button data-act="toggle" data-f="${f.id}" title="${on(f) ? 'Switch off' : 'Switch on'}">${ico('eye')}</button>`}
    </div>`).join('');
}

function renderStatus() {
  const d = state.design;
  // The car's sizes are in the drawing and the panel; the status bar holds what the design is, the printer,
  // and the two settings for how lengths are shown, each with its label.
  const kind = d.raid ? (d.raid.plates.separate ? 'floor + side plates' : 'one part') : d.onePiece || builtIn(d) ? 'one part' : 'chassis + pod';
  $('#status').innerHTML = `
    <span class="sb"><b>${d.scale}</b> · ${kind}</span>
    <span class="sb">Printing for <b>${esc(d.printer.name || 'your printer')}</b> · ${MATERIALS[d.printer.material].name} · ${f2(d.printer.nozzle)} nozzle</span>
    <span class="sb end units" role="group" aria-label="Measure along the car from" title="Where positions along the car are measured from"><small class="zl">Measure from</small><button class="${rearZero() ? '' : 'on'}" data-act="zero" data-v="front">Front axle</button><button class="${rearZero() ? 'on' : ''}" data-act="zero" data-v="rear">Rear axle</button></span><span class="sb units" role="group" aria-label="Units"><small class="zl">Units</small><button class="${inches() ? '' : 'on'}" data-act="units" data-v="mm">mm</button><button class="${inches() ? 'on' : ''}" data-act="units" data-v="in">in</button></span>
    <span class="sb end">v${VERSION}</span>
    <span class="sf-footer-brand"><img class="wm-dark" src="${markDark}" alt="SlotForge"><img class="wm-light" src="${markLight}" alt="SlotForge"></span>`;
  // The chassis's check result is the chip in the top bar; an insert or a wing has lights of its own.
  $('#lights').innerHTML = insMode() ? insertLights() : wingMode() ? wingLights() : '';
  $('#lights').hidden = !insMode() && !wingMode();
  renderCheckChip();
  const err = $('#err');
  err.hidden = !state.error;
  err.textContent = state.error ?? '';
}

// ------------------------------------------------------------ the top view

const ringPath = (rings: number[][][]) => rings.map((r) => 'M' + r.map((p) => `${round(p[0], 3)} ${round(p[1], 3)}`).join('L') + 'Z').join('');
// A shaft seen from above, from `skip` along it (inside the can) to its end, at its own diameter.
function shaftRod(s: { x0: number; y0: number; x1: number; y1: number; d: number }, skip: number) {
  const L = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) - skip;
  if (L <= 0) return '';
  const ux = (s.x1 - s.x0) / (L + skip), uy = (s.y1 - s.y0) / (L + skip), w = Math.max(0.5, s.d);
  return rotRect(s.x1 - (ux * L) / 2, s.y1 - (uy * L) / 2, L, w, (Math.atan2(uy, ux) * 180) / Math.PI, 'part');
}
// The cross brace under an axle: its height (0: worked out), width, and at the rear the room round the gear.
function braceRows(f: { id: string }, rear: boolean) {
  const P = (k: string) => `f.${f.id}.${k}`;
  return `<div class="g2">${num('Brace top, above the floor (0: automatic)', P('braceH'), 'mm', { min: 0, max: 30 })}${num('Brace width, along the car', P('braceW'), 'mm', { min: 0.5, max: 10 })}
    ${rear ? num('Room round the gear and its hub', P('braceRoom'), 'mm', { min: 0, max: 3 }) : ''}</div>
    ${rear ? '<div class="hint">An inline crown turns over the brace: the brace is cut away under the crown and its hub, with this room round them, whatever its height.</div>' : ''}`;
}
function rotRect(cx: number, cy: number, w: number, h: number, angle: number, cls: string) {
  return `<rect class="${cls}" x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${Math.min(2, h / 4)}" transform="rotate(${angle} ${cx} ${cy})"/>`;
}

// Outline › Draw › Start again: the shapes to start from, each drawn small round the car's wheels.
const START_SHAPES: [StartShape, string, string][] = [
  ['wrap', 'Wrap the parts', 'As narrow as the guide, the axle uprights and the pod or motor seat allow, with a margin round them. For open-wheel cars.'],
  ['wheels', 'Between the wheels', 'Full width wherever the tyres leave room, stepped in at the wheels. For saloons and GT cars.'],
  ['cigar', 'Cigar', 'One long taper from a pointed nose: a start for an open-wheel car.'],
];
function outlineStartPanel(d: Design) {
  const o = state.olStart!, podTop = state.built?.top?.pod, wb = d.car.wheelbase;
  const thumb = (k: StartShape) => {
    const pts = startShape(d, k, o, podTop), ring = outlineRing(pts), xs = ring.map((q) => q[0]), x0 = Math.min(...xs, -d.car.front.tyreD / 2) - 4, x1 = Math.max(...xs, wb + d.car.rear.tyreD / 2) + 4;
    const H = Math.max(d.car.front.inOut + d.car.front.tyreW / 2, d.car.rear.inOut + d.car.rear.tyreW / 2) + 3;
    const tyres = [[0, d.car.front], [wb, d.car.rear]].flatMap(([x, w]) => [1, -1].map((sg) => { const t = w as typeof d.car.front; return `<rect class="olty" x="${(x as number) - t.tyreD / 2}" y="${sg * t.inOut - t.tyreW / 2}" width="${t.tyreD}" height="${t.tyreW}" rx="2"/>`; })).join('');
    return `<svg viewBox="${x0} ${-H} ${x1 - x0} ${2 * H}">${tyres}<path class="olsh" d="${ringPath([ring])}"/></svg>`;
  };
  return head('Outline', 'Start again', 'Pick a shape to start from. It replaces the outline; Undo brings it back. Every shape is points you go on dragging.') + `
    <div class="olstarts">${START_SHAPES.map(([k, t, text]) => `<button class="olstartc ${o.kind === k ? 'on' : ''}" data-act="olshape" data-v="${k}" aria-pressed="${o.kind === k}">${thumb(k)}<b>${t}</b><span>${text}</span></button>`).join('')}</div>
    ${o.kind === 'wrap' ? `<div class="g2"><label class="fx">Margin round the parts<span class="num"><input data-olmargin="1" ${lv(o.margin)} inputmode="decimal"><small>${lenUnit()}</small></span></label>
      <label class="f">Nose<div class="seg" role="group">${([['point', 'Pointed'], ['flat', 'Flat']] as const).map(([k, t]) => `<button class="${o.nose === k ? 'on' : ''}" data-act="olnose" data-v="${k}">${t}</button>`).join('')}</div></label></div>
      <div class="hint">Wrapped round the parts as they are now: move the motor or the axles, and choose it again to fit them.</div>` : ''}
    <div class="row"><button class="btn primary" data-act="olapply">${ico('check')}Use this shape</button><button class="btn ghost" data-act="olcancel">Cancel</button></div>
    <div class="hint">From the body and From the library are under Outline › From body and Use a library chassis, as before.</div>`;
}

// The size of one screen pixel in the top view, in millimetres.
const unitsPerPx = () => { const m = $<SVGSVGElement>('#topview')?.getScreenCTM?.(); return m && m.a ? 1 / m.a : 0.25; };
// Outline › Draw on the drawing: the tyres' room and the width limit, the outline as drawn (red where it runs into
// a tyre), what a dragged point snaps to, a handle on every point on both sides, the round handle and the label.
function outlineOverlay(d: Design, pts: Point[]) {
  const u = unitsPerPx(), h = 5 * u, out: string[] = [], words: string[] = [], pr = outlineProblems(d), sel = Math.min(state.selPoint, pts.length - 1), BIGX = 2000;
  out.push('<g class="olay">');
  for (const r of tyreRooms(d)) {
    const hit = pr.tyres.some((t) => t.room.wheel === r.wheel) ? ' hit' : '';
    for (const s of [1, -1]) out.push(`<rect class="olroom${hit}" x="${r.x0}" y="${s > 0 ? r.w : -r.w - 60}" width="${r.x1 - r.x0}" height="60"/><path class="olroomline" d="M${r.x0} ${s * r.w}H${r.x1}"/>`);
  }
  const L = d.rules.maxWidth / 2;
  out.push(`<path class="ollimit" d="M${-BIGX} ${L}H${BIGX}M${-BIGX} ${-L}H${BIGX}"/>`);
  // The room the guide's braid clips swing through, and with the guide at the nose, the line the chassis ends at.
  const sw = guideSwing(d);
  if (sw) {
    for (const z of sw.zones) out.push(`<path class="olclip" d="M${z.map((p) => `${p[0]} ${p[1]}`).join('L')}Z"><title>The braid clips swing here</title></path>`);
    if (sw.nose) out.push(`<path class="olnose" d="M${sw.ring.x} ${-BIGX}V${BIGX}"/>`);
  }
  out.push(`<path class="live${pr.tyres.length || pr.tooWide || pr.guideAhead ? ' bad' : ''}" d="${ringPath([outlineRing(pts)])}"/>`);
  const sn = state.olSnap, q = pts[sel];
  if (sn?.atW !== undefined) out.push(`<path class="olguide" d="M${-BIGX} ${sn.atW}H${BIGX}M${-BIGX} ${-sn.atW}H${BIGX}"/>`);
  if (sn?.atX !== undefined) out.push(`<path class="olguide" d="M${sn.atX} ${-BIGX}V${BIGX}"/>`);
  pts.forEach((p, i) => {
    // A point on the centre line is on both sides at once: one round handle.
    const mid = p[1] < 1e-6;
    for (const s of mid ? [1] : [1, -1]) {
      const cls = `hd${i === sel ? ' on' : ''}${s < 0 ? ' mir' : ''}`;
      out.push(mid ? `<circle class="${cls}" data-drag="point" data-i="${i}" cx="${p[0]}" cy="0" r="${h}"/>` : `<rect class="${cls}" data-drag="point" data-i="${i}" x="${p[0] - h}" y="${s * p[1] - h}" width="${2 * h}" height="${2 * h}" rx="${1.5 * u}"/>`);
    }
  });
  // The round handle: an amber dot along the line to the next point, as far out as the corner's radius.
  if (q && sel < pts.length - 1 && q[1] > 1e-6) {
    const nx = pts[sel + 1], dx = nx[0] - q[0], dy = nx[1] - q[1], l = Math.hypot(dx, dy) || 1, k = Math.min(l / 2, Math.max(roundOf(q), 10 * u));
    out.push(`<circle class="olround" data-drag="olround" data-i="${sel}" cx="${q[0] + (dx / l) * k}" cy="${q[1] + (dy / l) * k}" r="${3.6 * u}"><title>Drag to round this corner</title></circle>`);
  }
  // The label: the point's width (or, at the ends, where it is), and what it snapped to.
  if (q) {
    const along = len(rearZero() ? d.car.wheelbase - q[0] : q[0], f1), text = q[1] < 1e-6 ? `on the centre line · ${along} along` : `${len(2 * q[1], f1)} wide · ${along} along`;
    const snapTxt = [sn?.w, sn?.x].filter(Boolean).join(' · '), fs = 11.5 * u, tw = text.length * fs * 0.6 + 12 * u, sw = snapTxt.length * fs * 0.56 + 12 * u, ty = -q[1] - h - 6 * u - fs * 1.7;
    words.push(`<g class="oltag" pointer-events="none"><rect x="${q[0] - tw / 2}" y="${ty}" width="${tw}" height="${fs * 1.7}" rx="${4 * u}"/><text x="${q[0]}" y="${ty + fs * 1.2}" font-size="${fs}">${esc(text)}</text></g>`);
    if (snapTxt) words.push(`<g class="olsnap" pointer-events="none"><rect x="${q[0] - sw / 2}" y="${ty - fs * 1.9}" width="${sw}" height="${fs * 1.6}" rx="${fs * 0.8}"/><text x="${q[0]}" y="${ty - fs * 0.75}" font-size="${fs * 0.92}">${esc(snapTxt)}</text></g>`);
  }
  if (olDragging) for (const m of outlineSpots(d, sel)) for (const s of [1, -1]) out.push(`<circle class="armag" cx="${m.x}" cy="${s * m.y}" r="${3.2 * u}"/>`);
  out.push('<g id="olghost" pointer-events="none"></g></g>');
  return { car: out.join(''), words: `<g class="olay">${words.join('')}</g>` };
}

function topSVG() {
  if (insMode()) return insertSVG();
  if (wingMode()) return wingSVG();
  if (state.design.raid) return raidSVG();
  if (state.design.onePiece) return onePieceSVG();
  const d = state.design, c = d.chassis, s = summary(d), built = state.built?.top, tool = state.tool;
  const outline = find(c, 'outline')!.params, pts = outline.points;
  const fixed = !!c.imported, podIn = d.pod.imported;
  const minX = s.minX, maxX = s.maxX, half = Math.max(s.width / 2, s.plateWidth / 2);
  const vb = [minX - 16, -half - 20, maxX - minX + 32, 2 * half + 40];
  const guide = find(c, 'guide'), axle = find(c, 'frontAxle'), mounts = find(c, 'podMounts'), posts = find(c, 'bodyMounts'), fill = find(c, 'fill');
  // The pod is drawn where it is in the car: with front drive, turned round onto the front axle.
  const up = find(d.pod, 'uprights'), lugs = find(d.pod, 'lugs'), lay0 = podLayout(podDesign(d)), parts = partsLayout(d);
  const lay = { ...lay0, points: lay0.points.map(([x, y]) => podToCar(d, x, y)) };
  const wb = d.car.wheelbase;
  // over: words, dimensions and the handles under the car, in the drawing's own places (see carMap).
  const out: string[] = [], over: string[] = [];

  const bodyHull = state.show.body ? bodyPlaced().hull : [];
  if (bodyHull.length) {
    out.push(`<path class="bodyghost" pointer-events="none" d="${ringPath([bodyHull])}"/>`);
    over.push(`<text class="lbl" x="${Math.min(...bodyHull.map((q) => q[0]))}" y="${-Math.max(...bodyHull.map((q) => q[1])) - 1.5}">Body: ${esc(d.body!.name)}</text>`);
    const bx = bodyHull.map((q) => q[0]), by = bodyHull.map((q) => Math.abs(q[1]));
    const right = Math.max(vb[0] + vb[2], Math.max(...bx) + 8);
    vb[0] = Math.min(vb[0], Math.min(...bx) - 8);
    vb[2] = right - vb[0];
    const hh = Math.max(vb[3] / 2, Math.max(...by) + 14);
    vb[1] = -hh;
    vb[3] = 2 * hh;
  }
  // chassis
  out.push('<g class="lay-chassis">');
  // What a kick-up lifts, tinted; clipped to the drawing.
  for (const [x0, y0, x1, y1] of kickAreas(d, 9999)) {
    const ax = Math.max(x0, minX), bx = Math.min(x1, maxX), ay = Math.max(y0, -half), by = Math.min(y1, half);
    if (bx > ax && by > ay) out.push(`<rect class="kick" x="${ax}" y="${ay}" width="${bx - ax}" height="${by - ay}"/>`);
  }
  // In the guide, the plate takes you to its step too.
  const platePick = guided() ? 'data-pick="outline" ' : '';
  if (built) out.push(`<path ${platePick}class="plate fill" d="${ringPath(built.chassis)}"/>`);
  else if (!fixed) out.push(`<path ${platePick}class="plate fill" d="${ringPath([outlineRing(pts)])}"/>`);
  out.push(expUI.over());
  if (on(guide)) {
    const p = guide.params;
    const gp = guidePlate(d);
    if (gp) {
      const sr = p.plateSlotW / 2, hw = p.plateW / 2;
      out.push(`<g data-pick="guide"><path class="pad" d="M${p.along} ${gp.y - hw}H${gp.rear}V${gp.y + hw}H${p.along}A${hw} ${hw} 0 0 1 ${p.along} ${gp.y - hw}Z"/><rect class="hole" x="${gp.slot[0] - sr}" y="${gp.y - sr}" width="${gp.slot[1] - gp.slot[0] + 2 * sr}" height="${2 * sr}" rx="${sr}"/><circle class="hole" cx="${p.along}" cy="${p.side}" r="${p.hole / 2}"/>${gp.holes.map((h) => `<circle class="shp solid" cx="${h}" cy="${gp.y}" r="${p.plateScrew / 2}"/>`).join('')}</g>`);
    } else out.push(`<g data-pick="guide"><circle class="pad" cx="${p.along}" cy="${p.side}" r="${p.bossD / 2}"/><circle class="hole" cx="${p.along}" cy="${p.side}" r="${p.hole / 2}"/></g>`);
    const rcTop = tool === 'guide' ? guideRecess(d) : null;
    if (rcTop) out.push(`<path class="recring" d="M${rcTop.ring.map((q) => `${f2(q[0])} ${f2(q[1])}`).join('L')}Z"><title>The guide recess, in the underside</title></path>`);
    if (tool === 'guide') out.push(`<circle class="selmark" cx="${p.along}" cy="${p.side}" r="${p.padD / 2}"/>`);
  }
  if (on(axle) && axle.params.mount === 'steer') {
    // The king pins in their forks, the rods and the guide's pin.
    const p = axle.params;
    for (const sg of [1, -1] as const) {
      const q = steerPoints(d, 0, sg);
      out.push(`<g data-pick="frontAxle"><rect class="pad" x="${-p.kpAhead - p.kpD / 2 - 5.2}" y="${sg * p.kpY - p.kpD / 2 - 1.6}" width="${p.kpD + 6.8}" height="${p.kpD + 3.2}" rx=".5"/><circle class="hole" cx="${-p.kpAhead}" cy="${sg * p.kpY}" r="${p.kpD / 2}"/></g>`, `<path class="shp" d="M${q.pin[0]} ${q.pin[1]}L${q.joint[0]} ${q.joint[1]}"/>`);
    }
  } else if (on(axle)) {
    const p = axle.params;
    for (const sg of [1, -1]) {
      const bear = p.mount !== 'bracket', w = bear ? holderSize(p) + 2 * p.wall : p.width, t = bear ? p.bThick : p.thick;
      const ax = bracketX(d, p.along);
      out.push(`<rect data-pick="frontAxle" class="pad" x="${ax - w / 2}" y="${(sg * p.spread) / 2 - t / 2}" width="${w}" height="${t}" rx=".5"/>`);
      if (tool === 'frontAxle') out.push(`<rect class="selmark" x="${ax - w / 2 - 0.8}" y="${(sg * p.spread) / 2 - t / 2 - 0.8}" width="${w + 1.6}" height="${t + 1.6}" rx=".8"/>`);
    }
  }
  // The hinged guide arm, its pin and its boss; the front axle's bar, and the rear one with its screws.
  const armT = guideArm(d);
  if (armT) {
    const p = armT.p, ends = armT.spans.flat(), w0 = Math.min(...ends) - p.hingeGap - 3, w1 = Math.max(...ends) + p.hingeGap + 3;
    over.push(`<g data-pick="guide">${armT.shapes.map((ring) => `<polygon class="shp area ${tool === 'guide' ? 'cur' : ''}" points="${ring.map((q) => `${q[0]},${q[1]}`).join(' ')}"/>`).join('')}<line class="fold" x1="${armT.hinge}" y1="${w0}" x2="${armT.hinge}" y2="${w1}"/><circle class="pad" cx="${p.along}" cy="${p.side}" r="${p.bossD / 2}"/><circle class="hole" cx="${p.along}" cy="${p.side}" r="${p.hole / 2}"/></g>`);
    if (tool === 'guide') over.push(`<circle class="hd" data-drag="hinge" cx="${armT.hinge}" cy="${p.side}" r="1.4"><title>Drag the hinge</title></circle>`);
    if (tool === 'guide' && p.headForm === 'own') p.headPts.forEach((q, i) => [1, -1].forEach((s) => over.push(`<rect class="hd" data-drag="head" data-i="${i}" x="${p.along + q[0] - 0.9}" y="${p.side + s * q[1] - 0.9}" width="1.8" height="1.8"><title>Drag to shape the head</title></rect>`)));
  }
  if (on(axle) && axle.params.mount === 'bar') for (const sg of [1, -1]) out.push(`<circle data-pick="frontAxle" class="hole" cx="${bracketX(d, axle.params.along) - axle.params.capAhead}" cy="${(sg * axle.params.capS) / 2}" r="${axle.params.capScrew / 2}"/>`);
  const barT = axleBar(d);
  if (barT && !drivenFront(d)) for (const sg of [1, -1]) { const x = d.car.wheelbase + barT.barBack, r = barT.barScrew / 2 + 0.2, y = (lay.cy ?? 0) + (sg * barT.barS) / 2; out.push(`<rect data-pick="uprights" class="hole" x="${x - barT.barSlot / 2 - r}" y="${y - r}" width="${barT.barSlot + 2 * r}" height="${2 * r}" rx="${r}"/>`); }
  if (on(posts)) for (const q of posts.params.posts) for (const sg of Math.abs(q.side) > 0.01 ? [1, -1] : [1]) {
    out.push(`<g data-pick="bodyMounts"><circle class="pad" cx="${q.along}" cy="${sg * q.side}" r="${posts.params.padD / 2}"/><circle class="hole" cx="${q.along}" cy="${sg * q.side}" r="${posts.params.hole / 2}"/></g>`);
    if (tool === 'bodyMounts') out.push(`<circle class="selmark" cx="${q.along}" cy="${sg * q.side}" r="${posts.params.padD / 2 + 0.9}"/>`);
  }
  // The drive shafts' supports on the chassis.
  {
    const fmL = shaftLayout(d), fsL = frontShaftLayout(d), sp = d.drivetrain.shaft;
    const at = [...(fmL ? [...fmL.supports, ...(fmL.blockIn === 'chassis' && fmL.block !== null ? [fmL.block] : [])].map((x) => [x, fmL.y]) : []), ...(fsL ? [...fsL.supports, fsL.block].map((x) => [x, fsL.y]) : [])];
    for (const [x, y] of at) out.push(`<rect data-pick="drivetrain" class="pad" x="${x - sp.thick / 2}" y="${y - sp.seat / 2 - sp.wall}" width="${sp.thick}" height="${sp.seat + 2 * sp.wall}" rx=".4"/>`);
  }
  if (on(mounts)) for (const [x, y] of lay.points) {
    out.push(`<circle data-pick="podMounts" class="hole" cx="${x}" cy="${y}" r="${mounts.params.hole / 2}"/>`);
    if (tool === 'podMounts') out.push(`<circle class="selmark" cx="${x}" cy="${y}" r="${mounts.params.padD / 2}"/>`);
  }
  // shaping features
  for (const f of c.features.filter((x) => MULTI.includes(x.type) && on(x))) {
    const p = f.params as Bag, cur = tool === f.type && chosen(f.type) === f, pick = `data-pick="${f.type}" data-id="${f.id}"`;
    const sides = p.mirror ? [1, -1] : [1];
    const line = (pts: Point[], sg: number) => pts.map((q) => `${q[0]},${sg * q[1]}`).join(' ');
    for (const sg of sides) {
      if (f.type === 'rib') out.push(`<polyline ${pick} class="shp ${cur ? 'cur' : ''}" stroke-width="${p.width}" points="${line(p.points, sg)}"/>`);
      if (f.type === 'rail') out.push(`<polyline ${pick} class="shp ghost ${cur ? 'cur' : ''}" stroke-width="${p.width}" points="${line(p.points, sg)}"/>`);
      if (f.type === 'wall') out.push(`<polyline ${pick} class="shp ${cur ? 'cur' : ''}" stroke-width="${p.thick}" points="${line(pts.slice(Math.min(p.from, p.to), Math.max(p.from, p.to) + 1), sg)}"/>`);
      if (f.type === 'tunnel') {
        const x0 = Math.min(p.x0, p.x1), w = Math.abs(p.x1 - p.x0);
        out.push(`<rect ${pick} class="shp area ${cur ? 'cur' : ''}" x="${x0}" y="${sg * p.side - p.width / 2}" width="${w}" height="${p.width}"/>`);
      }
      if (f.type === 'cutout') out.push(`<polygon ${pick} class="shp area ghost ${cur ? 'cur' : ''}" points="${line(p.points, sg)}"/>`);
      if (f.type === 'holder' && (sg > 0 || Math.abs(p.side) > 0.01)) out.push(p.shape === 'bar' ? `<rect ${pick} class="shp area ${cur ? 'cur' : ''}" x="${p.along - p.length / 2}" y="${sg * p.side - p.width / 2}" width="${p.length}" height="${p.width}"/>` : `<circle ${pick} class="shp area ${cur ? 'cur' : ''}" cx="${p.along}" cy="${sg * p.side}" r="${p.d / 2}"/>`);
      if (f.type === 'wire' && (sg > 0 || Math.abs(p.side) > 0.01)) out.push(`<rect ${pick} class="shp area ${cur ? 'cur' : ''}" x="${p.along - p.length / 2}" y="${sg * p.side - p.gap / 2 - p.wall}" width="${p.length}" height="${p.gap + 2 * p.wall}"/>`);
      if (f.type === 'level' || f.type === 'window') {
        const x0 = Math.min(p.x0, p.x1), y0 = Math.min(sg * p.y0, sg * p.y1);
        out.push(`<rect ${pick} class="shp area ${f.type === 'window' ? 'ghost' : ''} ${cur ? 'cur' : ''}" x="${x0}" y="${y0}" width="${Math.abs(p.x1 - p.x0)}" height="${Math.abs(p.y1 - p.y0)}"/>`);
      }
    }
    if (f.type === 'chip') {
      const b = chipBoard(f.params);
      out.push(`<rect ${pick} class="shp area ${cur ? 'cur' : ''}" x="${p.along - p.length / 2}" y="${p.side - p.width / 2}" width="${p.length}" height="${p.width}"/>`);
      if (p.onPosts) for (const [x, y] of b.posts) out.push(`<g ${pick}><circle class="pad" cx="${x}" cy="${y}" r="${p.postD / 2}"/><circle class="hole" cx="${x}" cy="${y}" r="${p.postHole / 2}"/></g>`);
      if (b.led) out.push(`<circle ${pick} class="hole" cx="${b.led.x}" cy="${b.led.y}" r="${b.led.d / 2}"/>`);
      if (b.sw) out.push(`<rect ${pick} class="hole" x="${b.sw.x - b.sw.l / 2}" y="${b.sw.y - b.sw.w / 2}" width="${b.sw.l}" height="${b.sw.w}"/>`);
    }
    if (f.type === 'panel') out.push(`<rect ${pick} class="shp solid ${cur ? 'cur' : ''}" x="${p.along}" y="${-p.width / 2}" width="${Math.max(0.8, p.thick)}" height="${p.width}"/>`);
  }
  over.push('<g class="lay-chassis">');
  for (const { f: kf, front } of activeKicks(d)) over.push(`<line class="fold" x1="${kf.params.fold}" y1="${-half}" x2="${kf.params.fold}" y2="${half}"/><text class="lbl" x="${kf.params.fold + (front ? -1.5 : 1.5)}" y="${-half - 1.5}" ${front ? 'text-anchor="end"' : ''} style="fill:var(--warn-text)">Kick-up ${f2(kf.params.angle)}°</text>`);
  const cut = find(c, 'split');
  if (on(cut)) over.push(`<line class="splitline" x1="${cut.params.along}" y1="${-half - 2}" x2="${cut.params.along}" y2="${half + 2}"/><text class="lbl" x="${cut.params.along + 1.5}" y="${half + 4.5}">Split</text>`);
  // The floating body plate: its outline, its mounts, its posts and brackets.
  const bpl = bodyPlate(d);
  if (bpl) {
    const p = bpl.p, h = bpl.half, cur = state.tool === 'bodyPlate' ? 'cur' : '';
    out.push(`<g class="lay-float"><rect class="shp ghost ${cur}" x="${bpl.x0}" y="${h - p.sideW}" width="${p.length}" height="${p.sideW}" rx="${p.round}"/><rect class="shp ghost ${cur}" x="${bpl.x0}" y="${-h}" width="${p.length}" height="${p.sideW}" rx="${p.round}"/><rect class="shp ghost ${cur}" x="${p.crossAt - p.crossW / 2}" y="${-h}" width="${p.crossW}" height="${2 * h}"/>`);
    for (const [x, y] of bpl.mounts) out.push(`<circle class="pad" cx="${x}" cy="${y}" r="${p.mountD / 2}"/><circle class="hole" cx="${x}" cy="${y}" r="${p.plateHole / 2}"/>`);
    for (const q of p.posts) for (const y of Math.abs(q.side) > 0.01 ? [q.side, -q.side] : [0]) out.push(`<circle class="shp solid ${cur}" cx="${q.along}" cy="${y}" r="${p.postD / 2}"/>`);
    if (p.bracket) for (const s of [1, -1]) out.push(`<rect class="shp solid ${cur}" x="${p.along - p.bracketL / 2}" y="${s > 0 ? h - p.bracketT : -h}" width="${p.bracketL}" height="${p.bracketT}"/>`);
    out.push('</g>');
  }
  // The sliding front end: the cut and its gap, the arms with their slots, and the screw holes.
  const fe = frontEnd(d);
  if (fe) {
    const p = fe.p, x0 = p.along - p.gap, cur = state.tool === 'frontEnd' ? 'cur' : '', r = p.slotW / 2;
    out.push(`<rect class="shp ghost" x="${x0}" y="${-half - 2}" width="${p.gap}" height="${2 * half + 4}"/><line class="splitline" x1="${p.along}" y1="${-half - 2}" x2="${p.along}" y2="${half + 2}"/><line class="splitline" x1="${x0}" y1="${-half - 2}" x2="${x0}" y2="${half + 2}"/>`);
    over.push(`<text class="lbl" x="${p.along + 1.5}" y="${half + 4.5}">Sliding front</text>`);
    for (const y of [fe.y, -fe.y]) {
      out.push(`<rect class="shp area ${cur}" x="${x0 - p.armRoot}" y="${y - p.armW / 2}" width="${p.along + p.armLen - x0 + p.armRoot}" height="${p.armW}"/>`);
      out.push(`<rect class="shp ghost ${cur}" x="${fe.slot[0] - r}" y="${y - r}" width="${fe.slot[1] - fe.slot[0] + 2 * r}" height="${2 * r}" rx="${r}"/>`);
      for (const h of fe.holes) out.push(`<circle class="shp solid ${cur}" cx="${h}" cy="${y}" r="${p.screw / 2}"/>`);
    }
  }
  out.push('</g>');
  over.push('</g>');

  // pod
  out.push('<g class="lay-pod">');
  if (built) out.push(`<path data-pick="base" class="pod shape" d="${ringPath(built.pod)}"/><path data-pick="motorSeat" class="podwin" d="${ringPath(built.window)}"/>`);
  if (podIn) for (const [x, y] of lay.points) out.push(`<circle data-pick="lugs" class="hole" cx="${x}" cy="${y}" r="${podIn.holeD / 2}"/>`);
  if (on(up) && !podIn) for (const sg of [1, -1]) {
    const p = up.params, hw = p.seat / 2 + p.wall, [ux, uy] = podToCar(d, wb, (sg > 0 ? p.spread / 2 - p.thick / 2 : -p.spread / 2 + p.thick / 2) + podShift(d)), y0 = uy - p.thick / 2;
    out.push(`<rect data-pick="uprights" class="pod solid" x="${ux - hw}" y="${y0}" width="${2 * hw}" height="${p.thick}" rx=".5"/>`);
    if (tool === 'uprights') out.push(`<rect class="selmark" x="${ux - hw - 0.8}" y="${y0 - 0.8}" width="${2 * hw + 1.6}" height="${p.thick + 1.6}" rx=".8"/>`);
  }
  if (on(lugs) && !podIn) for (const [x, y] of lay.points) {
    out.push(`<circle data-pick="lugs" class="hole" cx="${x}" cy="${y}" r="${lugs.params.hole / 2}"/>`);
    if (tool === 'lugs') out.push(`<circle class="selmark" cx="${x}" cy="${y}" r="${lugs.params.lugD / 2 + 0.6}"/>`);
  }
  out.push('</g>');

  // bought parts
  if (state.show.parts) {
    out.push('<g class="lay-parts" pointer-events="none">');
    for (const a of parts.axles) out.push(a.inner == null ? `<line class="part line" x1="${a.x}" y1="${-a.half}" x2="${a.x}" y2="${a.half}"/>` : [1, -1].map((s) => `<line class="part line" x1="${a.x}" y1="${s * a.inner!}" x2="${a.x}" y2="${s * a.half}"/>`).join(''));
    for (const w of parts.wheels) out.push(`<rect class="part" x="${w.x - w.d / 2}" y="${w.y - w.w / 2}" width="${w.d}" height="${w.w}" rx="2"/>`);
    out.push(rotRect(parts.motor.x, parts.motor.y, parts.motor.length, parts.motor.width, parts.motor.angle, 'part'));
    // The motor's shafts as rods of their own size, from the can out: the shaft and any second one out of the endbell.
    out.push(shaftRod(parts.shaft, parts.motor.length / 2));
    if (parts.back) out.push(shaftRod(parts.back, 0));
    out.push(rotRect(parts.pinion.x, parts.pinion.y, parts.pinion.length, parts.pinion.d, parts.pinion.angle, 'part'));
    out.push(`<rect class="part gear" x="${parts.gear!.x - parts.gear!.d / 2}" y="${parts.gear!.y - parts.gear!.width / 2}" width="${parts.gear!.d}" height="${parts.gear!.width}" rx=".6"/>`);
    for (const b of parts.bushes ?? []) out.push(`<rect class="part" x="${b.x - b.d / 2}" y="${b.y - b.w / 2}" width="${b.d}" height="${b.w}" rx="${Math.min(b.d, b.w) / 2.5}"/>`);
    // Drive shafts, couplers and belt runs along the car; pulleys and the front crown across it.
    for (const r of parts.rods ?? []) out.push(`<rect class="part" x="${Math.min(r.x0, r.x1)}" y="${r.y - Math.max(0.3, r.d) / 2}" width="${Math.abs(r.x1 - r.x0)}" height="${Math.max(0.3, r.d)}" rx="${Math.max(0.3, r.d) / 2.5}"/>`);
    for (const q of parts.discs ?? []) out.push(`<rect class="part" x="${q.x - q.d / 2}" y="${q.y - q.w / 2}" width="${q.d}" height="${q.w}" rx=".6"/>`);
    if (parts.gearBoss) out.push(`<rect class="part" x="${parts.gearBoss.x - parts.gearBoss.d / 2}" y="${parts.gearBoss.y - parts.gearBoss.width / 2}" width="${parts.gearBoss.d}" height="${parts.gearBoss.width}" rx=".4"/>`);
    // A guide pin (HO) is a dot at its hole; a blade reaches back along the slot.
    if (parts.guide) out.push(parts.guide.length <= 3 ? `<circle class="part" cx="${parts.guide.x}" cy="${parts.guide.y}" r="${parts.guide.length / 2}"/>` : `<rect class="part" x="${parts.guide.x - parts.guide.length / 2 - 2}" y="${parts.guide.y - 0.9}" width="${parts.guide.length}" height="1.8" rx=".5"/>`);
    for (const sh of parts.shoes ?? []) out.push(`<rect class="part" x="${sh.x - sh.length / 2}" y="${sh.y - sh.width / 2}" width="${sh.length}" height="${sh.width}" rx=".4"/>`);
    out.push('</g>');
  }
  // In the guide, a click on a tyre takes you to Wheels and axles.
  if (guided()) out.push(`<g class="gpick">${parts.wheels.map((w) => `<rect data-pick="wheels" x="${w.x - w.d / 2}" y="${w.y - w.w / 2}" width="${w.d}" height="${w.w}" rx="2"><title>Wheels and axles</title></rect>`).join('')}</g>`);

  // centre line and dimensions
  over.push(`<line class="mirror" x1="${vb[0]}" y1="0" x2="${vb[0] + vb[2]}" y2="0"/>`);
  const dy = half + 9;
  over.push(`<path class="dim" d="M0 ${dy - 2}V${dy + 2}M${wb} ${dy - 2}V${dy + 2}M0 ${dy}H${wb}"/><text class="dimt" x="${wb / 2}" y="${dy + 5}">wheelbase ${len(wb)}${inches() ? ' in' : ''}</text><text class="dimt zero" x="${rearZero() ? wb : 0}" y="${dy - 3}">0</text>`);
  if (on(guide)) over.push(`<path class="dim" d="M${guide.params.along} ${-dy - 2}V${-dy + 2}M${wb} ${-dy - 2}V${-dy + 2}M${guide.params.along} ${-dy}H${wb}"/><text class="dimt" x="${(guide.params.along + wb) / 2}" y="${-dy - 2.5}">guide lead ${f1(s.guideLead)}</text>`);

  // handles for the active tool
  if (tool === 'guide' && on(guide)) out.push(`<circle class="hd" data-drag="guide" cx="${guide.params.along}" cy="${guide.params.side}" r="1.4"/>`);
  if (tool === 'bodyMounts' && on(posts)) posts.params.posts.forEach((q, i) => out.push(`<circle class="hd" data-drag="post" data-i="${i}" cx="${q.along}" cy="${q.side}" r="1.4"/>`));
  if (tool === 'fill' && on(fill) && !fill.params.areas && fill.params.style === 'frame') fill.params.cross.forEach((x, i) => over.push(`<rect class="hd rail" data-drag="cross" data-i="${i}" x="${x - 1.2}" y="${half + 1.5}" width="2.4" height="3.4" rx=".6"/>`));
  if ((MULTI as readonly string[]).includes(tool)) {
    const f = chosen(tool), p = f?.params as Bag;
    if (f && on(f)) {
      const hd = (x: number, y: number, extra: string) => out.push(`<circle class="hd" data-drag="shape" data-f="${f.id}" ${extra} cx="${x}" cy="${y}" r="1.3"/>`);
      if (p.points) p.points.forEach((q: Point, i: number) => hd(q[0], q[1], `data-k="pt" data-i="${i}"`));
      else if (tool === 'tunnel') { hd(p.x0, p.side, 'data-k="x0"'); hd(p.x1, p.side, 'data-k="x1"'); }
      else if (tool === 'panel') hd(p.along, 0, 'data-k="along"');
      else if (tool === 'level' || tool === 'window') { hd(p.x0, p.y0, 'data-k="c0"'); hd(p.x1, p.y1, 'data-k="c1"'); }
      else if (tool === 'wall') for (const i of [p.from, p.to]) if (pts[i]) out.push(`<rect class="selmark" x="${pts[i][0] - 1.4}" y="${pts[i][1] - 1.4}" width="2.8" height="2.8"/>`);
    }
  }
  for (const type of ['kickup', 'kickfront', 'split', 'frontEnd'] as const) {
    const hf = find(c, type);
    if (tool === type && on(hf)) over.push(`<rect class="hd rail" data-drag="line" data-type="${type}" x="${(type === 'split' || type === 'frontEnd' ? (hf.params as { along: number }).along : (hf.params as { fold: number }).fold) - 1.2}" y="${half + 1.5}" width="2.4" height="3.4" rx=".6"/>`);
  }

  const svg = $('#topview');
  placeView(svg, vb);
  // Outline › Draw: drawn once the view is placed, so its handles are a fixed size on screen.
  if (tool === 'outline' && !fixed) { const ol = outlineOverlay(d, pts); out.push(ol.car); over.push(ol.words); }
  out.push(areasUI.overlay());
  // The measuring tool: its two places and the line between them.
  if (state.measure.on && state.measure.a) {
    const { a, b } = state.measure;
    over.push(`<g class="measure" pointer-events="none"><circle class="hd" cx="${a[0]}" cy="${-a[1]}" r="0.9"/>${b ? `<circle class="hd" cx="${b[0]}" cy="${-b[1]}" r="0.9"/><path class="dim" d="M${a[0]} ${-a[1]}L${b[0]} ${-b[1]}"/><text class="dimt" x="${(a[0] + b[0]) / 2}" y="${-(a[1] + b[1]) / 2 - 2}">${len(Math.hypot(b[0] - a[0], b[1] - a[1]), f2)} ${lenUnit()}</text>` : ''}</g>`);
  }
  svg.innerHTML = carMap(out.join('')) + over.join('');
}

function renderView() {
  const view = $('#view'), top = state.view === 'top';
  view.classList.toggle('focus-pod', state.focus === 'pod');
  view.classList.toggle('focus-chassis', state.focus === 'chassis');
  $('#topview').toggleAttribute('hidden', !top);
  $('#gl').hidden = top;
  $('.grid', view).hidden = !top;
  if (top) topSVG();
  else viewport!.resize();
  renderDrawbar();
  $('#insec').hidden = !((insMode() || opMode()) && top);
  // In Inserts the 3D view shows the insert alone, or the car with the inserts in its wheels.
  const onCar = (insMode() && state.insView.car) || (wingMode() && state.insView.wingCar);
  viewport!.mode(partMode() && !onCar ? 'insert' : 'car');
  // The camera frames the part shown: an insert close in, a wing from further away.
  const part = onCar ? null : insMode() ? 'insert' : wingMode() ? 'wing' : null;
  if (part !== state.framed) {
    state.framed = part;
    if (part === 'insert') viewport!.frame(6, [0, 0, 0.6]);
    if (part === 'wing') viewport!.frame(state.design.wing.span * 0.55, [state.design.wing.chord / 2, 0, state.design.wing.height * 0.7]);
  }
  syncEditorViewport();
  viewport!.showWheels(state.show.inserts);
  if (onCar) viewport!.show({ chassis: true, pod: true, parts: state.show.parts, track: state.show.track, body: state.show.body, solid: state.show.solid, wing: wingMode() || state.show.wing });
  const placedBody = bodyPlaced();
  if (viewport!.bodyKey !== placedBody.key) {
    viewport!.bodyKey = placedBody.key;
    viewport!.setBody(placedBody.placed);
  }
  if (partMode()) return insViewbar(top);
  viewport!.show({ chassis: state.focus !== 'pod', pod: state.focus !== 'chassis', parts: state.show.parts, track: state.show.track, body: state.show.body, solid: state.show.solid, wing: state.show.wing });
  function insViewbar(top: boolean) {
    const v = state.insView;
    $('#viewbar').innerHTML = `
    <div class="seg"><button class="${top ? 'on' : ''}" data-act="view" data-view="top">${wingMode() ? 'Views' : 'Face'}</button><button class="${top ? '' : 'on'}" data-act="view" data-view="3d">${ico('cube')}3D</button></div>
    ${top && insMode() ? `<div class="seg"><button class="${v.wedge ? '' : 'on'}" data-act="insview" data-k="wedge" data-v="">Whole face</button><button class="${v.wedge ? 'on' : ''}" data-act="insview" data-k="wedge" data-v="1">One segment</button></div>
    <div class="seg"><button class="${v.wheel ? 'on' : ''}" data-act="insview" data-k="wheel" data-v="1">In the wheel</button><button class="${v.wheel ? '' : 'on'}" data-act="insview" data-k="wheel" data-v="">Insert alone</button></div>` : ''}
    ${!top && insMode() ? `<div class="seg"><button class="${v.car ? '' : 'on'}" data-act="insview" data-k="car" data-v="">Insert alone</button><button class="${v.car ? 'on' : ''}" data-act="insview" data-k="car" data-v="1">On the car</button></div>` : ''}
    ${!top && wingMode() ? `<div class="seg"><button class="${v.wingCar ? '' : 'on'}" data-act="insview" data-k="wingCar" data-v="">Wing alone</button><button class="${v.wingCar ? 'on' : ''}" data-act="insview" data-k="wingCar" data-v="1">On the car</button></div>` : ''}
    <span class="gap"></span>
    ${top ? fitButton() : ''}
    ${!top && (insMode() ? v.car : v.wingCar) && state.design.body ? `<div class="seg"><button class="${state.show.body ? 'on' : ''}" data-act="show" data-show="body">Body</button>${state.show.body ? `<button class="${state.show.solid ? 'on' : ''}" data-act="show" data-show="solid" title="Show the body solid, not see-through">Solid</button>` : ''}</div>` : ''}`;
  }
  $('#viewbar').innerHTML = `
    <div class="seg"><button class="${top ? 'on' : ''}" data-act="view" data-view="top">Top</button><button class="${top ? '' : 'on'}" data-act="view" data-view="3d">${ico('cube')}3D</button></div>
    <div class="seg" ${state.design.onePiece || state.design.raid ? 'hidden' : ''}>${[['chassis', 'Chassis'], ['pod', 'Pod'], ['both', 'Both']].map(([v, t]) => `<button class="${state.focus === v ? 'on' : ''}" data-act="focus" data-focus="${v}">${t}</button>`).join('')}</div>
    <span class="gap"></span>
    ${state.busy ? '<span class="pill">Building…</span>' : ''}
    ${top && state.measure.on ? `<span class="pill" id="measured">${measuredText()}</span>` : ''}
    ${showMenu(top)}
    <div class="seg"><button data-act="fitview" ${top ? '' : 'disabled'} title="${top ? 'Show the whole drawing again (the wheel zooms; drag with the wheel pressed, or the right button, to move it)' : 'In the top view: in 3D, drag to turn and the wheel to zoom'}">${ico('select')}Fit</button><button class="${top && state.measure.on ? 'on' : ''}" data-act="measure" ${top ? '' : 'disabled'} title="${top ? 'Measure a distance in the top view: click two places' : 'Measuring works in the top view'}">${ico('ruler')}Measure</button></div>`;
}
// What the view shows besides the chassis and pod, in one menu: the same place in the top view and in 3D.
// What only 3D can show is there in both, greyed in the top view.
function showMenu(top: boolean) {
  const item = (k: keyof AppState['show'], label: string, note: string, can = true) => `<button class="tog ${state.show[k] ? 'on' : ''}" data-act="show" data-show="${k}" aria-pressed="${!!state.show[k]}" ${can ? '' : 'disabled'}>${ico('check', 'tick')}${label}<small>${note}</small></button>`;
  const d = state.design, n = [state.show.parts, d.body && state.show.body, !top && state.show.inserts, !top && d.wing.on && state.show.wing, !top && state.show.track].filter(Boolean).length;
  return `<span class="pop"><button class="btn quiet sm showbtn" data-act="pop" data-pop="show">${ico('eye')}Show<small class="ct">${n}</small>${ico('chev', 'cv')}</button>${state.pop === 'show' ? `<div class="popmenu showmenu">
    ${item('parts', 'Parts', 'wheels, axles, motor and guide')}
    ${d.body ? item('body', 'Body', 'the body over the chassis') : ''}
    ${d.body && !top && state.show.body ? item('solid', 'Solid body', 'not see-through') : ''}
    ${item('inserts', 'Wheel inserts', top ? 'in 3D' : 'in the wheels', !top)}
    ${d.wing.on ? item('wing', 'Rear wing', top ? 'in 3D' : 'where it stands', !top) : ''}
    ${item('track', 'Track', top ? 'in 3D' : 'the slot and the rails', !top)}</div>` : ''}</span>`;
}
// What the measuring tool has, in words.
function measuredText() {
  const { a, b } = state.measure;
  if (!a) return 'Click the first place';
  if (!b) return 'Click the second place';
  return `${len(Math.hypot(b[0] - a[0], b[1] - a[1]), f2)} ${lenUnit()} · along ${len(Math.abs(b[0] - a[0]), f2)} · across ${len(Math.abs(b[1] - a[1]), f2)}`;
}
// The front wheels and the guide's blade as the steering has them.
type Steered = NonNullable<NonNullable<ReturnType<typeof expUI.posed>>['steer']>;
const steered = (parts: ReturnType<typeof partsLayout>, q: Steered): ReturnType<typeof partsLayout> => ({ ...parts, guide: parts.guide && { ...parts.guide, turn: q.guide }, axles: parts.axles.slice(1), wheels: parts.wheels.map((w) => { const k = w.x === 0 ? q.wheels.find((v) => v.s === Math.sign(w.y)) : null; return k ? { ...w, turn: k.turn, tx: k.x, ty: k.y } : w; }) });
function syncViewport() {
  viewport!.setInsert((insMode() ? state.insBuilt?.data?.mesh : wingMode() ? state.wingBuilt?.data?.mesh : null) ?? null);
  syncWing();
  if (!state.built) return;
  const lifted = raidUI.posed();
  if (state.design.raid) { viewport!.set({ chassis: (lifted?.chassis ?? state.built.chassis) as typeof state.built.chassis, pod: null, parts: lifted?.parts ?? partsLayout(state.design), target: state.design.car.wheelbase / 2 }); carWheels(); return; }
  const pose = expUI.posed(), parts = partsLayout(state.design);
  viewport!.set({ chassis: pose?.chassis ?? state.built.chassis, pod: pose ? pose.pod : state.built.pod, parts: pose?.steer ? steered(parts, pose.steer) : pose?.guide && parts.guide ? { ...parts, guide: { ...parts.guide, up: pose.guide } } : parts, target: state.design.car.wheelbase / 2 });
  carWheels();
}
// A warning under the car's front or rear wheels when their insert does not fit a wheel of that size.
function wheelFit(d: Design, w: 'front' | 'rear') {
  const b = insertOf(d, w).base, wd = wheelDOf(d, w);
  if (b.od < wd - 0.6) return '';
  return `<div class="note warn">The ${w} insert (Ø${f2(b.od)}) needs a wheel of at least Ø${f2(b.od + 0.6)}: make the wheel bigger, or the insert smaller under <b>Inserts</b>.</div>`;
}
// The wheels on the car with their inserts: the rear insert in the rear wheels and the front one in the front,
// the left-hand ones mirrored where the pattern turns one way, as the set is printed.
let carToken = 0;
function carWheels() {
  if (!state.show.inserts || state.view !== '3d') return;
  const d = state.design, ins = { rear: insertOf(d, 'rear'), front: insertOf(d, 'front') };
  const key = JSON.stringify([ins.rear, ins.front, d.printer.nozzle, d.car.axleD]), pose = expUI.posed()?.steer, wheels = (raidUI.posed()?.parts ?? (pose ? steered(partsLayout(d), pose) : partsLayout(d))).wheels;
  const place = (meshes: { rear: Reply; front: Reply } | null) => {
    const list = wheels.map((w) => {
      const which = w.x < d.car.wheelbase / 2 ? 'front' : 'rear', b = ins[which].base, side = w.y >= 0 ? 1 : -1;
      return { x: w.x, y: w.y, z: w.z, side, tyreW: w.w, tyreD: w.d, wheelD: wheelDOf(d, which), pocketD: b.pocketD, pocketDepth: b.pocketDepth, mesh: meshes?.[which] ?? null, mirror: side < 0 && mirrored(ins[which]), tilt: w.tilt, py: w.py, pz: w.pz, turn: w.turn, tx: w.tx, ty: w.ty };
    });
    const wkey = JSON.stringify([key, wheels, wheelDOf(d, 'front'), wheelDOf(d, 'rear')]);
    if (viewport!.wheelsKey !== wkey || !meshes) { viewport!.wheelsKey = meshes ? wkey : null; viewport!.setWheels(list); }
  };
  if (state.carIns?.key === key) return place(state.carIns.meshes);
  place(null);
  const token = ++carToken;
  Promise.all((['rear', 'front'] as const).map((w) => (w === 'front' && JSON.stringify(ins.front) === JSON.stringify(ins.rear) ? null : call('insert', { insert: ins[w], nozzle: d.printer.nozzle, axleD: d.car.axleD }).catch(() => null))))
    .then(([rear, front]) => {
      if (token !== carToken) return;
      state.carIns = { key, meshes: { rear: rear?.mesh ?? null, front: (front ?? rear)?.mesh ?? null } };
      carWheels(); // as they stand by now
    });
}

function render() {
  if ((wingMode() || state.design.wing.on) && state.wingBuilt?.key !== wingKey() && wingAsked !== wingKey()) rebuildWing(0);
  if (insMode()) {
    const n = insCur().layers.length;
    state.insSel = Math.max(0, Math.min(state.insSel, n - 1));
    if (state.insBuilt?.key !== JSON.stringify([insCur(), state.design.printer.nozzle, state.design.car.axleD])) rebuildInsert(0);
  }
  // The guide shows the tools of the step you are at; Free editing has no step pages.
  if (guided()) { if (stepOfTool(state.tool) !== state.design.guide!.step) placeGuideTool(); }
  else if (FREE_TOOL[state.tool]) applyTool(FREE_TOOL[state.tool]);
  // A guided design that becomes a one piece (the library's 1:43 chassis) opens its One piece menu.
  else if (state.design.raid && wasGuided) applyTool('raid-main');
  else if (wasGuided && state.design.onePiece) applyTool('op-main');
  wasGuided = guided();
  renderTop();
  renderMenus();
  renderGuide();
  renderPanel();
  renderSteps();
  renderStatus();
  renderView();
}

// Outline › Draw in 3D: the points on the plate's top, dragged and added there as in the top view.
function outline3d() {
  const d = state.design;
  if (state.tool !== 'outline' || state.view !== '3d' || d.chassis.imported || d.onePiece || d.raid || partMode()) return null;
  const o = find(d.chassis, 'outline')!.params;
  return { half: o.points.map((q) => [q[0], q[1]]), ring: outlineRing(o.points), z: rideClearance(d) + o.thickness, sel: Math.min(state.selPoint, o.points.length - 1) };
}
let ol3dEdit = false;
const OUTLINE_3D = {
  select(i: number) { state.selPoint = i; ol3dEdit = false; renderPanel(); syncEditorViewport(); },
  move(i: number, x: number, w: number, free: boolean) {
    const d = state.design, pts = find(d.chassis, 'outline')!.params.points;
    if (!pts[i]) return;
    // A screen pixel in 3D is about this much at the car: the same snapping as in the top view.
    const sn = snapPoint(d, i, x, w, free ? 0 : 1.2, state.built?.top?.pod);
    pts[i][0] = sn.x; pts[i][1] = sn.y;
    state.olSnap = sn.to.x || sn.to.w ? sn.to : null;
    ol3dEdit = true;
    syncEditorViewport();
    renderPanel();
  },
  add(x: number, y: number) {
    const pts = find(state.design.chassis, 'outline')!.params.points, at = edgeAt(pts, x, y, 3);
    if (!at) return -1;
    const i = addPoint(pts, at.at, at.x, at.y);
    shiftWalls(i - 1, 1);
    state.selPoint = i;
    ol3dEdit = true;
    return i;
  },
  done(changed: boolean) { state.olSnap = null; if (changed || ol3dEdit) { ol3dEdit = false; commit(); } else syncEditorViewport(); },
};
function invalidateInspection(){const i=state.inspection;i.reset++;i.result=null;i.error=null;i.distance=null;i.busy=false;}
function syncEditorViewport(){
  if(!viewport)return;
  const inspect=state.tool==='inspect',i=state.inspection;
  viewport.setEditor({enabled:state.view==='3d'&&!partMode()&&!state.busy&&!state.error,regions:featureRegions(state.design,state.built),selected:featureOf(state.tool)?.id,section:inspect?i:null,pointMode:inspect&&i.pointMode,intersection:inspect?i.result?.intersection:null,reset:i.reset,outline:outline3d()});
}
function pickEditorFeature(id: string,add: boolean){
  const f=featuresOf(state.design).find(f=>f.id===id);if(!f)return;
  if(add&&COPY_TYPES.includes(f.type)){const ids=new Set(state.editorSelection);ids.has(id)?ids.delete(id):ids.add(id);state.editorSelection=[...ids];setTool('arrange');}
  else {if(COPY_TYPES.includes(f.type))state.editorSelection=f.editor?.group?state.design.chassis.features.filter(q=>q.editor?.group===f.editor!.group).map(q=>q.id):[id];state.sel[f.type]=id;setTool(f.type);}
  render();
}
function moveEditorFeature(id: string | null | undefined,dx: number,dy: number){
  const f=state.design.chassis.features.find(f=>f.id===id);if(!f)return;
  try{if(f.editor?.group)operateSelection(state.design,state.design.chassis.features.filter(q=>q.editor?.group===f.editor!.group).map(q=>q.id),'move',{dx,dy,newId});else translateFeature(f,dx,dy);commit();}catch(e){toast((e as Error).message,true);}
}

// ------------------------------------------------------------ actions

// A tool chosen anywhere (the menus, the drawing, the 3D view, Help, Final check). In the guided setup it takes
// you to the step that shows it; a tool no step shows closes the guide (Free editing).
function setTool(tool: string) {
  // The parts list names the feature; its page is in the Experiments menu.
  if (tool === 'podSprings') tool = 'springs';
  if (guided()) {
    const g = state.design.guide!, i = stepOfTool(tool);
    if (tool === 'check') tool = 'g-check';
    if (i < 0) { g.on = false; toast('Free editing: Guided, at the top left, takes you back to the guide.'); }
    else if (i !== g.step) return guideGo(i, 'jump', tool);
    else g.tools[GUIDE_STEPS[i].id] = tool;
  }
  applyTool(tool);
}
function applyTool(tool: string) {
  if (tool !== state.tool || !AREA_TOOLS.includes(tool)) areasUI.reset();
  if (!tool.startsWith('raid-')) raidUI.level();
  state.tool = tool;
  help.follow(topicOfTool(tool));
  if(tool==='inspect')state.view='3d';
  state.menu = tool === 'check' ? null : menuOf(tool) ?? state.menu;
  const feat = featureOf(tool);
  if (feat) state.tab = state.design.pod.features.includes(feat) ? 'pod' : 'chassis';
  else if (POD_TOOLS.has(tool)) state.tab = 'pod';
}

// ------------------------------------------------------------ the guided setup (guide.ts)

const guided = () => !!state.design.guide?.on && !state.design.onePiece && !state.design.raid;
let wasGuided = false; // the last drawing was of the guide
const checkRows = (): Check[] => [...checks(state.design), ...(state.built?.notes ?? []), ...bodyNotes(), ...(state.design.wing.on ? wingNotes().map((n) => ({ ...n, tool: 'wing' })) : [])];
// The step's tool: the one last used there, or its first.
function placeGuideTool() {
  const g = state.design.guide!, s = GUIDE_STEPS[g.step];
  applyTool(g.tools[s.id] ?? s.tools[0]);
}
// Free editing has no guide steps: a step's own page gives way to the usual tool for it.
const FREE_TOOL: Record<string, string> = { 'g-scale': 'wheels', 'g-size': 'outline', 'g-arches': 'outline', 'g-extras': 'kickup', 'g-check': 'check' };
const sameOutline = (a: Point[], b: Point[]) => a.length === b.length && a.every((p, i) => Math.abs(p[0] - b[i][0]) < 0.02 && Math.abs(p[1] - b[i][1]) < 0.02);
function guideGo(i: number, how: 'next' | 'back' | 'jump' | 'return', tool?: string) {
  const d = state.design, g = d.guide!, before = g.furthest;
  goStep(g, i, how);
  const s = GUIDE_STEPS[g.step];
  if (tool && s.tools.includes(tool)) g.tools[s.id] = tool;
  placeGuideTool();
  // The first time a new design gets here: Frame's usual outline gives way to a plain rectangle (Width and
  // length), and the arches are cut where the tyres meet the plate (Wheel arches).
  let changed = false;
  const o = find(d.chassis, 'outline')!.params;
  if (!d.chassis.imported && s.id === 'size' && before < g.step && sameOutline(o.points, usualOutline(d))) {
    o.points = startRect(d);
    changed = true;
  }
  if (!d.chassis.imported && s.id === 'arches' && before < g.step && runsForward(o.points))
    for (const w of ['front', 'rear'] as const) if (!archAt(d, w) && tyreRoom(d, w) < 0) { try { fitArch(d, w); changed = true; } catch { /* left for the step's own buttons */ } }
  state.selPoint = 0;
  if (changed) commit();
  else { autosave(); render(); }
}
// The short line under each step in the list: what it is set to now.
function stepLine(id: string) {
  const d = state.design, c = d.car;
  switch (id) {
    case 'scale': return `${d.scale} · ${builtIn(d) ? 'motor mount built in' : 'chassis + pod'}`;
    case 'wheels': return `wb ${len(c.wheelbase)} · Ø${len(c.front.tyreD)} / Ø${len(c.rear.tyreD)}`;
    case 'guide': { const gf = find(d.chassis, 'guide'); return on(gf) ? `lead ${len(summary(d).guideLead)} · ${guideOf(d, gf.params.guide)?.name ?? ''}` : 'no guide holder'; }
    case 'size': { if (d.chassis.imported) return 'imported chassis'; const z = plateSize(d); return `${len(z.front + c.wheelbase + z.rear)} × ${len(z.width)}`; }
    case 'arches': return d.chassis.imported ? 'imported chassis' : `room ${len(tyreRoom(d, 'front'), f2)} / ${len(tyreRoom(d, 'rear'), f2)}`;
    case 'shape': return d.chassis.imported ? 'imported chassis' : `${find(d.chassis, 'outline')!.params.points.length} points`;
    case 'pod': return d.pod.imported ? 'imported pod' : `${layoutName(d)} · ${motorOf(d).name.replace(/\s*\(.*\)$/, '')}`;
    case 'mounts': { const n = find(d.chassis, 'bodyMounts')!.params.posts.length; return `${n} mount${n === 1 ? '' : 's'}`; }
    case 'inside': return describe(find(d.chassis, 'fill')!, d);
    case 'extras': { const n = d.chassis.features.filter((f) => MULTI.includes(f.type) && on(f)).length; return n ? `${n} added` : 'none added'; }
    default: { const bad = checkRows().filter((r) => !r.ok && !r.soft).length; return state.error ? 'cannot be built' : bad ? `${bad} to fix` : 'ready to print'; }
  }
}
const guideToolName = (t: string) => (t === 'g-extras' ? 'All extras' : t === 'g-check' ? 'Final check' : MENUS.flatMap((m) => m[3]).find(([id]) => id === t)?.[1] ?? t);
const guideToolIcon = (t: string) => (t === 'g-extras' ? 'feature' : t === 'g-check' ? 'final' : MENUS.flatMap((m) => m[3]).find(([id]) => id === t)?.[2] ?? 'feature');
const modeSwitch = () => (state.design.onePiece || state.design.raid ? '' : `<div class="rmode"><div class="seg gmode" role="group" aria-label="Guided setup or free editing"><button class="${guided() ? 'on' : ''}" data-act="gmode" data-v="on" title="The guided setup: one step at a time">${ico('final')}Guided</button><button class="${guided() ? '' : 'on'}" data-act="gmode" data-v="off" title="Every tool, in any order">${ico('pen')}Free</button></div></div>`);
// The step's "What to do", above its panel.
function guideHead() {
  const g = state.design.guide!, s = GUIDE_STEPS[g.step];
  return `<div class="ghead"><span class="eyebrow">Step ${g.step + 1} of ${GUIDE_STEPS.length}${s.opt ? ' · optional' : ''}</span><div class="cond">${s.name}</div>
    <div class="gtodo"><div class="k">What to do</div><ol>${s.todo.map((t) => `<li>${t}</li>`).join('')}</ol>${s.tip ? `<p>${s.tip}</p>` : ''}${s.acts ? `<div class="gbtns">${s.acts.map(([act, i, t]) => `<button class="btn sm ghost" data-act="${act}">${ico(i)}${t}</button>`).join('')}</div>` : ''}</div></div>`;
}
// The step list at the left, and Back / Next under the panel.
function renderGuide() {
  const show = guided() && !state.home;
  $('#app').classList.toggle('guided', show);
  $('#guide').hidden = !show;
  $('#gfoot').hidden = !show;
  if (!show) return;
  const g = state.design.guide!, marks = guideMarks(checkRows(), g.furthest);
  // A step is done once you have been there and nothing in it needs a look; one with a mark is to look at.
  // (Next counts too: a step you went past.)
  const st = (i: number) => (i === g.step ? 'cur' : marks[i] ? 'look' : g.done.includes(GUIDE_STEPS[i].id) || i <= g.furthest ? 'done' : 'todo');
  const states = GUIDE_STEPS.map((_, i) => st(i)), nDone = states.filter((x) => x === 'done').length, nLook = states.filter((x) => x === 'look').length;
  const nLeft = GUIDE_STEPS.length - nDone - nLook - 1;
  const s = GUIDE_STEPS[g.step], next = GUIDE_STEPS[g.step + 1];
  // A step with more than one tool shows them under it (Extras: the list, and the one open).
  const tools = s.id === 'extras' ? [...new Set(['g-extras', state.tool])] : s.tools;
  const sub = tools.length > 1 ? `<div class="sub gsub" id="sub">${tools.map((t) => toolButton([t, guideToolName(t), guideToolIcon(t)])).join('')}</div>` : '';
  $('#guide').innerHTML = `<div class="gl-h"><span>Step ${g.step + 1} of ${GUIDE_STEPS.length}</span><span>${[`${nDone} done`, nLook ? `${nLook} to look at` : '', nLeft > 0 ? `${nLeft} to go` : ''].filter(Boolean).join(' · ')}</span></div><div class="gbar">${states.map((x) => `<i class="${x}"></i>`).join('')}</div>` +
    GUIDE_STEPS.map((x, i) => `<button class="gs ${states[i]} ${x.opt ? 'opt' : ''}" data-act="gstep" data-i="${i}" ${i === g.step ? 'aria-current="step"' : ''}><span class="n">${states[i] === 'done' ? ico('check') : states[i] === 'look' ? '!' : i + 1}</span><span class="t">${x.name}${x.opt ? ' <i>optional</i>' : ''}<small>${i <= g.furthest ? esc(stepLine(x.id)) : '–'}</small></span><span class="m ${marks[i]}" title="${marks[i] === 'b' ? 'Something to fix' : marks[i] === 'w' ? 'Something to look at' : ''}"></span></button>${i === g.step ? sub : ''}`).join('') +
    '<p class="ghint">Click a part in the drawing to go to its step.</p>';
  $('#gfoot').innerHTML = (g.came !== null ? `<button class="btn primary gret" data-act="gstep" data-i="${g.came}" data-how="return">Return to ${GUIDE_STEPS[g.came].name} (step ${g.came + 1}) ›</button>` : '') +
    `<div class="grow"><button class="btn ghost" data-act="gback" ${g.step ? '' : 'disabled'}>‹ Back</button>${next ? `<button class="btn ${g.came !== null ? '' : 'primary'} gnext" data-act="gnext">${s.opt && !g.done.includes(s.id) ? 'Skip' : 'Next'}: ${next.name} ›</button>` : ''}</div>` +
    (marks[g.step] && next ? '<small>Something here needs a look. You can still go on, and fix it later.</small>' : '');
}
// A size typed in a guide step: millimetres or inches, as the rest of the panels.
const gnum = (label: string, key: string, v: number, min: number) => `<label class="fx">${label}<span class="num"><input data-guide="${key}" data-min="${min}" ${inches() ? 'data-in="1"' : ''} value="${inches() ? inch3(v) : f2(v)}" inputmode="decimal" spellcheck="false"><small>${lenUnit()}</small></span></label>`;

// Help & Guides (src/help.ts): the window, and the drawer with the article for the tool in use.
const helpHere = () => (!state.home && topicOfTool(state.tool)) || 'first-chassis';
const help = createHelp({
  openTool: (tool) => { if (state.home) showHome(false); setTool(tool); render(); },
  toolName: (tool) => (tool === 'check' ? 'Final check' : MENUS.flatMap((m) => m[3]).find(([id]) => id === tool)?.[1] ?? tool),
  top: () => $('#top')?.getBoundingClientRect().bottom ?? 0,
  // The five first steps, done or not, for the design that is open.
  done: () => {
    const d = state.design, fresh = newDesign(d.onePiece ? '1/32' : d.scale), one = !!d.onePiece || !!d.raid;
    return [
      state.touched,
      one || JSON.stringify(d.car) !== JSON.stringify(fresh.car),
      one || JSON.stringify(find(d.chassis, 'outline')!.params) !== JSON.stringify(find(fresh.chassis, 'outline')!.params) || !!d.chassis.imported,
      one || JSON.stringify(d.drivetrain) !== JSON.stringify(fresh.drivetrain) || !!d.pod.imported,
      !!state.exported,
    ];
  },
});

// What a button (or a field) that does something carries: its data- attributes, written with it.
type Acted = HTMLElement & { dataset: Record<string, string> };
const ACTIONS = {
  help() { help.open(help.drawerOpen ? '' : 'home', state.home ? '' : topicOfTool(state.tool)); },
  helphere() { help.openDrawer(helpHere()); },
  helpguide() { help.open('first-chassis'); },
  editorop(el: Acted) {
    try {
      state.editorSelection=operateSelection(state.design,state.editorSelection,el.dataset.op,{dx:(rearZero()?-1:1)*Number($<HTMLInputElement>('#editor-dx').value),dy:Number($<HTMLInputElement>('#editor-dy').value),name:$<HTMLInputElement>('#editor-group-name').value,newId});
      commit();
    }catch(e){toast((e as Error).message,true);}
  },
  editorgroupselect(el: Acted){state.editorSelection=state.design.chassis.features.filter(f=>f.editor?.group===el.dataset.group).map(f=>f.id);renderPanel();},
  editorclearmeasure(){state.inspection.distance=null;state.inspection.reset++;syncEditorViewport();renderPanel();},
  async editorinspect(){
    const i=state.inspection;if(state.busy||i.busy||state.error)return;
    const token=++i.reset;i.busy=true;i.error=null;i.result=null;renderPanel();syncEditorViewport();
    try {
      const body=bodyPlaced().placed;
      const a=i.pair==='pod'?state.built?.chassis:body;
      const b=i.pair==='body-chassis'?state.built?.chassis:state.built?.pod;
      if(!a?.positions?.length||!b?.positions?.length)throw Error('Both parts must exist. Built-in motor mounts have no separate pod.');
      const result=await call('inspectClearance',{a,b,range:i.range});
      if(token===i.reset)i.result=result;
    }catch(e){if(token===i.reset)i.error=(e as Error).message;}
    if(token===i.reset){i.busy=false;syncEditorViewport();renderPanel();}
  },
  wingpreset(el: Acted) {
    const d = state.design;
    const wasTail = isTail(d.wing);
    d.wing = { ...swapWing(d.wing, wingPreset(el.dataset.p, d.scale)), on: true };
    // A tail goes to the very back of the body, where there is one.
    const end = wingSeat().tail;
    if (isTail(d.wing) && !wasTail && end != null) d.wing.px = round(end - d.car.wheelbase - d.wing.chord - 0.5, 1);
    state.wingPt = null;
    commit();
  },
  wingfix(el: Acted) { setPath(el.dataset.path, JSON.parse(el.dataset.v)); afterChange(el.dataset.path); commit(); },
  wingreal() {
    const d = state.design, k = +d.scale.slice(2), q = state.ui.wingReal;
    Object.assign(d.wing, { span: round(q.span / k, 1), chord: round(q.chord / k, 1), ...(q.height > 0 && !isTail(d.wing) ? { height: round(q.height / k, 1) } : {}) });
    afterChange('wing.span');
    commit();
  },
  wingston() { const w = state.design.wing; w.stations = stationsOf(w); afterChange('wing.stations'); commit(); },
  wingstoff() { state.design.wing.stations = null; commit(); },
  wingstadd() {
    const st = state.design.wing.stations;
    if (!st) return;
    // In the middle of the widest gap, on the line between its neighbours.
    let i = 0;
    for (let j = 0; j < st.length - 1; j++) if (st[j + 1].at - st[j].at > st[i + 1].at - st[i].at) i = j;
    const a = st[i], b = st[i + 1], mid = (k: 'at' | 'chord' | 'angle' | 'up' | 'back') => round((a[k] + b[k]) / 2, 2);
    st.splice(i + 1, 0, { at: mid('at'), chord: mid('chord'), angle: mid('angle'), up: mid('up'), back: mid('back') });
    commit();
  },
  wingstdel(el: Acted) { const st = state.design.wing.stations, i = +el.dataset.i; if (!st || i < 1 || i >= st.length - 1) return; st.splice(i, 1); commit(); },
  wingkeep() {
    const d = state.design;
    if (d.wings.length >= 12) return;
    let n = d.wings.length + 1;
    while (d.wings.some((q) => q.name === `Wing ${n}`)) n++;
    d.wings.push({ name: `Wing ${n}`, wing: structuredClone(d.wing) });
    commit();
    toast(`Kept a copy of this wing as Wing ${n}.`);
  },
  // The kept wing goes on the car, and the one that was there takes its place in the list.
  wingswap(el: Acted) {
    const d = state.design, q = d.wings[+el.dataset.i];
    if (!q) return;
    const was = d.wing;
    d.wing = { ...q.wing, on: true };
    q.wing = was;
    state.wingPt = null;
    commit();
    toast(`${q.name} is on the car. The wing that was there is kept in its place.`);
  },
  wingdrop(el: Acted) { state.design.wings.splice(+el.dataset.i, 1); commit(); toast('Removed the kept wing. Undo brings it back.'); },
  wingprofile() {
    pickOutline((pts, name) => {
      const xs = pts.map((p) => p[0]), x0 = Math.min(...xs), W = Math.max(...xs) - x0 || 1, nose = pts[xs.indexOf(x0)][1];
      // Along the chord from 0 to 1, up from the front edge; an SVG's y runs down.
      const w = state.design.wing;
      w.profileOwn = pts.map(([x, y]) => [round((x - x0) / W, 4), round((nose - y) / W, 4)]);
      w.profile = 'own';
      afterChange('wing.profileOwn');
      commit();
      toast(`Imported the profile from ${name}. Its left end is the front of the wing.`);
    });
  },
  wingownfrom() {
    const w = state.design.wing, sd = wingSide(w), b = sd.box;
    w.plateOwn = sd.plate.map(([x, z]) => [round((x - b.x0) / (b.x1 - b.x0), 4), round((z - b.z0) / (b.z1 - b.z0), 4)]);
    w.plate = 'own';
    state.wingPt = null;
    commit();
  },
  wingsvg() {
    pickOutline((pts, name) => {
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      // Fitted to the endplate's box; an SVG's y runs down, the endplate's up.
      state.design.wing.plateOwn = pts.map(([x, y]) => [round((x - x0) / (x1 - x0 || 1), 4), round((y1 - y) / (y1 - y0 || 1), 4)]);
      state.design.wing.plate = 'own';
      state.wingPt = null;
      commit();
      toast(`Imported the endplate from ${name}: ${pts.length} points.`);
    });
  },
  wptadd() {
    const pts = state.design.wing.plateOwn;
    if (!pts) return;
    const i = state.wingPt != null && state.wingPt < pts.length ? state.wingPt : pts.length - 1, a = pts[i], b = pts[(i + 1) % pts.length];
    pts.splice(i + 1, 0, [round((a[0] + b[0]) / 2, 4), round((a[1] + b[1]) / 2, 4)]);
    state.wingPt = i + 1;
    commit();
  },
  wptdel() {
    const pts = state.design.wing.plateOwn;
    if (!pts || pts.length <= 3) return;
    pts.splice(state.wingPt != null && state.wingPt < pts.length ? state.wingPt : pts.length - 1, 1);
    state.wingPt = null;
    commit();
  },
  exportwing() {
    state.pop = null;
    renderTop();
    void saveWing();
  },
  exportwingtest() { void saveWing(true); },
  exportwingtemplate() {
    const { wing, ground } = wingSeat();
    call('wingTemplate', { wing, ground }).then((t) => {
      download(encodeSTL(layFlat(t.mesh), 'SlotForge Frame wing drilling template'), `${fileBase()} wing drilling template.stl`, 'model/stl');
      toast('Exported the drilling template: a strip with a hole for every pin.');
    }, (e) => toast(e.message, true));
  },
  inssel(el: Acted) { state.insSel = +el.dataset.i; state.insPt = null; render(); },
  insview(el: Acted) { state.insView[el.dataset.k as 'wedge' | 'wheel' | 'car' | 'wingCar'] = !!el.dataset.v; renderView(); if (el.dataset.k === 'car' || el.dataset.k === 'wingCar') syncViewport(); },
  insadd(el: Acted) {
    const ins = insCur();
    ins.layers.push(newLayer(el.dataset.t, ins.base.od / 2));
    state.insSel = ins.layers.length - 1;
    state.insPt = null;
    commit();
  },
  insdel(el: Acted) {
    const ins = insCur(), i = +el.dataset.i;
    ins.layers.splice(i, 1);
    state.insSel = Math.max(0, Math.min(state.insSel - (i < state.insSel ? 1 : 0), ins.layers.length - 1));
    state.insPt = null;
    commit();
  },
  insmove(el: Acted) {
    const ins = insCur(), i = state.insSel, j = i + +el.dataset.v;
    if (j < 0 || j >= ins.layers.length) return;
    [ins.layers[i], ins.layers[j]] = [ins.layers[j], ins.layers[i]];
    state.insSel = j;
    commit();
  },
  sec(el: Acted) { const k = el.dataset.k, box = el.closest('.sec')!; state.secs[k] = !box.classList.contains('open'); box.classList.toggle('open', state.secs[k]); },
  insfolder(el: Acted) { state.insFolder = el.dataset.f; if (el.dataset.f === 'lib') state.insLib = null; renderPanel(); },
  async inslib(el: Acted) {
    try {
      const stored = await library.get(el.dataset.id);
      if (!stored) throw Error('This insert is no longer in the library.');
      const item = cleanItem(stored, cleanPart), d = state.design;
      d.inserts[insKey()] = cleanInsert(item.data.insert, d.scale);
      state.insSel = 0;
      state.insPt = null;
      commit();
      toast(`${item.name} is the ${insKey()} insert now.`);
    } catch (e) { toast((e as Error).message); }
  },
  inspreset(el: Acted) {
    const ins = insCur(), p = presetFor(el.dataset.p, ins.base);
    if (p.base.form === 'model') Object.assign(p.base, { form: 'disc', model: '' });
    Object.assign(ins, { base: p.base, layers: p.layers });
    state.insSel = 0;
    state.insPt = null;
    commit();
  },
  // A ready-made design: the wheel, the size, the hole and the mirroring stay.
  insmodel(el: Acted) {
    const key = insKey(), ins = insCur(), depth = ins.base.form === 'model' ? ins.base.depth : null;
    const next = modelInsert(el.dataset.p, ins.base);
    if (depth != null) next.base.depth = Math.max(depth, minDepth(MODELS[el.dataset.p]));
    state.design.inserts[key] = { ...next, mirror: ins.mirror !== false };
    state.insSel = 0;
    state.insPt = null;
    commit();
  },
  insfit() {
    const ins = insCur(), b = ins.base, od = round(b.pocketD - 2 * b.clear, 3);
    scalePattern(ins, od / b.od);
    b.od = od;
    commit();
  },
  // The disc that fitted: its size becomes the insert's, whatever the insert was before.
  insring(el: Acted) {
    const key = state.design.inserts.same ? 'rear' : el.dataset.k as 'rear' | 'front', b = state.design.inserts[key].base;
    scalePattern(state.design.inserts[key], +el.dataset.v / b.od);
    b.od = round(+el.dataset.v, 3);
    b.clear = round((b.pocketD - b.od) / 2, 3);
    toast(`The ${state.design.inserts.same ? 'inserts are' : key + ' insert is'} now Ø${f2(b.od)}.`);
    commit();
  },
  insringfrom(el: Acted) {
    state.design.inserts.ring.centre = state.design.inserts[el.dataset.k as 'rear' | 'front'].base.od;
    commit();
  },
  insptadd() {
    const L = insCur().layers[state.insSel];
    if (L?.type !== 'draw') return;
    // A new point halfway along the side after the chosen point.
    const i = state.insPt != null && state.insPt < L.points.length ? state.insPt : L.points.length - 1, a = L.points[i], b = L.points[(i + 1) % L.points.length];
    L.points.splice(i + 1, 0, [round((a[0] + b[0]) / 2, 3), round((a[1] + b[1]) / 2, 3)]);
    state.insPt = i + 1;
    commit();
  },
  insptdel() {
    const L = insCur().layers[state.insSel];
    if (L?.type !== 'draw' || L.points.length <= 3) return;
    L.points.splice(state.insPt != null && state.insPt < L.points.length ? state.insPt : L.points.length - 1, 1);
    state.insPt = null;
    commit();
  },
  inssvg() {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.svg,image/svg+xml' });
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const pts = svgOutline(await file.text());
        const L = insCur().layers[state.insSel];
        if (L?.type !== 'draw') return;
        L.points = fitToSegment(pts, insCur().base.od / 2, L.count);
        state.insPt = null;
        commit();
        toast(`Imported the shape from ${file.name}: ${L.points.length} points.`);
      } catch (e) {
        toast((e as Error).message, true);
      }
    };
    input.click();
  },
  exportinserts() {
    state.pop = null;
    renderTop();
    call('insertSet', state.design).then((set) => {
      download(encodeSTL(layFlat(set.mesh), 'SlotForge Frame wheel inserts'), `${fileBase()} wheel inserts.stl`, 'model/stl');
      if (set.spinners) download(encodeSTL(layFlat(set.spinners.mesh), 'SlotForge Frame insert spinners'), `${fileBase()} insert spinners.stl`, 'model/stl');
      toast(`Exported the wheel inserts: ${set.pieces} pieces on one plate${set.spinners ? `, and ${set.spinners.pieces} spinners on a plate of their own` : ''}.`);
    }, (e) => toast(e.message, true));
  },
  exportring() {
    call('insertRing', { insert: state.design.inserts.rear, ring: state.design.inserts.ring }).then((ring) => {
      download(encodeSTL(layFlat(ring.mesh), 'SlotForge Frame insert calibration ring'), `${fileBase()} insert calibration ring.stl`, 'model/stl');
      toast(`Exported the calibration ring: ${ring.pieces} discs, Ø${f2(ring.sizes[0])} to Ø${f2(ring.sizes.at(-1))}, numbered from the smallest.`);
    }, (e) => toast(e.message, true));
  },
  // The wheels covered by the body, or open, as on an F1 car.
  openwheels(el: Acted) { if (el.dataset.v === '1') state.design.car.openWheels = true; else delete state.design.car.openWheels; commit(); },
  // A pod of its own, or built into the chassis.
  builtin(el: Acted) {
    find(state.design.pod, 'base')!.params.builtIn = el.dataset.v === '1';
    commit();
  },
  // A built-in motor mount on a base plate of its own, or standing on the chassis plate.
  onplate(el: Acted) {
    find(state.design.pod, 'base')!.params.onPlate = el.dataset.v === '1';
    commit();
  },
  raid(el: Acted) { raidUI.act(el as Parameters<typeof raidUI.act>[0]); },
  ...Object.fromEntries(RAID_PAGES.map(([id]) => [`raid-${id}`, () => { setTool(`raid-${id}`); render(); }])),
  async newonepiece() {
    state.pop = null;
    if (!(await startNew(newOnePieceDesign))) return renderTop();
    setTool('op-main');
    render();
    toast("Peter's 1:43 Chassis: every size as Peter drew it. Change any of them in One piece.");
  },
  // Back to Peter's sizes: all of them, or one part's.
  opreset(el: Acted) {
    const P = state.design.onePiece, part = el.dataset.part;
    if (!P) return;
    for (const k of part ? [part as OnePiecePart] : ONE_PIECE_PARTS) P[k] = JSON.parse(JSON.stringify(PETER[k]));
    for (const [to] of LINKS) if (!part || to.startsWith(part + '.')) (P.links ??= {})[to] = true;
    applyLinks(P);
    state.design.car.wheelbase = P.rear.wheelbase;
    commit();
  },
  // Links a setting to the one it follows again, or lets it be set by hand.
  // The top view shows the whole drawing again.
  fitview() {
    Object.assign(topCam, { k: 1, dx: 0, dy: 0 });
    applyCam($('#topview'));
  },
  // The solder tabs: set in this design, starting from the motor's, or the motor's own again.
  tabsown() {
    const p = find(state.design.pod, 'motorSeat')?.params;
    if (!p) return;
    if (!p.tabOwn) {
      const t = motorTabsOf(motorOf(state.design)), [[a1, u1] = [6, 0], [a2, u2] = [-6, 0]] = t.at;
      Object.assign(p, { tabA1: a1, tabU1: u1, tabA2: a2, tabU2: u2, tabW: t.w, tabH: t.h, tabOut: t.out || 3 });
    }
    p.tabOwn = !p.tabOwn;
    commit();
  },
  // The motor's screw holes: set in this design, starting from the motor's, or the motor's own again.
  screwsown() {
    const p = find(state.design.pod, 'motorSeat')?.params;
    if (!p) return;
    if (!p.screwOwn) {
      const m = motorOf(state.design);
      Object.assign(p, { screwPitch: m.pitch, screwLine: m.screwTilt || 0, screwAcross: 0, screwUp: 0 });
    }
    p.screwOwn = !p.screwOwn;
    commit();
  },
  oplink(el: Acted) {
    const P = state.design.onePiece, path = el.dataset.path;
    if (!P || !linkOf(path)) return;
    (P.links ??= {})[path] = !isLinked(P, path);
    applyLinks(P);
    commit();
  },
  opmount(el: Acted) {
    const mt = state.design.onePiece?.mounts;
    if (!mt) return;
    if (+el.dataset.v > 0 && mt.at.length < 6) mt.at.push(round((mt.at.at(-1) ?? 20) + 8));
    else if (+el.dataset.v < 0 && mt.at.length) { mt.at.pop(); if (mt.boss >= mt.at.length) mt.boss = mt.at.length - 1; }
    commit();
  },
  menu(el: Acted) {
    const menu = MENUS.find((m) => m[0] === el.dataset.menu);
    setTool(menu![3][0][0]);
    render();
  },
  // ---- the guided setup
  gstep(el: Acted) { if (guided()) guideGo(+el.dataset.i, (el.dataset.how as 'return' | undefined) ?? 'jump'); },
  gnext() { if (guided()) guideGo(state.design.guide!.step + 1, 'next'); },
  gback() { if (guided()) guideGo(state.design.guide!.step - 1, 'back'); },
  gmode(el: Acted) {
    const d = state.design;
    if (el.dataset.v === 'on') {
      if (d.guide) d.guide.on = true;
      else d.guide = newGuide(false);
      placeGuideTool();
    } else if (d.guide) d.guide.on = false;
    autosave();
    render();
  },
  async gscale(el: Acted) {
    if (el.dataset.scale === state.design.scale) return;
    if (!(await startNew(() => newDesign(el.dataset.scale as Scale), true))) render(); // (Carrera 124 is a start, not a scale)
  },
  async homeguided(el: Acted) {
    if (await startNew(() => startDesign(el.dataset.scale), true)) showHome(false);
  },
  gplate(el: Acted) {
    const d = state.design;
    find(d.chassis, 'outline')!.params.points = el.dataset.v === 'rect' ? startRect(d) : usualOutline(d);
    state.selPoint = 0;
    commit();
  },
  garch(el: Acted) {
    const w = el.dataset.w as 'front' | 'rear';
    try {
      if (el.dataset.v === 'fit') fitArch(state.design, w);
      else cutArch(state.design, w, 0, 0);
    } catch (e) { state.design = JSON.parse(lastSnap); toast((e as Error).message, true); return render(); }
    state.selPoint = 0;
    commit();
  },
  tool(el: Acted) {
    if (el.dataset.id && (MULTI as readonly string[]).includes(el.dataset.tool)) state.sel[el.dataset.tool] = el.dataset.id;
    setTool(el.dataset.tool);
    render();
  },
  selshape(el: Acted) { state.sel[el.dataset.type] = el.dataset.id; render(); },
  library(el: Acted) { dialogs!.openLibrary(el.dataset.kind || 'pod'); },
  setfix(el: Acted) { setPath(el.dataset.path, +el.dataset.v); commit(); },
  gearangle() { state.design.drivetrain.angle = null; commit(); },
  libshaft() { state.design.drivetrain.shaftLen = null; afterChange('drivetrain.shaftLen'); commit(); },
  pinend() { state.design.drivetrain.pinionOn = null; afterChange('drivetrain.pinionOn'); commit(); },
  settings() {
    const box = settingsDialog();
    for (const r of box.querySelectorAll<HTMLInputElement>('[name=starton]')) r.checked = r.value === startOn();
    if (!box.open) box.showModal();
  },
  // ---- Home
  home() { showHome(true); },
  carryon() { showHome(false); },
  async homenew(el: Acted) {
    const ok = el.dataset.onepiece ? await startNew(newOnePieceDesign) : await startNew(() => startDesign(el.dataset.scale));
    if (!ok) return;
    showHome(false);
    if (el.dataset.onepiece) { setTool('op-main'); render(); }
    else if (isRaid(el.dataset.scale)) { setTool('raid-main'); render(); }
  },
  // Home › Blank: a plain plate for a universal or test chassis, in Free with the outline tool open.
  async homeblank(el: Acted) {
    if (!(await startNew(() => (isRally(el.dataset.scale) ? blankRally(el.dataset.scale) : el.dataset.scale === 'c124' ? blankCarrera() : blankDesign((el.dataset.scale as Scale) || '1/32'))))) return;
    showHome(false);
    setTool('outline');
    render();
  },
  homeopen(el: Acted) { void openKept(el.dataset.id); },
  homemenu(el: Acted) { state.homeMenu = state.homeMenu === el.dataset.id ? null : el.dataset.id; renderHomePage(); },
  async homesave(el: Acted) {
    state.homeMenu = null;
    if (el.dataset.id === state.designId) return ACTIONS.save();
    const entry = await designs.get(el.dataset.id);
    if (!entry) return refreshHome();
    download(entry.text, (entry.name.replace(/[\/:*?"<>|]+/g, ' ').trim() || 'chassis') + '.frame', 'application/json');
    await designs.put({ ...entry, info: { ...entry.info, saved: true, everSaved: true } }).catch((e) => toast(e.message, true));
    refreshHome();
  },
  async homecopy(el: Acted) {
    state.homeMenu = null;
    const entry = await keptEntry(el.dataset.id);
    if (!entry) return refreshHome();
    try {
      await designs.put({ ...entry, id: newDesignId(), name: `${entry.name} copy`.slice(0, 80), updated: Date.now(), info: { ...entry.info, saved: false, everSaved: false } });
      toast(`${entry.name} copy is in Your designs.`);
    } catch (e) { toast((e as Error).message, true); }
    refreshHome();
  },
  homerename(el: Acted) { state.homeMenu = null; state.homeRename = el.dataset.id; renderHomePage(); },
  async homeremove(el: Acted) {
    state.homeMenu = null;
    const entry = state.homeList.find((x) => x.id === el.dataset.id);
    if (!entry || entry.id === state.designId) return renderHomePage();
    if (!confirm(`Remove "${entry.name}" from Your designs? This cannot be undone. Files you saved it to stay where they are.`)) return renderHomePage();
    await designs.remove(entry.id).catch((e) => toast(e.message, true));
    refreshHome();
  },
  homescale(el: Acted) { state.homeFilter.scale = el.dataset.v; renderHomePage(); },
  async homelibnew(el: Acted) {
    if (!(await startNew(() => startDesign(el.dataset.scale)))) return;
    showHome(false);
    dialogs!.openLibrary('chassis');
  },
  homebodynew(el: Acted) { bodyForNew = el.dataset.scale || '1/32'; $('#bodyfile').click(); },
  newrally() { state.homePick = isRally(state.homePick) ? state.homePick : 'r32t'; showHome(true); },
  homepick(el: Acted) { state.homePick = el.dataset.scale; renderHomePage(); },
  homenews() { try { localStorage.setItem(NEWS_SEEN, VERSION); } catch { /* shown again next time */ } renderHomePage(); },
  homeprinter() { showHome(false); setTool('printer'); render(); },
  homeexport() { showHome(false); state.pop = 'export'; renderTop(); },
  async tracebody() {
    const placed = bodyPlaced().placed, design = state.design;
    if (!placed || state.tracing) return;
    state.tracing = true;
    renderPanel();
    try {
      const t = state.ui.trace, under = t.mode === 'under';
      const out = await call('trace', { body: { positions: placed.positions, indices: placed.indices }, gap: t.gap, band: under ? t.edge : t.band, wellSide: t.wellSide, wellEnd: t.wellEnd, wheels: traceWheels(design), arches: traceArches(design, bodyPlaced().arches), extend: under ? t.extend : null, plateTop: rideClearance(design) + find(design.chassis, 'outline')!.params.thickness + t.headroom });
      if (state.design !== design) return; // another design was opened meanwhile
      applyOutline(design, out.points);
      // Under the body, the body stands on the plate; inside it, the body stays where it was put.
      // A body that stood on the plate comes back down over the chassis when it is traced inside again.
      if (!under && design.body!.onPlate) design.body!.lift = rideClearance(design);
      design.body!.onPlate = under;
      // A body that stands on the plate needs it flat: a kicked-up nose or tail would rise into the body.
      const kicks = under ? (['kickup', 'kickfront'] as const).map((type) => find(design.chassis, type)).filter((f) => on(f)) : [];
      for (const f of kicks) f.enabled = false;
      if (under) design.body!.lift = round(rideClearance(design) + find(design.chassis, 'outline')!.params.thickness, 2);
      state.selPoint = 0;
      commit();
      toast(`Outline traced from the body: ${f1(out.length)} × ${f1(out.width)} mm, ${out.points.length} points.${kicks.length ? ' The kick-up is switched off: the body stands on a flat plate.' : ''}`);
    } catch (e) {
      toast((e as Error).message, true);
    } finally {
      state.tracing = false;
      renderPanel();
    }
  },
  exportfitpiece() {
    const c = state.fitpiece?.data;
    if (!c) return toast('The test piece is still being built. Try again in a moment.', true);
    download(encodeSTL(layFlat(c.mesh), 'SlotForge Frame fit test piece'), `${fileBase()} fit test piece.stl`, 'model/stl');
    toast('Exported the fit test piece. Print it flat, as it is.');
  },
  carrerachip(el: Acted) {
    const f = shapesOf(state.design, 'chip').find((x) => x.id === el.dataset.id);
    if (!f) return;
    Object.assign(f.params, CARRERA_CHIP, { along: round(f.params.along - f.params.length / 2 + CARRERA_CHIP.length / 2) });
    commit();
  },
  exportcoupon() {
    const c = state.coupon?.data;
    if (!c) return toast('The coupon is still being built. Try again in a moment.', true);
    download(encodeSTL(layFlat(c.mesh), 'SlotForge Frame calibration coupon'), `${fileBase()} calibration coupon.stl`, 'model/stl');
    toast('Exported the calibration coupon. Print it flat, as it is.');
  },
  toanvil() {
    state.pop = null;
    renderTop();
    if (state.error) return toast('This design cannot be built yet: ' + state.error, true);
    if (!state.built || state.busy) return toast('The parts are still being built. Try again in a moment.', true);
    const { text, warnings, posts, placed } = encodeAnvilChassis(state.design, state.built, bodyPlaced().placed);
    download(text, fileBase() + '.anvilchassis', 'application/json');
    toast(`Exported for Anvil, with ${posts} body-mount spot${posts === 1 ? '' : 's'}${placed ? ' and where the body sits' : ''}.` + (warnings.length ? ' ' + warnings[0] : ''), warnings.length > 0);
  },
  railtab(el: Acted) { state.railTab = el.dataset.v === 'parts' ? 'parts' : 'tools'; renderMenus(); },
  fromanvil() { state.pop = null; renderTop(); $('#anvilfile').click(); },
  anvilpick(el: Acted) { const a = state.anvilIn; if (!a) return; const k = el.dataset.k as AnvilChange['key']; a.picked.has(k) ? a.picked.delete(k) : a.picked.add(k); drawAnvilIn(); },
  anvilclose() { state.anvilIn = null; drawAnvilIn(); },
  anvilapply() {
    const a = state.anvilIn;
    if (!a || !a.picked.size) return;
    const notes = applyAnvilChanges(state.design, a.file, [...a.picked]);
    const said = a.changes.filter((c) => a.picked.has(c.key)).map((c) => c.title.toLowerCase());
    state.anvilIn = null;
    drawAnvilIn();
    commit();
    toast(`Brought in from Anvil: ${said.join(', ')}. Undo puts it back.` + (notes.length ? ' ' + notes.join(' ') : ''), notes.length > 0);
  },
  bodyload() { state.pop = null; renderTop(); $('#bodyfile').click(); },
  bodyturn() { state.design.body!.turn = ((state.design.body!.turn || 0) + 180) % 360; commit(); },
  fitarches() {
    const d = state.design, arches = bodyPlaced().arches;
    if (!arches || !d.body) return;
    const want = archFit(d, arches);
    d.car.wheelbase = want.wheelbase;
    afterChange('car.wheelbase'); // carries the rear of the chassis along
    d.body.shift = want.shift;
    commit();
    toast(`Wheelbase ${f1(want.wheelbase)} mm: the axles sit in the arches.`);
  },
  bodyquarter() { state.design.body!.turn = ((state.design.body!.turn || 0) + 90) % 360; commit(); },
  bodyremove() { delete state.design.body; commit(); },
  importstl() { state.pop = null; renderTop(); dialogs!.importSTL(); },
  // An imported chassis becomes a drawn one: its shape from above is traced into the outline.
  async editimport() {
    const design = state.design, imp = design.chassis.imported, mesh = imp && state.meshes[imp.mesh];
    if (!mesh || state.tracing) return;
    state.tracing = true;
    renderPanel();
    try {
      const positions = Float32Array.from(mesh.positions);
      for (let i = 0; i < positions.length; i += 3) positions[i] -= imp.frontX;
      const out = await call('trace', { body: { positions, indices: mesh.indices }, band: 1000, gap: 0, wheels: [] });
      if (state.design !== design) return;
      delete design.chassis.imported;
      find(design.chassis, 'outline')!.params.thickness = round(Math.min(20, Math.max(0.6, tallestPlate(mesh))), 2);
      applyOutline(design, out.points);
      state.selPoint = 0;
      state.tool = 'outline';
      state.menu = 'outline';
      commit();
      toast(`The chassis is now an outline of ${out.points.length} points, ${f1(out.length)} × ${f1(out.width)} mm.`);
    } catch (e) {
      toast((e as Error).message, true);
    } finally {
      state.tracing = false;
      render();
    }
  },
  dropimport(el: Acted) { delete state.design[el.dataset.part as 'chassis' | 'pod'].imported; commit(); },
  addmount() { state.design.pod.imported?.mounts.push([round(state.design.pod.imported.axleX), 10]); commit(); },
  addshape(el: Acted) {
    const f = newShape(el.dataset.type as ShapeType, state.design);
    state.design.chassis.features.push(f);
    if (rearZero() && ANCHOR_TYPES.includes(f.type)) setReference(state.design, f, 'rear');
    state.sel[f.type] = f.id;
    commit();
  },
  delshape(el: Acted) {
    const list = state.design.chassis.features, i = list.findIndex((f) => f.id === el.dataset.id);
    if (i >= 0) list.splice(i, 1);
    commit();
  },
  addshapept(el: Acted) {
    const pts = (state.design.chassis.features.find((f) => f.id === el.dataset.id) as { params: { points?: Point[] } } | undefined)?.params.points;
    if (!pts) return;
    const a = pts.at(-2) ?? [0, 0], b = pts.at(-1)!;
    pts.push([round(b[0] + (b[0] - a[0]) / 2 || b[0] + 6), round(b[1] + (b[1] - a[1]) / 2)]);
    commit();
  },
  tab(el: Acted) { state.tab = el.dataset.tab as 'chassis' | 'pod'; renderSteps(); },
  view(el: Acted) { state.view = el.dataset.view; renderView(); if (state.view === '3d') carWheels(); },
  focus(el: Acted) { state.focus = el.dataset.focus; renderView(); },
  show(el: Acted) { state.show[el.dataset.show as keyof AppState['show']] = !state.show[el.dataset.show as keyof AppState['show']]; renderView(); if (el.dataset.show === 'inserts') syncViewport(); },
  // From Inserts: the car in 3D, with the inserts in its wheels (and the body, if there is one).
  inscar() {
    Object.assign(state, { view: '3d' });
    state.insView.car = true;
    state.show.inserts = true;
    render();
    syncViewport();
  },
  pop(el: Acted) { const was = state.pop; state.pop = state.pop === el.dataset.pop ? null : el.dataset.pop; redrawPops(was); },
  tone(el: Acted) {
    state.theme = { ...state.theme, theme: el.dataset.tone as ThemeKey };
    applyThemeState(state.theme);
    saveTheme(state.theme);
    viewport!.colours();
    renderTop();
  },
  undo() { restore(history.undo(lastSnap)); },
  redo() { restore(history.redo(lastSnap)); },
  async new(el: Acted) {
    state.pop = null;
    if (!(await startNew(() => startDesign(el.dataset.scale)))) return renderTop();
  },
  open() { $('#file').click(); },
  save() {
    download(projectText(), fileBase() + '.frame', 'application/json');
    state.saved = true;
    state.everSaved = state.touched = true;
    keepSoon(0);
    renderTop();
    if (state.home) renderHomePage();
  },
  export(el: Acted) {
    state.exported = true;
    state.pop = null;
    renderTop();
    if (state.error) return toast('This design cannot be built yet: ' + state.error, true);
    if (!state.built || state.busy) return toast('The parts are still being built. Try again in a moment.', true);
    const what = el.dataset.what;
    // A split chassis is written as its two parts.
    const cutParts = state.built.split;
    const own = ownPod(state.design);
    for (const part of what === 'both' ? (own ? ['chassis'] : ['chassis', 'pod']) : [what]) {
      const files = part === 'chassis' && cutParts ? [['chassis front', cutParts.front], ['chassis rear', cutParts.rear]] : [[part, state.built.print?.[part] ?? state.built[part]]];
      // Small parts printed on their own go with the chassis, such as a guide plate.
      for (const e of state.built.extras ?? []) if ((e.part ?? 'chassis') === part && !e.own) files.push([e.name, e.print ?? e.mesh]);
      for (const [name, mesh] of files) download(encodeSTL(layFlat(mesh), `SlotForge Frame ${name}`), `${fileBase()} ${name}.stl`, 'model/stl');
    }
    const chassisText = cutParts ? 'the chassis in two parts' : 'the chassis';
    toast(what === 'both' && !own ? `Exported ${chassisText} and the pod, each laid flat for printing.` : what === 'chassis' || own ? `Exported ${chassisText}, laid flat for printing.` : 'Exported the pod, laid flat for printing.');
  },
  // The sliding front end's holes, centred under its slots: the front then slides as far each way.
  // The guide plate's holes centred under its slot, or the plate made short, normal or long (as Kasaboe's are).
  // Put the shoes, or a magnet holder (as a mirrored pair), over the track's rails.
  onRails(el: Acted) {
    const f = state.design.chassis.features.find((x) => x.id === el.dataset.id);
    if (!f) return;
    (f.params as { side: number }).side = state.design.track.rail;
    if (f.type === 'holder') f.params.mirror = true;
    commit();
  },
  gpCentre() {
    const p = find(state.design.chassis, 'guide')!.params, n = Math.max(1, Math.round(p.plateHoles));
    p.plateHoleFrom = round(Math.max(p.plateL, p.plateW) - p.plateW / 2 - p.plateSlotEnd - p.plateSlot / 2 - ((n - 1) * p.platePitch) / 2, 2);
    commit();
  },
  gpLen(el: Acted) {
    const p = find(state.design.chassis, 'guide')!.params, k = { short: 2 / 3, normal: 1, long: 7 / 6 }[el.dataset.v] ?? 1, big = state.design.scale === '1/24';
    p.plateL = round((big ? 30 : 24) * k, 1);
    p.plateSlot = round(Math.max(p.plateSlotW + 2, (big ? 18 : 14) * (el.dataset.v === 'short' ? 0.55 : k)), 1);
    ACTIONS.gpCentre();
  },
  feCentre() {
    const p = find(state.design.chassis, 'frontEnd')!.params, n = Math.max(1, Math.round(p.holes));
    p.holeFrom = round(p.armLen - p.slotEnd - p.slotLen / 2 - ((n - 1) * p.pitch) / 2, 2);
    commit();
  },
  toggle(el: Acted) {
    const f = [...state.design.chassis.features, ...state.design.pod.features].find((x) => x.id === el.dataset.f);
    if (!f) return;
    f.enabled = !on(f);
    commit();
  },
  ...(areasUI.actions as Record<string, (el: Acted) => void>),
  tile(el: Acted) {
    setPath(el.dataset.path, el.dataset.num ? +el.dataset.v : el.dataset.v);
    afterChange(el.dataset.path);
    commit();
  },
  // Outline › Draw: choose a point, by its row or the one before or after.
  olsel(el: Acted) {
    const n = find(state.design.chassis, 'outline')!.params.points.length;
    state.selPoint = el.dataset.i !== undefined ? +el.dataset.i : (Math.min(state.selPoint, n - 1) + +el.dataset.v + n) % n;
    renderPanel();
    if (state.view === 'top') topSVG(); else syncEditorViewport();
  },
  olcorner(el: Acted) {
    const pts = find(state.design.chassis, 'outline')!.params.points, q = pts[Math.min(state.selPoint, pts.length - 1)];
    setCorner(q, el.dataset.v as 'corner' | 'round' | 'curve', roundOf(q) || 3);
    commit();
  },
  olpull() { if (pullBack(state.design)) { toast('Pulled back: clear of the tyres and inside the rules.'); commit(); } },
  olwiden(el: Acted) { widen(state.design, +el.dataset.v); commit(); },
  olstart() { state.olStart = { kind: 'wrap', margin: 1.5, nose: 'point' }; renderPanel(); },
  olshape(el: Acted) { state.olStart!.kind = el.dataset.v as StartShape; renderPanel(); },
  olnose(el: Acted) { state.olStart!.nose = el.dataset.v === 'flat' ? 'flat' : 'point'; renderPanel(); },
  olcancel() { state.olStart = null; renderPanel(); },
  olapply() {
    const o = state.olStart!, f = find(state.design.chassis, 'outline')!;
    f.params.points = startShape(state.design, o.kind, o, state.built?.top?.pod);
    // Edge walls name points by number: they stay within the new outline.
    for (const w of shapesOf(state.design, 'wall')) { w.params.from = Math.min(w.params.from, f.params.points.length - 1); w.params.to = Math.min(w.params.to, f.params.points.length - 1); }
    state.olStart = null;
    state.selPoint = 1;
    commit();
    toast(`Started again from ${START_SHAPES.find(([k]) => k === o.kind)![1]}. Undo brings the old outline back.`);
  },
  addpoint() {
    clampSelection();
    const pts = find(state.design.chassis, 'outline')!.params.points, i = state.selPoint, a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)];
    pts.splice(i + 1, 0, [round((a[0] + b[0]) / 2), round(a === b ? a[1] : (a[1] + b[1]) / 2)]);
    shiftWalls(i, 1);
    state.selPoint = i + 1;
    commit();
  },
  curvepoint(el: Acted) {
    const q = find(state.design.chassis, 'outline')!.params.points[+el.dataset.i];
    if (!q) return;
    if (q[2]) q.length = 2; else q[2] = 1;
    commit();
  },
  curveall(el: Acted) {
    for (const q of find(state.design.chassis, 'outline')!.params.points) { if (+el.dataset.v) q[2] = 1; else q.length = 2; }
    commit();
  },
  delpoint(el: Acted) {
    const pts = find(state.design.chassis, 'outline')!.params.points;
    if (pts.length <= 3) return;
    pts.splice(+el.dataset.i, 1);
    shiftWalls(+el.dataset.i, -1);
    clampSelection();
    commit();
  },
  dellist(el: Acted) { getPath(el.dataset.path).splice(+el.dataset.i, 1); commit(); },
  sameposts() { for (const q of find(state.design.chassis, 'bodyMounts')!.params.posts) delete q.h; commit(); },
  rideway(el: Acted) { Object.assign(state.ride, { way: el.dataset.v === 'up' ? 'up' : 'stay', from: null, rises: 0 }); renderPanel(); },
  exp(el: Acted) { expUI.act(el as Parameters<typeof expUI.act>[0]); },
  centremounts() { if (expUI.mounts()) commit(); },
  springsopen() { setTool('springs'); render(); },
  steeropen() { setTool('steer'); render(); },
  shocksopen() { setTool('shocks'); render(); },
  centreopen() { setTool('centre'); render(); },
  ridepose(el: Acted) { state.ride.pose = el.dataset.v === 'hang' ? 'hang' : 'run'; renderPanel(); },
  recessfit() { fitRecess(state.design); commit(); },
  fixway(el: Acted) {
    const pr = state.design.printer, g = el.dataset.g as HoleGroup, v = el.dataset.v, all = { ...pr.fixes };
    if (v === 'printer') delete all[g];
    else if (v === 'none') all[g] = 0;
    else if (!all[g]) all[g] = pr.holeFix || 0.1;
    if (Object.keys(all).length) pr.fixes = all; else delete pr.fixes;
    commit();
  },
  spacerfit() { fitGuide(state.design); commit(); },
  headadd() {
    // Halfway along the longest stretch.
    const pts = find(state.design.chassis, 'guide')!.params.headPts;
    let at = 0, most = -1;
    for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (l > most) { most = l; at = i; } }
    if (pts.length < 2 || pts.length >= 40) return;
    pts.splice(at + 1, 0, [round((pts[at][0] + pts[at + 1][0]) / 2, 1), round((pts[at][1] + pts[at + 1][1]) / 2, 1)]);
    commit();
  },
  headreset() {
    const p = find(state.design.chassis, 'guide')!.params;
    p.headPts = headStart(p);
    commit();
  },
  droparm() {
    const p = find(state.design.chassis, 'guide')!.params;
    Object.assign(p, DROP_ARM, p.press === 'leaf' ? { press: 'coil' } : {});
    if (postsOffArm(state.design)) toast('The body mounts where the arm lies moved out to the sides (Features › Body mounts).');
    commit();
  },
  carreraarm() {
    Object.assign(find(state.design.chassis, 'guide')!.params, CARRERA_ARM);
    if (postsOffArm(state.design)) toast('The body mounts where the arm lies moved out to the sides (Features › Body mounts).');
    commit();
  },
  matchlugs() {
    const z = state.built?.top?.lugZ;
    if (z == null) return;
    find(state.design.chassis, 'podMounts')!.params.padH = round(Math.max(0, z - find(state.design.chassis, 'outline')!.params.thickness));
    commit();
  },
  addcross() { const p = find(state.design.chassis, 'fill')!.params; p.cross.push(round((p.cross.at(-1) ?? state.design.car.wheelbase / 2) + 8)); commit(); },
  addlength() { const p = find(state.design.chassis, 'fill')!.params; p.length.push(round((p.length.at(-1) ?? 12) + 4)); commit(); },
  propose() { const p = find(state.design.chassis, 'fill')!.params; p.cross = proposeCross(state.design, Math.max(2, p.cross.length)); commit(); },
  measure() { Object.assign(state.measure, { on: !state.measure.on, a: null, b: null }); renderView(); },
  zero(el: Acted) { const v = el.dataset.v === 'rear' ? 'rear' : 'front'; if (state.design.zero === v) return; state.design.zero = v; commit(); render(); },
  units(el: Acted) { if (state.design.units === el.dataset.v) return; state.design.units = el.dataset.v === 'in' ? 'in' : 'mm'; commit(); render(); },
  podlevel() { find(state.design.pod, 'base')!.params.drop = -find(state.design.chassis, 'outline')!.params.thickness; commit(); },
  podfit() { find(state.design.pod, 'base')!.params.sideways = podSideways(state.design); commit(); },
  centreposts() { find(state.design.chassis, 'bodyMounts')!.params.posts = centreMounts(state.design); commit(); },
  addoffset(el: Acted) { const p = find(state.design.pod, 'uprights')!.params; p.offsets.push(el.dataset.v !== undefined ? +el.dataset.v : round((p.offsets.at(-1) ?? 0) + 6)); commit(); },
  addplatepost() { const p = find(state.design.chassis, 'bodyPlate')!.params; p.posts.push({ along: round(p.along), side: round(Math.max(0, p.width / 2 - p.sideW / 2), 1) }); commit(); },
  addpost() { find(state.design.chassis, 'bodyMounts')!.params.posts.push({ along: round(state.design.car.wheelbase / 2), side: 20 }); commit(); },
  // A drive shaft support: past the last one, or halfway along the shaft.
  addsupport(el: Acted) {
    const d = state.design, front = el.dataset.v === 'front4', list = front ? d.drivetrain.front4.supports : d.drivetrain.shaft.supports;
    const run = front ? frontShaftLayout(d) : shaftLayout(d);
    if (!run) return;
    list.push(round(list.length ? list.at(-1)! + (front ? -10 : 10) : (run.shaft[0] + run.shaft[1]) / 2, 1));
    commit();
  },
};

// Edge walls name outline points by number; keep them on the same points when one is added or removed.
function shiftWalls(at: number, by: number) {
  const last = find(state.design.chassis, 'outline')!.params.points.length - 1;
  for (const f of shapesOf(state.design, 'wall'))
    for (const k of ['from', 'to'] as const) {
      if (f.params[k] > at || (by < 0 && f.params[k] === at && at > 0)) f.params[k] += by;
      f.params[k] = Math.max(0, Math.min(last, f.params[k]));
    }
}

// Choices that bring other values with them.
function afterChange(path: string) {
  const d = state.design;
  areasUI.after(path);
  // Heights typed elsewhere are where the height tool starts from.
  Object.assign(state.ride, { from: null, rises: 0 });
  // A drive layout picked: it starts from values that build and mesh (startDrive), and says what it moved.
  if (path === 'drivetrain.driven' || path === 'drivetrain.motorAt' || path === 'drivetrain.fourBy') {
    const was = d.drivetrain.layout, said = startDrive(d);
    if (d.drivetrain.layout !== was) { d.drivetrain.centre = d.drivetrain.layout === 'inline' ? round(meshCentre(gearOf(d), d.drivetrain.layout)) : meshAlong(d); d.drivetrain.angle = null; }
    if (said.length) toast(said.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.');
  }
  // An inline motor's pinion sits at its shaft's end: a longer shaft moves the motor forward, so the pinion stays on the crown.
  // Measured from elsewhere, the same shaft: the length shown changes by the bulkhead's wall.
  if (path === 'drivetrain.shaftFrom' && typeof d.drivetrain.shaftLen === 'number') {
    const wall = find(d.pod, 'motorSeat')?.params.wall ?? 0;
    d.drivetrain.shaftLen = round(Math.max(0.5, d.drivetrain.shaftLen + (d.drivetrain.shaftFrom === 'back' ? -wall : wall)), 2);
  }
  // The pinion has to stay on the crown: when it moves along the shaft (a longer or shorter shaft with the pinion at its end,
  // a pinion set further out, another motor), the motor moves the other way by as much.
  if (['drivetrain.shaftLen', 'drivetrain.pinionOn', 'drivetrain.motor'].includes(path) && d.drivetrain.layout === 'inline' && !frontMotor(d) && !d.pod.imported && !d.onePiece && !d.raid) {
    const old = JSON.parse(lastSnap) as Design;
    const by = old.drivetrain.layout === 'inline' ? round(pinionFromCan(d) - pinionFromCan(old), 2) : 0;
    if (Math.abs(by) > 1e-6) {
      d.drivetrain.faceGap = round(Math.max(2, d.drivetrain.faceGap + by), 2);
      toast(`The motor moved ${Math.abs(by)} mm ${by > 0 ? 'forward' : 'back'}, so the pinion stays on the crown.`);
    } else if (path === 'drivetrain.shaftLen' && typeof d.drivetrain.pinionOn === 'number')
      toast('The pinion stays where you set it on the shaft, so the motor stays too; the shaft’s end moves. Pinion at the end lets the motor follow the shaft.');
  }
  if (path === 'drivetrain.layout') d.drivetrain.gear = gearsFor(d)[0].id;
  // New gears bring their own shaft-to-axle distance.
  if (path === 'drivetrain.offset') keepMesh(d, (JSON.parse(lastSnap) as Design).drivetrain.offset);
  if (path === 'drivetrain.layout' || path === 'drivetrain.gear') {
    d.drivetrain.centre = d.drivetrain.layout === 'inline' ? round(meshCentre(gearOf(d), d.drivetrain.layout)) : meshAlong(d);
    d.drivetrain.angle = null; // and their own angle
  }
  // A body mount typed back to the height they all share follows it again.
  if (/\.posts\.\d+\.h$/.test(path)) { const p = find(d.chassis, 'bodyMounts')!.params; for (const q of p.posts) if (q.h !== undefined && Math.abs(q.h - p.height) < 0.005) delete q.h; }
  // A loose body needs mounts wide enough for a washer.
  if (path.endsWith('.loose')) { const m = find(d.chassis, 'bodyMounts')!.params; if (m.loose) m.padD = Math.max(m.padD, LOOSE_POST.least); }
  // A pod put on top of the chassis: its motor and axle go down through it by the plate's thickness, so the car rides as before.
  if (path.endsWith('.onTop')) { const b = find(d.pod, 'base')!.params; b.drop = b.onTop ? -find(d.chassis, 'outline')!.params.thickness : 0; }
  // A gear that would run into the rear tyre: the pod moves over as far as it takes to free it.
  // (An axle tube sets the spread of the uprights, and the gear sits outside them: it is placed again too.)
  const fa = find(d.chassis, 'frontAxle')!;
  const faWas = find((JSON.parse(lastSnap) as Design).chassis, 'frontAxle')?.params;
  if (path === `f.${fa.id}.mount` && fa.params.mount === 'shock') { if (faWas?.mount === 'shock') return; useFrontBearing(fa.params, bearingOf(d, fa.params.bearing)); toShocks(d, faWas); return; }
  if (path === `f.${fa.id}.mount` && fa.params.mount === 'steer') { if (faWas?.mount !== 'steer' && toSteer(d, faWas)) toast('A body mount moved clear of the rods: the body’s own post has to move too.'); return; }
  if (path === `f.${fa.id}.mount` && (faWas?.mount === 'shock' || faWas?.mount === 'steer')) fromShocks(d, fa.params.mount);
  if (path === `f.${fa.id}.bearing` || (path === `f.${fa.id}.mount` && fa.params.mount !== 'bracket')) useFrontBearing(fa.params, bearingOf(d, fa.params.bearing));
  if (path.startsWith(`f.${fa.id}.`) && fa.params.mount === 'bearing' && frontTube(fa.params)) fa.params.spread = frontTubeSpread(fa.params);
  else if (path.endsWith('.bearing')) { const f = find(d.pod, 'uprights')!; useBearing(f.params, bearingOf(d, f.params.bearing)); }
  // Things that move the gear out: a tube that sets the spread, or a flange standing out of the uprights.
  const upF = find(d.pod, 'uprights')!, up = upF.params, ofUprights = path.startsWith(`f.${upF.id}.`);
  const tubeMoved = ofUprights && /\.(tube|tubeLen|form|ballW)$/.test(path) && up.tube;
  if ((path === 'drivetrain.layout' || path === 'drivetrain.gear' || path === 'drivetrain.drives' || tubeMoved) && !d.pod.imported) find(d.pod, 'base')!.params.sideways = podSideways(d);
  // A flange may need the pod moved further over; one set by hand is kept when it already leaves room.
  else if (ofUprights && /\.(flange|flangeT|flangeAt|flangeRecess|bearing)$/.test(path) && !d.pod.imported) {
    const base = find(d.pod, 'base')!.params, need = podSideways(d);
    if (Math.abs(need) > Math.abs(base.sideways || 0)) base.sideways = need;
  }
  // The guide on a sprung tongue takes the body posts on it back behind its root.
  { const g = find(d.chassis, 'guide'); if (g && path.startsWith(`f.${g.id}.`) && /\.(holds|along|side|tongueL|tongueW|tongueGap)$/.test(path)) postsOffTongue(d); }
  // A V-shaped arm, or one that clips on, has no place for a leaf spring; and the makers' own arms are one kind each.
  const armP = find(d.chassis, 'guide')?.params, ofArm = `f.${find(d.chassis, 'guide')?.id}.`;
  if (armP && (path === `${ofArm}armShape` || path === `${ofArm}hingeBy`)) { armP.hingeOwn = false; if ((armP.armShape === 'vee' || armP.hingeBy === 'clips') && armP.press === 'leaf') armP.press = 'coil'; }
  if (armP && path === `${ofArm}headForm` && armP.headForm === 'own' && armP.headPts.length < 2) armP.headPts = headStart(armP);
  if (armP && path.startsWith(ofArm) && /\.(holds|along|side|armShape|hingeL|legS|legW|legEndW|legBow|crotchR|headW|headForm|headFront|headBack|headPts\.\d+\.[01]|neckW|hingeGap|armScrew|armScrewX)$/.test(path) && postsOffArm(d)) toast('The body mounts where the arm lies moved out to the sides (Features › Body mounts).');
  // A holder you have: slots for its screws, whose places are seldom known to the tenth. And round holes again without it.
  if (path === `f.${find(d.pod, 'base')?.id}.own`) find(d.chassis, 'podMounts')!.params.slotL = find(d.pod, 'base')!.params.own ? 2 : 0;
  if (path.endsWith('.guide')) { const f = find(d.chassis, 'guide')!; f.params.hole = guideOf(d, f.params.guide)?.hole ?? f.params.hole; }
  // A guide plate picked: a body mount on the centre line where the plate lies moves out to both sides of it.
  const gf = find(d.chassis, 'guide')!;
  if (path === `f.${gf.id}.holds` && gf.params.holds === 'plate') {
    const gp = guidePlate(d), bm = find(d.chassis, 'bodyMounts');
    if (gp && on(bm)) {
      const moved = bm.params.posts.filter((q) => Math.abs(q.side - gp.y) < gp.p.plateW / 2 + bm.params.padD / 2 && q.along > gp.front - gp.forward - bm.params.padD / 2 && q.along < gp.rear + gp.back + bm.params.padD / 2);
      for (const q of moved) q.side = round(Math.abs(gp.y) + gp.p.plateW / 2 + bm.params.padD / 2 + 1, 1);
      if (moved.length) toast(`The body mount${moved.length > 1 ? 's' : ''} where the plate lies moved out to the sides (Features › Body mounts).`);
    }
  }
  // The front starts as a copy of the rear, unless it already has a design of its own (it is not the fresh one).
  // A cup prints face down (face up, its face would be printed in the air over the skirt); a disc face up.
  // Wheel nuts going from round the middle to one centre nut, or back: a size that suits each.
  const nuts = /^inserts\.(rear|front)\.layers\.(\d+)\.count$/.exec(path);
  if (nuts) {
    const ins = d.inserts[nuts[1] as 'rear' | 'front'], L = ins.layers[+nuts[2]], was = JSON.parse(lastSnap).inserts[nuts[1]].layers[+nuts[2]];
    if (L?.type === 'nuts' && was && (L.count === 1) !== (was.count === 1)) {
      const R = ins.base.od / 2;
      if (L.count === 1) { L.d = round(Math.max(ins.base.hole + 1.4, R * 0.42), 2); L.studD = round(Math.max(0.3, ins.base.hole > 0 ? 0 : L.d * 0.35), 2); L.stud = ins.base.hole <= 0; }
      else { L.d = round(R * 0.13, 2); L.studD = round(L.d * 0.45, 2); L.stud = true; L.pcd = round(Math.max(L.pcd, ins.base.hole / 2 + 0.4 + L.d / 2), 2); }
    }
  }
  // A new diameter: the pattern grows or shrinks with it, so it keeps its look and stays inside the edge.
  const od = /^inserts\.(rear|front)\.base\.od$/.exec(path);
  if (od) { const was = JSON.parse(lastSnap).inserts[od[1]].base.od; scalePattern(d.inserts[od[1] as 'rear' | 'front'], d.inserts[od[1] as 'rear' | 'front'].base.od / was); }
  const form = /^inserts\.(rear|front)\.base\.form$/.exec(path);
  if (form) {
    const ins = d.inserts[form[1] as 'rear' | 'front'];
    // Ready-made: the first design (or the one chosen before), keeping the wheel, the size and the hole.
    if (ins.base.form === 'model') d.inserts[form[1] as 'rear' | 'front'] = { ...modelInsert(MODELS[ins.base.model] ? ins.base.model : MODEL_IDS[0], ins.base), mirror: ins.mirror !== false };
    else ins.faceDown = ins.base.form === 'cup';
  }
  if (path === 'wing.fix') d.wing.pins = d.wing.fix === 'glue' ? 0 : Math.max(1, d.wing.pins);
  if (path === 'wing.kind' && isTail(d.wing) && !['one', 'split'].includes(d.wing.printAs)) d.wing.printAs = 'one';
  if (path.startsWith('wing.')) d.wing = cleanWing(d.wing, d.scale); // kept in range, and the stations in order
  if (path === 'inserts.same' && !d.inserts.same && JSON.stringify(d.inserts.front) === JSON.stringify(newInserts(d.scale).front))
    d.inserts.front = cleanInsert(JSON.parse(JSON.stringify(d.inserts.rear)), d.scale);
  // A raid chassis: its gears suit the motor, and what stands at the back follows the rear axle.
  if (d.raid) { raidUI.changed(path); if (path === 'drivetrain.motor') raidGear(d); }
  // The rear of the car moves with the rear axle.
  if (path === 'car.wheelbase') moveRear(d, JSON.parse(lastSnap).car.wheelbase, d.car.wheelbase);
  // A one-piece chassis: the wheelbase in Car and in One piece are the same, and the gear well and the end of the plate follow it.
  if (d.onePiece && (path === 'car.wheelbase' || path === 'onePiece.rear.wheelbase')) {
    const was = JSON.parse(lastSnap).car.wheelbase, now = path === 'car.wheelbase' ? d.car.wheelbase : d.onePiece.rear.wheelbase;
    d.onePiece.rear.wheelbase = d.car.wheelbase = now;
    moveRearAxle(d.onePiece, now, was);
  }
  if (d.onePiece && path === 'drivetrain.motor') fitCradle(d.onePiece, motorOf(d));
  if (d.onePiece && path.startsWith('onePiece.')) applyLinks(d.onePiece);
}

// A field of the panels, the top bar or Home: its value, and the data- attributes it was written with.
type FieldEl = HTMLInputElement & { dataset: Record<string, string | undefined> };
function onChange(e: Event) {
  const el = e.target as FieldEl;
  if (el.dataset.act === 'anvilpick') return ACTIONS.anvilpick(el as unknown as Acted);
  if(el.dataset.arrange){const k=el.dataset.arrange,v=k==='name'?el.value:Number(el.value);if(k!=='name'&&(!Number.isFinite(v)||el.value.trim()===''))return renderPanel();(state.arrange as Record<string, string | number>)[k]=v;return;}
  if(el.dataset.editorCheck){const ids=new Set(state.editorSelection);el.checked?ids.add(el.dataset.editorCheck):ids.delete(el.dataset.editorCheck!);state.editorSelection=[...ids];renderPanel();return;}
  if(el.dataset.editorRef||el.dataset.editorOffset||el.dataset.editorName){
    const f=featuresOf(state.design).find(f=>f.id===(el.dataset.editorRef||el.dataset.editorOffset||el.dataset.editorName));if(!f)return;
    try{if(el.dataset.editorName){f.editor??={};f.editor.name=el.value.trim().slice(0,60);}else setReference(state.design,f,el.dataset.editorRef?el.value:f.editor!.anchor!.reference,el.dataset.editorOffset?(el.value.trim()===''?NaN:(rearZero()?-1:1)*Number(el.value)):undefined);commit();}catch(e){toast((e as Error).message,true);renderPanel();}return;
  }
  if(el.dataset.inspect){
    const k=el.dataset.inspect;let v=el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.value;
    if(typeof v==='number'&&(!Number.isFinite(v)||el.value.trim()===''||(k==='range'&&(v<=0||v>100))))return renderPanel();
    (state.inspection as Record<string, unknown>)[k]=v;if(k==='pair'||k==='range'){state.inspection.result=null;state.inspection.error=null;state.inspection.busy=false;state.inspection.reset++;}
    syncEditorViewport();renderPanel();return;
  }
  if (el.dataset.exp) return expUI.field(el, false);
  if (el.dataset.raid) { raidUI.input(el); return renderPanel(); }
  if (el.dataset.raidpick) return raidUI.pick(el as unknown as HTMLSelectElement);
  if (el.dataset.ride) {
    if (el.dataset.ride === 'follow') { state.ride.follow = el.checked; if (el.checked) rideTo(state.ride.way === 'stay' ? state.design.car.clearance : state.design.car.rear.tyreD, false); else renderPanel(); return; }
    return rideTo(parseFloat(el.value.replace(',', '.')) * (inches() && el.type !== 'range' ? 25.4 : 1), false);
  }
  if (el.dataset.guide) return guideField(el);
  if (el.id === 'name') { state.design.name = el.value.trim() || 'New chassis'; return commit(); }
  if (el.id === 'file') return openFile(el);
  if (el.dataset.olr || el.dataset.olm || el.dataset.olmargin) return outlineField(el);
  if (areasUI.field(el as unknown as HTMLInputElement)) return;
  const path = el.dataset.path;
  if (!path) return;
  if (el.type === 'checkbox') setPath(path, el.checked);
  else if (el.tagName === 'SELECT') setPath(path, el.value);
  else {
    let v = parseFloat(el.value.replace(',', '.'));
    if (!Number.isFinite(v)) return renderPanel();
    if (el.dataset.in) v = round(v * 25.4, 3); // typed in inches, kept in millimetres
    if (el.dataset.int) v = Math.round(v);
    if (el.dataset.neg) v = -v;
    if (el.dataset.ax !== undefined) v = round(+el.dataset.ax - v, 3); // typed from the rear axle, kept from the front axle
    if (el.dataset.dbl) v = round(v / 2, 3); // a full width typed, half of it kept (one side of the outline)
    if (el.dataset.min !== undefined) v = Math.max(+el.dataset.min, v);
    if (el.dataset.max !== undefined) v = Math.min(+el.dataset.max, v);
    if (el.dataset.one) v -= 1;
    setPath(path, v);
  }
  if (path.startsWith('ui.insZone.')) {
    const ins = insCur(), z = patternZone(ins);
    if (z) rezone(ins, path.endsWith('centre') ? state.ui.insZone!.centre / 2 : z.c, path.endsWith('ring') ? z.R - state.ui.insZone!.ring : z.o);
    return commit();
  }
  if (path.startsWith('ui.')) return renderPanel(); // not a change to the design
  try{afterChange(path);}catch(e){state.design=JSON.parse(lastSnap);render();toast((e as Error).message,true);return;}
  commit();
}

// Outline › Draw: a corner's radius, what a point moves with, and the margin for Wrap the parts.
function outlineField(el: FieldEl) {
  const pts = find(state.design.chassis, 'outline')!.params.points, q = pts[Math.min(state.selPoint, pts.length - 1)];
  if (el.dataset.olm) { setMoves(q, +el.value); return commit(); }
  let v = parseFloat(el.value.replace(',', '.'));
  if (!Number.isFinite(v)) return renderPanel();
  if (el.dataset.in) v = round(v * 25.4, 3);
  if (el.dataset.olmargin) { if (state.olStart) state.olStart.margin = Math.min(10, Math.max(0, v)); return renderPanel(); }
  setCorner(q, v >= 0.05 ? 'round' : 'corner', Math.min(50, v));
  commit();
}

// A size typed in a guide step (Width and length, Wheel arches).
function guideField(el: FieldEl) {
  let v = parseFloat(el.value.replace(',', '.'));
  if (!Number.isFinite(v)) return renderPanel();
  if (el.dataset.in) v = round(v * 25.4, 3);
  v = Math.max(+(el.dataset.min ?? 0), v);
  const k = el.dataset.guide!, d = state.design;
  try {
    if (k.startsWith('arch.')) {
      const [, w, which] = k.split('.') as [string, 'front' | 'rear', 'len' | 'inY'], a = archAt(d, w);
      if (!a) return renderPanel();
      cutArch(d, w, which === 'len' ? v : a.len, which === 'inY' ? v : a.inY);
    } else setPlateSize(d, { [k]: v });
  } catch (e) { state.design = JSON.parse(lastSnap); toast((e as Error).message, true); return render(); }
  state.selPoint = 0;
  commit();
}

// A chassis file from Anvil: what it would change, shown before anything changes.
async function takeAnvilFile(file: File) {
  try {
    const read = readAnvilChassis(await file.text());
    if (read.from?.scale && read.from.scale !== state.design.scale) throw Error(`This file is from a ${read.from.scale} chassis, and the open design is ${state.design.scale}. Open the design it came from first.`);
    const changes = anvilChanges(state.design, read);
    if (!changes.length) return toast(`Nothing to bring in: ${file.name} has the same posts, guide and wheelbase as this design.`);
    if (state.home) showHome(false);
    state.anvilIn = { fileName: file.name, file: read, changes, picked: new Set(changes.map((c) => c.key)) };
    drawAnvilIn();
  } catch (e) {
    toast(`That file could not be used: ${(e as Error).message}`, true);
  }
}
function drawAnvilIn() {
  let host = document.getElementById('anvilin');
  if (!host) { host = Object.assign(document.createElement('div'), { id: 'anvilin' }); host.style.display = 'contents'; $('#app').append(host); }
  const a = state.anvilIn;
  if (!a) { host.innerHTML = ''; return; }
  const other = a.file.from && a.file.from.name && a.file.from.name !== state.design.name;
  host.innerHTML = `<div class="scrim"><div class="win anvilin" role="dialog" aria-label="Changes from Anvil">
    <header><div><span class="eyebrow">From SlotForge Anvil · ${esc(a.fileName)}</span><h2 class="sf-title">Bring in Anvil's changes</h2></div><span style="margin-left:auto"></span><button class="btn icon" data-act="anvilclose" title="Close">${ico('x')}</button></header>
    <div class="ainbody">
      ${other ? `<div class="note warn">This file was made from <b>${esc(a.file.from!.name)}</b>, and the open design is <b>${esc(state.design.name)}</b>. Bring it in only if it is the same chassis.</div>` : ''}
      <p class="hint">Only what you moved in Anvil comes in. Everything else in this design stays as it is.</p>
      <div class="ainrows">${a.changes.map((c) => `<label class="ainrow"><input type="checkbox" data-act="anvilpick" data-k="${c.key}" ${a.picked.has(c.key) ? 'checked' : ''}><b>${esc(c.title)}</b><span class="was">${esc(c.was)}</span><span class="arr">→</span><span class="now">${esc(c.now)}</span></label>`).join('')}</div>
      ${a.changes.some((c) => c.key === 'wheelbase') ? '<div class="note">A new wheelbase moves the rear of the chassis with the rear axle, as it does when you set it here.</div>' : ''}
    </div>
    <footer><span class="sp2"></span><button class="btn ghost" data-act="anvilclose">Cancel</button><button class="btn primary" data-act="anvilapply" ${a.picked.size ? '' : 'disabled'}>Bring in</button></footer>
  </div></div>`;
}
async function openFile(input: HTMLInputElement) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (/\.anvilchassis$/i.test(file.name)) return takeAnvilFile(file);
  return openProjectFile(file);
}
async function openProjectFile(file: File) {
  if (!(await letGo('Open another design? Changes that are not saved to a file will be lost.'))) return;
  try {
    const { design, lost } = await readProject(await file.text());
    replaceDesign(design, { saved: true, everSaved: true });
    if (state.home) showHome(false);
    toast(lost.length ? `Opened ${file.name}, but the imported ${lost.join(' and ')} had no usable model and was left out.` : `Opened ${file.name}.`, lost.length > 0);
  } catch (e) {
    toast((e as Error).message, true);
  }
}

// The first shape in an SVG file, as points: its path is sampled by the browser, curves and all.
function svgOutline(text: string) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const el = doc.querySelector('path, polygon, polyline, rect, circle, ellipse');
  if (!el) throw Error('This SVG has no shape the app can use. Draw one closed path.');
  const ns = 'http://www.w3.org/2000/svg', host = document.createElementNS(ns, 'svg');
  host.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
  const shape = document.importNode(el, true) as SVGGeometryElement;
  shape.removeAttribute('transform');
  host.append(shape);
  document.body.append(host);
  try {
    const total = shape.getTotalLength();
    if (!(total > 0)) throw Error('The shape in this SVG has no length.');
    const n = Math.min(120, Math.max(12, Math.round(total / 2))), pts: number[][] = [];
    for (let i = 0; i < n; i++) { const p = shape.getPointAtLength((i / n) * total); pts.push([p.x, p.y]); }
    return pts;
  } finally {
    host.remove();
  }
}

// Outline › Draw: the place on the outline's edge under the pointer, where a press adds a point.
function outlineEdgeAt(e: PointerEvent) {
  if (state.tool !== 'outline' || state.view !== 'top' || olDragging || state.measure.on || partMode() || state.design.chassis.imported || state.design.onePiece || state.design.raid) return null;
  const svg = $<SVGSVGElement>('#topview');
  if (!(e.target as Element).closest?.('#topview')) return null;
  if (!svg.getScreenCTM()) return null;
  const p = carAt(e);
  return edgeAt(find(state.design.chassis, 'outline')!.params.points, p.x, p.y, 7 * unitsPerPx());
}
// Outline › Draw from the keyboard: Delete removes the chosen point, R rounds it or makes it a corner again, the
// arrows move it (along the car, or wider and narrower; Shift: by 1 mm).
function outlineKey(e: KeyboardEvent) {
  if (state.tool !== 'outline' || state.home || (e.target as FieldEl).matches?.('input, select, textarea, button') || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return false;
  const pts = find(state.design.chassis, 'outline')!.params.points, i = Math.min(state.selPoint, pts.length - 1), q = pts[i], step = e.shiftKey ? 1 : 0.1;
  if (!q || state.design.chassis.imported) return false;
  if (e.key === 'Delete' || e.key === 'Backspace') { if (canRemove(pts, i)) ACTIONS.delpoint({ dataset: { i: String(i) } } as unknown as Acted); }
  else if (e.key.toLowerCase() === 'r') { setCorner(q, cornerKind(q) === 'corner' ? 'round' : 'corner', 3); commit(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { q[0] = round(q[0] + (e.key === 'ArrowRight' ? step : -step), 2); commit(); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { q[1] = Math.max(0, round(q[1] + (e.key === 'ArrowUp' ? step : -step) / 2, 2)); commit(); }
  else return false;
  e.preventDefault();
  return true;
}

// Dragging handles in the top view.
let olDragging = false;
function startDrag(e: PointerEvent, el: Acted) {
  const svg = $<SVGSVGElement>('#topview'), d = state.design, kind = el.dataset.drag, i = +el.dataset.i;
  const at = (ev: PointerEvent) => {
    const p = carAt(ev);
    return [round(p.x, 1), round(p.y, 1)];
  };
  if (kind === 'point') { state.selPoint = i; renderPanel(); }
  if (kind === 'ipt') { state.insPt = i; renderPanel(); }
  if (kind === 'wpt') { state.wingPt = i; renderPanel(); }
  let moved = false;
  // In Wings: the drawing's own millimetres, as they were when the drag began.
  const sheet = kind === 'wh' || kind === 'wpt' ? (el as unknown as Element).closest<SVGGElement>('g[id]')! : null, inv = sheet?.getScreenCTM()!.inverse(), wasWing = sheet ? structuredClone(d.wing) : null;
  const inSheet = (ev: PointerEvent): XZ => { const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(inv); return [p.x, sheet!.id === 'wgtop' ? p.y : -p.y]; };
  const from = sheet ? inSheet(e) : null;
  if (sheet) wingHold = { layout: wingSVG(), handle: el.dataset.h ?? '' };
  const move = (ev: PointerEvent) => {
    const [x, y] = at(ev);
    moved = true;
    if (kind === 'wh') dragWing(d.wing, el.dataset.h, i, inSheet(ev), wasWing!, from!, ev.altKey, wingSeat());
    else if (kind === 'wpt') {
      const p = inSheet(ev), w = d.wing, b = wingSide(w).box;
      if (w.plateOwn) w.plateOwn[i] = [round((p[0] - b.x0) / (b.x1 - b.x0), 4), round((p[1] - b.z0) / (b.z1 - b.z0), 4)];
    } else if (kind === 'ipt') {
      const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
      const L = insCur().layers[state.insSel];
      if (L?.type === 'draw') L.points[i] = [round(p.x, 2), round(p.y, 2)];
    } else if (kind === 'point') {
      // Either side; the point snaps to the car round it (Alt: freely, to a tenth of a millimetre).
      const p = carAt(ev);
      const pts = find(d.chassis, 'outline')!.params.points, sn = snapPoint(d, i, p.x, Math.abs(p.y), ev.altKey ? 0 : 7 * unitsPerPx(), state.built?.top?.pod);
      pts[i][0] = sn.x; pts[i][1] = sn.y;
      state.olSnap = sn.to.x || sn.to.w ? sn.to : null;
    } else if (kind === 'olround') {
      const p = carAt(ev), q = find(d.chassis, 'outline')!.params.points[i];
      const r = Math.round(Math.hypot(p.x - q[0], Math.abs(p.y) - q[1]) * 2) / 2;
      setCorner(q, r >= 0.5 ? 'round' : 'corner', r);
    } else if (kind === 'head') { const p = find(d.chassis, 'guide')!.params; if (p.headPts[i]) p.headPts[i] = [round(Math.min(p.hingeL - 6, Math.max(-60, x - p.along)), 1), round(Math.min(60, Math.abs(y - p.side)), 1)];
    } else if (kind === 'hinge') { const p = find(d.chassis, 'guide')!.params; p.hingeL = round(Math.min(120, Math.max(10, x - p.along)), 1); } else if (kind === 'guide') Object.assign(find(d.chassis, 'guide')!.params, { along: x, side: Math.abs(y) < 0.6 ? 0 : y });
    else if (kind === 'post') Object.assign(find(d.chassis, 'bodyMounts')!.params.posts[i], { along: x, side: Math.abs(y) < 0.6 ? 0 : Math.abs(y) });
    else if (kind === 'cross') find(d.chassis, 'fill')!.params.cross[i] = x;
    else if (kind === 'line') (find(d.chassis, el.dataset.type as FeatureType)!.params as Bag)[el.dataset.type === 'split' || el.dataset.type === 'frontEnd' ? 'along' : 'fold'] = x;
    else if (kind === 'shape') {
      const p = d.chassis.features.find((f) => f.id === el.dataset.f)?.params as Bag | undefined, k = el.dataset.k;
      if (!p) return;
      if (k === 'pt') p.points[i] = [x, y];
      else if (k === 'x0' || k === 'x1') { p[k] = x; p.side = Math.abs(y) < 0.6 ? 0 : Math.abs(y); }
      else if (k === 'along') p.along = x;
      else if (k === 'c0') { p.x0 = x; p.y0 = y; }
      else if (k === 'c1') { p.x1 = x; p.y1 = y; }
    }
    topSVG();
  };
  const up = () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    olDragging = false;
    state.olSnap = null;
    wingHold = null;
    if (sheet && moved) afterChange('wing.drag');
    if (moved && (kind === 'head' || kind === 'hinge') && postsOffArm(d)) toast('The body mounts where the arm lies moved out to the sides (Features › Body mounts).');
    if (moved || el.dataset.added) commit();
    else topSVG();
  };
  if (kind === 'point' || kind === 'olround') olDragging = true;
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  e.preventDefault();
}

function wire() {
  const app = $('#app');
  app.addEventListener('click', (e) => {
    // Measuring: a click in the top view sets a place, and does nothing else.
    if (state.measure.on && !partMode() && (e.target as FieldEl).closest('#topview')) {
      const p = carAt(e), at = [round(p.x, 1), round(p.y, 1)];
      if (!state.measure.a || state.measure.b) Object.assign(state.measure, { a: at, b: null });
      else state.measure.b = at;
      return renderView();
    }
    const el = (e.target as Element).closest<Acted>('[data-act]');
    if (!el) {
      // The press already chose or drew something in the plate's areas.
      if ((e.target as Element).closest('#topview') && areasUI.eaten()) { if (state.pop) closePop(); return; }
      const pick = (e.target as Element).closest<Acted>('[data-pick]');
      if (pick) { if (pick.dataset.id) state.sel[pick.dataset.pick] = pick.dataset.id; setTool(pick.dataset.pick); render(); }
      if (state.pop) closePop();
      return;
    }
    if (el.matches('input[type=checkbox]')) return; // handled on change
    // A choice in a menu closes it (the view's Show menu stays open, to switch several things).
    if (el.dataset.act !== 'pop' && state.pop && (!el.closest('.popmenu') || !el.closest('.showmenu'))) closePop();
    (ACTIONS as Record<string, (el: Acted) => unknown>)[el.dataset.act]?.(el);
  });
  // Home: finding, ordering and renaming designs.
  app.addEventListener('input', (e) => {
    if ((e.target as FieldEl).id === 'homeq') { state.homeFilter.query = (e.target as FieldEl).value; renderHomePage(); }
    if ((e.target as FieldEl).dataset.exp && (e.target as FieldEl).type === 'range') expUI.field(e.target as HTMLInputElement, true);
    if ((e.target as FieldEl).dataset.raid) raidUI.input(e.target as HTMLInputElement);
    if ((e.target as FieldEl).dataset.ride && (e.target as FieldEl).type === 'range') rideTo(+(e.target as FieldEl).value, true);
  });
  app.addEventListener('keydown', (e) => {
    if ((e.target as FieldEl).id !== 'homename') return;
    if (e.key === 'Enter') (e.target as FieldEl).blur();
    if (e.key === 'Escape') { state.homeRename = null; renderHomePage(); }
  });
  app.addEventListener('focusout', (e) => {
    if ((e.target as FieldEl).id === 'homename' && state.homeRename) void renameKept((e.target as FieldEl).dataset.id!, (e.target as FieldEl).value);
  });
  app.addEventListener('change', (e) => {
    if ((e.target as FieldEl).id === 'homesort') { state.homeFilter.sort = (e.target as FieldEl).value; return renderHomePage(); }
    if ((e.target as FieldEl).id === 'homename') { if (state.homeRename) void renameKept((e.target as FieldEl).dataset.id!, (e.target as FieldEl).value); return; }
    if ((e.target as FieldEl).id === 'homeq') return;
    if ((e.target as FieldEl).matches('input[type=checkbox][data-act=toggle]')) return ACTIONS.toggle(e.target as Acted);
    onChange(e);
  });
  app.addEventListener('focusin', (e) => {
    if ((e.target as FieldEl).dataset?.point !== undefined && state.selPoint !== +(e.target as FieldEl).dataset.point!) {
      state.selPoint = +(e.target as FieldEl).dataset.point!;
      if (state.view === 'top') topSVG();
    }
  });
  app.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.target as FieldEl).matches('input:not([type=checkbox])')) (e.target as FieldEl).blur();
    // Tab out of a changed field re-draws the panel; remember which field comes next.
    if (e.key === 'Tab' && (e.target as FieldEl).closest('#panel')) {
      const fields = [...document.querySelectorAll<HTMLElement>('#panel [data-path]')], i = fields.indexOf(e.target as HTMLElement);
      state.focusNext = fields[i + (e.shiftKey ? -1 : 1)]?.dataset.path ?? null;
    }
  });
  addEventListener('pointerdown', () => { pointerDown = true; }, true);
  addEventListener('pointerup', () => {
    pointerDown = false;
    setTimeout(() => {
      if (!renderDue) return;
      renderDue = false;
      render();
    }, 0);
  }, true);
  $('#file').addEventListener('change', onChange);
  const bodyFile = Object.assign(document.createElement('input'), { type: 'file', id: 'bodyfile', accept: '.stl', hidden: true });
  document.body.append(bodyFile);
  bodyFile.addEventListener('cancel', () => { bodyForNew = false; });
  bodyFile.addEventListener('change', async () => {
    const file = bodyFile.files?.[0], fresh = bodyForNew;
    bodyFile.value = '';
    bodyForNew = false;
    if (!file) return;
    try {
      const mesh = readSTL(new Uint8Array(await file.arrayBuffer()));
      // Home › From a body: a new 1/32 design, with the body on it and the From body tool open.
      if (fresh) {
        if (!(await startNew(() => startDesign(fresh)))) return;
        showHome(false);
        setTool('trace');
      }
      const key = 'b' + Date.now().toString(36);
      state.meshes[key] = mesh;
      state.design.body = { mesh: key, name: file.name.replace(/\.stl$/i, '').slice(0, 80), shift: 0, lift: rideClearance(state.design), ...bodyGuess(mesh) } as BodyGhost;
      state.show.body = true;
      commit();
      toast('Body loaded. If it lies wrong, set "Up in the file" or turn it.');
    } catch (e) {
      toast(`That body could not be read: ${(e as Error).message}`, true);
    }
  });
  // Changes from Anvil: a chassis file shared from Anvil, checked before anything changes.
  const anvilFile = Object.assign(document.createElement('input'), { type: 'file', id: 'anvilfile', accept: '.anvilchassis,.json', hidden: true });
  document.body.append(anvilFile);
  anvilFile.addEventListener('change', () => {
    const file = anvilFile.files?.[0];
    anvilFile.value = '';
    if (file) void takeAnvilFile(file);
  });
  // Files dropped on the window: a chassis file from Anvil, or a Frame project.
  window.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    e.preventDefault();
    if (/\.anvilchassis$/i.test(file.name)) void takeAnvilFile(file);
    else if (/\.(frame|json)$/i.test(file.name)) void openProjectFile(file);
    else toast('Drop a Frame project (.frame) or a chassis file from Anvil (.anvilchassis) here. STL files go through Import.', true);
  });
  app.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return; // the other buttons move the view
    const lift = (e.target as Element).closest?.('[data-ridedrag]');
    if (lift && state.ride.way === 'stay') {
      const scale = lift.closest('svg')!.getScreenCTM()!.a, y0 = e.clientY, from = state.design.car.clearance;
      let moved = false;
      const move = (v: PointerEvent) => { moved = true; rideTo(round(from + (y0 - v.clientY) / scale, 1), true); };
      const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); if (moved) commit(); };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      return e.preventDefault();
    }
    if (state.view === 'top' && !state.measure.on && !partMode() && areasUI.down(e)) return;
    const el = (e.target as FieldEl).closest?.('[data-drag]');
    if (el && (!state.measure.on || partMode())) return startDrag(e, el as Acted);
    // Outline › Draw: a press on the outline's edge adds a point right there, and goes on to drag it.
    const at = outlineEdgeAt(e);
    if (at) {
      const pts = find(state.design.chassis, 'outline')!.params.points, i = addPoint(pts, at.at, at.x, at.y);
      shiftWalls(i - 1, 1);
      state.selPoint = i;
      startDrag(e, { dataset: { drag: 'point', i: String(i), added: '1' } } as unknown as Acted);
      topSVG();
      renderPanel();
    }
  });
  // The top view: the wheel zooms about the pointer; dragging with the wheel pressed, or the right button, moves it.
  const top = $<SVGSVGElement>('#topview');
  const at = (e: { clientX: number; clientY: number }) => new DOMPoint(e.clientX, e.clientY).matrixTransform(top.getScreenCTM()!.inverse());
  // Outline › Draw: over the edge, a ghost point shows where a press adds one.
  top.addEventListener('pointermove', (e) => {
    const ghost = document.getElementById('olghost');
    if (!ghost) return;
    const at = (e.target as Element).closest?.('[data-drag]') ? null : outlineEdgeAt(e), u = unitsPerPx(), h = 5 * u;
    ghost.innerHTML = at ? `<circle class="olghost" cx="${at.x}" cy="${at.y}" r="${h}"/><path class="olghostp" d="M${at.x - h * 0.55} ${at.y}H${at.x + h * 0.55}M${at.x} ${at.y - h * 0.55}V${at.y + h * 0.55}"/>` : '';
    top.classList.toggle('oladd', !!at);
  });
  top.addEventListener('pointermove', (e) => { if (!state.measure.on && !partMode()) areasUI.hover(e); });
  top.addEventListener('pointerleave', () => { areasUI.leave(); const g = document.getElementById('olghost'); if (g) g.innerHTML = ''; top.classList.remove('oladd'); });
  top.addEventListener('wheel', (e) => {
    e.preventDefault();
    const before = at(e);
    topCam.k = Math.min(40, Math.max(0.5, topCam.k * Math.exp(-e.deltaY * 0.0015)));
    applyCam(top);
    // The place under the pointer stays under it.
    const after = at(e);
    topCam.dx += before.x - after.x;
    topCam.dy += before.y - after.y;
    applyCam(top);
    // The outline's handles keep their size on screen.
    if (state.tool === 'outline' || AREA_TOOLS.includes(state.tool)) topSVG();
  }, { passive: false });
  let pan: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
  top.addEventListener('pointerdown', (e) => {
    if (e.button !== 1 && e.button !== 2) return;
    e.preventDefault();
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: topCam.dx, dy: topCam.dy };
    top.setPointerCapture(e.pointerId);
  });
  top.addEventListener('pointermove', (e) => {
    if (!pan || e.pointerId !== pan.id) return;
    const s = top.getScreenCTM()!.a; // screen pixels to a millimetre
    topCam.dx = pan.dx - (e.clientX - pan.x) / s;
    topCam.dy = pan.dy - (e.clientY - pan.y) / s;
    applyCam(top);
  });
  const endPan = (e: PointerEvent) => {
    if (!pan || e.pointerId !== pan.id) return;
    pan = null;
    if (top.hasPointerCapture(e.pointerId)) top.releasePointerCapture(e.pointerId);
  };
  top.addEventListener('pointerup', endPan);
  top.addEventListener('pointercancel', endPan);
  // The wheel pressed would start the browser's scrolling, and the right button its menu.
  top.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
  top.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    // F1: the Help drawer for the tool in use, or closes it again. Esc closes it.
    if (e.key === 'F1') { e.preventDefault(); if (!help.windowOpen) help.toggleDrawer(helpHere()); return; }
    if (e.key === 'Escape' && help.drawerOpen && !document.querySelector('dialog[open]')) return help.closeDrawer();
    if (outlineKey(e)) return;
    if (state.view === 'top' && !state.home && !partMode() && areasUI.key(e)) return;
    if (!(e.ctrlKey || e.metaKey) || (e.target as FieldEl).matches('input, select, textarea')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); ACTIONS.undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); ACTIONS.redo(); }
    else if (k === 's') { e.preventDefault(); ACTIONS.save(); }
    else if (k === 'o') { e.preventDefault(); ACTIONS.open(); }
  });
}

applyThemeState(state.theme);
// The tab's icon, from the picture built into the page (a link in index.html would leave a loose file).
document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', href: iconUrl }));
skeleton();
dialogs = createDialogs({ state, call, commit, toast, download, useMesh, insertKey: insKey, wingKey, newOnePieceDesign });
globalThis.UpdateUI?.start({ settings: updatesHolder, say: (message, bad) => toast(message, !!bad), appName: 'Frame', keeps: 'your designs, library and settings stay where they are' });
wire();
render();
// Pick up where the last session stopped.
(async () => {
  try {
    const text = localStorage.getItem(AUTOSAVE);
    if (text) {
      const { design } = await readProject(text);
      state.design = design;
      lastSnap = JSON.stringify(design);
      // Its place in Your designs. A design kept by an older Frame, without one, joins the list now.
      const id = localStorage.getItem(CURRENT_ID), entry = id ? await designs.get(id).catch(() => null) : null;
      if (id) state.designId = id;
      state.touched = true;
      state.everSaved = !!entry?.info?.everSaved;
      if (entry) { state.saved = !!entry.info?.saved; state.changedAt = entry.updated; }
      render();
    }
  } catch { /* a damaged autosave is ignored; the default design stays */ }
  if (startOn() === 'home') showHome(true);
  rebuild(0);
})();
// For the desktop start-up test and for debugging.
window.slotforgeFrame = { state, wingKey, ready: () => engineReady, projectPoint: (p: Parameters<Viewport['projectPoint']>[0]) => viewport!.projectPoint(p) };
