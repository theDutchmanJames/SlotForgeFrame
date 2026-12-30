// Drive layouts beyond a motor in the rear pod: a motor up front that drives the rear axle through a long shaft,
// front-wheel drive (the pod turned round onto the front axle), and four-wheel drive, by a toothed belt from the
// rear axle to the front one or by a second shaft to a crown on the front axle. The settings live in
// Design.drivetrain; this file holds their defaults, their cleaning and the sums that need nothing else.
// Where the parts go is worked out in model.ts, the solids in the engine.
//
// Sizes come from parts listings (Scaleauto, Slot.it) and the hobby's practice; none is measured. Every one is a
// setting.

export type Driven = 'rear' | 'front' | 'both';
export type MotorAt = 'pod' | 'front';
export type FourBy = 'belt' | 'shaft';

// The drive shaft from a motor up front back to the rear crown, and everything that holds it.
export interface DriveShaft {
  motorX: number; // the front motor's middle, along the car from the front axle
  shaftD: number; // the drive shaft (2 mm steel rod on most front-motor cars)
  coupler: 'tube' | 'spring' | 'solid'; // what joins the motor's shaft to the drive shaft
  couplerD: number; // its outside diameter
  couplerL: number; // its length
  room: number; // gap kept round the shaft and the coupler, through the chassis and the pod
  supports: number[]; // where each support stands on the chassis, along the car from the front axle
  seat: number; // the seat of the bushing or bearing each support holds
  thick: number; // a support's thickness along the shaft
  wall: number; // wall round the seat
  holder: 'closed' | 'snap'; // a closed seat (ream to fit, glue or press) or one open at the top that snaps over
  pinionBlock: 'pod' | 'chassis' | 'none'; // the support next to the pinion, that keeps it in mesh
  pinionGap: number; // from the pinion's front face to that support's rear face
  overhang: number; // the shaft past the pinion's rear face
  backOut: number; // four-wheel drive by shaft: how far the second shaft comes out of the motor's endbell
}
// Four-wheel drive by a toothed belt: a pulley on each axle and a belt down one side of the car.
export interface DriveBelt {
  side: 'left' | 'right';
  rearTeeth: number; frontTeeth: number;
  pitch: number; // the belt's tooth pitch
  pulleyW: number; // a pulley's width along the axle, with its flanges
  flange: number; // how far a pulley's flange stands out past the belt
  inset: number; // from the inner face of the tyre to the pulley's outer face
  beltW: number; beltT: number; // the belt's width and thickness
  teeth: number; // the belt you fit (0: worked out from the wheelbase)
  room: number; // gap kept round the belt and the pulleys
  tensioner: boolean; tensAt: number; tensD: number; // a roller pressing on the belt's lower run, along the car
}
// Four-wheel drive by shaft: the front crown and the supports for the front shaft.
export interface DriveFront {
  gear: string; // the front crown and pinion ('' : the same set as the rear)
  supports: number[]; // where each support for the front shaft stands, along the car from the front axle
  pinionGap: number; // from the front pinion's rear face to the support that keeps it in mesh
}

const S = (scale: string, v32: number, v24: number) => (scale === '1/24' ? v24 : scale === '1/43' ? Math.round(v32 * 32 / 43 * 10) / 10 : scale === '1/64' ? Math.round(v32 / 2 * 10) / 10 : v32);

export function newShaft(scale: string, wb: number): DriveShaft {
  return {
    // A motor just behind the front axle, as on most front-motor cars (front-mid): its can starts about a
    // tyre's radius behind the axle.
    motorX: Math.round((S(scale, 25, 31) + 0.0) * 10) / 10,
    shaftD: S(scale, 2, 2), coupler: 'spring', couplerD: S(scale, 4.5, 5), couplerL: S(scale, 8, 10), room: 0.6,
    // One support halfway along the shaft, as most front-motor chassis have.
    supports: [Math.round(wb * 0.55 * 10) / 10],
    seat: S(scale, 5, 5), thick: S(scale, 3, 3.5), wall: 1.5, holder: 'closed',
    pinionBlock: 'pod', pinionGap: 1.0, overhang: 1.5, backOut: S(scale, 6, 8),
  };
}
// Toothed belts and pulleys for slot cars are MXL: 2.032 mm from tooth to tooth. Up to 0.26.0 Frame used 1.8 by mistake,
// so older files have that number.
export const MXL = 2.032, OLD_PITCH = 1.8;
export function newBelt(scale: string): DriveBelt {
  return {
    side: 'left', rearTeeth: 16, frontTeeth: 15, pitch: MXL, pulleyW: S(scale, 4, 5), flange: 0.8, inset: 0.8,
    beltW: S(scale, 3, 4), beltT: 1.2, teeth: 0, room: 0.6, tensioner: false, tensAt: 0, tensD: S(scale, 5, 6),
  };
}
export const newFront4 = (scale: string): DriveFront => ({ gear: '', supports: [S(scale, 18, 22)], pinionGap: 1.0 });

