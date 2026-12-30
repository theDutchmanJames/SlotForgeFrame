// The design: one chassis, one pod, and the numbers they share.
// Everything you see is rebuilt from this (src/geometry/engine.ts).
//
// Car frame, as in SlotForge Anvil: millimetres, Z up, track at Z = 0,
// centre line at Y = 0, X runs from the front to the back.
// X = 0 is the front axle ("along" is measured from it).

import { cleanGuide, fitArch, tyreRoom, plateSize, rectOutline, tyreInner, type GuideState } from './guide.ts';
import { cleanAreas, moveAreas, type PlateAreas } from './plate-areas.ts';
import { cleanEditor, captureAnchored, restoreAnchored } from './feature-tools.ts';
// f: untrusted, read from a file.
const editorFields=(f: any,type: FeatureType)=>{const editor=cleanEditor(f?.editor,type);return editor?{editor}:{};};

export const FORMAT = 'slotforge-frame-project';
export const VERSION = 1;
// Files whose chassis is built in areas: an older Frame would drop the areas without a word, so it is made to refuse them.
const AREAS_VERSION = 2;
// The same for the parts a Carrera 1:24 chassis is made of (carrera.ts): a loose axle bar, a hinged guide arm and the rest.
const PARTS_VERSION = 3;
// 4: a spacer under the guide.
const SPACER_VERSION = 4;
// 5: a moving centre, a sprung pod, shock absorbers, a loose body or steering.
const CENTRE_VERSION = 5;
// 6: the raid chassis (raid.ts).
const RAID_VERSION = 6;
// 7: a recess for the guide, or a fix of its own for some of the upright holes.
const RECESS_VERSION = 7;
export const hasRecess = (d: Design) => { const g = d.onePiece || d.raid ? null : find(d.chassis, 'guide'); return on(g) && !d.chassis.imported && g.params.recDeep > 0.05 && !(g.params.holds === 'arm' && g.params.hingeOwn); };
export const hasSpacer = (d: Design) => { const g = d.onePiece || d.raid ? null : find(d.chassis, 'guide'); return on(g) && !d.chassis.imported && g.params.spacerH > 0.05 && ['arm', 'boss', 'tongue'].includes(g.params.holds); };
export const fileVersion = (d: Design) => (hasRecess(d) || d.printer.fixes ? RECESS_VERSION : d.raid || (podSpringsOn(d) && (podPivot(d) || find(d.chassis, 'podSprings')!.params.spRear === 'shock')) ? RAID_VERSION : centreOn(d) || podSpringsOn(d) || shocksOn(d) || looseBody(d) || steerOn(d) ? CENTRE_VERSION : hasSpacer(d) ? SPACER_VERSION : carreraParts(d) ? PARTS_VERSION : find(d.chassis, 'fill')?.params.areas ? AREAS_VERSION : VERSION);

let counter = 0;
export const newId = (): string => `f${Date.now().toString(36)}${(counter++).toString(36)}`;

// ------------------------------------------------------------ reference data
// The tables of motors, gears, bearings, guides and materials live in components.ts.
import { MOTORS, GEARS, BEARINGS, GUIDES, MATERIALS, DESIGN_KINDS, COMPONENT_KINDS, cleanComponent } from './components.ts';
import { newInserts, cleanInserts, cleanInsert, insertOf } from './inserts.ts';
import { newWing, cleanWing } from './wings.ts';
import { cleanRaid, moveRaidRear, newRaidParts, raidLayout, raidParts, raidGear, RAIDS, type Raid, type RaidStart } from './raid.ts';
import { newOnePiece, cleanOnePiece, PETER, rideHeight, layout as onePieceLayout } from './onepiece.ts';
import { newShaft, newBelt, newFront4, cleanShaft, cleanBelt, cleanFront4, MXL, OLD_PITCH, pitchD, beltLength, overdrive, type DriveShaft, type DriveBelt, type DriveFront, type Driven, type MotorAt, type FourBy } from './drive.ts';
import { axleBar, carreraParts } from './carrera.ts';
import { guideChecks, spineChecks } from './rally.ts';
import { centreOn, centreChecks, type CentreParams } from './centre.ts';
import { looseBody, podPivot, podSpringsOn, shocksOn, springChecks, type PodSpringParams, type ShockParams } from './springs.ts';
import { steerChecks, steerOn, type SteerParams } from './steer.ts';
export { MOTORS, GEARS, BEARINGS, GUIDES, MATERIALS };

// ------------------------------------------------------------ the shapes of a design
// A point on the plate from above: [x, y], or for an outline [x, y, 1] when it is curved.
export type Point = number[];
// A post seen from above: how far along the car, how far to the side.
export interface Post { along: number; side: number; h?: number }

export type Scale = '1/32' | '1/24' | '1/43' | '1/64';
export type Layout = 'inline' | 'sidewinder' | 'anglewinder';
export type Reference = 'front' | 'rear' | 'centre';
export type FlangeAt = 'out' | 'in' | 'both';
export type SeatHolder = 'closed' | 'snap' | 'clamp';
export type SeatForm = 'straight' | 'sphere';
export type KickZone = 'full' | 'centre' | 'sides';

// A scale's starting point (PROFILES).
export interface Profile {
  axleD: number; bearing: string; guide: string; maxWidth: number; guideLeadMax: number; minClearance: number; plate: number;
  maxLength?: number; maxHeight?: number; maxMagnets?: number;
}

// The bought parts (components.ts).
export interface Motor {
  name: string; length: number; width: number; height: number; bossD: number; bossL: number; endD: number; endL: number;
  shaftD: number; shaftOut: number; pitch: number; screwTilt: number; confirmed?: boolean;
  // Filled in by motorOf, never stored: how far the pinion's middle sits from the can, along the shaft, and the
  // library's own shaft length (shaftOut is then the design's).
  pinionAt?: number; libShaft?: number;
  // The two solder tabs on the endbell, point-symmetric about the shaft: centre to centre (0: none), the line through
  // them in degrees from level (seen from behind the endbell, + rising to the right), their width, and how far they
  // stick out of the endbell.
  tabSpan: number; tabAngle: number; tabW: number; tabOut: number;
}
// A gear set; a design's own ones are kept without their id, which is their key.
export interface Gear {
  id: string; name: string; gearD: number; gearT: number; pinionD: number; pinionT: number; angle?: number; confirmed?: boolean;
  layout?: Layout; discT?: number; bossL?: number; bossD?: number; boss?: 'in' | 'out';
}
export interface Bearing { name: string; seat: number; width: number; flangeD: number; flangeT: number; flanges: number; ecc: number; confirmed?: boolean }
// depth: from the flange to the bottom of the blade; flange: its thickness; post: its length above the flange (0: not known).
export interface Guide { name: string; hole: number; bladeL: number; depth?: number; flange?: number; post?: number; confirmed?: boolean }
export interface Material { name: string; density: number }
// The kinds of component a design can carry its own of.
export interface CustomComponents {
  motor?: Record<string, Motor>;
  gear?: Record<string, Omit<Gear, 'id'>>;
  bearing?: Record<string, Bearing>;
  guide?: Record<string, Guide>;
}
export type DesignKind = keyof CustomComponents;

// What the editor keeps on a feature: a name, a group, a position reference.
export interface FeatureEditor {
  name?: string;
  group?: string;
  groupName?: string;
  anchor?: { reference: Reference; offset: number };
}

// The seat settings an axle's bearing holders share, at the rear (uprights) and in front (frontAxle).
export interface SeatParams {
  bearing: string; seat: number; holder: SeatHolder; wall: number; thick: number; brace: boolean; lube: boolean;
  // The cross brace under the axle: its top above the floor (0: worked out), its width along the car, and the room
  // it leaves round the gear and the gear's hub where they turn over it.
  braceH: number; braceW: number; braceRoom: number;
  form: SeatForm; ballD: number; ballW: number; opening: number; slits: number; slitW: number;
  tube: boolean; tubeLen: number; tubeD: number;
  flange: boolean; flangeD: number; flangeT: number; flangeAt: FlangeAt; flangeRecess: boolean;
  ecc: number; eccMark: boolean; shoulder: boolean; raise: number;
}
export interface OutlineParams { points: Point[]; thickness: number; round: number; bevelTop: number; bevelBottom: number }
export interface PodOpeningParams { gap: number }
export interface FillParams {
  style: 'closed' | 'frame' | 'lattice'; railWidth: number; outerRail: number; outerH: number; bulge: number; pad: number;
  cross: number[]; length: number[]; spine: boolean; axleRail: boolean; guideRail: boolean; tail: boolean;
  struts: 'none' | 'axle' | 'fan'; latticeCell: number;
  // The plate built in areas (plate-areas.ts); null: the plain fill above.
  areas: PlateAreas | null;
}
export interface GuideParams {
  guide: string; along: number; side: number; hole: number; bossD: number; bossH: number; padD: number;
  tongueL: number; tongueW: number; tongueT: number; tongueGap: number;
  holds: 'boss' | 'plate' | 'tongue' | 'arm'; plateL: number; plateW: number; plateT: number; plateSlot: number; plateSlotW: number;
  plateSlotEnd: number; plateScrew: number; plateHoles: number; platePitch: number; plateHoleFrom: number;
  // The raised braid feeder on the guide, just in front of its post, and the room it sweeps as the guide turns: kept
  // free of the plate ('window': an opening round it; 'nose': the chassis ends at a ring round the guide's post,
  // nothing ahead of it; 'none': nothing kept free). clipR: post to the feeder's near face; clipL: its depth along
  // the car; clipW: its width across, with the braid's ends; clipTurn: the guide turns that far each way.
  free: 'window' | 'nose' | 'none'; clipR: number; clipL: number; clipW: number; clipTurn: number;
  // A hinged arm of its own under the front axle, as in Carrera's 1:24 cars: the guide sits hingeL ahead of a steel pin
  // (hingeD). neckW wide at the hinge, headW round the guide, hingeT thick, hingeGap free all round. It drops hingeDrop
  // and rises hingeRise at the guide, pressed down by `press`. hingeOwn: the arm is Carrera's, not printed.
  hingeL: number; hingeD: number; neckW: number; headW: number; hingeT: number; hingeGap: number; hingeDrop: number; hingeRise: number;
  press: 'leaf' | 'coil' | 'cable' | 'none'; hingeOwn: boolean;
  // The head round the guide: its form, headFront ahead of the guide and headBack behind it (0: by its width); 'own' is
  // drawn: headPts from its nose to its back, [along from the guide, half the width there].
  headForm: 'angled' | 'round' | 'square' | 'own'; headFront: number; headBack: number; headPts: Point[];
  // Of a V: legT thick (0: as the head), legEndW wide at the hinge (0: as at the head), bowed out by legBow halfway, and
  // the crotch rounded by crotchR.
  legT: number; legEndW: number; legBow: number; crotchR: number;
  // armShape 'vee': two legs legW wide that run out to legS apart at the hinge, open between them.
  // hingeBy 'clips': hooks on the arm that snap onto bars (rodD) in the chassis, without a pin (clipPlay: how much wider the hooks are bored). armScrew (always with a
  // V): a bar on the chassis over the arm, armScrewX behind the guide, with a screw (armScrewD) down through it into
  // the arm: its head stops the arm's drop. armSpring: room under the bar for a coil spring round the screw.
  armShape: 'solid' | 'vee'; legW: number; legS: number; hingeBy: 'pin' | 'clips'; rodD: number; clipPlay: number; armScrew: boolean; armScrewD: number; armScrewX: number; armSpring: number;
  // A loose ring under what holds the guide, spacerH high (0: none), that brings it down to the track on a high car.
  spacerH: number; spacerD: number;
  // A recess in the underside the guide turns in, recDeep deep (0: none): recFront ahead of its post, recBack behind it
  // and recW wide, turned recTurn each way. recUp: that much added on top of it. recBraid: the braid under the flange.
  recDeep: number; recFront: number; recBack: number; recW: number; recTurn: number; recUp: number; recBraid: number;
}
export interface ShoesParams {
  along: number; side: number; shoeL: number; shoeW: number; shoeSink: number; shoePlay: number; hookL: number;
  springD: number; springAt: number; springDeep: number; wireD: number;
}
export interface FrontAxleParams extends SeatParams, ShockParams, SteerParams {
  along: number; spread: number; width: number; slot: boolean; grub: number; travel: number; grubTop: boolean; independent: boolean;
  mount: 'bracket' | 'bearing' | 'bar' | 'shock' | 'steer'; bThick: number; camber: number; stubLen: number;
  // 'bar': the bearings lie in open saddles under one loose bar, held by two screws capS apart, capAhead ahead of the
  // axle. capTravel: the axle can rise that far, against a spring in a pocket (capSpring across, 0: none) in the bar.
  capAhead: number; capS: number; capScrew: number; capTravel: number; capSpring: number;
}
// padH: how far the mounts stand above the plate, and mountAround how much wider than the pads that is. Rails between the
// mounts (along each side, across at the ends, or both) are mountRailW wide and mountRailH above the plate. The recess
// is for a screw head under the chassis.
export type MountRails = 'none' | 'sides' | 'ends' | 'all';
export interface PodMountsParams { hole: number; padD: number; recessD: number; recessDepth: number; padH: number; mountAround: number; mountRails: MountRails; mountRailW: number; mountRailH: number;
  // slotL: the screw holes are slots that much longer than round, along the car.
  slotL: number }
// loose: a sleeve through each post, clamped on the body's own post by the screw, floatBy longer than the post is thick.
export interface BodyMountsParams { posts: Post[]; padD: number; hole: number; recessD: number; recessDepth: number; height: number; loose: boolean; floatBy: number }
export interface KickParams { fold: number; angle: number; strakes: number; strakeT: number; fillFloor: boolean; zone: KickZone; zoneHalf: number }
export interface ProfileParams { points: Point[] }
export interface BodyPlateParams {
  along: number; length: number; width: number; thick: number; sideW: number; crossW: number; crossAt: number; round: number;
  mountX: number; mountY: number; mountD: number; mountH: number; mountHole: number; plateHole: number; screw: number;
  washers: boolean; washerOD: number; washerID: number; washerT: number; pocketL: number; pocketW: number; pocketDeep: number;
  posts: Post[]; postD: number; postH: number; postHole: number;
  mould: boolean; mouldWall: number; mouldPlay: number;
  bracket: boolean; bracketL: number; bracketH: number; bracketT: number; pinD: number; pinEnd: number; pinDown: number;
}
export interface SplitParams { along: number; tabs: number; spread: number; depth: number; neck: number; head: number; play: number }
export interface FrontEndParams {
  along: number; gap: number; armSide: number; armW: number; armT: number; armLen: number; armRoot: number;
  slotLen: number; slotW: number; slotEnd: number; screw: number; holes: number; pitch: number; holeFrom: number; channel: number; play: number;
}
export interface BaseParams { width: number; thickness: number; sideways: number; onTop: boolean; rest: number; drop: number; builtIn: boolean; onPlate: boolean;
  // own: the pod stands for a holder you have (Carrera's own): shown and checked, not exported.
  own: boolean }
export interface MotorSeatParams {
  wall: number; clear: number; strap: boolean; strapAt: number; strapW: number; strapT: number; strapClear: number;
  strapEar: number; strapHole: number; strapScrew: number;
  // The endbell end: a bulkhead with a slot for each solder tab, no bulkhead, or a closed one (as Frame built it before).
  endbell: 'slots' | 'open' | 'closed';
  // The solder tabs: the motor's own (tabOwn false), or set here: each one's place from the shaft (across, + to the
  // right seen from behind the endbell; up), its size, how far it sticks out, and the room round it.
  tabOwn: boolean; tabA1: number; tabU1: number; tabA2: number; tabU2: number; tabW: number; tabH: number; tabOut: number; tabPlay: number;
  // The motor's two screw holes: the motor's own (screwOwn false), or set here: centre to centre, the line through
  // them in degrees from level (looking at the motor's face, + rising to the right), the hole, and the pattern's
  // middle moved from the shaft (across, + to the right looking at the face; up).
  screwOwn: boolean; screwPitch: number; screwLine: number; screwHole: number; screwAcross: number; screwUp: number;
}
export interface UprightsParams extends SeatParams {
  spread: number; buttress: boolean;
  gearMove: 'none' | 'axle' | 'motor'; offsets: number[]; axleForm: 'holes' | 'slot'; spacerPlay: number;
  // bar: the two bearing holders on a loose bar behind the axle, screwed to the pod's tail with two screws barS apart,
  // barBack behind the axle, in slots barSlot longer than round: slide it to set the play between the gears.
  // tabNotch: room in the bearing holder for the motor's solder tab.
  bar: boolean; barS: number; barBack: number; barSlot: number; barScrew: number; barT: number; tabNotch: boolean;
}
// frontY: the front screws' own spacing across (0: as the rear ones, patternY).
export interface LugsParams { patternX: number; patternY: number; frontY: number; rearBehindAxle: number; lugD: number; lugT: number; hole: number; float: number }
// The shaping features (MULTI).
export interface RibParams { points: Point[]; width: number; h0: number; h1: number; side: 'top' | 'under'; root: number; mirror: boolean }
export interface WallParams { from: number; to: number; height: number; thick: number; lean: number; root: number; mirror: boolean }
export interface TunnelParams { x0: number; x1: number; side: number; width: number; height: number; wall: number; openFloor: boolean; mirror: boolean }
export interface PanelParams { along: number; width: number; height: number; thick: number; windows: number; bar: number; lean: number }
export interface LevelParams { x0: number; x1: number; y0: number; y1: number; offset: number; mirror: boolean }
export interface WindowParams { x0: number; x1: number; y0: number; y1: number; round: number; mirror: boolean }
export interface RailParams { points: Point[]; width: number; mirror: boolean }
export interface HolderParams {
  along: number; side: number; what: 'weight' | 'ceramic' | 'polymer' | 'neo'; shape: 'round' | 'bar'; d: number; length: number; width: number;
  deep: number; wall: number; floor: number; mass: number; mirror: boolean; mould: boolean; mouldWall: number; mouldPlay: number;
}
export interface WireParams { along: number; side: number; gap: number; height: number; length: number; wall: number; mirror: boolean }
export interface ChipParams {
  along: number; side: number; length: number; width: number; height: number; wall: number; clear: number;
  // onPosts: the board on two screw posts instead of in a tray: postX behind its front edge, postY apart, postH high.
  onPosts: boolean; postX: number; postY: number; postH: number; postD: number; postHole: number;
  // Windows in the plate for the light and the switch underneath: from the board's front edge and its middle.
  led: boolean; ledX: number; ledY: number; ledD: number; sw: boolean; swX: number; swY: number; swL: number; swW: number;
}
export interface TabParams { along: number; length: number; reach: number; rise: number; mirror: boolean }
export interface CutoutParams { points: Point[]; sink: number; round: number; mirror: boolean }

// Every feature type and its settings.
export interface FeatureParamsMap {
  outline: OutlineParams; podOpening: PodOpeningParams; fill: FillParams; guide: GuideParams; shoes: ShoesParams;
  frontAxle: FrontAxleParams; podMounts: PodMountsParams; bodyMounts: BodyMountsParams; kickup: KickParams;
  profile: ProfileParams; kickfront: KickParams; split: SplitParams; frontEnd: FrontEndParams; bodyPlate: BodyPlateParams; centre: CentreParams; podSprings: PodSpringParams;
  base: BaseParams; motorSeat: MotorSeatParams; uprights: UprightsParams; lugs: LugsParams;
  rib: RibParams; wall: WallParams; tunnel: TunnelParams; panel: PanelParams; level: LevelParams; window: WindowParams;
  rail: RailParams; holder: HolderParams; wire: WireParams; chip: ChipParams; tab: TabParams; cutout: CutoutParams;
}
export type FeatureType = keyof FeatureParamsMap;
export type ShapeType = 'rib' | 'wall' | 'tunnel' | 'panel' | 'level' | 'window' | 'rail' | 'holder' | 'wire' | 'chip' | 'tab' | 'cutout';
// One feature; Feature alone is any of them, told apart by `type`.
export type Feature<T extends FeatureType = FeatureType> = {
  [K in T]: { id: string; type: K; enabled: boolean; params: FeatureParamsMap[K]; editor?: FeatureEditor };
}[T];
// Any feature's settings, for code that reads them by name whatever the type.
export type AnyParams = FeatureParamsMap[FeatureType];

// An imported part (cleanImported).
export interface ImportedPod { mesh: string; name: string; mounts: number[][]; holeD: number; axleX: number; axleZ: number; box: number[] }
export interface ImportedChassis { mesh: string; name: string; frontX: number; size: number[] }
// The body from SlotForge Anvil (cleanBody).
export type BodyUp = '+z' | '-z' | '+y' | '-y' | '+x' | '-x';
export interface BodyGhost { mesh: string; name: string; shift: number; lift: number; onPlate: boolean; turn: number; up: BodyUp }

// A list of features: the chassis, or the pod.
export interface Part { features: Feature[] }
export interface Chassis extends Part { imported?: ImportedChassis }
export interface Pod extends Part { imported?: ImportedPod }

export interface Printer { name: string; material: string; nozzle: number; holeFix: number; boreFix: number; minWall: number; bridge: number; overhang: number; fixes?: HoleFixes }
// The upright holes in groups: a group named here has a fix of its own (0: none); the others follow the printer's.
export const HOLE_GROUPS = ['body', 'pod', 'axle', 'guide', 'other'] as const;
export type HoleGroup = (typeof HOLE_GROUPS)[number];
export type HoleFixes = Partial<Record<HoleGroup, number>>;
export const fixFor = (d: Design, g: HoleGroup): number => d.printer.fixes?.[g] ?? d.printer.holeFix;
// The screw that a hole this size is made for: what it bites in is at most nine tenths of the screw.
export const screwFor = (hole: number) => [1.2, 1.4, 1.6, 2, 2.5, 3, 4, 5].find((s) => hole <= 0.9 * s + 0.001) ?? 0;
export interface Rules { maxWidth: number; maxLength: number; maxHeight: number; maxMagnets: number; guideLeadMax: number; minClearance: number }
export interface Wheel { tyreD: number; wheelD: number; tyreW: number; inOut: number }
// openWheels: the wheels stand outside the body, as on an F1 or Indy car (left out of the file when not).
export interface Car { wheelbase: number; clearance: number; axleD: number; frontAxleD: number; drillUnder: number; front: Wheel; rear: Wheel; openWheels?: boolean }
// slot: how deep the slot is (0: not known).
export interface Track { rail: number; railH: number; slot: number }
export interface Drivetrain {
  layout: Layout; motor: string; gear: string; offset: number; faceGap: number; centre: number; shiftX: number; shiftY: number;
  reverse: boolean; drives: 'left' | 'right'; angle: number | null;
  // inline: the slot the crown gear runs in, where it dips through the plate. Its inner edge slotIn inside the
  // pinion's edge (towards the motor's shaft), slotW across, and slotRoom past the gear's rim, front and back.
  slotIn: number; slotW: number; slotRoom: number;
  // The motor's shaft as fitted: its length (null: the library's), measured from the can or from the back of the
  // motor seat's bulkhead; where the pinion's middle sits on it, from the can (null: 2.5 mm short of the
  // library length's end); and the room kept round the shaft past the pinion.
  shaftLen: number | null; shaftFrom: 'can' | 'back'; pinionOn: number | null; tipRoom: number;
  // A second shaft out of the endbell, as on a double-shaft motor (0: none), measured the same way.
  backLen: number;
  // Which wheels the motor drives (front: the pod turned round onto the front axle; both: four-wheel drive, by a
  // belt or by a second shaft), and where the motor sits: in the pod, or up front, driving the rear crown through
  // a long shaft (drive.ts).
  driven: Driven; motorAt: MotorAt; fourBy: FourBy;
  shaft: DriveShaft; belt: DriveBelt; front4: DriveFront;
}
export type Inserts = ReturnType<typeof newInserts>;
export type Wing = ReturnType<typeof newWing>;
export type OnePiece = ReturnType<typeof newOnePiece>;

// The whole design, as saved in a project file.
export interface Design {
  format: string;
  version: number;
  name: string;
  scale: Scale;
  units: 'mm' | 'in';
  zero: 'front' | 'rear';
  mirror: boolean;
  inserts: Inserts;
  wing: Wing;
  wings: { name: string; wing: Wing }[]; // kept wings: spares and others for this car
  printer: Printer;
  rules: Rules;
  car: Car;
  track: Track;
  drivetrain: Drivetrain;
  chassis: Chassis;
  pod: Pod;
  onePiece?: OnePiece;
  raid?: Raid;
  custom?: CustomComponents;
  body?: BodyGhost;
  // Where you are in the guided setup (guide.ts); none: the design is edited freely.
  guide?: GuideState;
}

