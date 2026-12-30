// Components: the bought parts and settings a design is built around.
// Motors, gear sets, bearings and guides; printer profiles, rule sets and car presets.
//
// Each kind has built-in entries (from makers', retailers' and designers' figures) and can have your own,
// kept in the library. `confirmed: false` marks a value nobody has published or measured yet.
// A design that uses one of your own components carries a copy of it, so the design still
// builds on a computer that does not have your library.

import type { Motor, Gear, Bearing, Guide, Material, Printer, Rules } from './model.ts';

/** A component's values: its name, its numbers and its choices. */
export type ComponentValues = { name: string; confirmed?: boolean; [key: string]: string | number | boolean | undefined };
/** A club's or a series' limits, as a component. */
export type RuleSet = Rules & { name: string; confirmed: boolean };
/** A well-known car's sizes (0: not known). */
export type CarPreset = { name: string; scale: string; wheelbase: number; length: number; width: number; trackF: number; trackR: number; tyreFD: number; tyreFW: number; tyreRD: number; tyreRW: number; weight: number; confirmed: boolean };

// Mabuchi's outline drawings give every size here. The slot makers' motors use these cans: their long cans
// (Slot.it Boxer, NSR King, Sloting Plus Speed, Scaleauto Sprinter) are FK-180 cans, their short cans FC-130.
// `screwTilt`: the line through the two front screw holes, in degrees from level, looking at the motor's face (the
// shaft end), + rising to the right. A slimline's falls to the right by 30°: the left screw is the higher one.
// `pitch` 0: no screw holes (the open-frame SH-030 is held by its frame).
// The solder tabs (`tabSpan`, `tabAngle`, `tabW`, `tabOut`) are estimates, from a photo of a short can: no maker
// publishes where they are. Pod › Motor seat lets a design set its own. The 1:43 cars: SCX Compact and Carrera GO!!!
// run FF-030 type cans (Viking Slot Car Club's motor list, Carrera's 1.5 mm pinions).
export const MOTORS: Record<string, Motor> = {
  fc130: { name: 'Short can (FC-130 · Slot.it V12, NSR Shark)', length: 25.0, width: 20.1, height: 15.1, bossD: 6.15, bossL: 1.7, endD: 10.0, endL: 2.3, shaftD: 2.0, shaftOut: 9.4, pitch: 12.4, screwTilt: 0, tabSpan: 14, tabAngle: 35, tabW: 2, tabOut: 3, confirmed: true },
  fk130: { name: 'Short can, FK-130 type', length: 25.1, width: 20.4, height: 15.4, bossD: 6.15, bossL: 1.6, endD: 6.15, endL: 1.6, shaftD: 2.0, shaftOut: 9.6, pitch: 12.4, screwTilt: 0, tabSpan: 14, tabAngle: 35, tabW: 2, tabOut: 3, confirmed: true },
  fk130p: { name: 'Short can, FK-130 with plastic endbell (FK-130RD, FC-140)', length: 25.0, width: 20.4, height: 15.4, bossD: 6.15, bossL: 1.6, endD: 10.0, endL: 3.0, shaftD: 2.0, shaftOut: 9.6, pitch: 12.4, screwTilt: 0, tabSpan: 14, tabAngle: 35, tabW: 2, tabOut: 3, confirmed: false },
  ff130: { name: 'Short can, long shaft (FF-130SH)', length: 25.1, width: 20.4, height: 15.4, bossD: 6.15, bossL: 1.6, endD: 6.15, endL: 2.1, shaftD: 2.0, shaftOut: 11.55, pitch: 12.4, screwTilt: 0, tabSpan: 14, tabAngle: 35, tabW: 2, tabOut: 3, confirmed: true },
  fk180: { name: 'Long can (FK-180 · Slot.it Boxer, NSR King, Scaleauto Sprinter)', length: 32.1, width: 20.4, height: 15.4, bossD: 6.15, bossL: 1.6, endD: 6.15, endL: 2.1, shaftD: 2.0, shaftOut: 8.55, pitch: 12.4, screwTilt: 0, tabSpan: 14, tabAngle: 35, tabW: 2, tabOut: 3, confirmed: true },
  // 1:24. Mabuchi's FC-280PC/SC drawing: no screw holes. Carrera's own (85426 in most Digital 124 cars, 85494 in the
  // BMW M1) is the same type: 31 × 23.8 × 18.2 in schrauberbude.de's motor list; its shaft, boss and tabs are read off
  // shop photos.
  fc280: { name: '18D can (FC-280)', length: 30.5, width: 24.2, height: 18.3, bossD: 6.15, bossL: 1.6, endD: 8.5, endL: 2.0, shaftD: 2.0, shaftOut: 11.45, pitch: 0, screwTilt: 0, tabSpan: 19.1, tabAngle: 0, tabW: 2, tabOut: 3, confirmed: true },
  cr85426: { name: 'Carrera Digital 124 (85426, 85494 · FC-280 type)', length: 31.0, width: 24.2, height: 18.3, bossD: 8.5, bossL: 2.0, endD: 6.15, endL: 1.6, shaftD: 2.0, shaftOut: 8.5, pitch: 0, screwTilt: 0, tabSpan: 19.1, tabAngle: 0, tabW: 2, tabOut: 3, confirmed: false },
  ff050: { name: 'Slimline (FF-050)', length: 26.9, width: 15.5, height: 12.0, bossD: 4.7, bossL: 1.4, endD: 4.7, endL: 1.9, shaftD: 1.5, shaftOut: 11.0, pitch: 10.0, screwTilt: -30, tabSpan: 10, tabAngle: 0, tabW: 1.6, tabOut: 2.5, confirmed: true },
  ff050l: { name: 'Slimline, long shaft (FF-050, about 14.2 mm)', length: 26.9, width: 15.5, height: 12.0, bossD: 4.7, bossL: 1.4, endD: 4.7, endL: 1.9, shaftD: 1.5, shaftOut: 14.2, pitch: 10.0, screwTilt: -30, tabSpan: 10, tabAngle: 0, tabW: 1.6, tabOut: 2.5, confirmed: false },
  ff030: { name: 'Short slimline (FF-030 · 1:43 SCX Compact, Carrera GO!!!)', length: 18.6, width: 15.5, height: 12.0, bossD: 4.7, bossL: 1.5, endD: 5.0, endL: 0.7, shaftD: 1.5, shaftOut: 7.0, pitch: 10.0, screwTilt: -30, tabSpan: 10, tabAngle: 0, tabW: 1.6, tabOut: 2.5, confirmed: true },
  // Mabuchi's drawing stands it upright: 9.5 across, 18.0 high.
  // 1/64 (HO): the bare N20 and N30 cans that printed HO chassis are built round (HWP Slot Cars, Dannys3dHO), 1 mm
  // shaft. Sellers' drawings: 12 across the round sides, 10 across the flats; N20 15 long, N30 20. Measure yours.
  n20: { name: 'N20 bare can (1/64)', length: 15.0, width: 12.0, height: 10.0, bossD: 4.0, bossL: 0.8, endD: 5.0, endL: 1.0, shaftD: 1.0, shaftOut: 5.0, pitch: 0, screwTilt: 0, tabSpan: 7, tabAngle: 0, tabW: 1.2, tabOut: 2, confirmed: false },
  n30: { name: 'N30 bare can (1/64)', length: 20.0, width: 12.0, height: 10.0, bossD: 4.0, bossL: 0.8, endD: 5.0, endL: 1.0, shaftD: 1.0, shaftOut: 5.0, pitch: 0, screwTilt: 0, tabSpan: 7, tabAngle: 0, tabW: 1.2, tabOut: 2, confirmed: false },
  sh030: { name: 'Small open frame (SH-030 · Ninco NK-1)', length: 18.9, width: 9.5, height: 18.0, bossD: 5.15, bossL: 1.2, endD: 5.0, endL: 1.5, shaftD: 1.5, shaftOut: 4.8, pitch: 0, screwTilt: 0, tabSpan: 7, tabAngle: 0, tabW: 1.5, tabOut: 2, confirmed: true },
};

