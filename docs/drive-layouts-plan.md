# Front motor, front drive and 4WD — plan

Status: **built** (9 December 2026; no design preview, as asked). Decisions in section 8.
Asked for by Dangermouse (a 1/24 Maserati Birdcage with a detailed cockpit, front motor), then widened to front-wheel drive and four-wheel drive.

## 1. What we are adding

Today every design drives the rear axle from a motor in the pod, laid out inline, sidewinder or anglewinder. This adds two choices next to the layout:

- **Where the motor sits:** *in the pod* (as now) or *up front* (on the chassis, ahead of the cockpit, driving through a shaft).
- **Which wheels are driven:** *rear* (as now), *front*, or *both*.

That gives these setups:

| Setup | Motor | Drive | Who makes it |
|---|---|---|---|
| Rear drive (today) | in the pod | rear axle | everyone |
| **Front motor** | up front, inline | long shaft back to a pinion and crown on the rear axle | Fly, MRRC, Scalextric; Proto Slot and Ostorero chassis |
| **Front drive** | pod turned round at the front axle | front axle; rear wheels just roll | TTS (1/24 Mini, A112 Abarth), 1960s patent, drag chassis |
| **4WD, belt** | in the pod | rear as today, plus a toothed belt to the front axle | Scaleauto, Slot.it, Avant, Ninco |
| **4WD, shaft** | inline, shaft out each end (or up front) | a crown on each axle | SCX rally cars |

## 2. What we learned (December 2026)