// A built mesh, as the engine hands it over.
export interface BuiltMesh { positions: Float32Array; indices: Uint32Array; volume?: number }
export interface Built { chassis?: BuiltMesh | null; pod?: BuiltMesh | null }
// One line of the checks list.
// `fix`: what one click can set to put it right (a path in the design and its value).
export interface Check { ok: boolean; title: string; text: string; soft?: boolean; fix?: { label: string; path: string; value: number | string | boolean }; act?: { label: string; act: string }; tool?: string }
// Heights above the chassis underside (heights).
export interface Heights { axle: number; shaft: number; frontAxle: number; motorBottom?: number }
// Where a side gear runs (gearSide): y and w for the whole gear, yd and t for its disc, r its radius.
export interface GearSide { y: number; w: number; r: number; yd: number; t: number }
// Where the motor sits (motorPlace).
export interface MotorPlace { x: number; y: number; angle: number }
// The bought parts shown as a preview (partsLayout).
export interface PartsLayout {
  // turn: steered, in degrees, about an upright pin at tx, ty.
  wheels: { x: number; y: number; z: number; d: number; w: number; tilt?: number; py?: number; pz?: number; turn?: number; tx?: number; ty?: number }[];
  axles: { x: number; z: number; half: number; d: number; inner?: number | null; camber?: number; pivot?: number; lean?: number; py?: number }[];
  motor: { x: number; y: number; angle: number; z: number; length: number; width: number; height: number };
  shaft: { x0: number; y0: number; x1: number; y1: number; z: number; d: number };
  // The motor's second shaft, out of its endbell: from the endbell to its end.
  back?: { x0: number; y0: number; x1: number; y1: number; z: number; d: number };
  pinion: { x: number; y: number; z: number; angle: number; d: number; length: number };
  gear: { x: number; y: number; z: number; d: number; width: number } | null;
  guide: { x: number; y: number; length: number; up?: number; turn?: number } | null;
  shoes?: { x: number; y: number; length: number; width: number; z: number }[];
  bushes: { x: number; y: number; z: number; d: number; w: number; flange?: boolean; tilt?: number; py?: number; pz?: number }[];
  gearBoss: { x: number; y: number; z: number; d: number; width: number } | null;
  // The motor's solder tabs, as boxes turned as the motor is (see solderTabs).
  tabs: { x: number; y: number; z: number; length: number; width: number; height: number; angle: number }[];
  // Round parts along the car (drive shafts, couplers, front pinion, belt runs) and across it (pulleys, front crown).
  rods?: { x0: number; x1: number; y: number; z: number; d: number }[];
  discs?: { x: number; y: number; z: number; d: number; w: number; tilt?: number; py?: number; pz?: number }[];
}
// The pod's screw points and base (podLayout).
export interface PodLayout {
  points: number[][]; x0: number; x1: number; width: number; cy: number;
  off?: number; imported?: boolean; seatFoot?: number[][] | null; widest?: number;
}
// The design's main sizes (summary).
export interface Summary {
  wheelbase: number; guideLead: number | null; minX: number; maxX: number; length: number; plateWidth: number; width: number; clearance: number;
}
// A feature's settings read by name, whatever its type.
type LooseParams = { points?: Point[]; [key: string]: unknown };

// What a scale sets as a starting point. Every value stays editable.
export const PROFILES: Record<Scale, Profile> = {
  '1/32': { axleD: 2.38, bearing: 'ball', guide: 'slotit', maxWidth: 64, guideLeadMax: 105, minClearance: 0.75, plate: 1.5 },
  '1/24': { axleD: 3.0, bearing: 'ball3', guide: 'g24', maxWidth: 83, guideLeadMax: 130, minClearance: 1.0, plate: 2.0 },
  // 1/43: nobody's published rules; sized down from 1/32 (32/43) and to Peter's 1:43 chassis. Measure your own car.
  '1/43': { axleD: 2.0, bearing: 'ball', guide: 'slotit', maxWidth: 46, guideLeadMax: 75, minClearance: 0.5, plate: 1.2 },
  // 1/64 (HO): HOPRA's National Rules (2025): at most 1.3125" (33.3) wide and 3" (76.2) long. HO has no guide-lead
  // rule; 60 leaves room. A 1/16" (1.59) rear axle in a plain hole, a guide pin, pickup shoes on the rails.
  '1/64': { axleD: 1.59, bearing: 'ho116', guide: 'pin', maxWidth: 33.3, maxLength: 76.2, maxHeight: 19, maxMagnets: 2, guideLeadMax: 60, minClearance: 0.4, plate: 1.2 },
};
export const SCALES = Object.keys(PROFILES) as Scale[];

export const FEATURE_NAMES: Record<FeatureType, string> = {
  outline: 'Outline',
  podOpening: 'Pod opening',
  fill: 'Fill',
  guide: 'Guide holder',
  shoes: 'Pickup shoes',
  frontAxle: 'Front axle bracket',
  podMounts: 'Pod mounts',
  bodyMounts: 'Body mounts',
  kickup: 'Kick-up',
  profile: 'Side profile',
  kickfront: 'Front kick-up',
  split: 'Split part',
  frontEnd: 'Sliding front end',
  bodyPlate: 'Body plate',
  centre: 'Moving centre',
  podSprings: 'Sprung pod',
  base: 'Base plate',
  motorSeat: 'Motor seat',
  uprights: 'Axle uprights',
  lugs: 'Mount lugs',
  rib: 'Rib / strake',
  wall: 'Edge wall',
  tunnel: 'Tunnel',
  panel: 'Upright panel',
  level: 'Level / pocket',
  window: 'Window',
  rail: 'Rail',
  holder: 'Magnet / ballast holder',
  wire: 'Wire guide',
  chip: 'Chip mount',
  tab: 'Body support',
  cutout: 'Cut-out',
};

// Shaping features: a design can hold any number of each.
export const MULTI: FeatureType[] = ['rib', 'wall', 'tunnel', 'panel', 'level', 'window', 'rail', 'holder', 'wire', 'chip', 'tab', 'cutout'];

// A new shaping feature, placed where it is easy to see and move.
export function newShape<T extends ShapeType>(type: T, d: Design): Feature<T> {
  const wb = d.car.wheelbase, pts = find(d.chassis, 'outline')!.params.points;
  const end = Math.max(...pts.map((p) => p[0])), mid = round(wb / 2);
  const params = ({
    rib: { points: [[mid - 12, 22], [mid + 12, 22]], width: 1.2, h0: 3, h1: 3, side: 'top', root: 0, mirror: true },
    wall: { from: Math.max(0, pts.length - 3), to: pts.length - 2, height: 6, thick: 1.2, lean: 0, root: 0, mirror: true },
    tunnel: { x0: round(end - 14), x1: round(end), side: 12, width: 12, height: 7, wall: 1.0, openFloor: false, mirror: true },
    panel: { along: round(end - 1.5), width: 40, height: 9, thick: 1.2, windows: 4, bar: 1.4, lean: 0 },
    level: { x0: mid - 8, x1: mid + 8, y0: 18, y1: 26, offset: 1.5, mirror: true },
    window: { x0: mid - 8, x1: mid + 8, y0: 17, y1: 27, round: 1, mirror: true },
    rail: { points: [[mid - 14, 16], [mid + 14, 28]], width: 1.6, mirror: true },
    // A walled pocket for a magnet or a weight. deep: how tall the magnet is; floor: plate left under it (0 = open underneath); mass: what you put in, in grams.
    // mould: also a casting mould for the weight (mouldWall round it, mouldPlay smaller all round than the pocket).
    // what: a weight, or a traction magnet of ceramic, polymer or neodymium (rule sets limit how many, HOPRA their kind).
    holder: { along: mid, side: d.scale === '1/24' ? 31 : 23.5, what: 'weight', shape: 'round', d: 6.2, length: 12, width: 5, deep: 3, wall: 1.2, floor: 0.4, mass: 0, mirror: true, mould: false, mouldWall: 3, mouldPlay: 0.2 },
    // Two small posts that hold a lead wire between them.
    wire: { along: 8, side: 11, gap: 1.4, height: 3, length: 3, wall: 1, mirror: true },
    // A low tray that a digital chip lies in.
    chip: { along: 15, side: 0, length: 20, width: 13, height: 2.5, wall: 1, clear: 0.3,
      onPosts: false, postX: 3.7, postY: 37.8, postH: 6.5, postD: 4.4, postHole: 1.8, led: false, ledX: 14.5, ledY: -13, ledD: 5, sw: false, swX: 16.3, swY: 14, swL: 8, swW: 4.5 },
    // A tab that reaches out from the edge of the plate for the body to rest on; rise: a block on it, up to the body.
    tab: { along: mid, length: 10, reach: 3, rise: 0, mirror: true },
    // A free shape cut out of the plate, or sunk into it. sink: 0 cuts through.
    cutout: { points: [[mid + 9, 19], [mid + 23, 19], [mid + 21, 27], [mid + 11, 27]], sink: 0, round: 0.5, mirror: true },
  } satisfies Pick<FeatureParamsMap, ShapeType> as Pick<FeatureParamsMap, ShapeType>)[type];
  return { id: newId(), type, enabled: true, params } as Feature<T>;
}
export const shapesOf = <T extends FeatureType>(d: Design, type: T) => d.chassis.features.filter((f) => f.type === type) as Feature<T>[];

// ------------------------------------------------------------ a new design

// A 1/64 (HO) chassis starts as the printed HO chassis are made (HWP Slot Cars, Dannys3dHO): one part with the motor
// built in, a guide pin in the nose, pickup shoes on the rails and two traction magnets over them. Every value
// stays a setting.
// A drawn 1/43 chassis: one part, the motor mount built in (a separate pod leaves no room at this size), and its
// arches fitted to the 1/43 tyres. (Peter's one piece, newOnePieceDesign, is a design of its own.)
function defaults43(d: Design) {
  find(d.pod, 'base')!.params.builtIn = true;
  for (const w of ['front', 'rear'] as const) if (tyreRoom(d, w) < 1) fitArch(d, w);
}
function hoDefaults(d: Design) {
  const P = <T extends FeatureType>(part: 'chassis' | 'pod', type: T) => find(d[part], type)!.params, wb = d.car.wheelbase;
  // A 0.25 nozzle: at this size a 0.4 one leaves walls of two or three lines.
  Object.assign(d.printer, { name: 'PETG · 0.25 nozzle', material: 'petg', nozzle: 0.25, holeFix: 0.15, boreFix: 0.15, minWall: 0.5, bridge: 6, overhang: 50 });
  // A plain plate: at this size a frame of rails leaves little to hold the motor.
  Object.assign(P('chassis', 'fill'), { style: 'closed', railWidth: 1.2, outerRail: 1.6, pad: 1.2, latticeCell: 4 });
  // A flat tail: HO chassis have no kick-up.
  find(d.chassis, 'kickup')!.enabled = false;
  // The can's underside level with the plate's, 0.6 above the track (11.2 rear tyres).
  d.car.clearance = 0.6;
  Object.assign(P('chassis', 'guide'), { along: -5.5, bossD: 3.6, bossH: 2.5, padD: 5 });
  Object.assign(P('chassis', 'frontAxle'), { width: 3, thick: 2.4, grub: 0 });
  // HO bodies clip on (AFX, Mega G) rather than screw down: the body posts start switched off, and two tabs each
  // side reach out from the plate's edge for the body's clips. Move or size them to your body.
  const mounts = find(d.chassis, 'bodyMounts')!;
  Object.assign(mounts.params, { posts: [{ along: -2, side: 0 }, { along: round(wb + 8), side: 0 }], padD: 3.4, hole: 1.2, recessD: 2.2, recessDepth: 0.5, height: 2.5 });
  mounts.enabled = false;
  // Two traction magnets over the rails, between the shoes and the motor.
  const mag = newShape('holder', d);
  Object.assign(mag.params, { along: 13.5, side: d.track.rail, what: 'ceramic', shape: 'round', d: 3.2, deep: 1.6, wall: 0.8, floor: 0, mirror: true });
  d.chassis.features.push(mag);
  for (const along of [12, round(wb - 12)]) { const t = newShape('tab', d); Object.assign(t.params, { along, length: 4, reach: 1, rise: 0, mirror: true }); d.chassis.features.push(t); }
  Object.assign(P('chassis', 'kickup'), { strakes: 0, strakeT: 0.6 });
  Object.assign(P('pod', 'base'), { width: 15, thickness: 1.0, builtIn: true });
  Object.assign(P('pod', 'motorSeat'), { wall: 1.2, clear: 0.15 });
  Object.assign(P('pod', 'uprights'), { spread: 14, wall: 1.2, thick: 2.0, buttress: false });
  Object.assign(P('pod', 'lugs'), { patternX: round(wb * 0.75), patternY: 10, rearBehindAxle: 3.3, lugD: 3, lugT: 1.2, hole: 1.2 });
}

const feature = <T extends FeatureType>(type: T, params: FeatureParamsMap[T], extra: { enabled?: boolean } = {}): Feature => ({ id: newId(), type, enabled: true, params, ...extra }) as Feature;

// The half outline: points from the nose to the tail on the +Y side.
// The other side is its mirror image.
export function defaultOutline(wb: number, scale: Scale): Point[] {
  const k = scale === '1/24' ? 1.3 : scale === '1/43' ? 32 / 43 : scale === '1/64' ? 0.5 : 1;
  const w = 30.5 * k;
  return [
    [-30 * k, 0],
    [-29 * k, 14 * k],
    [-25 * k, 22 * k],
    [-20 * k, 25 * k],
    [-12.5 * k, 27 * k],
    [-12.5 * k, 19.5 * k],
    [12 * k, 19.5 * k],
    [15 * k, w],
    [wb - 15.4 * k, w],
    [wb - 12.4 * k, 19 * k],
    [wb + 12.1 * k, 19 * k],
    [wb + 12.1 * k, 27 * k],
    [wb + 26.6 * k, 27 * k],
    [wb + 26.6 * k, 0],
  ].map(([x, y]) => [round(x), round(y)]);
}

// Home › Blank: a new design with a plain plate, for a universal or test chassis. A rectangle that reaches
// as far past the axles as the usual outline and fits between the tyres with 1 mm to spare, so it needs
// no arches; a solid plate; only what every car needs (axles, guide, pod or built-in motor mount, and an
// HO car's pickups). Body mounts and the kick-up are off, like every shaping feature: all are in the menus.
export function blankDesign(scale: Scale) {
  const d = newDesign(scale);
  for (const f of d.chassis.features) if (f.type === 'bodyMounts' || f.type === 'kickup') f.enabled = false;
  find(d.chassis, 'fill')!.params.style = 'closed';
  const width = round(2 * (Math.min(tyreInner(d, 'front'), tyreInner(d, 'rear')) - 1));
  find(d.chassis, 'outline')!.params.points = rectOutline(d, { ...plateSize(d), width });
  return d;
}

export function newDesign(scale: Scale = '1/32'): Design {
  const p = PROFILES[scale];
  const big = scale === '1/24', small = scale === '1/43', tiny = scale === '1/64';
  // 1/43 sizes are the 1/32 ones scaled down, except where Peter's 1:43 chassis gives them. 1/64 sizes are the
  // 1/32 ones halved, except where H (below) gives HO's own.
  const S = (v32: number, v24: number, v43 = round(v32 * 32 / 43, 1)) => (big ? v24 : small ? v43 : tiny ? round(v32 / 2, 1) : v32);
  const H = <V>(v64: V, other: V) => (tiny ? v64 : other);
  // 1/64: a 1.5" wheelbase (Mega G short); tyres from HOPRA's least front tyre (0.385") and Tomy's rear wheels (about 0.44").
  const wb = H(38.1, S(83.4, 100, PETER.rear.wheelbase));
  const design: Design = {
    format: FORMAT,
    version: VERSION,
    name: 'New chassis',
    scale,
    units: 'mm',
    // Where along-the-car positions are counted from in the panels: the front axle, or the rear axle. Saved positions always count from the front axle.
    zero: 'front',
    mirror: true,
    // Wheel inserts for the car's aluminium wheels (inserts.ts): one for the rear, and one for the front.
    inserts: newInserts(scale),
    // A rear wing for the body (wings.ts).
    wing: newWing(scale),
    wings: [],
    printer: { name: 'My printer', material: 'petg', nozzle: 0.4, holeFix: 0.2, boreFix: 0.2, minWall: 0.8, bridge: 8, overhang: 50 },
    rules: { maxWidth: p.maxWidth, maxLength: p.maxLength ?? 0, maxHeight: p.maxHeight ?? 0, maxMagnets: p.maxMagnets ?? 0, guideLeadMax: p.guideLeadMax, minClearance: p.minClearance },
    car: {
      wheelbase: wb,
      clearance: H(0.8, S(2.0, 2.5, 1.5)),
      axleD: p.axleD,
      // The axle in front, when it is thinner than the rear one (HO: about 0.047"); 0 for the same.
      frontAxleD: H(1.2, 0),
      // Axle holes and bearing seats printed this much under size, to drill or ream to size afterwards (0: as drawn).
      drillUnder: 0,
      // wheelD: the aluminium wheel's outer diameter, inside the tyre.
      front: H({ tyreD: 9.8, wheelD: 6.5, tyreW: 3.5, inOut: 14 }, { tyreD: S(19.5, 25.5, 16.5), wheelD: S(15.8, 21, 11.5), tyreW: S(9, 8, 6), inOut: S(25.5, 33.5, 17) }),
      rear: H({ tyreD: 11.2, wheelD: 6.7, tyreW: 5, inOut: 13.5 }, { tyreD: S(20.5, 27.5, 17), wheelD: S(15.8, 21, 11.5), tyreW: S(10.5, 13, 7), inOut: S(25.75, 33, 17.5) }),
    },
    // The track: how far each rail lies from the middle of the slot, and how high it stands proud of the surface.
    // Used by the pickup shoes and the magnets over the rails. Not published for any HO track: measure yours.
    track: { rail: H(4.5, S(8, 10)), railH: 0.3, slot: 0 },
    drivetrain: {
      layout: 'inline',
      motor: big ? 'fk180' : small ? 'ff030' : tiny ? 'n20' : 'fc130',
      gear: tiny ? 'ho-in-25-7' : 'si-in-27-9',
      offset: H(0, 0.75),
      faceGap: H(5.5, 12.0), // inline: motor face to rear axle centre (unconfirmed)
      centre: 11.25, // sidewinder / anglewinder: shaft to axle (from the gears; unconfirmed)
      shiftX: 0,
      shiftY: 0,
      reverse: false, // the motor turned end for end: the shaft comes out of its endbell
      drives: 'right', // the side of the car the gear is on: the rear wheel the motor drives
      angle: null, // anglewinder: the motor's angle to the rear axle; null follows the gear set
      slotIn: 1.5, slotW: 5.9, slotRoom: 0.8, // inline: the crown gear's slot through the plate
      shaftLen: null, shaftFrom: 'can', pinionOn: null, tipRoom: 0.4, // the motor's shaft as fitted
      backLen: 0, // a second shaft out of the endbell (0: none)
      driven: 'rear', motorAt: 'pod', fourBy: 'belt',
      shaft: newShaft(scale, wb), belt: newBelt(scale), front4: newFront4(scale),
    },
    chassis: { features: [] },
    pod: { features: [] },
  };
  design.chassis.features = [
    feature('outline', { points: defaultOutline(wb, scale), thickness: p.plate, round: 1.0, bevelTop: 0, bevelBottom: 0 }),
    feature('podOpening', { gap: 0.5 }),
    // outerH: the outer rail stands this tall from the track side (0: the plate's thickness), as on the Ninco + Slot.it frame.
    // bulge: where the pod reaches past the outline, the plate steps out round it with straight sides at this angle
    // to the edge (0: it only hugs the pod).
    feature('fill', { style: 'frame', railWidth: 1.6, outerRail: 2.4, outerH: 0, bulge: 45, pad: 1.6, cross: proposeCross(design, 2, wb), length: [S(23, 30)], spine: true, axleRail: true, guideRail: true, tail: true, struts: 'fan', latticeCell: 7, areas: null }),
    // holds: the guide in a boss on the plate, or in a guide plate of its own ('plate', as on Kasaboe's Evo
    // chassis): a strip plateL long, plateW wide and plateT thick that lies on the chassis, the guide's hole at
    // its front end and a slot (plateSlot x plateSlotW, ending plateSlotEnd short of its rear end) for a screw
    // into a row of plateHoles holes, platePitch apart, the first plateHoleFrom behind the guide, drilled
    // plateScrew. Loosen the screw and the guide slides along the car. Print it short, normal or long.
    feature('guide', { guide: p.guide, along: S(-19, -24, -5.5), side: 0, hole: GUIDES[p.guide].hole, bossD: S(6.3, 8), bossH: 5.8, padD: 11,
      // 'tongue': the boss on a tongue in an opening of its own, joined to the plate tongueL behind the guide, tongueW wide
      // and tongueT thick (thinner than the plate, from below: softer), with tongueGap round it. It bends to let the guide rise.
      tongueL: S(14, 18), tongueW: S(6.5, 8), tongueT: S(1.0, 1.4), tongueGap: 0.8,
      holds: 'boss', plateL: S(24, 30), plateW: S(8, 10), plateT: S(2.5, 3), plateSlot: S(14, 18), plateSlotW: 2.2, plateSlotEnd: 1.5, plateScrew: 1.8, plateHoles: 3, platePitch: S(5, 6), plateHoleFrom: S(6.5, 8.5),
      free: H('none', 'window'), clipR: S(3.6, 4.5), clipL: S(3.5, 4.5), clipW: S(8, 10), clipTurn: 40,
      hingeL: S(36, 48), hingeD: 1.5, neckW: S(10, 14), headW: S(18, 26), hingeT: S(3, 4), hingeGap: 0.5, hingeDrop: S(3, 4), hingeRise: S(1, 1.5), press: 'leaf', hingeOwn: false,
      armShape: 'solid', legW: S(3.5, 4.5), legS: S(24, 34), hingeBy: 'pin', rodD: 2, clipPlay: 0.2, headForm: 'angled', headFront: 0, headBack: 0, headPts: [], legT: 0, legEndW: 0, legBow: 0, crotchR: 3, armScrew: false, armScrewD: 2, armScrewX: 10, armSpring: 2.5, spacerH: 0, spacerD: S(9, 11),
      recDeep: 0, recFront: S(13, 15), recBack: S(9, 10, 5), recW: S(10, 12), recTurn: 40, recUp: 0, recBraid: 0.3 }),
    // travel: how far the axle can move up and down in its slot; grubTop: a second grub screw from above; independent: a stub axle per wheel.
    // mount: the axle in a hole or slot of the uprights ('bracket'), or in bearings ('bearing') as on metal chassis:
    // a seat for the bearing (from the library), bThick thick along the axle, with `wall` round it. In bearings the front
    // takes every seat the rear uprights have: straight or spherical, closed, snap-in or clamp, a flange on either face
    // (sunk or proud), an eccentric bushing, a shoulder, lube holes, a brace, and one axle tube through both.
    feature('frontAxle', { along: 0, spread: S(34.5, 46), width: 5, thick: 3, slot: true, grub: 1.6, travel: 0, grubTop: false, independent: false,
      mount: 'bracket', bearing: p.bearing, seat: BEARINGS[p.bearing].seat, bThick: S(4, 6, 3), wall: 1.5, flange: false, flangeD: 6.0, flangeT: 0.6,
      flangeAt: 'out', flangeRecess: true, holder: 'closed', form: 'straight', ballD: 3.8, ballW: 2.0, opening: 3.2, slits: 4, slitW: 0.6,
      ecc: 0, eccMark: true, shoulder: false, lube: false, brace: false, braceH: 0, braceW: 2.4, braceRoom: 0.5, tube: false, tubeLen: S(38.5, 52), tubeD: 3.0,
      // In bearings with a stub axle per wheel (BRM S-411k/a), each stub is stubLen long from the outside of its wheel
      // (BRM S-416: 15.5, 17.5, 20 mm), and its seat may lean by `camber` degrees: negative leans the wheel's top in.
      camber: 0, stubLen: S(15.5, 17.5),
      capAhead: S(6, 7), capS: S(28, 40), capScrew: 1.8, capTravel: 0, capSpring: 0,
      shRise: S(0.8, 1), shDrop: 0.5, shWire: S(0.25, 0.3), shOD: S(4, 4.5), shFree: S(5, 6), shCoils: 5, shRate: 0, shLoad: S(25, 60), shShim: 0, shLook: 'plain',
      kpY: S(16.8, 24.5), kpAhead: S(3.2, 4), kpD: S(1.5, 2), gpBack: 10, gpD: S(1.2, 1.5), armL: S(11.5, 10.5), armA: S(0, 5), stMax: S(35, 42),
      // raise: the axle's hole moved up (+) or down (−) in the mounts from where the front tyres put it. Up lowers
      // the front of the chassis by as much (the ride height BRM sets with shims or taller holders), down lifts it.
      raise: 0 }),
    feature('podMounts', { hole: 1.8, padD: 5.8, recessD: 4.5, recessDepth: 0, padH: 0, mountAround: 0, mountRails: 'none', mountRailW: 3, mountRailH: 1, slotL: 0 }),
    // One mount on the centre line between the guide and the front axle, one on it behind the rear axle.
    feature('bodyMounts', { posts: [{ along: S(-9.5, -12), side: 0 }, { along: wb + 16.6, side: 0 }], padD: 6.6, hole: 2.5, recessD: 4.5, recessDepth: 1.0, height: 4, loose: false, floatBy: 0.3 }),
    feature('kickup', { fold: wb + 12.1, angle: 12, strakes: 7, strakeT: 0.8, fillFloor: true, zone: 'full', zoneHalf: S(12, 16) }),
    // Off until asked for:
    feature('profile', { points: [[round(wb * 0.3), 0], [round(wb * 0.6), 0]] }, { enabled: false }),
    feature('kickfront', { fold: S(-14, -18), angle: 8, strakes: 0, strakeT: 0.8, fillFloor: false, zone: 'full', zoneHalf: S(12, 16) }, { enabled: false }),
    // A floating body plate, as on Kasaboe's Evo chassis: an H-shaped plate of its own (two side bands sideW wide,
    // joined by a cross bar crossW wide at crossAt) that the body mounts on. It rests on four posts on the chassis
    // (mountX x mountY apart, mountD across, mountH tall, drilled mountHole for the screws), each through a hole
    // in the plate (plateHole) larger than the screw, under a washer: the body floats on the chassis. The side bands
    // can carry pockets for lead (pocketL x pocketW, pocketDeep deep); the plate can carry body posts (posts, postD
    // across, postH tall, postHole) and side brackets with pin holes for the body (bracket*, pin*).
    feature('bodyPlate', { along: S(42, 50), length: S(46, 56), width: S(54, 66), thick: S(2.5, 3), sideW: S(10, 12), crossW: S(7, 8), crossAt: S(23, 26), round: 1.5,
      mountX: S(38, 48), mountY: S(44, 54), mountD: S(5, 6), mountH: S(3.5, 4), mountHole: 1.8, plateHole: 3.5, screw: 2.0,
      washers: true, washerOD: S(6, 7), washerID: 2.3, washerT: 1.0, pocketL: S(18, 22), pocketW: S(5.5, 7), pocketDeep: S(1.8, 2.2),
      posts: [], postD: S(5.5, 6.5), postH: S(6, 8), postHole: 2.5,
      mould: false, mouldWall: 3, mouldPlay: 0.2,
      bracket: false, bracketL: S(34, 45), bracketH: S(10, 13), bracketT: 1.6, pinD: 1.6, pinEnd: 5, pinDown: 3 }, { enabled: false }),
    // A middle that moves: see centre.ts.
    feature('centre', { cKind: 'across', cNeck: S(18, 22), cEdge: 3, cGap: 0.8, pinX: 0, cPin: 1.5, cRise: 0.8, cDrop: S(3, 3.75), barX: S(10, 12), cScrew: 2, cTail: 'auto',
      cutL: 16, twRail: 2, twAt: S(7, 8), twThick: 1, twTurn: 3 }, { enabled: false }),
    // A pod on springs, and shock absorbers in the front axle's settings: see springs.ts.
    feature('podSprings', { spFront: 'coil', spRear: 'coil', spTravel: 1, spNose: 0.7, psLen: 19, psTravel: 6, psPre: 2, psLean: 40, psY: S(7, 9), psPin: 2.5, psBack: 5, psArm: 2.4, psWide: 6, psRate: 0, psD: 4.4, spFoot: 3.4, spWide: 4.2, spRoom: 4, spWire: S(0.3, 0.35), spOD: S(4.9, 5), spFree: 6, spCoils: 5, spRate: 0, spLoad: S(40, 80), spFrom: 'top',
      mgD: 4, mgT: 1, mgGap: 2.5, mgX: 6.5, mgY: 5, stL: 18, stW: 5, stT: 0.8, stSlot: 0.6, stPre: 0.3 }, { enabled: false }),
    feature('split', { along: round(wb * 0.36), tabs: 2, spread: S(23, 30), depth: 4, neck: 3.5, head: 6, play: 0.15 }, { enabled: false }),
    // A sliding front end, as on Kasaboe's Evo chassis: the front axle and the guide on a part of their own, cut
    // off at `along` with `gap` of room behind it. Two arms (armW wide, armT thick, armLen behind the cut, armSide
    // each side of centre, reaching armRoot into the front part, solid down to its underside) lie in channels `channel` deep in the plate's top. Each arm has a slot (slotLen x slotW,
    // ending slotEnd short of its end) for a screw into a row of `holes` holes, `pitch` apart, the first holeFrom
    // behind the cut, drilled `screw` for the screw to bite in. Loosen the screws, slide the front, and the
    // wheelbase changes: as far shorter as the gap allows, as far longer as the slots and the holes allow.
    // Pickup shoes (HO): two copper shoes that ride on the rails, side mm either side of the slot, from `along` to
    // along + shoeL, shoeW wide. Each lies in a recess shoeSink deep in the underside (shoePlay of room round it),
    // hooks up through a window hookL long at its front end, and is pressed down by a coil spring in a pocket
    // springD across and springDeep deep, springAt from the shoe's front (a boss on top when the plate is too thin
    // for it). A hole wireD across beside the pocket takes the lead to the motor.
    feature('shoes', { along: 2, side: H(4.5, S(8, 10)), shoeL: 8, shoeW: 2.2, shoeSink: 0.4, shoePlay: 0.2, hookL: 1.2, springD: 2.7, springAt: 5.5, springDeep: 1.2, wireD: 0.8 }, { enabled: tiny }),
    feature('frontEnd', { along: S(8, 12), gap: S(3, 4), armSide: S(9, 12), armW: S(6, 7.5), armT: S(3, 4), armLen: S(16, 28), armRoot: S(4, 5),
      slotLen: S(11, 22), slotW: 2.2, slotEnd: 1.5, screw: 1.8, holes: 3, pitch: S(5, 8), holeFrom: S(4, 7.5), channel: S(0.5, 0.8), play: 0.15 }, { enabled: false }),
  ];
  design.pod.features = [
    // onTop: the pod sits on top of the chassis, resting on it by `rest` all round, where otherwise it drops into its opening.
    // drop: the motor and the axle moved up (+) or down (−) in the pod, through its floor.
    // builtIn: the pod is not a part of its own but built into the chassis, as on metal chassis: one part, no lugs or screws.
    feature('base', { width: S(25.4, 30), thickness: 1.5, sideways: 0, onTop: false, rest: 2, drop: 0, builtIn: false, onPlate: false, own: false }),
    // strap: a strap of its own over the motor's top (as on the GT40 conversion's motor mount), strapW wide along the
    // motor at strapAt from its middle, strapT thick, strapClear above the motor, with an ear each side reaching
    // strapEar past the seat's wall, screwed (strapHole) into a block on the pod drilled strapScrew.
    feature('motorSeat', { wall: 2.0, clear: 0.3, strap: false, strapAt: 0, strapW: 6, strapT: 1.6, strapClear: 0.2, strapEar: 4.5, strapHole: 2.2, strapScrew: 1.8,
      endbell: 'slots', tabOwn: false, tabA1: 5.73, tabU1: 4.02, tabA2: -5.73, tabU2: -4.02, tabW: 2, tabH: 2, tabOut: 3, tabPlay: 0.8,
      screwOwn: false, screwPitch: 12.4, screwLine: 0, screwHole: 2.2, screwAcross: 0, screwUp: 0 }),
    // form: a straight seat for a bearing or bushing, or a round socket for a spherical bushing (a ball with flat sides,
    // ballD x ballW) that snaps in past a lip (`opening`) and can tilt; `slits` let the lip give.
    // tube: one axle tube through both uprights (tubeLen end to end): its length sets how far apart they stand.
    // flange: a flanged bearing or bushing (flangeD x flangeT) whose flange rests against the wheel side or the
    // motor side of each upright (flangeAt), sunk into a recess or standing proud of the face (flangeRecess).
    feature('uprights', { bearing: p.bearing, seat: BEARINGS[p.bearing].seat, holder: 'closed', spread: S(29, 36), wall: 2.0, thick: 3.0, brace: true, braceH: 0, braceW: 2.4, braceRoom: 0.5, buttress: true, lube: false,
      form: 'straight', ballD: 3.8, ballW: 2.0, opening: 3.2, slits: 4, slitW: 0.6, tube: false, tubeLen: 29, tubeD: 3.0,
      flange: false, flangeD: 6.0, flangeT: 0.6, flangeAt: 'out', flangeRecess: true,
      // ecc: an eccentric bushing's offset (it turns in its seat to set the axle's height), with a mark on the
      // upright to set it against. shoulder: the seat only as deep as the bearing, for one without a flange.
      ecc: 0, eccMark: true, shoulder: false,
      // raise: the axle's hole moved up (+) or down (−) in the uprights from where the rear tyres put it, the motor
      // with it so the gears still mesh. Up lowers the rear of the chassis by as much.
      raise: 0,
      // gearMove: room for other gear sets (as on Kasaboe's Evo3), by spare axle holes in the uprights ('axle') or by
      // a sidewinder motor that slides in slotted bulkheads ('motor'). offsets: how much farther apart (mm) the motor
      // and the axle are at each spare place; the drawn place is 0. axleForm: spare axle places as separate holes, or as
      // one slot along the car with printed spacers ahead of and behind the bearing for each place (spacerPlay smaller
      // all round than the slot).
      gearMove: 'none', offsets: [], axleForm: 'holes', spacerPlay: 0.1,
      bar: false, barS: S(10, 14), barBack: S(6, 7), barSlot: 1.6, barScrew: 1.8, barT: 2, tabNotch: false }),
    // float: play for a pod that hangs on loosened screws: its screw holes are that much larger.
    feature('lugs', { patternX: 63.2, patternY: 20, frontY: 0, rearBehindAxle: 6.6, lugD: 4.6, lugT: 2.0, hole: 2.3, float: 0 }),
  ];
  // At 1:24 the front axle starts in flanged 3 × 6 bearings, as on BRM, Plafit and Scaleauto chassis.
  if (big) { const fa = find(design.chassis, 'frontAxle')!.params; Object.assign(fa, { mount: 'bearing', bearing: 'mf63' }); useFrontBearing(fa, BEARINGS.mf63); }
  if (tiny) hoDefaults(design);
  if (small) defaults43(design);
  return design;
}