// Gear sets per layout. Pinion Ø + gear Ø is the figure a pod is built for.
export const GEARS: Record<string, Gear[]> = {
  inline: [
    { id: 'si-in-27-9', name: 'Slot.it inline · crown 27 / pinion 9', gearD: 15.8, gearT: 27, pinionD: 5.5, pinionT: 9, confirmed: true },
    { id: 'si-in-28-9', name: 'Slot.it inline · crown 28 / pinion 9', gearD: 16.3, gearT: 28, pinionD: 5.5, pinionT: 9, confirmed: true },
    { id: 'si-in-24-9', name: 'Slot.it inline · crown 24 / pinion 9', gearD: 14.4, gearT: 24, pinionD: 5.5, pinionT: 9, confirmed: true },
    { id: 'nsr-in-27-10', name: 'NSR inline · crown 27 / pinion 10', gearD: 15.8, gearT: 27, pinionD: 5.5, pinionT: 10, confirmed: false },
    { id: 'sc-in-26-10', name: 'Scaleauto inline · crown 26 / pinion 10', gearD: 14.1, gearT: 26, pinionD: 5.5, pinionT: 10, confirmed: true },
    // 1/64 (HO): Tomy Super G+, Mega G and Life-Like run 7 / 25; HOPRA's spec classes 7 / 23. No maker gives the
    // module; 64 DP (about 0.4) is a forum figure, so the diameters are 0.4 × (teeth + 2) until measured.
    { id: 'ho-in-25-7', name: 'HO inline (Tomy, Mega G) · crown 25 / pinion 7', gearD: 10.8, gearT: 25, pinionD: 3.6, pinionT: 7, confirmed: false },
    { id: 'ho-in-23-7', name: 'HO inline (HOPRA spec) · crown 23 / pinion 7', gearD: 10.0, gearT: 23, pinionD: 3.6, pinionT: 7, confirmed: false },
    { id: 'ho-in-23-8', name: 'HO inline · crown 23 / pinion 8', gearD: 10.0, gearT: 23, pinionD: 4.0, pinionT: 8, confirmed: false },
  ],
  sidewinder: [
    { id: 'si-sw-34-11', name: 'Slot.it sidewinder · spur 34 / pinion 11', gearD: 18.0, gearT: 34, pinionD: 6.5, pinionT: 11, confirmed: true },
    { id: 'si-sw-36-11', name: 'Slot.it sidewinder · spur 36 / pinion 11', gearD: 18.0, gearT: 36, pinionD: 6.5, pinionT: 11, confirmed: true },
    { id: 'nsr-sw-32-11', name: 'NSR sidewinder · spur 32 / pinion 11', gearD: 17.5, gearT: 32, pinionD: 6.75, pinionT: 11, confirmed: true },
    { id: 'nsr-sw-31-13', name: 'NSR Hypercar sidewinder · spur 31 / pinion 13', gearD: 16.8, gearT: 31, pinionD: 7.5, pinionT: 13, confirmed: true },
    { id: 'sp-sw-32-12', name: 'Sloting Plus sidewinder · spur 32 / pinion 12', gearD: 18.0, gearT: 32, pinionD: 7.0, pinionT: 12, confirmed: true },
    { id: 'sc-sw-30-11', name: 'Scaleauto sidewinder · spur 30 / pinion 11', gearD: 16.5, gearT: 30, pinionD: 6.5, pinionT: 11, confirmed: true },
    // Carrera Digital 124: module 0.5, always 60 teeth together, so 15 mm between the shafts (Frankenslot).
    { id: 'cr24-sw-50-10', name: 'Carrera 1/24 sidewinder · spur 50 / pinion 10', gearD: 26.0, gearT: 50, pinionD: 6.0, pinionT: 10, discT: 3, bossL: 2, confirmed: true },
    { id: 'cr24-sw-48-12', name: 'Carrera 1/24 sidewinder · spur 48 / pinion 12', gearD: 25.0, gearT: 48, pinionD: 7.0, pinionT: 12, discT: 3, bossL: 2, confirmed: true },
    { id: 'cr24-sw-46-14', name: 'Carrera 1/24 sidewinder · spur 46 / pinion 14 (BMW M1)', gearD: 24.0, gearT: 46, pinionD: 8.0, pinionT: 14, discT: 3, bossL: 2, confirmed: true },
  ],
  anglewinder: [
    { id: 'si-aw-28-11', name: 'Slot.it anglewinder 25° · crown 28 / pinion 11', gearD: 16.0, gearT: 28, pinionD: 6.5, pinionT: 11, angle: 25, confirmed: true },
    { id: 'si-aw-32-11', name: 'Slot.it anglewinder 25° · crown 32 / pinion 11', gearD: 18.0, gearT: 32, pinionD: 6.5, pinionT: 11, angle: 25, confirmed: true },
    { id: 'nsr-aw-31-13', name: 'NSR anglewinder 15° · crown 31 / pinion 13', gearD: 16.8, gearT: 31, pinionD: 7.5, pinionT: 13, angle: 15, confirmed: true },
    { id: 'sp-aw-29-12', name: 'Sloting Plus anglewinder 11° · crown 29 / pinion 12', gearD: 16.8, gearT: 29, pinionD: 7.0, pinionT: 12, angle: 11, confirmed: true },
    { id: 'sc24-aw-44-14', name: 'Scaleauto 1/24 anglewinder · spur 44 / pinion 14', gearD: 23.0, gearT: 44, pinionD: 7.5, pinionT: 14, angle: 12, confirmed: false },
    { id: 'brm24-aw-41-11', name: 'BRM 1/24 anglewinder · spur 41 / pinion 11', gearD: 21.6, gearT: 41, pinionD: 6.4, pinionT: 11, angle: 15, confirmed: false },
  ],
};