**Front motor**
- The motor drives a 2 mm (.078") steel shaft through a coupler: rubber or silicone tube on old cars, a small spring on modern ones. The coupler takes up a little misalignment.
- The ready-made motor-and-shaft sets differ only in shaft length; builders cut them or make a shaft from steel rod.
- The shaft runs in one or two bushings or bearings. The one next to the crown matters most: it holds the pinion in mesh.
- The motor is usually just behind the front axle (front-mid), as on the real Birdcage. That keeps the shaft short and the motor clear of the guide, and the shaft runs under the cockpit floor.
- The motor's weight is far from the driven wheels: magnets hide this, non-magnet racing needs weight at the back.

**Front drive**
- The guide stays ahead of the front axle.
- The motor's weight sits on the driven wheels, which helps grip.
- It runs out of grip above modest power, and too much front grip into a turn can lift the guide. The axle must be square to the slot.

**4WD**
- Usual setup: normal rear drive, plus a pulley on each axle and a toothed belt between them, on one side of the car.
- Scaleauto: aluminium toothed pulleys 11–17 teeth for a 1.8 mm belt, in 3/32" (A) and 3 mm (B) bores; toothed and friction belts (e.g. 43t); friction pulleys 6.5, 8 and 10 mm. Sold for 1/32 and 1/24.
- Slot.it: pulleys 16–18 teeth, belts 85–111 teeth, a belt tensioner, and front hubs with **one-way bearings** so the front only drives and never brakes.
- A smaller front pulley **overdrives** the front so it pulls instead of drags. A belt that slips a little acts like a soft differential.
- Costs: more weight and friction, more setup; the pulley can force narrower wheels.

Sources are in the chat of 9 December 2026; the sizes come from parts listings and are marked unconfirmed until measured.

## 3. Settings (all user-definable)

New settings live in the **Drivetrain** panel, with the parts each one adds in their own sections. Every derived value can be overridden, as elsewhere.

**Drivetrain**

| Setting | Values | Default |
|---|---|---|
| Motor sits | in the pod / up front | in the pod |
| Driven wheels | rear / front / both | rear |
| 4WD by | belt / shaft | belt |

Up front forces the inline layout at the axle it drives; front drive and belt 4WD keep all three layouts.

**Front motor** (when *up front*)

| Setting | What it is |
|---|---|
| Motor position | along the car (distance behind the front axle), across (centre by default) |
| Shaft height | centre of the shaft above the plate; the motor's height follows |
| Motor seat | the pod's motor seat settings, now on the chassis: wall, clearance, strap, screw holes, solder tab room |
| Drive shaft | diameter (2 mm / 3/32" / own), length worked out, overhang behind the pinion |
| Coupler | tube / spring / solid; outer Ø, length, clearance round it |
| Shaft supports | a list: each at a position along the shaft, bushing or bearing from the library, block width and height |
| Pinion block | the last support, just ahead of the crown; distance from the crown, held in the pod or on the chassis |
| Shaft channel | gap round the shaft through cross-members and the cockpit floor; open slot or closed tunnel |
| Rear weight | an optional ballast pocket behind the rear axle (uses the existing pocket feature) |

**Front drive** (when *front*)

| Setting | What it is |
|---|---|
| Pod at the front | the pod is built and placed round the front axle, turned so the motor faces back into the car |
| Rear axle carrier | the free-rolling rear axle: bracket (as the front axle bracket today) or bearing holders, with spread, height and stub axles |
| Front wheels | through axle in bearings (no stub axles when driven) |

**4WD, belt**

| Setting | What it is |
|---|---|
| Belt side | left / right |
| Rear pulley, front pulley | teeth, pitch Ø, width, flange Ø; from the library (Scaleauto, Slot.it, own) |
| Belt | pitch, width, teeth; the length needed is worked out from the wheelbase and both pulleys, and the nearest real belt is shown |
| Front overdrive | shown as a percentage from the two pulleys (and both tyre sizes) |
| Belt channel | room round the belt's path through the plate and rails, top and bottom runs |
| Tensioner | optional: position along the belt, roller Ø, post |
| One-way front | a note on the front wheels (a part choice, not geometry) |

**4WD, shaft**

| Setting | What it is |
|---|---|
| Front drive shaft | from the motor's second shaft end (motor must have one) or from a front motor driving both ways |
| Front crown and pinion | gear pair for the front, with its own ratio and the overdrive shown |
| Front supports | as the shaft supports above |

## 4. What the app builds

- **Front motor seat** — a new chassis feature: the pod's motor seat, built on the plate at the set position, with screw holes and a strap.
- **Shaft supports** — a new chassis feature: a block per support with a closed or snap-in cup, cut by one tool along the shaft line so they stay in line (the rule we use for the rear cups).
- **Pod for a front motor** — rear uprights and the crown slot as today, the motor seat dropped, and the pinion block added at the front of the pod (or on the chassis, user's choice).
- **Pod at the front** — the same pod, turned round and placed on the front axle; the chassis opening, mounts and front axle bracket move with it; a rear axle carrier is added.
- **Belt** — a pulley room beside one wheel on each axle, the belt channel, and the tensioner post.
- **Preview parts** — motor, shaft, coupler, supports, pulleys and belt drawn in the 3D view and in the top and side views, like the motor and gears today.

## 5. Checks

- The shaft is straight and level through all its supports and the pinion; a support out of line is an error.
- The pinion meshes with the crown (the existing inline mesh check, at the far end of the shaft).
- The shaft span between supports is not too long for its diameter (a soft warning).
- The motor and coupler clear the guide post, braid feeder and front axle; the shaft clears the cockpit floor and every rail.
- The motor fits under the body (with an Anvil body ghost: the bonnet).
- Front drive: the guide sits ahead of the driven axle, with room for the crown; a note on grip limits.
- Belt: the belt length matches a real belt within a set play; the pulley fits inside the wheel and the tyre clears it; the front overdrive is within a sensible range.
- Weight: the share of weight on the driven axle is shown, with a note when it is low (front motor, rear drive).

## 6. Other parts of the app

- **Library:** new components — pulleys, belts, couplers, shaft rods, shaft bushings; motors gain "second shaft end". Built-in entries from section 2, marked unconfirmed.
- **Anvil link:** the motor's position and size go out with the chassis, so Anvil can check the bonnet; the shaft and supports count as chassis.
- **Car presets:** a front-motor 1/24 preset (Birdcage wheelbase and track) and a front-drive Mini preset.
- **Help:** a page per setup, with the tuning notes from section 2.
- **Not in this step:** one-piece chassis (1/43) and imported pods keep rear drive only; universal joints (a tilted shaft); a differential.

## 7. Order of work

1. **Design preview** of the Drivetrain panel with the new choices, the front motor section and the top/side views with the shaft, for agreement.
2. **Front motor, rear drive** — the Birdcage case: model, seat, shaft, supports, pod with the pinion block, checks, tests.
3. **Front drive** — pod at the front, rear axle carrier, checks, tests.
4. **4WD belt** — pulleys, belt, channel, tensioner, library entries, checks, tests.
5. **4WD shaft** — reuses steps 2 and 3.
6. Help, presets, Anvil export; then a release.

Each step ends with unit tests on built shapes, the browser checks and a look in the app, as now.

## 8. Decisions (9 December 2026)

1. The front motor's pinion block sits **in the pod** by default; on the chassis, or none, is a choice.
2. Front drive comes **both ways**: the pod turned round onto the front axle, or built into the chassis (Pod › Base plate).
3. No measurements yet: every size is a setting, the defaults come from parts listings and are marked so in the help.

## 9. What was built

- Pod › Drivetrain › **Driven wheels**: rear, front or all four; the motor in the pod or up front; four-wheel drive by a belt or a shaft. Picking one sets starting values that build and mesh (`startDrive`) and says what moved.
- Front motor: the pod's motor seat built on the chassis, a drive shaft with a coupler, shaft supports, the pinion block, the shaft's room cut through chassis and pod.
- Front drive: the pod worked out with the car turned end for end and turned onto the front axle (`podDesign`, `podToCar`); the axle bracket carries the rear wheels.
- 4WD belt: pulleys, the belt's room through chassis and pod, belt length and the nearest belt, front overdrive, a tensioner.
- 4WD shaft: a second shaft from the endbell, a front pinion and crown, the front axle set to meet it.
- Checks for each (section 5), the parts in the top and 3D views, the motor in the body fit check, help.
- Not built: universal joints, differentials, one-piece and imported pods (they keep rear drive).