// The parts in a one-piece car, for the 3D view: the wheels and axles, the motor in its cradle, the gears and the guide.
function onePieceParts(d: Design) {
  const P = d.onePiece!, L = onePieceLayout(P), ride = rideHeight(P, d.car.rear.tyreD), wb = d.car.wheelbase, m = motorOf(d), g = gearOf(d);
  const at = (y: number) => y - P.front.at, z = ride + P.motor.shaftH, x = at(L.bayTo) - m.length / 2;
  const out: PartsLayout = {
    wheels: [],
    axles: [
      { x: 0, z: ride + P.front.height, half: d.car.front.inOut + d.car.front.tyreW / 2, d: frontAxleD(d), inner: null },
      { x: wb, z: ride + P.rear.height, half: d.car.rear.inOut + d.car.rear.tyreW / 2, d: d.car.axleD },
    ],
    motor: { x, y: 0, angle: 0, z, length: m.length, width: m.width, height: m.height },
    shaft: { x0: x, y0: 0, x1: x + m.length / 2 + m.shaftOut, y1: 0, z, d: m.shaftD },
    pinion: { x: x + m.length / 2 + pinOf(m), y: 0, z, angle: 0, d: g.pinionD, length: 5 },
    gear: { x: wb, y: g.pinionD / 2 + 1.9, z: ride + P.rear.height, d: g.gearD, width: 4 },
    guide: { x: at(P.guide.at), y: 0, length: 12 },
    bushes: [],
    gearBoss: null,
    tabs: [],
  };
  out.tabs = tabBoxes(d, out.motor, m, false);
  for (const [x, w] of [[0, d.car.front], [wb, d.car.rear]] as const)
    for (const s of [1, -1]) out.wheels.push({ x, y: s * w.inOut, z: w.tyreD / 2, d: w.tyreD, w: w.tyreW });
  for (const [x, e] of [[0, P.front], [wb, P.rear]] as const)
    for (const s of [1, -1]) out.bushes.push({ x, y: s * (e.inner + e.thick / 2), z: ride + e.height, d: e.hole, w: e.thick });
  return out;
}

// The sliding front end: where its arms, slots and holes are, and how far it moves.
// Lengthening the wheelbase by e moves the front, and the slots in its arms, forward (−x) by e. A screw
// in hole h holds the front for every e from slot[0] − h to slot[1] − h (slot: where a screw's centre can
// sit in it). Shortening stops when the front meets the chassis: at e = −gap.
export function frontEnd(d: Design) {
  const f = find(d.chassis, 'frontEnd');
  if (!on(f) || d.onePiece || d.raid || d.chassis.imported) return null;
  const p = f.params, s = slide(p.along + p.armLen, p.slotLen, p.slotW, p.slotEnd, p.along + p.holeFrom, p.holes, p.pitch, -p.gap);
  return { p, y: p.armSide, ...s, shorter: s.back, longer: s.forward };
}
// A slotted part held by a screw into a row of holes: where a screw's centre can sit in the slot (which ends
// `end` short of the part's rear end, at x = rear), where the holes are, and how far the part slides: forward
// (−x) by e for every e a hole reaches through the slot, but never back by more than `least` allows.
function slide(rear: number, length: number, width: number, end: number, first: number, count: number, pitch: number, least = -Infinity) {
  const n = Math.max(1, Math.round(count)), last = rear - Math.max(0, end) - width / 2, slot = [Math.min(last, last - (length - width)), last];
  const holes = Array.from({ length: n }, (_, k) => round(first + k * pitch, 3));
  const spans = holes.map((h) => [slot[0] - h, slot[1] - h]).sort((a, b) => a[0] - b[0]), merged: number[][] = [];
  for (const s of spans) {
    if (merged.length && s[0] <= merged.at(-1)![1] + 1e-6) merged.at(-1)![1] = Math.max(merged.at(-1)![1], s[1]);
    else merged.push([...s]);
  }
  const ranges = merged.map(([a, b]) => [Math.max(a, least), b]).filter(([a, b]) => b >= a - 1e-9);
  return { slot, holes, ranges, fits: ranges.some(([a, b]) => a <= 1e-6 && b >= -1e-6), back: ranges.length ? Math.max(0, -ranges[0][0]) : 0, forward: ranges.length ? Math.max(0, ranges.at(-1)![1]) : 0, steps: ranges.length > 1 };
}
// Spare places for other gear sets: the rear axle in spare holes in the uprights ('axle'), or a sidewinder motor
// that slides in slotted bulkheads ('motor'). offsets: how much farther apart the motor and the axle are at each
// place, the drawn one (0) among them, smallest first. In spare holes the axle moves back by the offset (so the
// wheelbase grows by it); a sliding motor moves forward by it.
export function gearPlaces(d: Design) {
  const up = find(d.pod, 'uprights');
  if (!on(up) || d.onePiece || d.raid || d.pod.imported) return null;
  const p = up.params, mode = p.gearMove;
  if (mode === 'axle' && axleBar(d)) return null;
  if (mode !== 'axle' && !(mode === 'motor' && d.drivetrain.layout === 'sidewinder')) return null;
  const offsets = [...new Set([0, ...(p.offsets ?? []).map((o) => round(o, 3))])].sort((a, b) => a - b);
  return { mode, offsets, lo: offsets[0], hi: offsets.at(-1)! };
}
// How much farther apart a gear set puts the motor and the axle than the one in use: the change in the
// crown's radius inline, in the distance between the gears' centres otherwise.
export function gearShift(d: Design, g: Gear) {
  const cur = gearOf(d), layout = d.drivetrain.layout;
  return round(layout === 'inline' ? (g.gearD - cur.gearD) / 2 : meshCentre(g, layout) - meshCentre(cur, layout), 3);
}
// Which of the gear sets fit at each place (within 0.15 mm).
export function gearsAtPlaces(d: Design) {
  const gp = gearPlaces(d);
  if (!gp) return null;
  const all = gearsFor(d).map((g) => ({ g, shift: gearShift(d, g) }));
  return gp.offsets.map((o) => ({ offset: o, gears: all.filter((q) => Math.abs(q.shift - o) <= 0.15).map((q) => q.g) }));
}

// The floating body plate: where its four mounts are, how far it floats on them, and its outline from above.
export function bodyPlate(d: Design) {
  const f = find(d.chassis, 'bodyPlate');
  if (!on(f) || d.onePiece || d.raid || d.chassis.imported) return null;
  const p = f.params, hx = p.mountX / 2, hy = p.mountY / 2;
  return { p, x0: p.along - p.length / 2, x1: p.along + p.length / 2, half: p.width / 2, mounts: [[p.along - hx, hy], [p.along - hx, -hy], [p.along + hx, hy], [p.along + hx, -hy]], float: Math.max(0, (p.plateHole - p.screw) / 2) };
}
// The guide plate: the guide's hole at its front end, its slot, the holes in the chassis, and how far it slides.
// The guide on a sprung tongue: a body post that stands on the tongue, or in its gap, moves back behind the
// tongue's root, where the plate is solid, so the body does not move with the guide. Returns how many moved.
export function postsOffTongue(d: Design) {
  const g = find(d.chassis, 'guide'), posts = find(d.chassis, 'bodyMounts');
  if (!on(g) || g.params.holds !== 'tongue' || !posts) return 0;
  const p = g.params, gap = Math.max(0.2, p.tongueGap), r = posts.params.padD / 2, root = p.along + p.tongueL;
  let moved = 0;
  for (const q of posts.params.posts) {
    const onIt = q.along + r > p.along - p.tongueW / 2 - gap && q.along - r < root && [q.side, -q.side].some((y) => Math.abs(y - p.side) < p.tongueW / 2 + gap + r);
    if (onIt) { q.along = round(root + r + 0.5, 2); moved++; }
  }
  return moved;
}

export function guidePlate(d: Design) {
  const f = find(d.chassis, 'guide');
  if (!on(f) || f.params.holds !== 'plate' || d.onePiece || d.raid || d.chassis.imported) return null;
  const p = f.params, front = p.along - p.plateW / 2, rear = front + Math.max(p.plateL, p.plateW);
  return { p, front, rear, y: p.side, ...slide(rear, p.plateSlot, p.plateSlotW, p.plateSlotEnd, p.along + p.plateHoleFrom, p.plateHoles, p.platePitch) };
}

// A pod built into the chassis: one part, as on metal chassis (Plafit, Schöler).
export const builtIn = (d: Design) => !d.onePiece && !d.raid && !d.pod.imported && find(d.pod, 'base')?.params.builtIn === true;
// The front axle in bearings: a bearing picked from the library sets the seat and the flange.
export const frontBearings = (d: Design) => { const f = find(d.chassis, 'frontAxle'); return on(f) && f.params.mount !== 'bracket' && f.params.mount !== 'steer' ? f.params : null; };
export function useFrontBearing(p: FrontAxleParams, b: Bearing | null | undefined) {
  if (!b) return;
  p.seat = b.seat;
  p.flange = (b.flangeD || 0) > b.seat;
  if (p.flange) { p.flangeD = b.flangeD; p.flangeT = b.flangeT; }
  p.bThick = Math.max(p.bThick, round(b.width + (p.flange ? 0 : 0.5), 2));
  // As at the rear: two flanges hold the upright between them, and an eccentric bushing brings its offset.
  if (p.flange && b.flanges === 2) Object.assign(p, { flangeAt: 'both', flangeRecess: false });
  else if (p.flangeAt === 'both') p.flangeAt = 'out';
  p.ecc = b.ecc ?? 0;
}
// With one axle tube through both front uprights, the tube sets their spread (centre to centre): flush with its
// straight ends, or each socket round a ball end.
// Front stub axles in bearings: where each stub ends inside (from the centre line), and the camber its seat gives.
export const frontStubs = (d: Design) => { const f = frontBearings(d); return f?.independent ? { inner: round(d.car.front.inOut + d.car.front.tyreW / 2 - f.stubLen, 3), camber: f.camber || 0, pivot: f.spread / 2 } : null; };
// One axle tube needs one through axle.
export const frontTube = (p: FrontAxleParams) => p.mount !== 'bar' && p.tube === true && p.independent !== true;
export const frontTubeSpread = (p: FrontAxleParams) => round((p.form === 'sphere' ? p.tubeLen - p.ballW + p.bThick : p.tubeLen) - p.bThick, 3);

// A one-piece design: the chassis and the motor bay in one part (onepiece.ts). It starts as Peter's 1:43 chassis.
// A raid chassis: side plates, four shock absorbers and a shaft in the middle (raid.ts). The plate and the pod of an
// ordinary design are kept in it, unused.
export function newRaidDesign(id: RaidStart = 'raid94'): Design {
  const s = RAIDS[id], d = newDesign(s.scale), wide = (s.wide - s.tyreW) / 2;
  d.raid = newRaidParts(id);
  Object.assign(d.car, { wheelbase: s.wheelbase, clearance: s.clearance, axleD: 2.38, frontAxleD: 0 });
  for (const w of [d.car.front, d.car.rear]) Object.assign(w, { tyreD: s.tyreD, tyreW: s.tyreW, inOut: wide, wheelD: 19 });
  Object.assign(d.drivetrain, { layout: 'inline', motor: s.motor, offset: 0, faceGap: 12, driven: 'rear', motorAt: 'pod' });
  Object.assign(d.rules, { name: 'Raid', maxWidth: id === 'raid94' ? 70 : 75, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 200, minClearance: id === 'raid94' ? 5 : 6 });
  raidGear(d);
  return d;
}
export function newOnePieceDesign(): Design {
  const d = newDesign('1/43');
  d.name = PETER.name;
  d.onePiece = newOnePiece();
  d.car.wheelbase = d.onePiece.rear.wheelbase;
  return d;
}

// Cross rail positions spread over the pod opening's length.
export function proposeCross(design: Design, count: number, wb = design.car.wheelbase) {
  const out: number[] = [];
  const x0 = wb - 50, x1 = wb - 12;
  for (let i = 0; i < count; i++) out.push(round(x0 + ((i + 0.5) * (x1 - x0)) / count));
  return out;
}

export const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
// The feature of a type in a part; undefined when it has none.
export const find = <T extends FeatureType>(part: Part, type: T) => part.features.find((f) => f.type === type) as Feature<T> | undefined;
// Is the feature there and switched on?
export const on = <F extends Feature>(f: F | null | undefined): f is F => !!f && f.enabled !== false;

// ------------------------------------------------------------ derived numbers