// Bearings and bushings for the axles. `flanges`: 1, or 2 for one with a flange on each side of the upright.
// `ecc`: an eccentric bushing's offset, how far its bore sits off its centre (it turns to set the axle's height).
// The flanged ball bearings are NSK's catalogue sizes; Sloting Plus gives the holes its parts need.
const bearing = (b: Omit<Bearing, 'flanges' | 'ecc'> & Partial<Bearing>): Bearing => ({ flanges: 1, ecc: 0, ...b });
export const BEARINGS: Record<string, Bearing> = {
  ball: bearing({ name: 'Ball bearing 3/32" · seat Ø4.75', seat: 4.75, width: 2.4, flangeD: 0, flangeT: 0, confirmed: true }),
  fr133zz: bearing({ name: 'Flanged ball bearing 3/32", shielded (NSK FR133ZZ, R133-2Z) · seat Ø4.76', seat: 4.76, width: 2.38, flangeD: 5.94, flangeT: 0.79, confirmed: true }),
  fr133: bearing({ name: 'Flanged ball bearing 3/32", open (NSK FR133) · seat Ø4.76', seat: 4.76, width: 1.59, flangeD: 5.94, flangeT: 0.46, confirmed: true }),
  bushing: bearing({ name: 'Flanged bronze bushing 3/32" × 3/16" (Oilite) · seat Ø4.76', seat: 4.76, width: 2.5, flangeD: 6.0, flangeT: 0.6, confirmed: false }),
  universal: bearing({ name: 'Sloting Plus universal bushing · seat Ø4.8', seat: 4.8, width: 2.5, flangeD: 0, flangeT: 0, confirmed: true }),
  ecc03: bearing({ name: 'Eccentric bushing 3/32", 0.3 mm (Sloting Plus SP051200) · seat Ø4.8', seat: 4.8, width: 2.5, flangeD: 0, flangeT: 0, ecc: 0.3, confirmed: false }),
  ecc06: bearing({ name: 'Eccentric bushing 3/32", 0.6 mm (Sloting Plus SP051201) · seat Ø4.8', seat: 4.8, width: 2.5, flangeD: 0, flangeT: 0, ecc: 0.6, confirmed: false }),
  ball3: bearing({ name: 'Ball bearing 3 mm axle · seat Ø6', seat: 6.0, width: 2.5, flangeD: 0, flangeT: 0, confirmed: true }),
  mf63: bearing({ name: 'Flanged ball bearing 3 mm (NSK MF63ZZ) · seat Ø6', seat: 6.0, width: 2.5, flangeD: 7.2, flangeT: 0.6, confirmed: true }),
  // 1:24 (research of 2026-11-29). BRM, Plafit and Scaleauto run 3 mm axles in flanged 3 × 6 bearings; their own
  // pages give no width or flange, so the standard MF63 sizes stand in until measured. US 1:24 (H&R) runs 1/8"
  // axles in 1/4" bushings: the chassis hole is 1/4" (Professor Motor PMTR1177). Scaleauto's SC-1353 is a nylon
  // eccentric with a flange on each side, about 0.5 mm of travel, for a 5 mm seat.
  brm410: bearing({ name: 'Flanged ball bearing 3 × 6 mm (BRM S-410, Plafit PL8261) · seat Ø6', seat: 6.0, width: 2.5, flangeD: 7.2, flangeT: 0.6, confirmed: false }),
  hr18: bearing({ name: 'Bushing 1/8" axle, 1/4" outside (H&R, US 1:24) · seat Ø6.35', seat: 6.35, width: 3.2, flangeD: 0, flangeT: 0, confirmed: false }),
  // 1/64 (HO): spec classes allow no ball bearings. The axle runs in a plain hole (printed, or drilled to size) or
  // in a bronze bushing. Rear axles 1/16" (1.59) on Tomy and Aurora AFX; 1/16" × 1/8" flanged bushings.
  ho116: bearing({ name: 'Plain hole, 1/16" axle (1/64) · Ø1.65', seat: 1.65, width: 2.0, flangeD: 0, flangeT: 0, confirmed: false }),
  ho116b: bearing({ name: 'Flanged bronze bushing 1/16" × 1/8" (1/64) · seat Ø3.18', seat: 3.18, width: 2.4, flangeD: 4.76, flangeT: 0.5, confirmed: false }),
  sc1353: bearing({ name: 'Eccentric nylon bushing 3/32", 0.5 mm (Scaleauto SC-1353) · seat Ø5', seat: 5.0, width: 2.5, flangeD: 6.5, flangeT: 0.6, flanges: 2, ecc: 0.5, confirmed: false }),
};