// The settings cleaned from a file: numbers in range, choices one of their own.
const num = (v: unknown, dv: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dv);
const list = (v: unknown, dv: number[], lo: number, hi: number) => (Array.isArray(v) ? v.filter((x) => typeof x === 'number' && Number.isFinite(x)).slice(0, 12).map((x) => Math.min(hi, Math.max(lo, x))) : dv);
const pick = <T extends string>(v: unknown, dv: T, all: readonly T[]) => (all.includes(v as T) ? (v as T) : dv);
export function cleanShaft(raw: any, def: DriveShaft): DriveShaft {
  raw = raw && typeof raw === 'object' ? raw : {};
  return {
    motorX: num(raw.motorX, def.motorX, -100, 400), shaftD: num(raw.shaftD, def.shaftD, 0.5, 6),
    coupler: pick(raw.coupler, def.coupler, ['tube', 'spring', 'solid'] as const), couplerD: num(raw.couplerD, def.couplerD, 0.5, 20), couplerL: num(raw.couplerL, def.couplerL, 0, 40),
    room: num(raw.room, def.room, 0, 5), supports: list(raw.supports, def.supports, -100, 400),
    seat: num(raw.seat, def.seat, 0.5, 20), thick: num(raw.thick, def.thick, 0.5, 20), wall: num(raw.wall, def.wall, 0.3, 10),
    holder: pick(raw.holder, def.holder, ['closed', 'snap'] as const), pinionBlock: pick(raw.pinionBlock, def.pinionBlock, ['pod', 'chassis', 'none'] as const),
    pinionGap: num(raw.pinionGap, def.pinionGap, 0, 30), overhang: num(raw.overhang, def.overhang, 0, 30), backOut: num(raw.backOut, def.backOut, 0, 40),
  };
}
export function cleanBelt(raw: any, def: DriveBelt): DriveBelt {
  raw = raw && typeof raw === 'object' ? raw : {};
  return {
    side: raw.side === 'right' ? 'right' : raw.side === 'left' ? 'left' : def.side,
    rearTeeth: Math.round(num(raw.rearTeeth, def.rearTeeth, 6, 60)), frontTeeth: Math.round(num(raw.frontTeeth, def.frontTeeth, 6, 60)),
    pitch: num(raw.pitch, def.pitch, 0.3, 5), pulleyW: num(raw.pulleyW, def.pulleyW, 0.5, 20), flange: num(raw.flange, def.flange, 0, 5),
    inset: num(raw.inset, def.inset, 0, 30), beltW: num(raw.beltW, def.beltW, 0.3, 20), beltT: num(raw.beltT, def.beltT, 0.2, 5),
    teeth: Math.round(num(raw.teeth, def.teeth, 0, 500)), room: num(raw.room, def.room, 0, 5),
    tensioner: raw.tensioner === true, tensAt: num(raw.tensAt, def.tensAt, -100, 400), tensD: num(raw.tensD, def.tensD, 1, 20),
  };
}
export function cleanFront4(raw: any, def: DriveFront): DriveFront {
  raw = raw && typeof raw === 'object' ? raw : {};
  return { gear: typeof raw.gear === 'string' && raw.gear.length < 80 ? raw.gear : def.gear, supports: list(raw.supports, def.supports, -100, 400), pinionGap: num(raw.pinionGap, def.pinionGap, 0, 30) };
}

// A toothed pulley's pitch diameter.
export const pitchD = (teeth: number, pitch: number) => (teeth * pitch) / Math.PI;
// The length of an open belt round two pulleys `c` apart (pitch diameters a and b).
export function beltLength(a: number, b: number, c: number) {
  const r = Math.abs(a - b) / 2;
  if (c <= r) return Math.PI * (a + b) / 2;
  const t = Math.asin(r / c);
  return 2 * Math.sqrt(c * c - r * r) + (Math.PI * (a + b)) / 2 + 2 * r * t;
}
// How much faster the front wheels run over the ground than the rear ones, in percent: the front axle turns
// `turns` times for each turn of the rear one, on its own tyres.
export const overdrive = (turns: number, frontTyreD: number, rearTyreD: number) => (turns * frontTyreD / rearTyreD - 1) * 100;