// A design may carry its own components (from the library): d.custom = { motor: { id: {…} }, gear: …, bearing: …, guide: … }.
// They are looked up before the built-in ones.
const own = <K extends DesignKind>(d: Design, kind: K, id: unknown): NonNullable<CustomComponents[K]>[string] | undefined => (typeof id === 'string' && d.custom?.[kind] && Object.hasOwn(d.custom[kind]!, id) ? d.custom[kind]![id] as NonNullable<CustomComponents[K]>[string] : undefined);
// The motor's two solder tabs as the motor seat sees them: each one's place from the shaft, across (+ to the right,
// seen from behind the endbell) and up, their size, how far they stick out of the endbell, the room left round them,
// and what the seat does at the endbell. They are the motor's own unless the design sets its own in the seat.
export interface SolderTabs { mode: 'slots' | 'open' | 'closed'; own: boolean; at: [number, number][]; w: number; h: number; out: number; play: number }
export function motorTabsOf(m: Motor): Pick<SolderTabs, 'at' | 'w' | 'h' | 'out'> {
  const r = m.tabSpan / 2, a = (m.tabAngle * Math.PI) / 180;
  const at: [number, number][] = r > 0 ? [[round(r * Math.cos(a)), round(r * Math.sin(a))], [round(-r * Math.cos(a)), round(-r * Math.sin(a))]] : [];
  return { at, w: m.tabW, h: m.tabW, out: m.tabOut };
}
// The motor's two screw holes in the seat's shaft-side bulkhead, looking at the motor's face: centre to centre
// (0: none), the line through them in degrees from level (+ rising to the right), the hole, and the pattern's middle
// from the shaft (across, + to the right; up). The motor's own unless the design sets its own in the seat.
export interface MotorScrews { own: boolean; pitch: number; line: number; hole: number; across: number; up: number }
export function motorScrews(d: Design): MotorScrews {
  const p = find(d.pod, 'motorSeat')?.params, m = motorOf(d);
  if (p?.screwOwn) return { own: true, pitch: p.screwPitch, line: p.screwLine, hole: p.screwHole, across: p.screwAcross, up: p.screwUp };
  return { own: false, pitch: m.pitch, line: m.screwTilt || 0, hole: p?.screwHole ?? 2.2, across: 0, up: 0 };
}
// The guide's raised braid feeder, in front of its post, and the room it sweeps as the guide turns: kept free of the
// plate, for a guide held in its boss. `zones`: that room as an outline; `ring`: the plate round the post, as round
// as the holder, inside the feeder's reach; `nose`: the chassis ends at that ring, nothing ahead of it.
export interface GuideSwing { zones: Point[][]; ring: { x: number; y: number; r: number }; nose: boolean }
export function guideSwing(d: Design): GuideSwing | null {
  const g = find(d.chassis, 'guide');
  if (!on(g) || g.params.holds !== 'boss' || d.chassis.imported) return null;
  const p = g.params, free = p.free ?? 'window';
  if (free === 'none') return null;
  // The feeder: clipR from the post to its near face, clipL deep along the car, clipW across.
  const gap = Math.max(0.3, p.clipR), L = Math.max(0.3, p.clipL ?? 3.5), hw = Math.max(0.3, p.clipW) / 2, turn = ((p.clipTurn ?? 40) * Math.PI) / 180;
  const ring = { x: p.along, y: p.side, r: Math.max(0.5, Math.min(Math.max(p.padD, p.bossD) / 2, gap - 0.3)) };
  // At each distance from the post the feeder covers the angles either side of straight ahead up to b(r); turned
  // each way, b(r) + turn.
  const rmax = Math.hypot(gap + L, hw), n = 24, side: Point[] = [];
  for (let k = 0; k <= n; k++) {
    const r = gap + ((rmax - gap) * k) / n;
    const b = Math.min(Math.asin(Math.min(1, hw / r)), Math.acos(Math.min(1, gap / r))) + turn;
    side.push([r, Math.min(Math.PI, b)]);
  }
  // The near face's ends lie at angle 0 at the gap itself; start the outline there.
  const pt = (r: number, a: number): Point => [p.along - r * Math.cos(a), p.side + r * Math.sin(a)];
  // Out along one side, round the far corners' arc, back along the other.
  const far = side[n][1], outer: Point[] = [];
  for (let k = 1; k < 24; k++) outer.push(pt(rmax, far - (2 * far * k) / 24));
  const zone = [...side.map(([r, a]) => pt(r, a)), ...outer, ...side.slice().reverse().map(([r, a]) => pt(r, -a))];
  // Round the inner edge: the feeder's near face sweeps an arc at the gap.
  const inner: Point[] = [];
  const a0 = side[0][1];
  for (let k = 1; k < 12; k++) inner.push(pt(gap, -a0 + (2 * a0 * k) / 12));
  return { zones: [[...zone, ...inner]], ring, nose: free === 'nose' };
}
// The inline crown gear's slot through the plate, across the car from the motor's shaft towards the gear: from its
// inner edge to its outer, and how far it reaches past the gear's rim, front and back. The crown's teeth reach in
// past the pinion's edge as deep as they mesh, so the slot starts inside it.
// How high the cross brace under an axle stands above the floor, worked out: 1.2 mm under the axle (or the tube
// round it), 5 mm at most, and never below the floor's own top.
export const braceAuto = (floor: number, axle: number, between: number) => Math.max(floor, Math.min(axle - between / 2 - 1.2, 5));
export function crownSlot(d: Design): { from: number; to: number; room: number } {
  const g = gearOf(d), dt = d.drivetrain, from = g.pinionD / 2 - (dt.slotIn ?? 1.5);
  return { from, to: from + (dt.slotW ?? 5.9), room: dt.slotRoom ?? 0.8 };
}
export function solderTabs(d: Design): SolderTabs {
  const p = find(d.pod, 'motorSeat')?.params, mine = motorTabsOf(motorOf(d));
  if (!p) return { mode: 'slots', own: false, play: 0.8, ...mine };
  const own = p.tabOwn ? { at: [[p.tabA1, p.tabU1], [p.tabA2, p.tabU2]] as [number, number][], w: p.tabW, h: p.tabH, out: p.tabOut } : mine;
  return { mode: p.endbell, own: p.tabOwn, play: p.tabPlay, ...own };
}
// The solder tabs as boxes on the car, for the 3D view and the check that they have room: at the endbell end of the
// motor (the end the shaft leaves from, on a motor turned end for end), turned as the motor is.
function tabBoxes(d: Design, motor: PartsLayout['motor'], m: Motor, rev: boolean): PartsLayout['tabs'] {
  const t = solderTabs(d), rad = (motor.angle * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
  if (!(t.out > 0)) return [];
  const lx = (rev ? 1 : -1) * (m.length / 2 + t.out / 2);
  return t.at.map(([a, u]) => {
    const ly = rev ? a : -a;
    return { x: motor.x + lx * c - ly * s, y: motor.y + lx * s + ly * c, z: motor.z + u, length: t.out, width: t.w, height: t.h, angle: motor.angle };
  });
}
// The can's cross-section about the shaft, as [across, up] points: round sides of the can's width, cut flat top and
// bottom at its height. A can as tall as it is wide or taller (the open-frame SH-030) is a plain rectangle.
export function canSection(m: Pick<Motor, 'width' | 'height'>, steps = 24): [number, number][] {
  const R = m.width / 2, H = m.height / 2;
  if (H >= R - 1e-9) return [[R, -H], [R, H], [-R, H], [-R, -H]];
  const a = Math.asin(H / R), out: [number, number][] = [];
  for (const side of [1, -1]) for (let i = 0; i <= steps; i++) { const t = -a + (2 * a * i) / steps; out.push([side * R * Math.cos(t), side * R * Math.sin(t)]); }
  return out;
}
// How far a point in the section's plane lies from the can (negative: inside it).
export function canGap(m: Motor, across: number, up: number): number {
  const pts = canSection(m, 180), R = m.width / 2, H = m.height / 2;
  let least = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((across - ax) * dx + (up - ay) * dy) / (dx * dx + dy * dy || 1)));
    least = Math.min(least, Math.hypot(across - ax - t * dx, up - ay - t * dy));
  }
  const inside = Math.abs(up) <= H && (H >= R ? Math.abs(across) <= R : across * across + up * up <= R * R);
  return inside ? -least : least;
}
export const libraryMotor = (d: Design): Motor => own(d, 'motor', d.drivetrain.motor) ?? (Object.hasOwn(MOTORS, d.drivetrain.motor) ? (MOTORS as Record<string, Motor>)[d.drivetrain.motor] : MOTORS.fc130);
// The motor as fitted: the library's, with this design's shaft length and the pinion where it sits on the shaft.
export function motorOf(d: Design): Motor {
  const m = libraryMotor(d), dt = d.drivetrain;
  if (typeof dt.shaftLen !== 'number' && typeof dt.pinionOn !== 'number') return m;
  const out = shaftFromCan(d, m);
  return { ...m, shaftOut: out, pinionAt: dt.pinionOn ?? out - 2.5, libShaft: m.shaftOut };
}
// The bulkhead the motor's face sits against.
const seatWall = (d: Design) => find(d.pod, 'motorSeat')?.params.wall ?? 0;
// The design's shaft length, out of the can.
function shaftFromCan(d: Design, m: Motor) {
  const dt = d.drivetrain;
  if (typeof dt.shaftLen !== 'number') return m.shaftOut;
  return dt.shaftLen + (dt.shaftFrom === 'back' ? seatWall(d) : 0);
}
// The shaft length as you would measure it: from the can, or from the back of the bulkhead.
export const shaftMeasured = (d: Design) => motorOf(d).shaftOut - (d.drivetrain.shaftFrom === 'back' ? seatWall(d) : 0);
// From the can to the pinion's middle.
const pinOf = (m: Motor) => m.pinionAt ?? m.shaftOut - 2.5;
// Where the pinion's middle sits on the shaft, from the can: set, or 2.5 mm short of the shaft's end.
export const pinionFromCan = (d: Design) => pinOf(motorOf(d));
// The gear sets a layout can use: the built-in ones, then the design's own.
export function gearsFor(d: Design, layout: string = d.drivetrain.layout): Gear[] {
  const mine = Object.entries(d.custom?.gear ?? {}).filter(([, g]) => g.layout === layout).map(([id, g]) => ({ id, ...g }));
  return [...((GEARS as Record<string, Gear[]>)[layout] ?? GEARS.inline), ...mine];
}
export function gearOf(d: Design): Gear {
  const list = gearsFor(d);
  return list.find((g) => g.id === d.drivetrain.gear) ?? list[0];
}
export const bearingOf = (d: Design, id: string | null | undefined): Bearing | null => own(d, 'bearing', id) ?? (Object.hasOwn(BEARINGS, id ?? '') ? (BEARINGS as Record<string, Bearing>)[id as string] : null);
export const guideOf = (d: Design, id: string | null | undefined): Guide | null => own(d, 'guide', id) ?? (Object.hasOwn(GUIDES, id ?? '') ? (GUIDES as Record<string, Guide>)[id as string] : null);
// What a select offers for a kind: { id: name }, built-in first.
export function choicesFor(d: Design, kind: string): Record<string, string> {
  const mine: [string, { name: string }][] = Object.entries(d.custom?.[kind as DesignKind] ?? {});
  if (kind === 'motor') return Object.fromEntries([...Object.entries(MOTORS as Record<string, Motor>), ...(mine as [string, Motor][])].map(([k, m]) => [k, `${m.name} · ${m.length} × ${m.width} × ${m.height}`]));
  if (kind === 'gear') return Object.fromEntries(gearsFor(d).map((g) => [g.id, g.name]));
  return Object.fromEntries([...Object.entries((kind === 'bearing' ? BEARINGS : GUIDES) as Record<string, { name: string }>), ...mine].map(([k, c]) => [k, c.name]));
}
// Puts one of your own components into the design, so the design carries it along.
export function adopt(d: Design, kind: string, id: string, component: unknown) {
  if (!DESIGN_KINDS.includes(kind)) return;
  d.custom ??= {};
  (d.custom as Record<string, Record<string, unknown>>)[kind] ??= {};
  (d.custom as Record<string, Record<string, unknown>>)[kind][id] = cleanComponent(kind, component);
}
// The design's own components that a part really uses, or null.
export function customUsed(d: Design, part: string): CustomComponents | null {
  const out: Record<string, Record<string, unknown>> = {};
  const take = (kind: DesignKind, id: string | undefined) => { const c = own(d, kind, id); if (c) (out[kind] ??= {})[id as string] = c; };
  if (part === 'pod') {
    take('motor', d.drivetrain.motor);
    take('gear', d.drivetrain.gear);
    take('bearing', find(d.pod, 'uprights')?.params.bearing);
  } else if (d.raid) { take('motor', d.drivetrain.motor); take('gear', d.drivetrain.gear); take('guide', d.raid.guide); }
  else take('guide', find(d.chassis, 'guide')?.params.guide);
  return Object.keys(out).length ? out as CustomComponents : null;
}
// Moves everything behind the middle of the car with the rear axle, when the wheelbase changes.
export function moveRear(d: Design, from: number, to: number) {
  const shift = to - from, mid = from / 2;
  if (Math.abs(shift) < 1e-6) return;
  moveRaidRear(d, from, to);
  const anchored = captureAnchored(d, to);
  // Each outline point follows the nearer axle, unless it is set to follow one (see outline-ring.ts): the front axle
  // keeps it, the rear axle takes it along, and both stretch it with the wheelbase.
  for (const p of find(d.chassis, 'outline')!.params.points) {
    const moves = p[4] || 0;
    if (moves === 1) continue;
    if (moves === 2) p[0] = round(p[0] + shift);
    else if (moves === 3) p[0] = round(p[0] <= 0 ? p[0] : p[0] >= from ? p[0] + shift : (p[0] * to) / from);
    else if (p[0] > mid) p[0] = round(p[0] + shift);
  }
  const fill = find(d.chassis, 'fill')!.params;
  fill.cross = fill.cross.map((x) => (x > mid ? round(x + shift) : x));
  if (fill.areas) moveAreas(fill.areas, from, shift);
  for (const q of find(d.chassis, 'bodyMounts')!.params.posts) if (q.along > mid) q.along = round(q.along + shift);
  const kick = find(d.chassis, 'kickup')!.params;
  kick.fold = round(kick.fold + shift);
  for (const q of find(d.chassis, 'profile')!.params.points) if (q[0] > mid) q[0] = round(q[0] + shift);
  const cutAt = find(d.chassis, 'split')!.params;
  if (cutAt.along > mid) cutAt.along = round(cutAt.along + shift);
  const fe = find(d.chassis, 'frontEnd')?.params;
  if (fe && fe.along > mid) fe.along = round(fe.along + shift);
  // The body plate stays where it is; its posts too.
  for (const f of d.chassis.features.filter((x) => MULTI.includes(x.type))) {
    const p = f.params as LooseParams;
    for (const q of p.points ?? []) if (q[0] > mid) q[0] = round(q[0] + shift);
    for (const k of ['x0', 'x1', 'along']) if (typeof p[k] === 'number' && p[k] > mid) p[k] = round(p[k] + shift);
  }
  restoreAnchored(d, anchored, to);
}

// The outline a new design of this scale starts with, at this design's wheelbase (as Frame's usual outline).
export function usualOutline(d: Design): Point[] {
  const f = newDesign(d.scale);
  moveRear(f, f.car.wheelbase, d.car.wheelbase);
  return find(f.chassis, 'outline')!.params.points;
}

// Heights above the chassis underside (the pod's underside is flush with it).
// A pod on top of the chassis stands a plate's thickness higher than one in its opening, and `drop`
// moves the motor and axle in the pod. The wheels still stand on the track, so together these decide
// how high the chassis really rides: by `podRide` lower than the ground clearance that was asked for.
// (With the pod on top and the motor and axle dropped by the plate's thickness, that is nothing.)
export function podRide(d: Design) {
  if (d.pod.imported) return 0;
  const base = find(d.pod, 'base')?.params ?? ({} as Partial<BaseParams>);
  return (base.onTop === true ? find(d.chassis, 'outline')!.params.thickness : 0) + (base.drop || 0);
}
// The front axle's diameter: its own where it is thinner than the rear one (HO), else the rear one's.
export const frontAxleD = (d: Design) => (d.car.frontAxleD > 0 ? d.car.frontAxleD : d.car.axleD);
export const rideClearance = (d: Design) => round(d.raid ? d.car.clearance : d.onePiece ? rideHeight(d.onePiece, d.car.rear.tyreD) : d.car.clearance - podRide(d), 3);
// How far the front axle's hole is moved up in its mounts (down when negative).
export const frontRaise = (d: Design) => { if (d.raid) return 0; const f = find(d.chassis, 'frontAxle'); return on(f) ? f.params.raise || 0 : 0; };
// How far the rear axle's hole, and the motor with it, is moved up in the pod (down when negative).
export const rearRaise = (d: Design) => { if (d.onePiece || d.raid || d.pod.imported) return 0; const f = find(d.pod, 'uprights'); return on(f) ? f.params.raise || 0 : 0; };
export function heights(d: Design): Heights {
  if (d.raid) { const m = motorOf(d), axle = d.car.rear.tyreD / 2 - d.car.clearance, shaft = axle + d.raid.motor.up; return { axle, shaft, motorBottom: shaft - m.height / 2, frontAxle: d.car.front.tyreD / 2 - d.car.clearance }; }
  if (d.onePiece) { const P = d.onePiece; return { frontAxle: P.front.height, axle: P.rear.height, shaft: P.motor.shaftH }; }
  const axle = d.car.rear.tyreD / 2 - d.car.clearance + rearRaise(d);
  const shaft = axle - d.drivetrain.offset;
  const m = motorOf(d);
  return { axle, shaft, motorBottom: shaft - m.height / 2, frontAxle: d.car.front.tyreD / 2 - d.car.clearance + frontRaise(d) };
}

// How far apart the bearing holders stand (outside to outside). A sidewinder motor lies
// between them, so they are never closer than the motor is long.
export function uprightSpread(d: Design) {
  const p = find(d.pod, 'uprights')!.params;
  if (p.tube) return tubeSpread(p);
  return motorSpread(d);
}
// With an axle tube the uprights stand where its ends are: flush with its straight ends, or with each
// socket round a ball end (the length is taken over the balls).
// The size of the hole the holder is built round: the seat, or the ball of a spherical bushing.
export const seatSize = (p: SeatParams) => (p.form === 'sphere' ? p.ballD : p.seat);
// The inner face of an upright whose outer face is at `yo`: never closer than 0.5 mm to the middle.
export const uprightInner = (yo: number, p: { thick: number }) => yo - Math.min(p.thick, yo - 0.5);
// A flange counts on a straight seat of its own (an axle tube's ends sit in the seats instead).
export const flanged = (p: SeatParams) => p.flange === true && p.form !== 'sphere' && !p.tube;
// How far a flange stands out of an upright's face on one side ('out': the wheel side, 'in': the motor side).
export const flangeProud = (p: SeatParams, at: 'out' | 'in') => (flanged(p) && !p.flangeRecess && (p.flangeAt === at || p.flangeAt === 'both') ? p.flangeT : 0);
// The faces of an upright a flange rests against: 'out' (the wheel side), 'in' (the motor side), or both.
export const flangeSides = (p: SeatParams): ('out' | 'in')[] => (p.flangeAt === 'both' ? ['out', 'in'] : [p.flangeAt]);
// The size the holder is built round: the seat or the ball, or a sunk flange when that is bigger.
export const holderSize = (p: SeatParams) => (flanged(p) && p.flangeRecess ? Math.max(seatSize(p), p.flangeD) : seatSize(p));
// Puts a bearing to work in the uprights: its seat, and its flange when it has one.
export function useBearing(p: UprightsParams, b: Bearing | null | undefined) {
  if (!b) return;
  p.seat = b.seat;
  p.flange = b.flangeD > 0 && b.flangeT > 0;
  if (p.flange) Object.assign(p, { flangeD: b.flangeD, flangeT: b.flangeT });
  // Two flanges hold the upright between them; a sunk flange cannot do that.
  if (p.flange && b.flanges === 2) Object.assign(p, { flangeAt: 'both', flangeRecess: false });
  else if (p.flangeAt === 'both') p.flangeAt = 'out';
  p.ecc = b.ecc ?? 0;
}
export const tubeSpread = (p: SeatParams) => round(p.form === 'sphere' ? p.tubeLen - p.ballW + p.thick : p.tubeLen, 3);
// The spread the motor asks for (a sidewinder's can lies between the holders).
export function motorSpread(d: Design) {
  const p = find(d.pod, 'uprights')!.params, m = motorOf(d);
  if (d.drivetrain.layout !== 'sidewinder') return p.spread;
  // Room for the can between the holders, also on the side away from the gear
  // (a long shaft pushes the motor that way).
  const clear = find(d.pod, 'motorSeat')?.params.clear ?? 0.3;
  const t = p.thick + flangeProud(p, 'in');
  return Math.max(p.spread, m.length + 2 * t + 2.8, pinionReach(m) + m.length / 2 + clear + t - 2.1);
}
// Where a sidewinder or anglewinder gear runs: outside the pod, beside the wheel.
// (An inline crown runs between the bearing holders instead; this returns null for it.)
// The drivetrain can sit either way round: the gear by the right rear wheel (+Y) or by the left one.
// Everything is worked out for the right-hand side; a left-hand drivetrain is its mirror image.
const leftHand = (d: Design) => d.drivetrain.drives === 'left';
export const asRight = (d: Design): Design => (leftHand(d) ? { ...d, drivetrain: { ...d.drivetrain, drives: 'right', shiftY: -d.drivetrain.shiftY } } : d);
// The whole pod can sit off the centre line: `sideways` on its base plate, towards the right (+) or
// the left (-). Everything is worked out for a pod on the centre line and then moved over.
export const podShift = (d: Design) => (d.pod.imported ? 0 : find(d.pod, 'base')?.params.sideways || 0);
export const unshifted = (d: Design): Design => (podShift(d) ? { ...d, pod: { ...d.pod, features: d.pod.features.map((f) => (f.type === 'base' ? { ...f, params: { ...f.params, sideways: 0 } } : f)) } } : d);
export function gearSide(d: Design): GearSide | null {
  if (d.drivetrain.layout === 'inline') return null;
  if (podShift(d)) { const r = gearSide(unshifted(d))!; return { ...r, y: r.y + podShift(d), yd: r.yd + podShift(d) }; }
  if (leftHand(d)) { const r = gearSide(asRight(d))!; return { ...r, y: -r.y, yd: -r.yd }; }
  // A gear is a toothed disc with, usually, a boss on one side. Down at the plate only the disc is in
  // the way: `yd` is its middle and `t` its thickness; `y` and `w` are the middle and width of the whole gear.
  const g = gearOf(d), shape = gearShape(g, d.drivetrain.layout), w = shape.discT + shape.bossL;
  // It starts a little clear of the bearing holder: an anglewinder's crown stands further out than a spur gear.
  // A flange standing out of the upright's wheel side pushes the gear out by its thickness.
  const up = find(d.pod, 'uprights'), proud = on(up) ? flangeProud(up.params, 'out') : 0;
  const from = uprightSpread(d) / 2 + proud + (d.drivetrain.layout === 'anglewinder' ? 2.5 : 0.3);
  return { y: from + w / 2, w, r: g.gearD / 2, yd: from + (shape.boss === 'in' ? shape.bossL : 0) + shape.discT / 2, t: shape.discT };
}
// The shape of a gear: what its gear set says, or else what such gears usually are (a spur gear: a 2 mm
// disc by the wheel with a 2 mm boss towards the bearing; a crown: 3 mm with no boss to speak of).
export function gearShape(g: Gear, layout: string) {
  const spur = layout === 'sidewinder';
  return {
    discT: Number.isFinite(g.discT) ? g.discT! : spur ? 2 : 3,
    bossL: Number.isFinite(g.bossL) ? g.bossL! : spur ? 2 : 0,
    bossD: Number.isFinite(g.bossD) ? g.bossD! : Math.min(6.5, g.gearD * 0.45),
    boss: (g.boss === 'out' ? 'out' : 'in') as 'in' | 'out',
  };
}
// How far along its shaft the pinion sits, from the motor's centre. A sidewinder's pinion is out
// near the shaft's end; an anglewinder's is pressed on close to the can (as on the measured example pod).
const pinionReach = (m: Motor, layout: string = 'sidewinder') => (layout === 'anglewinder' ? m.length / 2 + 3.5 : m.length / 2 + pinOf(m));

// Do two convex shapes, each a list of corners, overlap? (Separating-axis test.)
function shapesOverlap(a: number[][], b: number[][]) {
  for (const shape of [a, b])
    for (let i = 0; i < shape.length; i++) {
      const p = shape[i], q = shape[(i + 1) % shape.length], nx = q[1] - p[1], ny = p[0] - q[0];
      const span = (pts: number[][]) => pts.reduce<number[]>(([lo, hi], [x, y]) => { const v = x * nx + y * ny; return [Math.min(lo, v), Math.max(hi, v)]; }, [Infinity, -Infinity]);
      const [a0, a1] = span(a), [b0, b1] = span(b);
      if (a1 <= b0 || b1 <= a0) return false;
    }
  return true;
}
// The corners of a motor's can seen from above, with some play around it.
function canCorners(m: Motor, cx: number, cy: number, ux: number, uy: number, play: number) {
  const hl = m.length / 2 + play, hw = m.width / 2 + play, nx = -uy, ny = ux;
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [cx + i * hl * ux + j * hw * nx, cy + i * hl * uy + j * hw * ny]);
}
// How far out on its shaft an anglewinder's pinion sits, measured from the can's face to the pinion's middle.
// As close to the can as it will go: 3.5 mm on the measured 25° pod. A motor at a shallower angle lies
// almost across the car; its pinion sits further out, so that the can stays clear of the bearing holders.
export function pinionOut(d: Design) {
  d = asRight(unshifted(d));
  const m = motorOf(d), up = find(d.pod, 'uprights');
  const least = 3.5, most = Math.max(least, m.shaftOut - 2.5);
  if (d.drivetrain.layout !== 'anglewinder' || !on(up)) return least;
  const rad = (motorAngle(d) * Math.PI) / 180, ux = Math.sin(rad), uy = Math.cos(rad);
  const wb = d.car.wheelbase, side = gearSide(d), play = find(d.pod, 'motorSeat')?.params.clear ?? 0.3;
  const hw = holderSize(up.params) / 2 + up.params.wall, yo = uprightSpread(d) / 2, yi = yo - up.params.thick - flangeProud(up.params, 'in');
  // The two holders from above. The can already carries its own play, so they are taken as they are.
  const feet = [1, -1].map((s) => [[wb - hw, s * yi], [wb + hw, s * yi], [wb + hw, s * yo], [wb - hw, s * yo]]);
  for (let out = least; out <= most + 1e-9; out += 0.1) {
    const reach = m.length / 2 + out;
    const can = canCorners(m, wb - d.drivetrain.centre - ux * reach, side!.y - 0.4 - uy * reach, ux, uy, play);
    if (!feet.some((f) => shapesOverlap(can, f))) return round(out, 1);
  }
  return most;
}
// From the motor's centre to the middle of its pinion, along the shaft.
const reachOf = (d: Design) => (d.drivetrain.layout === 'anglewinder' ? motorOf(d).length / 2 + pinionOut(d) : pinionReach(motorOf(d), d.drivetrain.layout));