export const GUIDES: Record<string, Guide> = {
  slotit: { name: 'Slot.it CH85 (screw-in)', hole: 3.7, bladeL: 21, depth: 6.4, flange: 1.5, post: 0, confirmed: false },
  nsr: { name: 'NSR 4844', hole: 3.5, bladeL: 21, depth: 6.4, flange: 1.5, post: 0, confirmed: false },
  sloting: { name: 'Sloting Plus SP101003', hole: 3.7, bladeL: 24, depth: 6.4, flange: 1.5, post: 0, confirmed: true },
  scaleauto: { name: 'Scaleauto universal (3.7 post)', hole: 3.8, bladeL: 24, depth: 8.3, flange: 1.5, post: 0, confirmed: false },
  scalextric: { name: 'Scalextric (3.75 post)', hole: 3.85, bladeL: 27.6, depth: 6.4, flange: 1.5, post: 0, confirmed: false },
  carrera: { name: 'Carrera 1/32 and 1/24 (3.9 post)', hole: 4.0, bladeL: 25.4, depth: 6.4, flange: 1.5, post: 0, confirmed: false },
  g24: { name: '1/24 guide, 3/16" post', hole: 4.9, bladeL: 24, depth: 6.4, flange: 1.5, post: 0, confirmed: false },
  // 1/64 (HO): one guide pin, pressed or glued in. Its diameter is not published: measure yours.
  pin: { name: 'HO guide pin (1/64)', hole: 1.6, bladeL: 2, depth: 6.4, flange: 0.5, post: 0, confirmed: false },
  custom: { name: 'Custom', hole: 3.7, bladeL: 21, depth: 6.4, flange: 1.5, post: 0, confirmed: false },
};

export const MATERIALS: Record<string, Material> = {
  petg: { name: 'PETG', density: 1.27 },
  pla: { name: 'PLA+', density: 1.24 },
  abs: { name: 'ABS / ASA', density: 1.05 },
  nylon: { name: 'SLS / MJF nylon', density: 1.01 },
};

export const PRINTERS: Record<string, Omit<Printer, 'fixes'>> = {
  petg04: { name: 'PETG · 0.4 nozzle', material: 'petg', nozzle: 0.4, holeFix: 0.2, boreFix: 0.2, minWall: 0.8, bridge: 8, overhang: 50 },
  pla04: { name: 'PLA+ · 0.4 nozzle', material: 'pla', nozzle: 0.4, holeFix: 0.2, boreFix: 0.2, minWall: 0.8, bridge: 10, overhang: 55 },
  abs04: { name: 'ABS / ASA · 0.4 nozzle', material: 'abs', nozzle: 0.4, holeFix: 0.25, boreFix: 0.25, minWall: 0.8, bridge: 6, overhang: 45 },
  petg025: { name: 'PETG · 0.25 nozzle', material: 'petg', nozzle: 0.25, holeFix: 0.15, boreFix: 0.15, minWall: 0.5, bridge: 6, overhang: 50 },
  nylon: { name: 'SLS / MJF nylon (print service)', material: 'nylon', nozzle: 0.4, holeFix: 0.1, boreFix: 0.1, minWall: 1.0, bridge: 200, overhang: 89 },
};

// Limits a club or series sets. The Final check compares the design with the chosen set.
export const RULESETS: Record<string, RuleSet> = {
  bscra32gt: { name: 'BSCRA 1/32 Sports / GT', maxWidth: 64, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 105, minClearance: 0.5, confirmed: true },
  bscra32saloon: { name: 'BSCRA 1/32 Saloon', maxWidth: 64, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 107, minClearance: 0.5, confirmed: true },
  bscra32f1: { name: 'BSCRA 1/32 F1', maxWidth: 68, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 110, minClearance: 0.5, confirmed: true },
  club075: { name: 'Club 1/32, 0.75 mm clearance', maxWidth: 64, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 105, minClearance: 0.75, confirmed: true },
  club1: { name: 'Club 1/32, 1 mm clearance', maxWidth: 64, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 105, minClearance: 1.0, confirmed: true },
  endurance025: { name: 'Endurance 1/32, 0.25 mm clearance', maxWidth: 64, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 105, minClearance: 0.25, confirmed: true },
  hopra64: { name: 'HOPRA 1/64 (HO)', maxWidth: 33.3, maxLength: 76.2, maxHeight: 19, maxMagnets: 2, guideLeadMax: 60, minClearance: 0.4, confirmed: true },
  hypercar: { name: 'NSR Hypercar (66 mm track)', maxWidth: 66, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 110, minClearance: 0.5, confirmed: false },
  // Spanish and Portuguese rally rules ask for 1 mm under the chassis and the motor; the widths and guide leads are Frame's usual ones.
  rally32: { name: 'Rally 1/32, 1 mm clearance', maxWidth: 64, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 110, minClearance: 1.0, confirmed: false },
  rally24: { name: 'Rally 1/24, 1 mm clearance', maxWidth: 83, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 135, minClearance: 1.0, confirmed: false },
  sc24lmp: { name: 'Scaleauto 1/24 LMP', maxWidth: 83, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 130, minClearance: 1.0, confirmed: true },
  carrera24: { name: 'Carrera 1/24, no class rules', maxWidth: 90, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 150, minClearance: 1.0, confirmed: true },
  bscra24: { name: 'BSCRA 1/24', maxWidth: 83, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 130, minClearance: 0.5, confirmed: true },
};