// Where the motor sits: its centre, and the angle of its shaft from the car's X axis.
// The motor is placed so that its pinion meets the gear; `centre` is how far ahead of the axle the pinion sits.
// For an anglewinder this matches the example Slot.it-type pod to within half a millimetre
// (motor centre 18.4 mm ahead of the axle and 3.5 mm to the gear's side, at 24.8°).
export function motorPlace(d: Design): MotorPlace {
  if (podShift(d)) { const r = motorPlace(unshifted(d)); return { ...r, y: r.y + podShift(d) }; }
  if (leftHand(d)) { const r = motorPlace(asRight(d)); return { x: r.x, y: r.y ? -r.y : 0, angle: r.angle ? -r.angle : 0 }; }
  const m = motorOf(d), dt = d.drivetrain, wb = d.car.wheelbase;
  if (dt.layout === 'inline')
    return { x: wb - dt.faceGap - m.length / 2 + dt.shiftX, y: dt.shiftY, angle: 0 };
  const side = gearSide(d);
  if (dt.layout === 'sidewinder')
    return { x: wb - dt.centre + dt.shiftX, y: side!.y - pinionReach(m) + dt.shiftY, angle: 90 };
  const a = motorAngle(d); // angle between the shaft and the axle
  const rad = (a * Math.PI) / 180, reach = reachOf(d);
  // The pinion lies just inside the crown's teeth; the motor's centre is back along the shaft from there.
  return { x: wb - dt.centre - Math.sin(rad) * reach + dt.shiftX, y: side!.y - 0.4 - Math.cos(rad) * reach + dt.shiftY, angle: 90 - a };
}
// How far ahead of the axle two gears put the pinion (module 0.5).
// Spur gears (sidewinder): half their diameters, less one tooth. A crown (anglewinder) is met at its rim,
// so the pinion sits half the two diameters ahead; the example pod measures 11.6 mm against 11.25.
// An anglewinder motor's angle to the rear axle, in degrees: the one you set, or else the angle
// the chosen gears are cut for (25 when the gear set names none).
export const gearAngle = (d: Design) => gearOf(d).angle || 25;
export const motorAngle = (d: Design) => (typeof d.drivetrain.angle === 'number' && Number.isFinite(d.drivetrain.angle) ? Math.min(45, Math.max(0, d.drivetrain.angle)) : gearAngle(d));
export const meshCentre = (g: Gear, layout: string = 'sidewinder') => (g.pinionD + g.gearD) / 2 - (layout === 'anglewinder' ? 0 : 1);
// The kick-ups that really bend the chassis: switched on, with an angle, and not on an imported chassis.
// `front` is true for the one that lifts the nose.
export function activeKicks(d: Design): { f: Feature<'kickup' | 'kickfront'>; front: boolean }[] {
  if (d.chassis.imported) return [];
  return ([['kickup', false], ['kickfront', true]] as const)
    .map(([type, front]) => ({ f: find(d.chassis, type), front }))
    .filter(({ f }) => on(f) && f.params.angle > 0.01) as { f: Feature<'kickup' | 'kickfront'>; front: boolean }[];
}
// The kick-up that lifts a place on the plate, if any.
export const kickedAt = (d: Design, x: number, y: number) => activeKicks(d).find(({ f, front }) => {
  const k = f.params, zh = Math.max(0.5, k.zoneHalf ?? 10);
  return (front ? x < k.fold : x > k.fold) && (k.zone === 'centre' ? Math.abs(y) <= zh : k.zone === 'sides' ? Math.abs(y) >= zh : true);
}) ?? null;
// A body mount's height above the plate: its own, or the one all share.
export const postHeight = (p: { height: number }, q: Post) => q.h ?? p.height;
export const kickActive = (d: Design) => activeKicks(d).some((k) => !k.front);
// The side profile as a height line: its points in order along the car, and the lift at any place.
// Before the first point and after the last the lift stays what it is there. Empty when it does nothing.
export function profileOf(d: Design): { points: Point[]; at(x: number): number } {
  const f = find(d.chassis, 'profile');
  const none = { points: [], at: () => 0 };
  if (!on(f) || d.chassis.imported) return none;
  const pts = f.params.points.slice().sort((a, b) => a[0] - b[0]).filter((q, i, all) => i === 0 || q[0] - all[i - 1][0] > 0.05);
  if (pts.length < 2 || pts.every((q) => Math.abs(q[1]) < 0.01)) return none;
  return {
    points: pts,
    at(x: number) {
      if (x <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++)
        if (x <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (x - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
      return pts.at(-1)![1];
    },
  };
}

// The pod's four screw points and its base rectangle, from the lugs feature.
export function podLayout(d: Design): PodLayout {
  if (podShift(d)) {
    const o = podShift(d), lay = podLayout(unshifted(d));
    return { ...lay, cy: o, points: lay.points.map(([x, y]) => [x, y + o]), seatFoot: lay.seatFoot?.map(([x, y]) => [x, y + o]) ?? null };
  }
  const imp = d.pod.imported;
  if (imp) {
    // An imported pod brings its own screw points and footprint; its rear axle lands on the car's.
    const off = d.car.wheelbase - imp.axleX;
    return { points: imp.mounts.map(([x, y]) => [x + off, y]), x0: imp.box[0] + off, x1: imp.box[1] + off, width: imp.box[2], off, imported: true, cy: 0 };
  }
  const lugs = find(d.pod, 'lugs')!.params, base = find(d.pod, 'base')!.params;
  const rearX = d.car.wheelbase + lugs.rearBehindAxle, frontX = rearX - lugs.patternX;
  const hy = lugs.patternY / 2, fy = podPivot(d) ? 0.005 : lugs.frontY > 0 ? lugs.frontY / 2 : hy, bar = axleBar(d);
  const m = motorOf(d), place = motorPlace(d);
  const rad = (place.angle * Math.PI) / 180;
  const seat = find(d.pod, 'motorSeat')?.params ?? { wall: 2, clear: 0.3 };
  const up = find(d.pod, 'uprights');
  // The base carries the bearing holders, so it is at least as wide and as long as they are.
  // The narrow part of the base; a motor that lies across the car widens it locally (see `seatFoot`).
  const width = Math.max(base.width, on(up) ? uprightSpread(d) : 0);
  // The motor seat's footprint: the motor plus play and wall, turned as the motor is.
  const half = [m.length / 2 + seat.clear + seat.wall, m.width / 2 + seat.clear + seat.wall];
  // A sliding motor's seat is wider across the motor by as far as it slides.
  const gp = gearPlaces(d), slide = gp?.mode === 'motor' ? [gp.lo, gp.hi] : [0, 0];
  const seatFoot = d.drivetrain.layout === 'inline' || !on(find(d.pod, 'motorSeat')) ? null
    : [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => { const v = b * half[1] + (b > 0 ? slide[1] : slide[0]); return [place.x + Math.cos(rad) * a * half[0] - Math.sin(rad) * v, place.y + Math.sin(rad) * a * half[0] + Math.cos(rad) * v]; });
  const behind = (on(up) ? holderSize(up.params) / 2 + up.params.wall + 0.1 : 0) + (gp?.mode === 'axle' ? Math.max(0, gp.hi) : 0);
  return {
    points: [[frontX, fy], [frontX, -fy], [rearX, hy], [rearX, -hy]],
    x0: frontX + 3,
    // With a loose axle bar the floor ends just behind the axle: the pod's tail lies on the plate from there.
    x1: bar ? d.car.wheelbase + Math.min(2.5, Math.max(1, lugs.rearBehindAxle - lugs.lugD / 2 - 1)) : Math.max(rearX - 3, d.car.wheelbase + behind),
    width,
    cy: 0, // the middle of the pod across the car
    seatFoot,
    widest: seatFoot ? Math.max(width, 2 * Math.max(...seatFoot.map((q) => Math.abs(q[1])))) : width,
  };
}

// Where a front stub axle ends, from the centre line, when each front wheel has its own; null for one through axle.
export function frontStub(d: Design) {
  const f = find(d.chassis, 'frontAxle');
  if (on(f) && f.params.mount === 'steer') return Math.max(1, f.params.kpY - 3.6);
  if (on(f) && f.params.independent && f.params.mount === 'bearing') return Math.max(0.3, frontStubs(d)!.inner);
  return on(f) && f.params.independent && f.params.mount === 'bracket' ? Math.max(1, f.params.spread / 2 - Math.max(f.params.thick, 5) / 2 - 1) : null;
}
// The middle of a closed mesh's weight and its volume: { x, y, z, volume }.
export function centroidOf(mesh: { positions: ArrayLike<number>; indices: ArrayLike<number> }) {
  const p = mesh.positions, t = mesh.indices;
  let vol = 0, cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    const v = (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6;
    vol += v; cx += v * (p[a] + p[b] + p[c]) / 4; cy += v * (p[a + 1] + p[b + 1] + p[c + 1]) / 4; cz += v * (p[a + 2] + p[b + 2] + p[c + 2]) / 4;
  }
  return vol ? { x: cx / vol, y: cy / vol, z: cz / vol, volume: Math.abs(vol) } : { x: 0, y: 0, z: 0, volume: 0 };
}
// What the printed parts and the weights you add come to, and where their centre of gravity lies.
// (The bought parts are not in it: motor, wheels, axles, gears, guide, body.)
export function balance(d: Design, built: Built) {
  const density = (MATERIALS as Record<string, Material>)[d.printer.material]?.density ?? 1.24, items: { g: number; x: number; y: number; z: number }[] = [];
  // A one-piece chassis, or one with its motor mount built in, has no pod of its own.
  for (const mesh of [built.chassis, built.pod].filter(Boolean) as BuiltMesh[]) { const c = centroidOf(mesh); items.push({ g: (c.volume / 1000) * density, x: c.x, y: c.y, z: c.z }); }
  const printed = items.reduce((t, i) => t + i.g, 0), zTop = rideClearance(d) + (d.raid ? d.raid.floor.t : d.onePiece ? d.onePiece.plate.panT : find(d.chassis, 'outline')!.params.thickness);
  for (const f of d.onePiece || d.raid ? [] : d.chassis.features.filter((x): x is Feature<'holder'> => x.type === 'holder' && on(x) && x.params.mass > 0))
    for (const s of f.params.mirror && Math.abs(f.params.side) > 0.01 ? [1, -1] : [1]) items.push({ g: f.params.mass, x: f.params.along, y: s * f.params.side, z: zTop });
  const total = items.reduce((t, i) => t + i.g, 0) || 1, at = (k: 'x' | 'y' | 'z') => items.reduce((t, i) => t + i.g * i[k], 0) / total;
  return { printed, added: total - printed, total, x: at('x'), y: at('y'), z: at('z'), share: (at('x') / d.car.wheelbase) * 100 };
}
// The bought parts shown as a preview: wheels, axles, motor, gears and guide.
// Boxes and cylinders in the car frame; `z` values are above the track.
export function partsLayout(d: Design): PartsLayout {
  if (d.raid) return raidParts(d);
  if (d.onePiece) return onePieceParts(d);
  if (drivenFront(d)) return turnedParts(d);
  const h = heights(d), z0 = d.car.clearance, wb = d.car.wheelbase, m = motorOf(d), g = gearOf(d), place = motorPlace(d);
  const guide = find(d.chassis, 'guide'), up = find(d.pod, 'uprights');
  const rad = (place.angle * Math.PI) / 180, ux = Math.cos(rad), uy = Math.sin(rad);
  const tip = m.length / 2 + m.shaftOut, reach = reachOf(d);
  const out = ({
    wheels: [] as PartsLayout['wheels'],
    axles: [
      // With a stub axle per wheel, each ends just inside its bracket.
      { x: find(d.chassis, 'frontAxle')?.params.along ?? 0, z: z0 + h.frontAxle, half: d.car.front.inOut + d.car.front.tyreW / 2, d: frontAxleD(d), inner: frontStub(d), camber: frontStubs(d)?.camber ?? 0, pivot: frontStubs(d)?.pivot ?? 0 },
      { x: wb, z: z0 + h.axle, half: d.car.rear.inOut + d.car.rear.tyreW / 2, d: d.car.axleD },
    ],
    motor: { ...place, z: z0 + h.shaft, length: m.length, width: m.width, height: m.height },
    shaft: { x0: place.x, y0: place.y, x1: place.x + ux * tip, y1: place.y + uy * tip, z: z0 + h.shaft, d: m.shaftD },
    pinion: { x: place.x + ux * reach, y: place.y + uy * reach, z: z0 + h.shaft, angle: place.angle, d: g.pinionD, length: 5 },
    gear: null,
    guide: on(guide) ? { x: guide.params.along, y: guide.params.side, length: guideOf(d, guide.params.guide)?.bladeL ?? 21 } : null,
    // Pickup shoes, riding on the rails.
    shoes: (() => { const f = d.chassis.features.find((x): x is Feature<'shoes'> => x.type === 'shoes'); if (!on(f)) return []; const p = f.params; return [1, -1].map((s) => ({ x: p.along + p.shoeL / 2, y: s * p.side, length: p.shoeL, width: p.shoeW, z: (d.track?.railH ?? 0) + 0.15 })); })(),
  }) as PartsLayout;
  out.tabs = tabBoxes(d, out.motor, m, d.drivetrain.reverse === true);
  const lean = frontStubs(d);
  for (const [x, w] of [[0, d.car.front], [wb, d.car.rear]] as const)
    for (const s of [1, -1]) out.wheels.push({ x, y: s * w.inOut, z: w.tyreD / 2 + (x === 0 ? frontRaise(d) : rearRaise(d)), d: w.tyreD, w: w.tyreW, ...(x === 0 && lean?.camber ? { tilt: s * lean.camber, py: s * lean.pivot, pz: z0 + h.frontAxle } : {}) });
  // The gear sits on the rear axle: beside the pinion (inline), or by a bearing holder.
  const side = gearSide(d);
  // A spur gear is shown as it is: a thin toothed disc by the wheel and a narrow boss that points in to the bearing.
  out.gear = { x: wb, y: side ? side.yd : (leftHand(d) ? -1 : 1) * (g.pinionD / 2 + 1.9) + podShift(d), z: z0 + h.axle, d: g.gearD, width: side ? side.t : 4 };
  // The bearings or bushings in the uprights, and an axle tube between them.
  out.bushes = [];
  if (on(up) && !d.pod.imported) {
    const p = up.params, yo = uprightSpread(d) / 2, yc = yo - p.thick / 2, o = podShift(d), z = z0 + h.axle;
    const ball = p.form === 'sphere', b = bearingOf(d, p.bearing);
    if (p.tube) out.bushes.push({ x: wb, y: o, z, d: p.tubeD, w: 2 * yc });
    for (const s of [1, -1]) out.bushes.push(ball ? { x: wb, y: o + s * yc, z, d: p.ballD, w: p.ballW } : p.tube ? { x: wb, y: o + s * yc, z, d: p.seat, w: p.thick } : { x: wb, y: o + s * yc, z, d: p.seat, w: Math.min(p.thick, b?.width ?? p.thick) });
    // A flange against one face of each upright: in a recess in the face, or standing out of it.
    if (flanged(p)) for (const at of flangeSides(p)) {
      const face = at === 'in' ? uprightInner(yo, p) : yo, into = at === 'in' ? 1 : -1, t = p.flangeT;
      const mid = face + (p.flangeRecess ? into : -into) * t / 2;
      for (const s of [1, -1]) out.bushes.push({ x: wb, y: o + s * mid, z, d: p.flangeD, w: t, flange: true });
    }
  }
  // The front bearings, in their uprights.
  const fb = frontBearings(d);
  if (fb) {
    const z = z0 + h.frontAxle, yc = fb.spread / 2, half = fb.bThick / 2, b = bearingOf(d, fb.bearing);
    if (frontTube(fb)) out.bushes.push({ x: fb.along, y: 0, z, d: fb.tubeD, w: 2 * yc });
    for (const s of [1, -1]) out.bushes.push(fb.form === 'sphere' ? { x: fb.along, y: s * yc, z, d: fb.ballD, w: fb.ballW } : { x: fb.along, y: s * yc, z, d: fb.seat, w: frontTube(fb) ? fb.bThick : Math.min(fb.bThick, b?.width ?? fb.bThick), ...(fb.independent && fb.camber ? { tilt: s * fb.camber, py: s * yc, pz: z } : {}) });
    if (flanged(fb)) for (const at of flangeSides(fb)) {
      const face = at === 'in' ? yc - half : yc + half, into = at === 'in' ? 1 : -1, t = fb.flangeT, mid = face + (fb.flangeRecess ? into : -into) * t / 2;
      for (const s of [1, -1]) out.bushes.push({ x: fb.along, y: s * mid, z, d: fb.flangeD, w: t, flange: true, ...(fb.independent && fb.camber ? { tilt: s * fb.camber, py: s * yc, pz: z } : {}) });
    }
  }
  out.gearBoss = null;
  if (side && side.t < side.w - 0.01) {
    const s = Math.sign(side.yd - side.y) || 1, from = side.y - (s * side.w) / 2, to = side.yd - (s * side.t) / 2;
    out.gearBoss = { x: wb, y: (from + to) / 2, z: z0 + h.axle, d: Math.min(gearShape(g, d.drivetrain.layout).bossD, g.gearD - 1), width: Math.abs(to - from) };
  }
  driveParts(d, out);
  backParts(d, out);
  return out;
}
// The second shaft out of the endbell, pointing away from the main one.
function backParts(d: Design, out: PartsLayout) {
  const b = backShaft(d);
  if (!b) return;
  const s = out.shaft, L = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) || 1, ux = (s.x1 - s.x0) / L, uy = (s.y1 - s.y0) / L, c = out.motor;
  out.back = { x0: c.x - ux * b.from, y0: c.y - uy * b.from, x1: c.x - ux * b.to, y1: c.y - uy * b.to, z: s.z, d: s.d };
}
// The second shaft along the motor's axis, from its centre: from the endbell to the shaft's end. None on a
// four-wheel drive by shaft, whose second shaft is the drive's own (Pod › Drivetrain › Front crown and shaft).
export function backShaft(d: Design) {
  const dt = d.drivetrain;
  if (d.onePiece || d.raid || d.pod.imported || shaftFour(d) || !(dt.backLen > 0)) return null;
  const m = libraryMotor(d), out = dt.backLen + (dt.shaftFrom === 'back' ? seatWall(d) : 0);
  return { from: m.length / 2, to: m.length / 2 + out, out };
}

// ------------------------------------------------------------ drive layouts (drive.ts)
// Which of them a design uses. None works with a one-piece chassis or an imported pod.
const ownPod = (d: Design) => !d.onePiece && !d.raid && !d.pod.imported;
// Front-wheel drive: the pod is turned round onto the front axle, the rear wheels roll in the axle bracket.
export const drivenFront = (d: Design) => ownPod(d) && d.drivetrain.driven === 'front';
// A motor up front, driving the rear crown through a long shaft.
export const frontMotor = (d: Design) => ownPod(d) && d.drivetrain.motorAt === 'front' && d.drivetrain.driven !== 'front';
// Four-wheel drive, by a toothed belt from the rear axle to the front one, or by a second shaft to a front crown.
export const beltDrive = (d: Design) => ownPod(d) && d.drivetrain.driven === 'both' && d.drivetrain.fourBy === 'belt';
export const shaftFour = (d: Design) => ownPod(d) && d.drivetrain.driven === 'both' && d.drivetrain.fourBy === 'shaft';
// A drive shaft runs in line with the car, so these take an inline motor.
export const needsInline = (d: Design) => (d.drivetrain.motorAt === 'front' && d.drivetrain.driven !== 'front') || (d.drivetrain.driven === 'both' && d.drivetrain.fourBy === 'shaft');
// The design as the pod sees it. With front drive, the car turned end for end: its front wheels are the pod's,
// and the axle bracket carries the rear ones. The pod is worked out in that frame (the driven axle at the
// wheelbase) and turned round onto the front axle (podToCar).
export function podDesign(d: Design): Design {
  if (!drivenFront(d)) return d;
  return { ...d, car: { ...d.car, front: d.car.rear, rear: d.car.front }, drivetrain: { ...d.drivetrain, driven: 'rear', motorAt: 'pod' } };
}
// A point of the pod's frame in the car: turned half round about the middle of the wheelbase for front drive.
export const podToCar = (d: Design, x: number, y: number): [number, number] => (drivenFront(d) ? [d.car.wheelbase - x, -y] : [x, y]);
// Where the axle bracket stands along the car: at the front axle, or with front drive at the rear one.
export const bracketX = (d: Design, along: number) => (drivenFront(d) ? d.car.wheelbase - along : along);

// The drive shaft from a motor up front back to the rear pinion. Heights are above the chassis's underside.
export function shaftLayout(d: Design) {
  if (!frontMotor(d)) return null;
  const p = d.drivetrain.shaft, m = motorOf(d), h = heights(d), inPod = motorPlace(d);
  // The pinion stays where an inline motor in the pod would put it, so it meshes with the crown as before.
  const pinX = inPod.x + m.length / 2 + pinOf(m), y = inPod.y;
  const motor = { x: p.motorX, y }, tip = p.motorX + m.length / 2 + m.shaftOut;
  const coupler = [tip - p.couplerL / 2, tip + p.couplerL / 2], shaft = [tip, pinX + 2.5 + p.overhang];
  const block = p.pinionBlock === 'none' ? null : pinX - 2.5 - p.pinionGap - p.thick / 2;
  return { p, motor, pinX, y, z: h.shaft, tip, coupler, shaft, length: shaft[1] - shaft[0], block, blockIn: p.pinionBlock === 'none' ? null : p.pinionBlock, supports: p.supports.slice() };
}
// Four-wheel drive by shaft: a second shaft out of the motor's endbell, forward to a pinion and a crown on the
// front axle. The front pinion sits as far behind the front axle as the rear one sits ahead of the rear axle, and
// its crown on the other side of the shaft, so the front wheels turn the same way as the rear ones.
export function frontShaftLayout(d: Design) {
  if (!shaftFour(d)) return null;
  const dt = d.drivetrain, p = dt.shaft, f = dt.front4, m = motorOf(d), h = heights(d), wb = d.car.wheelbase;
  const fm = shaftLayout(d), inPod = motorPlace(d), mx = fm ? fm.motor.x : inPod.x, y = fm ? fm.y : inPod.y;
  const rearPin = inPod.x + m.length / 2 + pinOf(m), ahead = wb - rearPin;
  const fa = find(d.chassis, 'frontAxle'), ax = on(fa) ? fa.params.along : 0;
  const g = (f.gear && gearsFor(d, 'inline').find((x) => x.id === f.gear)) || gearOf(d), rg = gearOf(d);
  const pinX = ax + ahead, tip = mx - m.length / 2 - p.backOut;
  const side = (dt.drives === 'left' ? -1 : 1), crownY = y - side * (g.pinionD / 2 + 1.9);
  const coupler = [tip - p.couplerL / 2, tip + p.couplerL / 2], shaft = [pinX - 2.5 - p.overhang, tip];
  // The front axle turns this many times for each turn of the rear one.
  const turns = (rg.gearT / rg.pinionT) / (g.gearT / g.pinionT);
  return { g, pinX, y, z: h.shaft, tip, coupler, shaft, length: shaft[1] - shaft[0], crown: { x: ax, y: crownY, z: h.frontAxle, d: g.gearD }, offset: h.frontAxle - h.shaft,
    block: pinX + 2.5 + f.pinionGap + p.thick / 2, supports: f.supports.slice(), turns, over: overdrive(turns, d.car.front.tyreD, d.car.rear.tyreD) };
}
// Four-wheel drive by belt: a pulley on each axle, in line down one side of the car, as far out as both wheels allow.
export function beltLayout(d: Design) {
  if (!beltDrive(d)) return null;
  const b = d.drivetrain.belt, h = heights(d), wb = d.car.wheelbase, s = b.side === 'left' ? -1 : 1;
  const out = (w: Wheel) => w.inOut - w.tyreW / 2 - b.inset - b.pulleyW / 2;
  const y = s * Math.min(out(d.car.rear), out(d.car.front));
  const fa = find(d.chassis, 'frontAxle'), ax = on(fa) ? fa.params.along : 0;
  const rd = pitchD(b.rearTeeth, b.pitch), fd = pitchD(b.frontTeeth, b.pitch);
  const rear = { x: wb, z: h.axle, d: rd }, front = { x: ax, z: h.frontAxle, d: fd };
  const c = Math.hypot(rear.x - front.x, rear.z - front.z), length = beltLength(rd, fd, c), need = length / b.pitch;
  const fit = b.teeth > 0 ? b.teeth : Math.round(need), turns = b.rearTeeth / b.frontTeeth;
  return { b, y, s, rear, front, c, length, need, fit, off: (fit - need) * b.pitch, turns, over: overdrive(turns, d.car.front.tyreD, d.car.rear.tyreD) };
}

// Starting values when a drive layout is picked, so that it builds and meshes as it comes. Returns what it did,
// to tell the user; every value stays a setting.
export function startDrive(d: Design): string[] {
  const dt = d.drivetrain, said: string[] = [], fa = find(d.chassis, 'frontAxle');
  if (needsInline(d) && dt.layout !== 'inline') { dt.layout = 'inline'; dt.gear = gearsFor(d)[0].id; said.push('the motor is inline, for the drive shaft'); }
  if (!ownPod(d)) return said;
  // Front drive: the driven front wheels get the bigger tyres, so the motor clears the track.
  if (drivenFront(d) && d.car.front.tyreD < d.car.rear.tyreD) { [d.car.front, d.car.rear] = [d.car.rear, d.car.front]; said.push('the front and rear wheels swapped sizes, so the driven front ones are the bigger'); }
  const fm = shaftLayout(d);
  // A motor back in the pod: the pod is long enough for its seat again.
  if (!fm) {
    const dq = podDesign(d), lugs = find(d.pod, 'lugs')!.params, lay = podLayout(dq), sp = find(dq.pod, 'motorSeat')?.params, pl = motorPlace(dq), m = motorOf(d);
    const back = lay.seatFoot ? Math.min(...lay.seatFoot.map((q) => q[0])) : pl.x - m.length / 2 - (sp?.clear ?? 0.3) - (sp?.wall ?? 2);
    const need = round(d.car.wheelbase + lugs.rearBehindAxle - back + 3, 1);
    if (lugs.patternX < need - 0.05) { lugs.patternX = Math.max(need, find(newDesign(d.scale).pod, 'lugs')!.params.patternX); said.push('the pod is long enough for its motor again'); }
  }
  if (fm) {
    // The pod holds only the rear axle and the pinion block: as short as that, so the shaft runs free ahead of it.
    const p = fm.p, lugs = find(d.pod, 'lugs')!.params, wb = d.car.wheelbase;
    const podFront = (fm.block !== null && fm.blockIn === 'pod' ? fm.block - p.thick / 2 : fm.pinX - 2.5) - 3;
    lugs.patternX = round(Math.max(12, wb + lugs.rearBehindAxle - podFront + 3), 1);
    // Supports spread evenly along the free shaft, no further apart than the shaft stays stiff.
    const gap = (find(d.chassis, 'podOpening')?.params.gap ?? 0.5) + 2.5, from = fm.coupler[1] + p.thick / 2 + 1, to = podFront - gap - p.thick / 2;
    const n = to > from ? Math.max(1, Math.ceil((to - from + 1) / (20 * p.shaftD))) : 0;
    p.supports = Array.from({ length: n }, (_, i) => round(n === 1 ? (from + to) / 2 : from + ((to - from) * i) / (n - 1), 1));
    said.push(`the pod is shortened to the rear axle and the pinion block, with ${n} shaft support${n === 1 ? '' : 's'} ahead of it`);
  }
  const fs = frontShaftLayout(d);
  if (fs && on(fa)) {
    fa.params.independent = false;
    const need = round(dt.offset - fs.offset, 2);
    if (Math.abs(need) > 0.01) { fa.params.raise = round((fa.params.raise || 0) + need, 2); said.push(`the front axle moved ${Math.abs(need).toFixed(2)} mm ${need > 0 ? 'up' : 'down'} in its mounts, so the front crown meets its pinion`); }
    const sp = d.drivetrain.shaft, m = motorOf(d), back = (fm ? fm.motor.x : motorPlace(d).x) - m.length / 2;
    const from = fs.block + sp.thick + 2, to = (fm ? back : podLayout(d).x0) - sp.thick - 3;
    d.drivetrain.front4.supports = to > from + 10 ? [round((from + to) / 2, 1)] : [];
  }
  if (beltLayout(d) && on(fa)) {
    fa.params.independent = false;
    const b = d.drivetrain.belt;
    // The belt goes on the side away from a side gear.
    const gs = gearSide(d);
    if (gs && Math.sign(gs.y) === (b.side === 'left' ? -1 : 1)) { b.side = b.side === 'left' ? 'right' : 'left'; said.push('the belt runs on the side away from the gear'); }
    // The rear pulley stands clear of the pod's uprights (a sidewinder's stand far apart): less inset if need be.
    const up = find(d.pod, 'uprights');
    if (on(up)) {
      const q = beltLayout(d)!, need = uprightSpread(d) / 2 + flangeProud(up.params, 'out') - podShift(d) * Math.sign(q.y) + 0.3;
      const short = need - (Math.abs(q.y) - b.pulleyW / 2 - b.room);
      if (short > 0.01 && b.inset > 0) { b.inset = round(Math.max(0, b.inset - short), 2); said.push('the pulleys moved out, clear of the pod’s uprights'); }
    }
    // The front mounts stand clear of the front pulley.
    const bl = beltLayout(d)!, t = fa.params.mount !== 'bracket' ? fa.params.bThick : fa.params.thick, edge = Math.abs(bl.y) - b.pulleyW / 2 - b.room - 0.3;
    if (fa.params.spread / 2 + t / 2 > edge) { fa.params.spread = round(Math.max(8, 2 * (edge - t / 2)), 1); said.push('the front axle mounts moved in, to make room for the pulley'); }
    b.tensAt = round(d.car.wheelbase / 2, 1);
    // The front pulley that runs the front wheels the least faster than the rear ones.
    for (let n = 60; n >= 6; n--) if (overdrive(b.rearTeeth / n, d.car.front.tyreD, d.car.rear.tyreD) >= 0) { if (n !== b.frontTeeth) { b.frontTeeth = n; said.push(`a ${n}-tooth front pulley runs the front ${overdrive(b.rearTeeth / n, d.car.front.tyreD, d.car.rear.tyreD).toFixed(1)} % faster than the rear`); } break; }
  }
  return said;
}

// The drive layouts' parts in the preview: the motor moved up front, its shafts, the front crown, the pulleys and the belt.
function driveParts(d: Design, out: PartsLayout) {
  const z0 = d.car.clearance, m = motorOf(d), rods: NonNullable<PartsLayout['rods']> = [], discs: NonNullable<PartsLayout['discs']> = [];
  const fm = shaftLayout(d), fs = frontShaftLayout(d), bl = beltLayout(d);
  if (fm) {
    const z = z0 + fm.z;
    out.motor = { ...out.motor, x: fm.motor.x, y: fm.y, angle: 0 };
    out.shaft = { x0: fm.motor.x, y0: fm.y, x1: fm.tip, y1: fm.y, z, d: m.shaftD };
    out.tabs = tabBoxes(d, out.motor, m, false);
    rods.push({ x0: fm.shaft[0], x1: fm.shaft[1], y: fm.y, z, d: fm.p.shaftD }, { x0: fm.coupler[0], x1: fm.coupler[1], y: fm.y, z, d: fm.p.couplerD });
  }
  if (fs) {
    const z = z0 + fs.z, p = d.drivetrain.shaft;
    rods.push({ x0: fs.shaft[0], x1: fs.shaft[1], y: fs.y, z, d: p.shaftD }, { x0: fs.coupler[0], x1: fs.coupler[1], y: fs.y, z, d: p.couplerD }, { x0: fs.pinX - 2.5, x1: fs.pinX + 2.5, y: fs.y, z, d: fs.g.pinionD });
    discs.push({ x: fs.crown.x, y: fs.crown.y, z: z0 + fs.crown.z, d: fs.crown.d, w: 3 });
  }
  if (bl) {
    const b = bl.b;
    for (const q of [bl.rear, bl.front]) discs.push({ x: q.x, y: bl.y, z: z0 + q.z, d: q.d + 2 * b.flange, w: b.pulleyW });
    // The belt's two runs, top and bottom, from pulley to pulley.
    for (const sgn of [1, -1]) rods.push({ x0: bl.front.x, x1: bl.rear.x, y: bl.y, z: z0 + (bl.front.z + bl.rear.z) / 2 + sgn * ((bl.front.d + bl.rear.d) / 4 + b.beltT / 2), d: b.beltT });
    const t = beltTensioner(d);
    if (t) discs.push({ x: t.x, y: bl.y, z: z0 + t.z, d: b.tensD, w: b.beltW + 0.6 });
  }
  if (rods.length) out.rods = rods;
  if (discs.length) out.discs = discs;
}
// A tensioner: a roller pressing 0.5 mm down onto the belt's upper run, on a pin across the car held by a post beside the belt.
export function beltTensioner(d: Design) {
  const bl = beltLayout(d);
  if (!bl || !bl.b.tensioner) return null;
  const b = bl.b, k = (b.tensAt - bl.front.x) / ((bl.rear.x - bl.front.x) || 1);
  const run = bl.front.z + (bl.rear.z - bl.front.z) * k + (bl.front.d + (bl.rear.d - bl.front.d) * k) / 2 + b.beltT;
  return { x: b.tensAt, z: run + b.tensD / 2 - 0.5 };
}
// The motor's shaft past its pinion, along the shaft from the motor's centre (null when there is none, or the
// motor sits up front and its shaft goes into the coupler).
export function shaftTail(d: Design) {
  if (d.onePiece || d.raid || d.pod.imported || frontMotor(d)) return null;
  const q = podDesign(d), m = motorOf(q), from = reachOf(q) + 2.5, to = m.length / 2 + m.shaftOut;
  return to - from > 0.05 ? { from, to } : null;
}
// The same in the car: from the pinion's back end to the shaft's end, and how high.
export function shaftTailInCar(d: Design) {
  if (!shaftTail(d)) return null;
  const p = partsLayout(d), dx = p.shaft.x1 - p.shaft.x0, dy = p.shaft.y1 - p.shaft.y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  return { x0: p.pinion.x + ux * 2.5, y0: p.pinion.y + uy * 2.5, x1: p.shaft.x1, y1: p.shaft.y1, ux, uy, z: p.shaft.z, d: p.shaft.d };
}
// The preview of a front-drive car: the pod's parts worked out with the car turned end for end, and turned back.
function turnedParts(d: Design): PartsLayout {
  const p = partsLayout(podDesign(d)), wb = d.car.wheelbase, X = (x: number) => wb - x, real = partsLayout({ ...d, drivetrain: { ...d.drivetrain, driven: 'rear', motorAt: 'pod' } });
  const turn = <T extends { x: number; y: number }>(q: T) => ({ ...q, x: X(q.x), y: -q.y });
  return {
    wheels: p.wheels.map((w) => ({ ...turn(w), ...(w.tilt ? { tilt: -w.tilt, py: -w.py! } : {}) })),
    axles: p.axles.map((a) => ({ ...a, x: X(a.x) })),
    motor: { ...turn(p.motor), angle: p.motor.angle + 180 },
    shaft: { ...p.shaft, x0: X(p.shaft.x0), y0: -p.shaft.y0, x1: X(p.shaft.x1), y1: -p.shaft.y1 },
    ...(p.back ? { back: { ...p.back, x0: X(p.back.x0), y0: -p.back.y0, x1: X(p.back.x1), y1: -p.back.y1 } } : {}),
    pinion: { ...turn(p.pinion), angle: p.pinion.angle + 180 },
    gear: p.gear && turn(p.gear),
    guide: real.guide, shoes: real.shoes,
    bushes: p.bushes.map((b) => ({ ...turn(b), ...(b.tilt ? { tilt: -b.tilt, py: -b.py! } : {}) })),
    gearBoss: p.gearBoss && turn(p.gearBoss),
    tabs: p.tabs.map((t) => ({ ...turn(t), angle: t.angle + 180 })),
  };
}

// The motor's own shaft: the pinion on it, and where its end goes.
function shaftChecks(d: Design, s: Summary, add: AddCheck) {
  if (d.onePiece || d.raid || d.pod.imported) return;
  const dt = d.drivetrain, m = motorOf(d), pin = m.pinionAt ?? m.shaftOut - 2.5, set = typeof dt.shaftLen === 'number' || typeof dt.pinionOn === 'number';
  const anglewinder = dt.layout === 'anglewinder';
  const fm = frontMotor(d);
  if (!anglewinder && !fm && typeof dt.pinionOn === 'number') {
    if (pin + 2.5 > m.shaftOut + 0.01) add(false, 'The pinion runs off the end of the shaft', `Its middle sits ${pin.toFixed(1)} mm out on a ${m.shaftOut.toFixed(1)} mm shaft: half the pinion hangs past the end. Move it in, or set a longer shaft (Pod › Drivetrain › Motor and gears).`);
    else if (pin - 2.5 < m.bossL - 0.01) add(false, 'The pinion is pressed against the motor', `Its back end would sit inside the motor's front boss (${m.bossL} mm proud of the can). Move it out along the shaft (Pod › Drivetrain › Motor and gears).`);
  }
  const tail = shaftTail(d);
  if (tail) {
    const q = podDesign(d), parts = partsLayout(q), hq = heights(q), wb = q.car.wheelbase, rear = q.car.rear, room = dt.tipRoom;
    const tip = { x: parts.shaft.x1, y: parts.shaft.y1 }, r = m.shaftD / 2 + room;
    const wheel = drivenFront(d) ? 'front' : 'rear';
    // Inline: the shaft runs on under the axle. It needs to pass under it, with its room.
    if (dt.layout === 'inline' && tip.x > wb - q.car.axleD / 2 - r) {
      const gap = hq.axle - hq.shaft - q.car.axleD / 2 - m.shaftD / 2;
      if (gap < room - 1e-6) add(false, `The motor's shaft runs into the ${wheel} axle`, `Its end reaches ${(tip.x - wb).toFixed(1)} mm past the axle's middle, but passes only ${gap.toFixed(2)} mm under it (${room} mm wanted). Shorten the shaft, raise the offset (axle above shaft), or move the motor forward (Motor face to axle).`);
    }
    // Across the car: the end must stay inside the wheel it points at.
    // (Only for a shaft or pinion set here: the library's lengths are as the makers fit them.)
    if (dt.layout !== 'inline' && set) {
      const inner = rear.inOut - rear.tyreW / 2, near = Math.hypot(tip.x - wb, hq.shaft - hq.axle) < rear.tyreD / 2;
      if (near && Math.abs(tip.y) + r > inner - 0.3) add(false, `The motor's shaft reaches the ${wheel} wheel`, `Its end comes ${(Math.abs(tip.y) - inner).toFixed(1)} mm from the inside of the wheel (Car › Wheels). Shorten the shaft, or move the motor away from that side.`);
    }
    // Along the car: past the end of the chassis.
    const c = shaftTailInCar(d)!, x = c.x1;
    if (x > s.maxX + 0.01 || x < s.minX - 0.01) add(false, 'The motor’s shaft sticks out past the chassis', `Its end is ${(x > s.maxX ? x - s.maxX : s.minX - x).toFixed(1)} mm past the ${x > s.maxX ? 'back' : 'nose'} of the chassis. Shorten it, or move the motor.`, true);
  }
  // A second shaft out of the endbell, pointing the other way.
  const bs = backShaft(d);
  if (bs) {
    const q = podDesign(d), parts = partsLayout(q), hq = heights(q), wb = q.car.wheelbase, room = dt.tipRoom, b = parts.back!;
    const r = m.shaftD / 2 + room, other = drivenFront(d) ? 'rear' : 'front', wheel = drivenFront(d) ? 'front' : 'rear';
    if (dt.layout === 'inline' || fm) {
      const ax = parts.axles[0], fd = ax.d;
      if (Math.min(b.x0, b.x1) < ax.x + fd / 2 + r && Math.max(b.x0, b.x1) > ax.x - fd / 2 - r) {
        const gap = Math.abs(hq.frontAxle - hq.shaft) - fd / 2 - m.shaftD / 2;
        if (gap < room - 1e-6) add(false, `The motor's back shaft runs into the ${other} axle`, `The shaft out of the endbell reaches the ${other} axle and passes only ${gap.toFixed(2)} mm from it (${room} mm wanted). Shorten it (Pod › Drivetrain › Motor and gears).`);
      }
    } else {
      const rear = q.car.rear, inner = rear.inOut - rear.tyreW / 2, near = Math.hypot(b.x1 - wb, hq.shaft - hq.axle) < rear.tyreD / 2;
      if (near && Math.abs(b.y1) + r > inner - 0.3) add(false, `The motor's back shaft reaches the ${wheel} wheel`, `Its end comes ${(Math.abs(b.y1) - inner).toFixed(1)} mm from the inside of the wheel on the far side from the gear. Shorten it, or move the motor.`);
    }
    const c = partsLayout(d).back!, x = c.x1;
    if (x > s.maxX + 0.01 || x < s.minX - 0.01) add(false, 'The motor’s back shaft sticks out past the chassis', `Its end is ${(x > s.maxX ? x - s.maxX : s.minX - x).toFixed(1)} mm past the ${x > s.maxX ? 'back' : 'nose'} of the chassis. Shorten it, or move the motor.`, true);
    add(true, `Motor back shaft ${bs.out.toFixed(1)} mm out of the endbell`, `${dt.shaftFrom === 'back' ? `${dt.backLen.toFixed(1)} mm from the back of the bulkhead. ` : ''}It turns in a channel kept free through the pod and the chassis.`);
  }
  if (set) {
    const back = dt.shaftFrom === 'back', wall = find(d.pod, 'motorSeat')?.params.wall ?? 0;
    const past = tail ? tail.to - tail.from : 0;
    const said = [`The library's motor has ${(m.libShaft ?? m.shaftOut).toFixed(1)} mm.`];
    if (back) said.unshift(`${(m.shaftOut - wall).toFixed(1)} mm from the back of the ${wall} mm bulkhead.`);
    if (!anglewinder && !fm) said.push(`The pinion's middle sits ${pin.toFixed(1)} mm out.`);
    if (past > 0.05) said.push(`The shaft runs ${past.toFixed(1)} mm past the pinion, in a channel kept free for it.`);
    add(true, `Motor shaft ${m.shaftOut.toFixed(1)} mm out of the can`, said.join(' '));
  }
}

// The checks the drive layouts bring.
function driveChecks(d: Design, add: AddCheck) {
  const dt = d.drivetrain, wb = d.car.wheelbase, m = motorOf(d), guide = find(d.chassis, 'guide'), fa = find(d.chassis, 'frontAxle');
  if (!ownPod(d)) {
    if (!d.onePiece && !d.raid && (dt.driven !== 'rear' || dt.motorAt !== 'pod')) out_soft(add, 'The drive settings are not used', 'An imported pod drives the rear wheels from its own motor: the front motor, front drive and four-wheel drive need a pod Frame builds.');
    return;
  }
  // The span of the front axle's mounts along the car, for the motor and the guide to clear.
  const axleReach = on(fa) ? (fa.params.mount !== 'bracket' ? holderSize(fa.params) / 2 + fa.params.wall : fa.params.width / 2) : 0;
  const fm = shaftLayout(d);
  if (fm) {
    const p = fm.p, front = fm.motor.x - m.length / 2, back = fm.motor.x + m.length / 2;
    if (on(fa) && front < fa.params.along + axleReach + 0.5 && back > fa.params.along - axleReach - 0.5)
      add(false, 'The front motor runs into the front axle', `The can reaches from ${front.toFixed(1)} to ${back.toFixed(1)} mm along the car; the front axle's mounts stand at ${fa.params.along.toFixed(1)} mm. Move the motor back (Pod › Drivetrain › Front motor).`);
    if (on(guide) && front < guide.params.along + guide.params.bossD / 2 + 0.5)
      add(false, 'The front motor runs into the guide holder', 'Move the motor back, or the guide forward.');
    if (fm.pinX - 2.5 < fm.tip + p.couplerL / 2 + 2) add(false, 'No room for the drive shaft', 'The motor sits too close to the rear pinion: move it forward (Pod › Drivetrain › Front motor), or put it in the pod.');
    // Every place that holds the shaft, front to back: the motor's face, the supports, the pinion block.
    const holds = [fm.tip - m.shaftOut, ...fm.supports.filter((x) => x > fm.coupler[1] + p.thick / 2 && x < fm.pinX - 2.5 - p.thick / 2).sort((a, b) => a - b), ...(fm.block !== null ? [fm.block] : [fm.pinX])];
    const off = fm.supports.filter((x) => !(x > fm.coupler[1] + p.thick / 2 && x < fm.pinX - 2.5 - p.thick / 2));
    if (off.length) add(false, `${off.length === 1 ? 'A shaft support stands' : `${off.length} shaft supports stand`} off the drive shaft`, `The shaft runs free from ${(fm.coupler[1] + p.thick / 2).toFixed(1)} to ${(fm.pinX - 2.5 - p.thick / 2).toFixed(1)} mm along the car (past the coupler, short of the pinion). Move ${off.length === 1 ? 'it' : 'them'} there.`);
    const span = Math.max(...holds.slice(1).map((x, i) => x - holds[i]));
    const most = 25 * p.shaftD;
    if (span > most) out_soft(add, `The drive shaft runs ${span.toFixed(0)} mm without support`, `A Ø${p.shaftD} shaft that long can whip and lift the pinion off the crown: about ${most.toFixed(0)} mm is the most. Add a support (Pod › Drivetrain › Shaft supports).`);
    if (fm.block === null) out_soft(add, 'Nothing holds the pinion in mesh', 'Without a support just ahead of the pinion the shaft can bend away from the crown. Put the pinion block in the pod or on the chassis.');
    add(true, `Drive shaft ${fm.length.toFixed(1)} mm`, `Ø${p.shaftD} rod, from the coupler to ${p.overhang} mm past the pinion; ${holds.length - 1} support${holds.length === 2 ? '' : 's'} besides the motor.`);
    if (fm.motor.x < wb * 0.45) out_soft(add, 'The motor’s weight is on the front wheels', 'Far from the driven rear wheels: magnets hide this, but for racing without magnets put weight behind the rear axle (Shape › Magnet / ballast holder).');
  }
  const fs = frontShaftLayout(d);
  if (fs) {
    if (Math.abs(fs.offset - dt.offset) > 0.3) add(false, 'The front crown does not meet its pinion', `The front axle sits ${fs.offset.toFixed(2)} mm above the shaft; the crown asks for ${dt.offset.toFixed(2)}, as at the rear. Raise or lower the front axle in its mounts (Features › Front axle bracket), or change the front tyres.`);
    else add(true, 'The front crown meets its pinion', `The front axle sits ${fs.offset.toFixed(2)} mm above the shaft, as the rear one does.`);
    if (on(fa) && fa.params.independent) add(false, 'A driven front axle needs to run through', 'The front crown sits on the axle: use one through axle, not a stub per wheel (Features › Front axle bracket).');
    if (on(fa) && Math.abs(fs.crown.y) + 1.5 > fa.params.spread / 2 - (fa.params.mount !== 'bracket' ? fa.params.bThick : fa.params.thick) / 2) add(false, 'The front crown runs into an axle mount', 'Spread the front axle mounts further apart.');
    out_soft(add, 'The motor needs a shaft out of its endbell', `The front shaft is driven from a second shaft ${dt.shaft.backOut} mm out of the endbell. Few motors have one: check yours, or set its length (Pod › Drivetrain › Four-wheel drive).`);
    add(true, `Front runs ${fs.over >= 0 ? '+' : ''}${fs.over.toFixed(1)} %`, `Front ${fs.g.pinionT}:${fs.g.gearT}, rear ${gearOf(d).pinionT}:${gearOf(d).gearT}, with the tyres: how much faster the front wheels run over the ground than the rear ones. Racers run the front slightly faster (a few percent), so it pulls rather than drags.`);
  }
  const bl = beltLayout(d);
  if (bl) {
    if (on(fa) && fa.params.independent) add(false, 'A belt-driven front axle needs to run through', 'The front pulley sits on the axle: use one through axle, not a stub per wheel (Features › Front axle bracket).');
    const half = bl.b.pulleyW / 2 + bl.b.room, edge = Math.abs(bl.y) - half;
    if (on(fa)) { const t = fa.params.mount !== 'bracket' ? fa.params.bThick : fa.params.thick; if (fa.params.spread / 2 + t / 2 > edge) add(false, 'The front pulley runs into an axle mount', `The pulley needs the mount's outer face at ${edge.toFixed(1)} mm from the centre line; it is at ${(fa.params.spread / 2 + t / 2).toFixed(1)}. Bring the mounts closer together (Features › Front axle bracket), or the pulley out (less inset).`); }
    const up = find(d.pod, 'uprights');
    if (on(up) && uprightSpread(d) / 2 + flangeProud(up.params, 'out') > edge + podShift(d) * -Math.sign(bl.y)) add(false, 'The rear pulley runs into an axle upright', 'Bring the uprights closer together (Pod › Axle uprights), the pulley out (less inset), or use a narrower pulley. A sidewinder’s uprights stand far apart: an anglewinder or inline motor leaves more room.');
    const gs = gearSide(d);
    if (gs && Math.sign(gs.y) === Math.sign(bl.y) && Math.abs(gs.y) + gs.w / 2 > edge) add(false, 'The rear pulley runs into the gear', 'Put the belt on the other side of the car (Pod › Drivetrain › Four-wheel drive).');
    if (bl.b.teeth > 0 && Math.abs(bl.off) > 0.6) add(false, `The belt is ${Math.abs(bl.off).toFixed(1)} mm too ${bl.off > 0 ? 'long' : 'short'}`, `A ${bl.b.teeth}-tooth belt is ${(bl.b.teeth * bl.b.pitch).toFixed(1)} mm; these pulleys ${bl.c.toFixed(1)} mm apart need ${bl.length.toFixed(1)} mm (${bl.need.toFixed(1)} teeth). Change the wheelbase, a pulley${bl.off > 0 ? ', or add a tensioner' : ''}.`);
    else add(true, `Belt of ${bl.fit} teeth`, `${bl.length.toFixed(1)} mm round pulleys of ${bl.b.rearTeeth} and ${bl.b.frontTeeth} teeth, ${bl.c.toFixed(1)} mm apart (${bl.need.toFixed(1)} teeth at ${bl.b.pitch} mm).`);
    add(true, `Front runs ${bl.over >= 0 ? '+' : ''}${bl.over.toFixed(1)} %`, 'How much faster the front wheels run over the ground than the rear ones. Racers run the front slightly faster (a smaller front pulley), so it pulls rather than drags; one-way front hubs stop it braking.');
  }
  if (drivenFront(d)) {
    const lay = podLayout(podDesign(d)), gap = find(d.chassis, 'podOpening')?.params.gap ?? 0.5;
    if (on(guide) && guide.params.along + (guide.params.holds === 'boss' ? Math.max(guide.params.bossD, guide.params.padD) / 2 : 3) > wb - lay.x1 - gap - 0.5)
      add(false, 'The guide holder runs into the pod', `The pod reaches ${(lay.x1 - wb).toFixed(1)} mm ahead of the front axle. Move the guide forward, or the pod's rear screws (Pod › Mount lugs) nearer the axle.`);
    if (on(find(d.chassis, 'frontEnd'))) add(false, 'No sliding front end with front drive', 'The front axle is in the pod: switch off Shape › Sliding front end.');
    out_soft(add, 'Front drive: keep the power modest', 'Front-drive slot cars run out of grip early, and too much front grip into a turn can lift the guide. The motor’s weight sits on the driven wheels, which helps.');
  }
}

export function summary(d: Design): Summary {
  if (d.raid) {
    const L = raidLayout(d), wide = 2 * Math.max(d.car.front.inOut + d.car.front.tyreW / 2, d.car.rear.inOut + d.car.rear.tyreW / 2), on1 = d.raid.arm.on;
    return { wheelbase: d.car.wheelbase, guideLead: on1 ? d.car.wheelbase - d.raid.arm.guide : null, minX: Math.min(L.x0, on1 ? d.raid.arm.guide - 4 : 0), maxX: L.x1, length: L.x1 - Math.min(L.x0, on1 ? d.raid.arm.guide - 4 : 0), plateWidth: L.yo[0] - L.yo[1], width: Math.max(wide, L.yo[0] - L.yo[1]), clearance: d.car.clearance };
  }
  if (d.onePiece) {
    const P = d.onePiece, tyres = Math.max(d.car.front.inOut + d.car.front.tyreW / 2, d.car.rear.inOut + d.car.rear.tyreW / 2) * 2;
    return { wheelbase: d.car.wheelbase, guideLead: d.car.wheelbase + P.front.at - P.guide.at, minX: -P.front.at, maxX: P.plate.length - P.front.at, length: P.plate.length, plateWidth: P.plate.panW, width: Math.max(P.plate.panW, tyres), clearance: rideClearance(d) };
  }
  const guide = find(d.chassis, 'guide');
  const outline = find(d.chassis, 'outline')!.params, imp = d.chassis.imported;
  const xs = imp ? [-imp.frontX, imp.size[0] - imp.frontX] : outline.points.map((p) => p[0]);
  const ys = imp ? [imp.size[1] / 2] : outline.points.map((p) => p[1]);
  const tyres = Math.max(d.car.front.inOut + d.car.front.tyreW / 2, d.car.rear.inOut + d.car.rear.tyreW / 2) * 2;
  return {
    wheelbase: d.car.wheelbase,
    guideLead: on(guide) ? d.car.wheelbase - guide.params.along : null,
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    length: Math.max(...xs) - Math.min(...xs),
    plateWidth: Math.max(...ys) * 2,
    width: Math.max(Math.max(...ys) * 2, tyres),
    clearance: rideClearance(d),
  };
}

// Values this design leans on that nobody has confirmed.
export function unconfirmed(d: Design): string[] {
  // A one-piece chassis brings its own sizes (Peter's are measured from Peter's model); only the motor may be a guess.
  if (d.onePiece) return motorOf(d).confirmed === false ? ['Motor sizes'] : [];
  if (d.raid) return ['Axle slots and bearings', 'Shock absorbers', ...(guideOf(d, d.raid.guide)?.confirmed === false ? ['Guide hole'] : []), ...(motorOf(d).confirmed === false ? ['Motor sizes'] : [])];
  const out: string[] = [];
  const guide = find(d.chassis, 'guide');
  if (on(guide) && guideOf(d, guide.params.guide)?.confirmed === false) out.push('Guide hole');
  const up = find(d.pod, 'uprights');
  if (on(up) && up.params.form !== 'sphere' && bearingOf(d, up.params.bearing)?.confirmed === false) out.push('Bearing seat');
  if (on(up) && up.params.form === 'sphere') out.push('Spherical bushing size');
  if (on(up) && up.params.tube) out.push('Axle tube length');
  if (on(up) && flanged(up.params)) {
    const b = bearingOf(d, up.params.bearing), same = (a: number | null | undefined, v: number) => Math.abs((a ?? -1) - v) < 0.011;
    if (!(b?.confirmed && same(b.flangeD, up.params.flangeD) && same(b.flangeT, up.params.flangeT))) out.push('Flange size');
  }
  if (!d.pod.imported && motorOf(d).confirmed === false) out.push('Motor sizes');
  if (!d.pod.imported && gearOf(d).confirmed === false) out.push('Gear sizes');
  if (d.pod.imported) return out.filter((x) => !['Bearing seat', 'Spherical bushing size', 'Axle tube length', 'Flange size'].includes(x));
  out.push(d.drivetrain.layout === 'inline' ? 'Motor-face distance' : 'Motor-to-axle distance');
  return out;
}

// ------------------------------------------------------------ an outline traced from a body
// What the tracer needs to know about the wheels (see engine.ts › trace).
// How far to move the pod sideways so that the gear runs free of the rear tyre: away from the gear,
// no further than the other side has room for. 0 when nothing is needed (or for an inline motor).
export function podSideways(d: Design) {
  // (With front drive the pod's own wheels are the front ones: see podDesign.)
  d = podDesign(d);
  const c = unshifted(d), gs = gearSide(c);
  if (!gs || d.pod.imported) return 0;
  const rear = d.car.rear, tyre = rear.inOut - rear.tyreW / 2, wall = d.printer.minWall;
  const need = Math.abs(gs.y) + gs.w / 2 + 0.3 - tyre;
  if (need <= 0) return 0;
  const fill = find(d.chassis, 'fill')?.params ?? ({} as Partial<FillParams>), ring = Math.max(wall, fill.railWidth ?? 1.6), gap = find(d.chassis, 'podOpening')?.params.gap ?? 0.5;
  const spare = tyre - 0.5 - (podLayout(c).width / 2 + gap + ring);
  return -Math.sign(gs.y) * Math.max(0, Math.min(Math.ceil(need * 10) / 10, Math.floor(spare * 10) / 10)) || 0;
}
// Two body mounts on the centre line, as a new design has them, placed for this design: one midway
// between the guide and the front axle, one behind the rear axle, on the plate.
export function centreMounts(d: Design): Post[] {
  const guide = find(d.chassis, 'guide'), posts = find(d.chassis, 'bodyMounts')!.params, s = summary(d), pad = posts.padD / 2 + 0.5;
  const front = on(guide) ? guide.params.along / 2 : Math.max(s.minX + pad, -9.5);
  const rear = Math.max(d.car.wheelbase + pad, Math.min(d.car.wheelbase + 16.6, s.maxX - pad));
  return [{ along: round(front, 1), side: 0 }, { along: round(rear, 1), side: 0 }];
}
// The body's wheel arches as the tracer wants them: each with the inner face of the tyre that runs in it.
export const traceArches = (d: Design, arches: { x: number; length: number }[] | null | undefined) => (arches ?? []).map((a, i) => { const w = i === 0 ? d.car.front : d.car.rear; return { x: a.x, length: a.length, inner: w.inOut - w.tyreW / 2 }; });
export const traceWheels = (d: Design) => ([[0, d.car.front], [d.car.wheelbase, d.car.rear]] as const).map(([x, w]) => ({ x, inner: w.inOut - w.tyreW / 2, length: w.tyreD }));
// Puts a traced outline into the design and moves what would otherwise hang off it.
export function applyOutline(d: Design, points: number[][]) {
  const o = find(d.chassis, 'outline')!.params;
  o.points = points.map(([x, y]) => [round(x, 1), round(y, 1)]);
  o.round = Math.min(o.round, 0.5); // a traced shape already has its curves
  const xs = o.points.map((q) => q[0]), nose = Math.min(...xs), tail = Math.max(...xs);
  const guide = find(d.chassis, 'guide')!.params, room = guide.padD / 2 + 1;
  if (guide.along < nose + room) guide.along = round(nose + room, 1);
  for (const type of ['kickup', 'kickfront'] as const) {
    const k = find(d.chassis, type)!.params, front = type === 'kickfront';
    if (front ? k.fold < nose + 3 : k.fold > tail - 3) k.fold = round(front ? nose + 8 : tail - 10, 1);
  }
  // How far the plate reaches from the centre line at a place along the car (the least, where it steps).
  const half = (x: number) => {
    let least = Infinity;
    for (let i = 1; i < o.points.length; i++) {
      const [x0, y0] = o.points[i - 1], [x1, y1] = o.points[i];
      if (x < Math.min(x0, x1) - 1e-6 || x > Math.max(x0, x1) + 1e-6) continue;
      least = Math.min(least, Math.abs(x1 - x0) < 1e-6 ? Math.min(y0, y1) : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
    }
    return Number.isFinite(least) ? least : 0;
  };
  // Body mounts and front axle brackets come in with a narrower plate, so that none is left standing beside it.
  const posts = find(d.chassis, 'bodyMounts')!.params, pad = posts.padD / 2;
  for (const q of posts.posts) {
    q.along = round(Math.min(Math.max(q.along, nose + pad + 0.5), tail - pad - 0.5), 1);
    const room = Math.min(half(q.along - pad), half(q.along), half(q.along + pad)) - pad - 0.3;
    if (Math.abs(q.side) > room) q.side = room > pad ? round(Math.floor(room * 10) / 10, 1) : 0;
  }
  const axle = find(d.chassis, 'frontAxle')!.params;
  const reach = Math.min(half(axle.along - axle.width / 2), half(axle.along + axle.width / 2)) - axle.thick / 2 - 0.3;
  if (axle.spread / 2 > reach) axle.spread = Math.max(8, round(Math.floor(reach * 20) / 10, 1));
  const split = find(d.chassis, 'split')!.params;
  split.along = round(Math.min(Math.max(split.along, nose + 10), tail - 10), 1);
  find(d.chassis, 'fill')!.params.cross = proposeCross(d, Math.max(2, find(d.chassis, 'fill')!.params.cross.length));
}

// ------------------------------------------------------------ the calibration coupon
// What the coupon tests: every size of upright hole this design has, its bearing seat and its axle slot.
// Each is printed six times, with 0.0 to 0.5 mm added, so you can see which fix your printer needs.
export const COUPON_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
export function couponHoles(d: Design) {
  const c = d.chassis, found: [string, number][] = [];
  const add = (name: string, size: number) => { if (size > 0.2) found.push([name, round(size)]); };
  const guide = find(c, 'guide'), axle = find(c, 'frontAxle'), mounts = find(c, 'podMounts'), posts = find(c, 'bodyMounts');
  const lugs = find(d.pod, 'lugs'), up = find(d.pod, 'uprights');
  if (on(guide)) add('Guide', guide.params.hole);
  if (on(mounts)) add('Pod mount screw', d.pod.imported ? d.pod.imported.holeD : mounts.params.hole);
  if (on(posts)) add('Body mount screw', posts.params.hole);
  if (on(axle)) add('Front axle grub screw', axle.params.grub);
  if (on(lugs) && !d.pod.imported) add('Pod lug', lugs.params.hole);
  // One row per size, smallest first; holes of the same size share a row.
  const rows: { n: number; name: string; d: number }[] = [];
  for (const [name, size] of found.sort((a, b) => a[1] - b[1])) {
    const same = rows.find((r) => Math.abs(r.d - size) < 0.005);
    if (same) same.name += ', ' + name.toLowerCase();
    else if (rows.length < 6) rows.push({ n: rows.length + 1, name, d: size });
  }
  return {
    steps: COUPON_STEPS,
    rows,
    seat: !on(up) || d.pod.imported ? null : up.params.form === 'sphere'
      ? { name: `Spherical bushing Ø${round(up.params.ballD)} × ${round(up.params.ballW)}`, d: up.params.ballD, sphere: true, opening: up.params.opening, slits: up.params.slits, slitW: up.params.slitW, holder: 'closed', thick: up.params.thick, wall: up.params.wall }
      : { name: bearingOf(d, up.params.bearing)?.name ?? 'Bearing seat', d: up.params.seat, holder: up.params.holder, thick: up.params.thick, wall: up.params.wall,
        flange: flanged(up.params) && up.params.flangeRecess ? { d: up.params.flangeD, t: up.params.flangeT } : null },
    axle: { d: d.car.axleD },
    thickness: find(c, 'outline')!.params.thickness,
  };
}

// ------------------------------------------------------------ checks that need no geometry

// The longest a rule set allows (0: no limit), and at 1/64 HOPRA's shortest wheelbase (1.250").
export const HO_MIN_WHEELBASE = 31.75;
// Adds one line to the checks list.
type AddCheck = (ok: boolean, title: string, text: string, soft?: boolean) => unknown;
const out_soft = (add: AddCheck, title: string, text: string) => add(false, title, text, true);
// Traction magnets: how many the rule set allows (0: no limit; a mirrored holder holds two), and at 1/64 HOPRA's
// kinds: ceramic or polymer, neodymium only in its Neo-Mod and Unlimited classes.
export const magnetsOf = (d: Design) => d.chassis.features.filter((f) => f.type === 'holder' && on(f) && f.params.what !== 'weight' && f.params.what) as Feature<'holder'>[];
function magnetChecks(d: Design, add: AddCheck) {
  const mags = magnetsOf(d), n = mags.reduce((k, f) => k + (f.params.mirror ? 2 : 1), 0);
  if (d.rules.maxMagnets > 0 && n > 0) add(n <= d.rules.maxMagnets, `${n} traction magnet${n === 1 ? '' : 's'}`, `Limit for this rule set: ${d.rules.maxMagnets}.`);
  if (d.scale === '1/64' && mags.some((f) => f.params.what === 'neo')) out_soft(add, 'Neodymium magnets', 'HOPRA allows neodymium magnets only in its Neo-Mod and Unlimited classes; the others take ceramic or polymer ones.');
}
function lengthChecks(d: Design, s: Summary, add: AddCheck) {
  if (d.scale === '1/64' && d.printer.nozzle > 0.3) out_soft(add, 'A finer nozzle suits 1/64', `With a ${d.printer.nozzle} nozzle the small walls and holes of an HO chassis are only a few lines wide. A 0.25 nozzle (Print › Printer) prints them truer; nylon (SLS / MJF) from a print service is what most HO chassis are made of.`);
  magnetChecks(d, add);
  if (d.rules.maxLength > 0) add(s.length <= d.rules.maxLength, `Length ${s.length.toFixed(1)} mm`, `Limit: ${d.rules.maxLength} mm.`);
  if (d.scale === '1/64') add(s.wheelbase >= HO_MIN_WHEELBASE, `Wheelbase ${s.wheelbase.toFixed(1)} mm`, `HOPRA's shortest: ${HO_MIN_WHEELBASE} mm (1.250").`);
}

// The car's width over the tyres against the rules. With open wheels it is something to look at, not a problem:
// open-wheel classes often measure their width another way.
function widthCheck(d: Design, s: ReturnType<typeof summary>, add: (ok: boolean, title: string, text: string, soft?: boolean) => void) {
  const ok = s.width <= d.rules.maxWidth;
  if (d.car.openWheels && !ok) add(false, `Width ${s.width.toFixed(1)} mm`, `Over the tyres, against a limit of ${d.rules.maxWidth} mm. With open wheels, check how your class measures it, and set Car › Rules › Widest allowed to match.`, true);
  else add(ok, `Width ${s.width.toFixed(1)} mm`, `Limit: ${d.rules.maxWidth} mm.`);
}
export function checks(d: Design): Check[] {
  const s = summary(d), h = heights(podDesign(d)), g = gearOf(d), out: Check[] = [];
  const add = (ok: boolean, title: string, text: string, soft = false) => out.push(soft ? { ok, title, text, soft } : { ok, title, text });
  add(true, `Gear ratio ${(g.gearT / g.pinionT).toFixed(2)} : 1`, `${g.gearT} / ${g.pinionT} · gear Ø${g.gearD} with pinion Ø${g.pinionD}`);
  // So is a raid chassis (raid.ts); its checks come with the build.
  if (d.raid) { lengthChecks(d, s, add); if (s.guideLead !== null) add(s.guideLead <= d.rules.guideLeadMax, `Guide lead ${s.guideLead.toFixed(1)} mm`, `Limit: ${d.rules.guideLeadMax} mm.`); return out; }
  // A one-piece chassis is checked by its own rules (onepiece.ts, with the build); the car's limits still apply.
  if (d.onePiece) {
    widthCheck(d, s, add);
    lengthChecks(d, s, add);
    add(s.guideLead! <= d.rules.guideLeadMax, `Guide lead ${s.guideLead!.toFixed(1)} mm`, `Limit: ${d.rules.guideLeadMax} mm.`);
    return out;
  }
  // A can that is flush with the underside, give or take 0.1 mm, is how bought pods are made.
  // (Measured from the chassis's underside as it really rides: see podRide.)
  const under = h.motorBottom! + podRide(d), flush = under >= -0.1;
  add(flush, flush ? 'Motor clears the track side' : 'Motor hangs below the pod', flush
    ? (under < 0.1 ? 'The motor is flush with the chassis underside.' : `The motor sits ${under.toFixed(2)} mm above the chassis underside.`)
    : `The motor would sit ${(-under).toFixed(2)} mm below the underside. Use bigger ${drivenFront(d) ? 'front' : 'rear'} tyres, less clearance or less offset.`);
  const low = rideClearance(d) + (flush ? 0 : under);
  add(low >= d.rules.minClearance, `Ground clearance ${low.toFixed(2)} mm`, `Limit for this rule set: ${d.rules.minClearance} mm.`);
  // With pickup shoes the rails stand proud of the track (HO): the underside, and a magnet open underneath, pass over them.
  if (on(find(d.chassis, 'shoes'))) {
    const over = low - d.track.railH;
    add(over >= 0.1, `${over.toFixed(2)} mm over the rails`, over >= 0.1 ? `The rails stand ${d.track.railH} mm proud of the track (Car › Track).` : `The rails stand ${d.track.railH} mm proud of the track, so the underside would ride on them. Raise the ride (Car › Ground clearance or bigger rear tyres).`);
  }
  // A front axle hole moved up lowers the front of the chassis by as much.
  const raise = frontRaise(d);
  if (Math.abs(raise) > 1e-9) {
    const nose = rideClearance(d) - raise;
    add(nose >= d.rules.minClearance, `Ground clearance at the front axle ${nose.toFixed(2)} mm`, `The front axle's hole is ${Math.abs(raise).toFixed(2)} mm ${raise > 0 ? 'higher' : 'lower'} in its mounts, so the front rides that much ${raise > 0 ? 'lower' : 'higher'}. Limit: ${d.rules.minClearance} mm.`);
  }
  const rraise = rearRaise(d);
  if (Math.abs(rraise) > 1e-9) {
    const tail = rideClearance(d) - rraise;
    add(tail >= d.rules.minClearance, `Ground clearance at the rear axle ${tail.toFixed(2)} mm`, `The rear axle's hole, and the motor with it, is ${Math.abs(rraise).toFixed(2)} mm ${rraise > 0 ? 'higher' : 'lower'} in the pod, so the rear rides that much ${rraise > 0 ? 'lower' : 'higher'}. Limit: ${d.rules.minClearance} mm.`);
  }
  widthCheck(d, s, add);
  lengthChecks(d, s, add);
  if (s.guideLead !== null) add(s.guideLead <= d.rules.guideLeadMax, `Guide lead ${s.guideLead.toFixed(1)} mm`, `Limit: ${d.rules.guideLeadMax} mm.`);
  guideChecks(d, add);
  // The screws that bite in the front axle's mounts: does the fix leave them something to hold?
  const fa = d.onePiece || d.raid || d.chassis.imported ? null : find(d.chassis, 'frontAxle');
  if (on(fa)) {
    const m = fa.params.mount, grub = m === 'bracket', hole = grub ? fa.params.grub : m === 'bar' || m === 'shock' ? fa.params.capScrew : 0, made = hole + fixFor(d, 'axle'), screw = hole > 0 ? screwFor(hole) : 0;
    if (screw && made > screw + 0.07) add(false, `The front axle's ${grub ? 'grub screws' : 'screws'} have little to grip`, `Their holes are ${hole} mm and get ${fixFor(d, 'axle').toFixed(2)} mm added: ${made.toFixed(2)} mm, wider than an M${screw} screw. Give them less of the printer's fix (Print › Printer › Which holes get it), or a smaller hole (Features › Front axle).`, true);
  }
  spineChecks(d, add);
  if (beltDrive(d) && Math.abs(d.drivetrain.belt.pitch - OLD_PITCH) < 0.001) out.push({ ok: false, soft: true, title: 'The belt has the wrong tooth pitch', text: `This car was made with ${OLD_PITCH} mm from tooth to tooth, but the belts and pulleys sold for slot cars (MXL) have ${MXL}. So the number of teeth Frame gives here is too high: do not buy a belt by it.`, fix: { label: `Use ${MXL} mm`, path: 'drivetrain.belt.pitch', value: MXL } });
  out.push(...centreChecks(d), ...springChecks(d), ...steerChecks(d));
  if (!d.pod.imported && d.drivetrain.layout === 'inline' && d.drivetrain.offset < -1.55) add(false, 'The motor sits high above the axle', `${round(-d.drivetrain.offset, 2)} mm: a crown gear hardly reaches its pinion there. Turn the motor across the car (Pod › Motor and gears), or lower the chassis.`, true);
  driveChecks(d, add);
  shaftChecks(d, s, add);
  if (!d.pod.imported && d.drivetrain.layout !== 'inline') {
    // Do the pinion and the gear meet? (Worked out in the pod's own frame: with front drive, the car turned round.)
    const q = podDesign(d);
    if (d.drivetrain.layout === 'anglewinder' && Math.abs(motorAngle(d) - gearAngle(d)) > 0.5)
      add(false, 'Motor angle differs from the gears', `The motor is set at ${round(motorAngle(d), 1)}° to the axle; these gears are cut for ${gearAngle(d)}°. They will not mesh cleanly unless the gears match the angle.`);
    const parts = partsLayout(q), want = meshCentre(g, d.drivetrain.layout);
    const along = q.car.wheelbase - parts.pinion.x, got = Math.sign(along || 1) * Math.hypot(along, d.drivetrain.offset), off = Math.abs(got - want);
    add(off <= 0.6, off <= 0.6 ? 'Pinion meets the gear' : 'Pinion does not meet the gear',
      `These gears ask for ${want.toFixed(2)} mm between the pinion's and the axle's middle; it is ${got.toFixed(2)} mm.`);
    // A sidewinder's can lies along the axle with its round side towards it, as close as the gears put it.
    if (d.drivetrain.layout === 'sidewinder') {
      const ax = parts.axles[1], gap = canGap(motorOf(q), ax.x - parts.motor.x, ax.z - parts.motor.z) - ax.d / 2;
      // Real cans and gears are a few tenths off their drawings: a little over on paper may still just clear.
      if (gap >= 0) add(true, `The motor clears the rear axle by ${gap.toFixed(2)} mm`, gap < 0.2 ? 'About as close as on Slot.it’s own sidewinder pods (about 0.05 mm): make sure the axle turns freely.' : 'From the can’s round side to the axle.');
      else if (gap > -0.3) add(false, 'The motor may touch the rear axle', `On paper the can's round side reaches ${(-gap).toFixed(2)} mm into the axle. Real cans and gears are a few tenths off their drawings, so it may just clear: make sure the axle turns freely, or raise the axle a little above the shaft (Pod › Drivetrain › Offset).`, true);
      else add(false, 'The motor runs into the rear axle', `The can's round side reaches ${(-gap).toFixed(2)} mm into the axle: these gears put the shaft ${d.drivetrain.centre} mm from it. Choose gears with more teeth between them, or a smaller motor. Moving the motor (Pod › Drivetrain) frees it, but loosens the gears.`);
    }
  }
  const up = find(d.pod, 'uprights');
  if (!d.pod.imported && on(up) && up.params.tube) {
    if (d.drivetrain.layout === 'inline') add(false, 'An axle tube cannot pass the crown gear', 'With an inline motor the crown gear sits on the axle between the uprights, where the tube would run. Use separate bearings, or an anglewinder or sidewinder.');
    else if (motorSpread(d) > tubeSpread(up.params) + 0.01) add(false, 'The axle tube is too short for the motor', `The motor needs the uprights ${motorSpread(d).toFixed(1)} mm apart (outside to outside); this tube puts them ${tubeSpread(up.params).toFixed(1)} mm apart.`);
    else add(true, `Axle tube ${up.params.tubeLen} mm`, `The uprights stand ${tubeSpread(up.params).toFixed(1)} mm apart, outside to outside, so that the tube fits between them.`);
  }
  if (d.pod.imported) {
    const diff = d.pod.imported.axleZ - h.axle;
    add(Math.abs(diff) < 0.3, Math.abs(diff) < 0.3 ? 'Imported pod matches the axle height' : 'Imported pod sits at another axle height',
      `The pod's axle is ${d.pod.imported.axleZ.toFixed(2)} mm above its underside; the rear tyres and clearance give ${h.axle.toFixed(2)} mm.`);
  }
  for (const { f, front } of activeKicks(d)) {
    const carried = f.params.fillFloor && f.params.strakes > 0, name = front ? 'Front kick-up' : 'Kick-up';
    add(carried, carried ? `${name} is carried by its strakes` : `${name} needs support`, carried ? `The strakes reach bed level, so the raised ${front ? 'nose' : 'rear'} prints without supports.` : 'Add strakes filled to floor level, or print with supports.');
  }
  if (profileOf(d).points.length) add(false, 'Side profile needs support', 'A plate that rises off the print bed needs supports under it, or printing as split parts.');
  // Unconfirmed values are a reminder, not a fault: they never stop a design being "ready".
  const un = unconfirmed(d);
  if (un.length) out.push({ ok: false, soft: true, title: `${un.length} value${un.length > 1 ? 's' : ''} to test-fit`, text: un.join(', ') + ': nobody has published or measured these. Test-fit before racing.' });
  return out;
}

// ------------------------------------------------------------ project files, undo

export const encodeProject = (d: Design) => JSON.stringify({ ...d, format: FORMAT, version: fileVersion(d) }, null, 1);
export function decodeProject(text: string): Design {
  let d: any; // untrusted: parsed from a file
  try {
    d = JSON.parse(text);
  } catch {
    throw Error('This is not a SlotForge Frame file.');
  }
  if (d?.format !== FORMAT) throw Error('This is not a SlotForge Frame file.');
  if (d.version > RECESS_VERSION) throw Error('This file was made by a newer SlotForge Frame.');
  if (!d.chassis?.features || !d.pod?.features || !d.car || !d.drivetrain) throw Error('This file is incomplete.');
  return cleanDesign(d);
}

// ------------------------------------------------------------ checking what a file brings
// A design read from a file may be old, hand-edited or made by someone else.
// cleanDesign rebuilds it on top of a fresh default design: known fields only, every
// value of the right kind and within sane limits, fresh ids.

const LIMIT = 600;
const CHOICES: Record<string, string[]> = {
  spFront: ['coil', 'strip', 'magnet', 'none', 'pivot'], spRear: ['coil', 'none', 'shock'], spFrom: ['top', 'below'], shLook: ['plain', 'coil'],
  cKind: ['across', 'twist'], cTail: ['auto', 'inner', 'outer'],
  mountRails: ['none', 'sides', 'ends', 'all'], style: ['closed', 'frame', 'lattice'], struts: ['none', 'axle', 'fan'], shape: ['round', 'bar'], what: ['weight', 'ceramic', 'polymer', 'neo'],
  holder: ['closed', 'snap', 'clamp'], form: ['straight', 'sphere'], mount: ['bracket', 'bearing', 'bar', 'shock', 'steer'], holds: ['boss', 'plate', 'tongue', 'arm'], press: ['leaf', 'coil', 'cable', 'none'], armShape: ['solid', 'vee'], hingeBy: ['pin', 'clips'], headForm: ['angled', 'round', 'square', 'own'], free: ['window', 'nose', 'none'], gearMove: ['none', 'axle', 'motor'], axleForm: ['holes', 'slot'], endbell: ['slots', 'open', 'closed'], flangeAt: ['out', 'in', 'both'], side: ['top', 'under'], zone: ['full', 'centre', 'sides'],
};
// Ranges for values where the general ±2000 limit is too loose.
const RANGE: Record<string, number[]> = {
  spNose: [0.2, 3], psLen: [8, 50], psTravel: [0.5, 30], psPre: [0, 15], psLean: [-20, 80], psY: [2, 30], psPin: [1, 6], psBack: [3, 30], psArm: [1, 8], psWide: [3, 20], psRate: [0, 500], psD: [2, 10],
  spTravel: [0.2, 5], spFoot: [2.6, 5], spWide: [3, 8], spRoom: [1.5, 12], spWire: [0.1, 1], spOD: [2, 10], spFree: [2, 20], spCoils: [1, 20], spRate: [0, 2000], spLoad: [5, 500], mgD: [2, 10], mgT: [0.5, 5], mgGap: [0.5, 8], mgX: [2, 40], mgY: [3, 20], stL: [8, 40], stW: [2, 12], stT: [0.4, 4], stSlot: [0.3, 2], stPre: [0, 1.5],
  floatBy: [0.1, 1.5], kpY: [6, 60], kpAhead: [1.5, 12], kpD: [0.8, 4], gpBack: [3, 25], gpD: [0.6, 3], armL: [5, 25], armA: [-30, 40], stMax: [10, 60],
  shRise: [0.2, 6], shDrop: [0, 4], shWire: [0.1, 1], shOD: [2, 10], shFree: [2, 20], shCoils: [1, 20], shRate: [0, 2000], shLoad: [2, 500], shShim: [0, 3],
  cNeck: [6, 80], cEdge: [2, 12], cGap: [0.3, 3], pinX: [0, 200], cPin: [0.8, 4], cRise: [0.1, 5], cDrop: [0, 15], barX: [0, 80], cScrew: [1, 4], cutL: [6, 60], twRail: [0.8, 10], twAt: [4, 30], twThick: [0.4, 10], twTurn: [0.5, 15],
  tabA1: [-30, 30], tabU1: [-30, 30], tabA2: [-30, 30], tabU2: [-30, 30], tabW: [0.2, 10], tabH: [0.2, 10], tabOut: [0, 15], tabPlay: [0, 5],
  screwPitch: [0, 40], screwLine: [-90, 90], screwHole: [0.3, 6], screwAcross: [-15, 15], screwUp: [-15, 15],
  legW: [1.5, 15], legS: [6, 100], rodD: [1.6, 4], clipPlay: [0, 0.8], headFront: [0, 60], headBack: [0, 100], legT: [0, 20], legEndW: [0, 20], legBow: [-15, 15], crotchR: [0, 30], armScrewD: [1, 3], armScrewX: [3, 80], armSpring: [0.5, 10], spacerH: [0, 15], spacerD: [4, 30], recDeep: [0, 6], recFront: [1, 40], recBack: [1, 40], recW: [2, 40], recTurn: [0, 90], recUp: [0, 3], recBraid: [0, 2],
  hingeL: [10, 120], hingeD: [0.8, 4], neckW: [4, 40], headW: [6, 50], hingeT: [1, 12], hingeGap: [0.2, 3], hingeDrop: [0, 15], hingeRise: [0, 10],
  capAhead: [3, 20], capS: [6, 80], capScrew: [0.8, 4], capTravel: [0, 6], capSpring: [0, 10],
  barS: [4, 60], barBack: [4, 20], barSlot: [0, 5], barScrew: [0.8, 4], barT: [1, 6], frontY: [0, 100], slotL: [0, 6],
  postX: [0, 100], postY: [4, 100], ledX: [0, 120], ledY: [-60, 60], ledD: [1, 20], swX: [0, 120], swY: [-60, 60], swL: [1, 30], swW: [1, 30],
  padH: [0, 15], mountAround: [0, 15], mountRailW: [0.4, 20], mountRailH: [0, 15],
  outerH: [0, 20], bulge: [0, 85], tongueL: [3, 60], tongueW: [1, 30], tongueT: [0.3, 10], tongueGap: [0.2, 5], clipR: [0.3, 40], clipL: [0.3, 30], clipW: [0.3, 40], clipTurn: [0, 90],
  shoeL: [2, 40], shoeW: [0.5, 10], shoeSink: [0, 3], shoePlay: [0, 1], hookL: [0, 10], springD: [0, 10], springAt: [0, 40], springDeep: [0, 10], wireD: [0, 3],
  thickness: [0.4, 20], round: [0, 50], railWidth: [0.2, 20], outerRail: [0.2, 20], pad: [0, 20], latticeCell: [3, 100],
  strakes: [0, 40], strakeT: [0.2, 10], angle: [0, 80], windows: [0, 20], bar: [0.2, 20], lean: [-45, 60],
  hole: [0.3, 20], bossD: [1, 40], bossH: [0, 40], padD: [1, 40], grub: [0, 10], recessD: [0, 40], recessDepth: [0, 20],
  wall: [0.2, 20], thick: [0.2, 20], bThick: [0.5, 20], seat: [1, 20], ballD: [1.5, 12], ballW: [0.5, 10], opening: [0.5, 12], slits: [0, 8], slitW: [0.2, 2], tubeLen: [8, 80], tubeD: [0.5, 12], camber: [-10, 10], stubLen: [3, 60], raise: [-5, 5], flangeD: [1, 30], flangeT: [0.1, 5], ecc: [0, 2], spread: [4, 200], lugD: [1, 30], lugT: [0.4, 20], clear: [0, 5],
  braceH: [0, 30], braceW: [0.5, 10], braceRoom: [0, 3],
  root: [0, 5], deep: [0.2, 20], floor: [0, 5], mass: [0, 200], reach: [0, 20], rise: [0, 30], sink: [0, 20], d: [1, 40], travel: [0, 6], float: [0, 2], sideways: [-15, 15], rest: [0, 10], drop: [-10, 10], gap: [0, 10], holeFix: [-0.5, 1], zoneHalf: [0.5, 200], bevelTop: [0, 1.5], bevelBottom: [0, 1.5], tabs: [1, 8], depth: [1, 20], armSide: [1, 100], armW: [1, 30], armT: [0.4, 20], armLen: [4, 150], armRoot: [0.5, 40], slotLen: [1, 140], slotW: [0.5, 10], slotEnd: [0.4, 20], screw: [0.3, 10], holes: [1, 12], pitch: [0.5, 60], holeFrom: [-50, 150], channel: [0, 10], plateL: [4, 120], plateW: [2, 40], plateT: [0.6, 20], plateSlot: [1, 110], plateSlotW: [0.5, 10], plateSlotEnd: [0.4, 20], plateScrew: [0.3, 10], plateHoles: [1, 12], platePitch: [0.5, 60], plateHoleFrom: [-60, 120], sideW: [1, 100], crossW: [0, 100], crossAt: [-300, 400], mountX: [0, 300], mountY: [0, 200], mountD: [1, 30], mountH: [0, 40], mountHole: [0.3, 10], plateHole: [0.3, 20], washerOD: [1, 30], washerID: [0.3, 20], washerT: [0.2, 10], pocketL: [0, 200], pocketW: [0, 60], pocketDeep: [0, 20], postD: [1, 30], postH: [0, 60], postHole: [0, 10], bracketL: [1, 200], bracketH: [0.5, 60], bracketT: [0.4, 10], pinD: [0, 10], pinEnd: [0, 100], pinDown: [0, 60], mouldWall: [0.8, 20], mouldPlay: [0, 2], strapAt: [-60, 60], strapW: [1, 40], strapT: [0.4, 10], strapClear: [0, 5], strapEar: [1, 30], strapHole: [0.3, 10], strapScrew: [0.3, 10], spacerPlay: [0, 1], neck: [1, 30], head: [1, 30], play: [0, 1], patternX: [5, 300], patternY: [2, 200], h0: [0, 60], h1: [0, 60], height: [0, 80], width: [0.2, 300], offset: [-20, 40],
};
const numIn = (v: unknown, def: number, key?: string) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return def;
  const [lo, hi] = RANGE[key as string] ?? [-LIMIT, LIMIT];
  return Math.min(hi, Math.max(lo, v));
};
const pair = (q: unknown) => (Array.isArray(q) && q.length >= 2 && Number.isFinite(q[0]) && Number.isFinite(q[1]) ? [numIn(q[0], 0), numIn(q[1], 0)] : null);

// raw: untrusted, read from a file.
function cleanParams(def: AnyParams, raw: any, type: FeatureType): AnyParams {
  const out: Record<string, unknown> = {};
  raw = raw && typeof raw === 'object' ? raw : {};
  for (const [key, dv] of Object.entries(def)) {
    const v = raw[key];
    if (key === 'points') {
      // An outline point may be marked as curved: a third entry, 1.
      // An outline point may carry more: curved (1), a corner radius, and what it moves with (see outline-ring.ts).
      const pts = Array.isArray(v) ? v.slice(0, 200).map((q: any) => {
        const xy = pair(q);
        if (!xy || type !== 'outline') return xy;
        const curve = q[2] === 1 || q[2] === true ? 1 : 0, r = Number.isFinite(q[3]) ? Math.min(50, Math.max(0, q[3])) : 0, moves = [1, 2, 3].includes(q[4]) ? q[4] : 0;
        if (moves) xy.push(curve, r, moves); else if (r > 0) xy.push(curve, r); else if (curve) xy.push(1);
        return xy;
      }).filter(Boolean) : [];
      out.points = pts.length >= (type === 'outline' ? 3 : 2) ? pts : dv.map((p: Point) => [...p]);
    } else if (key === 'headPts') out.headPts = Array.isArray(v) ? v.slice(0, 40).map(pair).filter((q): q is number[] => !!q).map(([x, y]) => [Math.min(120, Math.max(-60, x)), Math.min(60, Math.max(0, y))]) : [];
    else if ((key === 'cross' || key === 'length' || key === 'offsets') && Array.isArray(dv)) out[key] = Array.isArray(v) ? v.slice(0, 40).filter(Number.isFinite).map((x) => numIn(x, 0)) : [...dv];
    else if (key === 'posts') out.posts = Array.isArray(v) ? v.slice(0, 40).filter((q) => q && Number.isFinite(q.along) && Number.isFinite(q.side)).map((q) => ({ along: numIn(q.along, 0), side: Math.abs(numIn(q.side, 0)), ...(type === 'bodyMounts' && Number.isFinite(q.h) ? { h: Math.min(40, Math.max(0, q.h)) } : {}) })) : dv.map((q: Post) => ({ ...q }));
    else if (key === 'areas') out.areas = null; // cleanDesign reads it, once the rest of the design is there
    else if (typeof dv === 'boolean') out[key] = typeof v === 'boolean' ? v : dv;
    // A guide or bearing may be one of the design's own; cleanDesign checks that it exists.
    else if (key === 'guide' || key === 'bearing') out[key] = typeof v === 'string' && KEY.test(v) ? v : dv;
    else if (typeof dv === 'string') out[key] = CHOICES[key]?.includes(v) ? v : dv;
    else if (key === 'from' || key === 'to' || key === 'strakes' || key === 'windows' || key === 'tabs' || key === 'slits' || key === 'holes' || key === 'plateHoles') out[key] = Math.round(numIn(v, dv, key === 'from' || key === 'to' ? undefined : key));
    else out[key] = numIn(v, dv, key);
  }
  return out as unknown as AnyParams;
}
// raw: untrusted, read from a file.
function cleanFeatures(defaults: Feature[], raw: any, multiSource: Design | null): Feature[] {
  raw = Array.isArray(raw) ? raw.filter((f) => f && typeof f === 'object') : [];
  const out = defaults.map((def) => {
    const got = raw.find((f: any) => f.type === def.type);
    return { id: newId(), ...editorFields(got, def.type), type: def.type, enabled: got ? got.enabled !== false : def.enabled, params: cleanParams(def.params, got?.params, def.type) } as Feature;
  });
  if (multiSource)
    for (const f of raw.filter((x: any) => MULTI.includes(x.type)).slice(0, 80))
      out.push({ id: newId(), ...editorFields(f, f.type), type: f.type, enabled: f.enabled !== false, params: cleanParams(newShape(f.type, multiSource).params, f.params, f.type) } as Feature);
  return out;
}
const KEY = /^[\w-]{1,64}$/;
const label = (v: unknown, def: string) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 80) : def);

// What an imported part needs to be placed: checked the same way as everything else.
export function cleanImported(kind: 'pod', raw: unknown): ImportedPod | null;
export function cleanImported(kind: 'chassis', raw: unknown): ImportedChassis | null;
export function cleanImported(kind: string, raw: unknown): ImportedPod | ImportedChassis | null;
// raw: untrusted, read from a file.
export function cleanImported(kind: string, raw: any): ImportedPod | ImportedChassis | null {
  if (!raw || typeof raw !== 'object' || typeof raw.mesh !== 'string' || !KEY.test(raw.mesh)) return null;
  if (kind === 'pod') {
    const mounts = (Array.isArray(raw.mounts) ? raw.mounts : []).slice(0, 12).map(pair).filter(Boolean) as number[][];
    const box: number[] = Array.isArray(raw.box) && raw.box.length === 3 && raw.box.every(Number.isFinite) ? raw.box.map((v: unknown) => numIn(v, 0)) : [0, 60, 25];
    return { mesh: raw.mesh, name: label(raw.name, 'Imported pod'), mounts, holeD: numIn(raw.holeD, 1.8, 'hole'), axleX: numIn(raw.axleX, 50), axleZ: Math.max(0, numIn(raw.axleZ, 7.5)), box: [Math.min(box[0], box[1]), Math.max(box[0], box[1]), Math.max(1, Math.abs(box[2]))] };
  }
  const size: number[] = Array.isArray(raw.size) && raw.size.length === 3 && raw.size.every(Number.isFinite) ? raw.size.map((v: unknown) => Math.max(0.1, Math.abs(numIn(v, 1)))) : [140, 60, 12];
  return { mesh: raw.mesh, name: label(raw.name, 'Imported chassis'), frontX: numIn(raw.frontX, 30), size };
}