// Wheelbases of well-known cars, to start a chassis from, and their other sizes where the maker publishes
// them: length, width, track (tyre centre to tyre centre), tyres (diameter × width) and weight. 0: not known.
// Designer's, retailer's and makers' figures.
export const CAR_SIZES = ['length', 'width', 'trackF', 'trackR', 'tyreFD', 'tyreFW', 'tyreRD', 'tyreRW', 'weight'];
const sized = (cars: Record<string, Partial<CarPreset>>) => Object.fromEntries(Object.entries(cars).map(([id, c]) => [id, { ...Object.fromEntries(CAR_SIZES.map((k) => [k, 0])), ...c }])) as Record<string, CarPreset>;
export const CARS = sized({
  'sx-mini': { name: 'Scalextric Mini', scale: '1/32', wheelbase: 63, confirmed: false },
  'sx-capri': { name: 'Scalextric Capri / Escort Mexico', scale: '1/32', wheelbase: 75, confirmed: false },
  'sx-f40': { name: 'Scalextric Ferrari F40', scale: '1/32', wheelbase: 76, confirmed: false },
  'sx-sierra': { name: 'Scalextric Sierra', scale: '1/32', wheelbase: 81, confirmed: false },
  'sx-962': { name: 'Scalextric Group C Porsche 962', scale: '1/32', wheelbase: 83.2, confirmed: false },
  'sx-btcc': { name: 'Scalextric Audi / Laguna BTCC', scale: '1/32', wheelbase: 84, confirmed: false },
  'sx-camaro': { name: 'Scalextric Camaro / Boss 302', scale: '1/32', wheelbase: 86.5, confirmed: false },
  'cr-m3': { name: 'Carrera BMW M3 DTM', scale: '1/32', wheelbase: 85.5, confirmed: false },
  'cr-m4': { name: 'Carrera BMW M4 DTM', scale: '1/32', wheelbase: 87, confirmed: false },
  'cr-charger': { name: 'Carrera Dodge Charger', scale: '1/32', wheelbase: 92.5, confirmed: false },
  'fly-917': { name: 'Fly Porsche 917', scale: '1/32', wheelbase: 74, confirmed: false },
  'fly-gt1': { name: 'Fly Porsche 911 GT1', scale: '1/32', wheelbase: 77.5, confirmed: false },
  'fly-lola': { name: 'Fly Lola', scale: '1/32', wheelbase: 83.5, confirmed: false },
  'nc-cobra': { name: 'Ninco Cobra', scale: '1/32', wheelbase: 71.5, confirmed: false },
  'nc-mclaren': { name: 'Ninco McLaren F1 / Mercedes', scale: '1/32', wheelbase: 84, confirmed: false },
  'gt-mp412c': { name: 'McLaren MP4-12C (example chassis)', scale: '1/32', wheelbase: 83.4, confirmed: false },
  // Policar's own product pages (wheelbase, length, width, weight).
  'pc-312b2': { name: 'Policar Ferrari 312 B2', scale: '1/32', wheelbase: 86, length: 126, width: 61, weight: 48, confirmed: false },
  'pc-lotus72': { name: 'Policar Lotus 72', scale: '1/32', wheelbase: 85.4, length: 126, weight: 48, confirmed: false },
  'pc-brmp160': { name: 'Policar BRM P160 / P153', scale: '1/32', wheelbase: 86, length: 124.5, width: 61.5, weight: 50, confirmed: false },
  'pc-330p4': { name: 'Policar Ferrari 330 P4 / 412P', scale: '1/32', wheelbase: 93.8, length: 132, width: 60.5, weight: 58.5, confirmed: false },
  'pc-f40': { name: 'Policar Ferrari F40', scale: '1/32', wheelbase: 95.7, length: 135, width: 63, weight: 79, confirmed: false },
  'pc-gt86': { name: 'Policar Toyota GT86', scale: '1/32', wheelbase: 88, length: 133, width: 55.5, weight: 80, confirmed: false },
  'pc-wrx': { name: 'Policar Subaru WRX STI', scale: '1/32', wheelbase: 92, length: 142, width: 57, weight: 85.5, confirmed: false },
  // BRM and TTS spec sheets as a retailer quotes them (wheelbase, length, width, tyres, weight).
  'brm-simca': { name: 'BRM Simca 1000', scale: '1/24', wheelbase: 93, length: 155, width: 73, tyreFD: 22.5, tyreFW: 10, tyreRD: 23.5, tyreRW: 11.3, weight: 137, confirmed: false },
  'brm-kadett': { name: 'BRM Opel Kadett', scale: '1/24', wheelbase: 99, length: 165, width: 73, tyreFD: 22.5, tyreFW: 10, tyreRD: 23.5, tyreRW: 11.3, weight: 132, confirmed: false },
  'brm-gta': { name: 'BRM Alfa Romeo GTA 1300 Junior', scale: '1/24', wheelbase: 99, length: 168, width: 71, tyreFD: 22.5, tyreFW: 10, tyreRD: 23.5, tyreRW: 11.3, weight: 126, confirmed: false },
  'brm-escort': { name: 'BRM Ford Escort Mk1', scale: '1/24', wheelbase: 100, length: 164, width: 75, tyreFD: 22.5, tyreFW: 9.5, tyreRD: 22.5, tyreRW: 11, weight: 136, confirmed: false },
  'brm-scirocco': { name: 'BRM VW Scirocco', scale: '1/24', wheelbase: 100, length: 160, width: 73, tyreFD: 23.5, tyreFW: 11, tyreRD: 23.5, tyreRW: 12.5, weight: 130, confirmed: false },
  'brm-capri': { name: 'BRM Ford Capri RS 2600', scale: '1/24', wheelbase: 103, length: 177, width: 74, tyreFD: 23.5, tyreFW: 11, tyreRD: 23.5, tyreRW: 12, weight: 138, confirmed: false },
  'brm-2002': { name: 'BRM BMW 2002ti', scale: '1/24', wheelbase: 104, length: 175, width: 73, tyreFD: 22.5, tyreFW: 10, tyreRD: 23.5, tyreRW: 11.3, weight: 139, confirmed: false },
  'brm-240z': { name: 'BRM Datsun 240Z', scale: '1/24', wheelbase: 93, length: 173, width: 71, tyreFD: 22.5, tyreFW: 11, tyreRD: 23, tyreRW: 12.5, weight: 130, confirmed: false },
  'brm-911rsr': { name: 'BRM Porsche 911 RSR 1973 / 911S', scale: '1/24', wheelbase: 94, length: 173, width: 77, tyreFD: 22.5, tyreFW: 11, tyreRD: 23.5, tyreRW: 12, weight: 130, confirmed: false },
  'brm-mini': { name: 'BRM Mini Cooper', scale: '1/24', wheelbase: 84, length: 125, width: 68, tyreFD: 21, tyreFW: 10, tyreRD: 21, tyreRW: 10, weight: 115, confirmed: false },
  'brm-camaro': { name: 'BRM Camaro Z28', scale: '1/24', wheelbase: 114, length: 200, width: 82, tyreFD: 26, tyreFW: 10, tyreRD: 27, tyreRW: 12, weight: 200, confirmed: false },
  'brm-mustang': { name: 'BRM Ford Mustang 1969/70', scale: '1/24', wheelbase: 114, length: 200, width: 72, tyreFD: 26, tyreFW: 10, tyreRD: 27, tyreRW: 12, weight: 200, confirmed: false },
  'brm-917': { name: 'BRM Porsche 917K', scale: '1/24', wheelbase: 90, length: 175, width: 87, tyreFD: 24.5, tyreFW: 12.5, tyreRD: 26.5, tyreRW: 17, weight: 172, confirmed: false },
  'brm-512m': { name: 'BRM Ferrari 512M', scale: '1/24', wheelbase: 97, length: 172, width: 86.5, tyreFD: 25, tyreFW: 12.6, tyreRD: 27, tyreRW: 16.5, weight: 182, confirmed: false },
  'brm-gt40': { name: 'BRM Ford GT40 MkII', scale: '1/24', wheelbase: 100, length: 175, width: 75.5, tyreFD: 24.5, tyreFW: 12.5, tyreRD: 26.5, tyreRW: 17, weight: 168, confirmed: false },
  'brm-911gt1': { name: 'BRM Porsche 911 GT1', scale: '1/24', wheelbase: 103, length: 195, width: 86, tyreFD: 26, tyreFW: 12, tyreRD: 28, tyreRW: 15, weight: 195, confirmed: false },
  'brm-f1gtr': { name: 'BRM McLaren F1 GTR', scale: '1/24', wheelbase: 115, length: 195, width: 86, tyreFD: 26, tyreFW: 12, tyreRD: 27, tyreRW: 14, weight: 195, confirmed: false },
  'tts-t33': { name: 'TTS Alfa Romeo T33/3', scale: '1/24', wheelbase: 93, length: 157, width: 78, tyreFD: 22.5, tyreFW: 11.5, tyreRD: 25.5, tyreRW: 15.5, weight: 143, confirmed: false },
  // Carrera Digital 124: the technical data in the test reports on Carrera's own site (wheelbase, length, track, weight).
  // Its track is taken over the outside of the tyres: between their centres it would make the 911 RSR 96 mm wide, where
  // 1:24 of the real car is 85. So a tyre's width is taken off (13 at the rear: Super Tires, Ortmann; 9 in front, from
  // photos). The cars after them: wheelbases from a German forum's list.
  'cr24-capri': { name: 'Carrera D124 Ford Capri Zakspeed Turbo', scale: '1/24', wheelbase: 106, length: 210, trackF: 66.5, trackR: 68, tyreRD: 28, tyreRW: 13, weight: 230, confirmed: false },
  'cr24-911rsr': { name: 'Carrera D124 Porsche 911 RSR (991)', scale: '1/24', wheelbase: 105.5, length: 202, trackF: 74, trackR: 70, tyreRD: 28, tyreRW: 13, weight: 250, confirmed: false },
  'cr24-c63': { name: 'Carrera D124 Mercedes-AMG C 63 DTM', scale: '1/24', wheelbase: 115, length: 210, trackF: 71, trackR: 68, tyreRD: 28, tyreRW: 13, weight: 240, confirmed: false },
  'cr24-rs5': { name: 'Carrera D124 Audi RS5 DTM', scale: '1/24', wheelbase: 115, length: 213, trackF: 71, trackR: 67, tyreRD: 28, tyreRW: 13, weight: 243, confirmed: false },
  'cr24-cheetah': { name: 'Carrera D124 Bill Thomas Cheetah', scale: '1/24', wheelbase: 95, length: 157, trackF: 61, trackR: 69, tyreRD: 28, tyreRW: 13, weight: 210, confirmed: false },
  'cr24-gt40': { name: 'Carrera D124 Ford GT40 MkII', scale: '1/24', wheelbase: 100.5, tyreRD: 28, tyreRW: 13, confirmed: false },
  'cr24-575': { name: 'Carrera D124 Ferrari 575 GTC', scale: '1/24', wheelbase: 111, tyreRD: 28, tyreRW: 13, confirmed: false },
  'cr24-c6r': { name: 'Carrera D124 Corvette C6R', scale: '1/24', wheelbase: 111, tyreRD: 28, tyreRW: 13, confirmed: false },
  'cr24-dbr9': { name: 'Carrera D124 Aston Martin DBR9', scale: '1/24', wheelbase: 115, tyreRD: 28, tyreRW: 13, confirmed: false },
  'cr24-rsspyder': { name: 'Carrera D124 Porsche RS Spyder', scale: '1/24', wheelbase: 119.5, tyreRD: 28, tyreRW: 13, confirmed: false },
  // Scaleauto, as a retailer quotes it.
  'sc-huracan': { name: 'Scaleauto Lamborghini Huracán GT3', scale: '1/24', wheelbase: 110, length: 186, width: 86, tyreFD: 25.5, tyreFW: 8, tyreRD: 27.5, tyreRW: 13, confirmed: false },
  'sc-lmp': { name: 'Scaleauto 1/24 LMP', scale: '1/24', wheelbase: 124, confirmed: true },
});