// The body from SlotForge Anvil, shown as a ghost: which model, and where it sits on the car.
// raw: untrusted, read from a file.
export function cleanBody(raw: any): BodyGhost | null {
  if (!raw || typeof raw !== 'object' || typeof raw.mesh !== 'string' || !KEY.test(raw.mesh)) return null;
  return { mesh: raw.mesh, name: label(raw.name, 'Body'), shift: numIn(raw.shift, 0), lift: Math.max(0, numIn(raw.lift, 2)), onPlate: raw.onPlate === true, turn: [90, 180, 270].includes(raw.turn) ? raw.turn : 0, up: ['+z', '-z', '+y', '-y', '+x', '-x'].includes(raw.up) ? raw.up : '+z' };
}

// raw: untrusted, read from a file.
export function cleanDesign(raw: any): Design {
  raw = raw && typeof raw === 'object' ? raw : {};
  const scale: Scale = Object.hasOwn(PROFILES, raw.scale) ? raw.scale : '1/32';
  const d = newDesign(scale);
  d.name = label(raw.name, d.name);
  const section = <T extends object>(def: T, got: any, ranges: Record<string, number[]> = {}) => {
    got = got && typeof got === 'object' ? got : {};
    for (const [k, dv] of Object.entries(def)) {
      if (typeof dv === 'number') {
        const [lo, hi] = ranges[k] ?? [-LIMIT, LIMIT];
        (def as Record<string, unknown>)[k] = typeof got[k] === 'number' && Number.isFinite(got[k]) ? Math.min(hi, Math.max(lo, got[k])) : dv;
      }
    }
  };
  section(d.printer, raw.printer, { nozzle: [0.1, 2], holeFix: [-0.5, 1], boreFix: [-0.5, 1], minWall: [0.2, 5], bridge: [0, 200], overhang: [0, 89] });
  const own1 = raw.printer?.fixes, fixes: HoleFixes = {};
  if (own1 && typeof own1 === 'object') for (const g of HOLE_GROUPS) if (typeof own1[g] === 'number' && Number.isFinite(own1[g])) fixes[g] = Math.min(1, Math.max(-0.5, own1[g]));
  if (Object.keys(fixes).length) d.printer.fixes = fixes;
  if (Object.hasOwn(MATERIALS, raw.printer?.material)) d.printer.material = raw.printer.material;
  d.printer.name = label(raw.printer?.name, d.printer.name);
  section(d.rules, raw.rules, { maxWidth: [1, 500], maxLength: [0, 1000], maxHeight: [0, 500], maxMagnets: [0, 20], guideLeadMax: [1, 1000], minClearance: [0, 50] });
  section(d.track, raw.track, { rail: [0, 40], railH: [0, 3], slot: [0, 20] });
  section(d.car, raw.car, { wheelbase: [20, 300], clearance: [0, 30], axleD: [0.5, 10], frontAxleD: [0, 10], drillUnder: [0, 1] });
  const tyre = { tyreD: [4, 100], wheelD: [2, 100], tyreW: [1, 60], inOut: [2, 200] };
  section(d.car.front, raw.car?.front, tyre);
  section(d.car.rear, raw.car?.rear, tyre);
  if (raw.car?.openWheels === true) d.car.openWheels = true;
  section(d.drivetrain, raw.drivetrain, { offset: [-5, 5], faceGap: [2, 80], centre: [2, 80], shiftX: [-80, 80], shiftY: [-80, 80], slotIn: [-5, 10], slotW: [1, 30], slotRoom: [0, 10], tipRoom: [0, 5], backLen: [0, 40] });
  const sl = raw.drivetrain?.shaftLen, po = raw.drivetrain?.pinionOn;
  d.drivetrain.shaftLen = typeof sl === 'number' && Number.isFinite(sl) ? Math.min(40, Math.max(0.5, sl)) : null;
  d.drivetrain.pinionOn = typeof po === 'number' && Number.isFinite(po) ? Math.min(40, Math.max(0, po)) : null;
  d.drivetrain.shaftFrom = raw.drivetrain?.shaftFrom === 'back' ? 'back' : 'can';
  // The motor angle is a number you set, or nothing (then it follows the gear set).
  d.units = raw.units === 'in' ? 'in' : 'mm';
  d.zero = raw.zero === 'rear' ? 'rear' : 'front';
  d.inserts = cleanInserts(raw.inserts, scale);
  // Files from before the car had its own wheel size: the wheel the insert was made for.
  for (const w of ['front', 'rear'] as const) if (typeof raw.car?.[w]?.wheelD !== 'number') d.car[w].wheelD = insertOf(d, w).base.wheelD;
  d.wing = cleanWing(raw.wing, scale);
  d.wings = (Array.isArray(raw.wings) ? raw.wings : []).slice(0, 12).filter((q: unknown) => q && typeof q === 'object' && (q as { wing?: unknown }).wing).map((q: { name?: unknown; wing: unknown }, i: number) => ({ name: typeof q.name === 'string' && q.name.trim() ? q.name.trim().slice(0, 60) : `Wing ${i + 1}`, wing: cleanWing(q.wing, scale) }));
  if (raw.raid && typeof raw.raid === 'object') d.raid = cleanRaid(raw.raid);
  else if (raw.onePiece && typeof raw.onePiece === 'object') {
    d.onePiece = cleanOnePiece(raw.onePiece);
    d.car.wheelbase = d.onePiece.rear.wheelbase;
  }
  d.drivetrain.drives = raw.drivetrain?.drives === 'left' ? 'left' : 'right';
  d.drivetrain.reverse = raw.drivetrain?.reverse === true;
  // Older files drive the rear wheels from a motor in the pod.
  const rdt = raw.drivetrain ?? {};
  d.drivetrain.driven = rdt.driven === 'front' || rdt.driven === 'both' ? rdt.driven : 'rear';
  d.drivetrain.motorAt = rdt.motorAt === 'front' ? 'front' : 'pod';
  d.drivetrain.fourBy = rdt.fourBy === 'shaft' ? 'shaft' : 'belt';
  d.drivetrain.shaft = cleanShaft(rdt.shaft, newShaft(scale, d.car.wheelbase));
  d.drivetrain.belt = cleanBelt(rdt.belt, newBelt(scale));
  // A car without a belt gets the right tooth pitch now; one with a belt keeps its own, and Final check says so.
  if (d.drivetrain.belt.pitch === OLD_PITCH && !(d.drivetrain.driven === 'both' && d.drivetrain.fourBy === 'belt')) d.drivetrain.belt.pitch = MXL;
  d.drivetrain.front4 = cleanFront4(rdt.front4, newFront4(scale));
  const angle = raw.drivetrain?.angle;
  d.drivetrain.angle = typeof angle === 'number' && Number.isFinite(angle) ? Math.min(45, Math.max(0, angle)) : null;
  // The design's own components: at most 20 of a kind, each checked, none hiding a built-in one.
  const custom: Record<string, Record<string, unknown>> = {}, builtIn: Record<string, object> = { motor: MOTORS, bearing: BEARINGS, guide: GUIDES, gear: Object.fromEntries(Object.values(GEARS).flat().map((g) => [g.id, g])) };
  for (const kind of DESIGN_KINDS) {
    const src = raw.custom?.[kind];
    if (!src || typeof src !== 'object' || Array.isArray(src)) continue;
    for (const [id, c] of Object.entries(src).slice(0, 20))
      if (KEY.test(id) && !Object.hasOwn(builtIn[kind], id)) (custom[kind] ??= {})[id] = cleanComponent(kind, c);
  }
  if (Object.keys(custom).length) d.custom = custom as CustomComponents;
  if (Object.hasOwn(GEARS, raw.drivetrain?.layout)) d.drivetrain.layout = raw.drivetrain.layout;
  // A raid chassis has its motor lengthwise or across, and a guide that is there.
  if (d.raid) { if (d.drivetrain.layout !== 'inline') d.drivetrain.layout = 'sidewinder'; if (!guideOf(d, d.raid.guide)) d.raid.guide = 'slotit'; }
  const motor = raw.drivetrain?.motor;
  if (Object.hasOwn(MOTORS, motor ?? '') || own(d, 'motor', motor)) d.drivetrain.motor = motor;
  // A drive shaft runs in line with the car: a motor up front, or four-wheel drive by shaft, is inline.
  if (needsInline(d)) d.drivetrain.layout = 'inline';
  const gears = gearsFor(d);
  d.drivetrain.gear = gears.some((g) => g.id === raw.drivetrain?.gear) ? raw.drivetrain.gear : gears[0].id;
  if (d.drivetrain.front4.gear && !gearsFor(d, 'inline').some((g) => g.id === d.drivetrain.front4.gear)) d.drivetrain.front4.gear = '';
  // Positions in the default design follow its own wheelbase; the file's features replace them.
  const defaults = { guide: find(d.chassis, 'guide')!.params.guide, bearing: find(d.pod, 'uprights')!.params.bearing };
  // The shaping features a new design starts with (a 1/64 one's magnets and clip tabs) come from the file only.
  d.chassis.features = cleanFeatures(d.chassis.features.filter((f) => !MULTI.includes(f.type)), raw.chassis?.features, d);
  d.pod.features = cleanFeatures(d.pod.features, raw.pod?.features, null);
  // A guide or bearing the design does not know falls back to the scale's own.
  const g = find(d.chassis, 'guide')!.params, b = find(d.pod, 'uprights')!.params;
  if (!guideOf(d, g.guide)) g.guide = defaults.guide;
  if (!bearingOf(d, b.bearing)) b.bearing = defaults.bearing;
  const ci = cleanImported('chassis', raw.chassis?.imported), pi = cleanImported('pod', raw.pod?.imported);
  const fill = find(d.chassis, 'fill')!.params, rawFill = Array.isArray(raw.chassis?.features) ? raw.chassis.features.find((f: any) => f?.type === 'fill') : null;
  fill.areas = cleanAreas(d, rawFill?.params?.areas);
  if (ci) d.chassis.imported = ci;
  if (pi) d.pod.imported = pi;
  const body = cleanBody(raw.body);
  if (body) d.body = body;
  const guide = d.onePiece || d.raid ? undefined : cleanGuide(raw.guide);
  if (guide) d.guide = guide;
  return d;
}