// ------------------------------------------------------------ what each kind holds
// field: [key, label, [lowest, highest], unit, whole number?]
export type Field = [key: string, label: string, range: [number, number], unit: string, whole?: boolean];
export interface ComponentKind {
  one: string;
  many: string;
  group: string;
  inDesign?: boolean;
  choices?: Record<string, Record<string, string>>;
  fields: Field[];
  fresh: ComponentValues;
  line(c: ComponentValues): string;
  noConfirm?: boolean;
}

const LAYOUTS: Record<string, string> = { inline: 'Inline', sidewinder: 'Sidewinder', anglewinder: 'Anglewinder' };
export const KINDS: Record<string, ComponentKind> = {
  motor: {
    one: 'Motor', many: 'Motors', group: 'Components', inDesign: true,
    fields: [['length', 'Can length', [5, 80], 'mm'], ['width', 'Across the round sides', [5, 60], 'mm'], ['height', 'Across the flats', [5, 60], 'mm'], ['bossD', 'Front boss diameter', [1, 20], 'mm'], ['bossL', 'Front boss length', [0, 10], 'mm'],
      ['endD', 'Rear boss diameter', [1, 30], 'mm'], ['endL', 'Rear boss length', [0, 10], 'mm'], ['shaftD', 'Shaft diameter', [0.5, 6], 'mm'], ['shaftOut', 'Shaft beyond the can', [1, 30], 'mm'], ['pitch', 'Screw spacing (0: none)', [0, 40], 'mm'], ['screwTilt', 'Screw line, from level (looking at the shaft end, + rising to the right)', [-90, 90], '°'],
      ['tabSpan', 'Solder tabs apart, centre to centre (0: none)', [0, 40], 'mm'], ['tabAngle', 'Line through the tabs, from level', [-90, 90], '°'], ['tabW', 'Solder tab width', [0.2, 10], 'mm'], ['tabOut', 'Tabs stick out of the endbell', [0, 15], 'mm']],
    fresh: { ...MOTORS.fc130, name: 'My motor', confirmed: false },
    line: (c: Motor & ComponentValues) => `${c.length} × ${c.width} × ${c.height}`,
  },
  gear: {
    one: 'Gear set', many: 'Gear sets', group: 'Components', inDesign: true,
    choices: { layout: LAYOUTS, boss: { in: 'Boss towards the bearing', out: 'Boss towards the wheel' } },
    fields: [['gearD', 'Gear diameter', [4, 60], 'mm'], ['gearT', 'Gear teeth', [6, 120], '', true], ['pinionD', 'Pinion diameter', [2, 30], 'mm'], ['pinionT', 'Pinion teeth', [5, 40], '', true], ['angle', 'Motor angle to the axle (anglewinder)', [0, 45], '°'],
      ['discT', 'Thickness of the toothed disc', [0.5, 10], 'mm'], ['bossL', 'Boss length (0 for none)', [0, 10], 'mm'], ['bossD', 'Boss diameter', [1, 20], 'mm']],
    fresh: { name: 'My gear set', layout: 'sidewinder', boss: 'in', gearD: 18, gearT: 34, pinionD: 6.5, pinionT: 11, angle: 25, discT: 2, bossL: 2, bossD: 6.5, confirmed: false },
    line: (c: Gear & ComponentValues) => `${LAYOUTS[c.layout!]} · ${c.gearT} / ${c.pinionT} · Ø${c.gearD} + Ø${c.pinionD}`,
  },
  bearing: {
    one: 'Bearing', many: 'Bearings', group: 'Components', inDesign: true,
    fields: [['seat', 'Seat diameter', [1, 20], 'mm'], ['width', 'Width (between the flanges, with two)', [0.5, 10], 'mm'], ['flangeD', 'Flange diameter (0 for none)', [0, 30], 'mm'], ['flangeT', 'Flange thickness', [0, 5], 'mm'],
      ['flanges', 'Flanges (1, or 2: one each side)', [1, 2], '', true], ['ecc', 'Eccentric offset (0 for none)', [0, 2], 'mm']],
    fresh: { name: 'My bearing', seat: 4.75, width: 2.4, flangeD: 0, flangeT: 0, flanges: 1, ecc: 0, confirmed: false },
    line: (c: Bearing & ComponentValues) => `seat Ø${c.seat}${c.flangeD > 0 ? ` · ${c.flanges === 2 ? 'two flanges' : 'flange'} Ø${c.flangeD} × ${c.flangeT}` : ''}${c.ecc > 0 ? ` · eccentric ${c.ecc}` : ''}`,
  },
  guide: {
    one: 'Guide', many: 'Guides', group: 'Components', inDesign: true,
    fields: [['hole', 'Hole in the chassis', [0.5, 12], 'mm'], ['bladeL', 'Blade length (a pin: its diameter)', [1, 60], 'mm'],
      ['depth', 'Depth, from under its flange to the bottom of the blade', [0.5, 20], 'mm'], ['flange', 'Flange thickness', [0, 6], 'mm'], ['post', 'Post length, above the flange (0: not known)', [0, 40], 'mm']],
    fresh: { name: 'My guide', hole: 3.7, bladeL: 21, depth: 6.4, flange: 1.5, post: 0, confirmed: false },
    line: (c: Guide & ComponentValues) => `hole Ø${c.hole} · blade ${c.bladeL}`,
  },
  printer: {
    one: 'Printer', many: 'Printers', group: 'Setup',
    choices: { material: Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.name])) },
    fields: [['nozzle', 'Nozzle', [0.1, 2], 'mm'], ['holeFix', 'Fix for upright holes', [-0.5, 1], 'mm'], ['boreFix', 'Fix for sideways holes', [-0.5, 1], 'mm'], ['minWall', 'Minimum wall', [0.2, 5], 'mm'], ['bridge', 'Longest bridge', [0, 200], 'mm'], ['overhang', 'Steepest overhang', [0, 89], '°']],
    fresh: { ...PRINTERS.petg04, name: 'My printer' },
    line: (c: Printer & ComponentValues) => `${MATERIALS[c.material]?.name ?? ''} · ${c.nozzle} nozzle · hole fix ${c.holeFix} / ${c.boreFix}`,
    noConfirm: true,
  },
  rules: {
    one: 'Rule set', many: 'Rule sets', group: 'Setup',
    fields: [['maxWidth', 'Widest allowed', [1, 500], 'mm'], ['maxLength', 'Longest allowed (0: no limit)', [0, 1000], 'mm'], ['maxHeight', 'Highest allowed, body on (0: no limit)', [0, 500], 'mm'], ['maxMagnets', 'Most traction magnets (0: no limit)', [0, 20], '', true], ['guideLeadMax', 'Longest guide lead', [1, 1000], 'mm'], ['minClearance', 'Least clearance', [0, 50], 'mm']],
    fresh: { name: 'My club', maxWidth: 64, maxLength: 0, maxHeight: 0, maxMagnets: 0, guideLeadMax: 105, minClearance: 0.75, confirmed: false },
    line: (c: RuleSet & ComponentValues) => `width ${c.maxWidth} · lead ${c.guideLeadMax} · clearance ${c.minClearance}`,
  },
  car: {
    one: 'Car preset', many: 'Car presets', group: 'Setup',
    choices: { scale: { '1/32': '1/32', '1/24': '1/24', '1/43': '1/43', '1/64': '1/64' } },
    fields: [['wheelbase', 'Wheelbase', [20, 300], 'mm'], ['length', 'Length (0: not known)', [0, 600], 'mm'], ['width', 'Width (0: not known)', [0, 300], 'mm'],
      ['trackF', 'Front track, tyre centres', [0, 300], 'mm'], ['trackR', 'Rear track, tyre centres', [0, 300], 'mm'],
      ['tyreFD', 'Front tyre diameter', [0, 100], 'mm'], ['tyreFW', 'Front tyre width', [0, 60], 'mm'], ['tyreRD', 'Rear tyre diameter', [0, 100], 'mm'], ['tyreRW', 'Rear tyre width', [0, 60], 'mm'],
      ['weight', 'Weight (0: not known)', [0, 1000], 'g']],
    fresh: { name: 'My car', scale: '1/32', wheelbase: 80, length: 0, width: 0, trackF: 0, trackR: 0, tyreFD: 0, tyreFW: 0, tyreRD: 0, tyreRW: 0, weight: 0, confirmed: false },
    line: (c: CarPreset & ComponentValues) => [`${c.scale} · wheelbase ${c.wheelbase}`, c.length ? `length ${c.length}` : '', c.width ? `width ${c.width}` : '', c.tyreRD ? `rear tyres ${c.tyreRD} × ${c.tyreRW}` : '', c.weight ? `${c.weight} g` : ''].filter(Boolean).join(' · '),
  },
};
export const COMPONENT_KINDS = Object.keys(KINDS);
// Kinds a design can carry its own copy of.
export const DESIGN_KINDS = COMPONENT_KINDS.filter((k) => KINDS[k].inDesign);

const TABLES: Record<string, Record<string, object>> = { motor: MOTORS, bearing: BEARINGS, guide: GUIDES, printer: PRINTERS, rules: RULESETS, car: CARS };
// The built-in entries of a kind: [{ id, ...values }].
export function builtins(kind: string): (ComponentValues & { id: string })[] {
  // Shown with the shape such gears usually have (see gearShape in model.ts): a spur gear is a 2 mm disc with a 2 mm boss, a crown 3 mm with none.
  if (kind === 'gear') return Object.entries(GEARS).flatMap(([layout, list]) => list.map((g) => ({ angle: 0, boss: 'in', discT: layout === 'sidewinder' ? 2 : 3, bossL: layout === 'sidewinder' ? 2 : 0, bossD: Math.min(6.5, Math.round(g.gearD * 4.5) / 10), ...g, layout })));
  return Object.entries(TABLES[kind] ?? {}).filter(([id]) => !(kind === 'guide' && id === 'custom')).map(([id, c]) => ({ id, ...c }) as ComponentValues & { id: string });
}

// One component, checked: known fields only, numbers within their limits, a plain name.
// raw: untrusted, from the library or a file.
export function cleanComponent(kind: string, raw: any): ComponentValues {
  const k = KINDS[kind];
  if (!k) throw Error('This is not a known kind of component.');
  raw = raw && typeof raw === 'object' ? raw : {};
  const out: ComponentValues = { name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 80) : k.fresh.name };
  for (const [key, options] of Object.entries(k.choices ?? {})) out[key] = Object.hasOwn(options, raw[key]) ? raw[key] : k.fresh[key];
  for (const [key, , [lo, hi], , whole] of k.fields) {
    const v = typeof raw[key] === 'number' && Number.isFinite(raw[key]) ? Math.min(hi, Math.max(lo, raw[key])) : k.fresh[key] as number;
    out[key] = whole ? Math.round(v) : v;
  }
  if (!k.noConfirm) out.confirmed = raw.confirmed === true;
  return out;
}