// The settings a library part carries, cleaned. A pod carries its drivetrain and features;
// a chassis carries the car's sizes, its rules and its features. Imported parts carry their placement.
// data: untrusted, read from a file or the library.
export function cleanPart(kind: string, data: any, hasMesh?: boolean) {
  data = data && typeof data === 'object' ? data : {};
  if (COMPONENT_KINDS.includes(kind)) return cleanComponent(kind, data);
  // A wheel insert: its base and its layers.
  if (kind === 'insert') return { insert: cleanInsert(data.insert) };
  if (kind === 'wing') return { wing: cleanWing(data.wing) };
  // A part brings along the design's own components it uses (a motor, a guide…), when it has any.
  const extra = (d: Design, part: string) => { const c = customUsed(d, part); return c ? { custom: c } : {}; };
  if (kind === 'pod') {
    const imported = hasMesh ? cleanImported('pod', data.imported) : null;
    if (imported) return { imported };
    const d = cleanDesign({ scale: data.scale, drivetrain: data.drivetrain, custom: data.custom, pod: { features: data.features } });
    return { drivetrain: d.drivetrain, features: d.pod.features, ...extra(d, 'pod') };
  }
  const imported = hasMesh ? cleanImported('chassis', data.imported) : null;
  const d = cleanDesign({ scale: data.scale, car: data.car, rules: data.rules, custom: data.custom, chassis: { features: data.features }, onePiece: imported ? undefined : data.onePiece, raid: imported ? undefined : data.raid, ...(data.raid ? { drivetrain: data.drivetrain } : {}) });
  return { ...(imported ? { imported } : {}), car: d.car, rules: d.rules, features: d.chassis.features, ...(d.onePiece ? { onePiece: d.onePiece } : {}), ...(d.raid ? { raid: d.raid, drivetrain: d.drivetrain } : {}), ...extra(d, 'chassis') };
}

export function createHistory<T>(limit = 80) {
  const past: T[] = [], future: T[] = [];
  return {
    push(state: T) {
      past.push(state);
      if (past.length > limit) past.shift();
      future.length = 0;
    },
    undo(current: T): T | null {
      if (!past.length) return null;
      future.push(current);
      return past.pop()!;
    },
    redo(current: T): T | null {
      if (!future.length) return null;
      past.push(current);
      return future.pop()!;
    },
    clear() { past.length = future.length = 0; },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
  };
}

// The aluminium wheel's outer diameter at the front or rear: as set for the car (or, for a car without one, the
// wheel the insert was made for), and always at least 1 mm less than the tyre.
export function wheelDOf(d: Design, which: 'front' | 'rear') {
  const c = d.car[which];
  return Math.min(typeof c.wheelD === 'number' ? c.wheelD : insertOf(d, which).base.wheelD, c.tyreD - 1);
}
