# Motor shaft length: plan

Status: built (9 December 2026). One change from the plan: the pinion follows the end of the shaft unless you set it, and on an inline a longer shaft moves the motor forward by as much (Motor face to axle), so the pinion stays on the crown. The wheel check runs only for a shaft or pinion set in the design.

Request (tester Beardy): for inline motors, let me set how long the motor shaft is, and whether that length is measured from the front or the back of the motor support. Slimline motors usually come with a long shaft, just over 14 mm from the can to the end, and so do some S-cans. Some of my chassis take the full length; if I cut the shaft to fit, I can't use the motor anywhere else.

## 1. How it works now

- Each motor in the library has one **Shaft beyond the can** value (`shaftOut`), for example 11.0 mm on the FF-050 slimline. You can only change it by adding your own motor to the library.
- An inline motor is placed by **Motor face to axle** (`faceGap`). The pinion is taken to sit 2.5 mm short of the shaft's end, so the pinion's position depends on the shaft length.
- So if the shaft gets longer, the pinion moves back with the end, out of mesh with the crown. A long-shaft motor can't be shown as you would really fit it: pinion in mesh, extra shaft sticking out past it.
- Nothing checks where the end of the shaft goes. On an inline it runs on under the rear axle, towards the back of the pod. On a sidewinder it runs towards the wheel.

## 2. What changes

The shaft length and the pinion's position become two separate settings, both per design, in **Pod › Drivetrain › Motor and gears**:

| Setting | What it is | Starts at |
|---|---|---|
| **Shaft length** | How far the shaft sticks out | The motor's library value |
| **Measured from** | **The can** (the front face of the motor seat's bulkhead, where the can sits) or **The back of the bulkhead** (what you can measure on a built chassis) | The can |
| **Pinion on the shaft** | From the can to the middle of the pinion | Where it sits now (library length less 2.5 mm), so old designs don't move |
| **Room round the shaft end** | Free space kept round the shaft past the pinion | 0.4 mm |

A **Library length** button puts the shaft back to the motor's own value.

Measured from the back of the bulkhead, the shaft out of the can is the length you enter plus the bulkhead's wall (Pod › Motor seat). The app shows both lengths, so either one can be checked with a ruler.

All layouts get the settings, because a long shaft also matters on a sidewinder or an anglewinder. The help article says the setting matters most on an inline.

## 3. What the app does with it

- **Preview:** the top and 3D views draw the shaft at its real length, with the pinion where you put it.
- **Pod and chassis:** a round channel is cut through the pod, and any chassis behind it, so the shaft end runs free. On an inline it runs under the rear axle, behind the crown. Nothing is cut where the shaft runs in open air.
- **Final check** reports:
  - The shaft end hits the rear axle (inline): the axle-over-shaft offset is less than half the axle's diameter plus half the shaft's, plus the room. The fix: shorten the shaft, raise the offset, or move the pinion.
  - The shaft end goes past the pod's back edge or the car's tail, or runs into the body.
  - Sidewinder or anglewinder: the shaft end reaches the inside of the wheel, or the bearing holder.
  - The pinion would sit past the end of the shaft, or partly off it.
  - It also says how far the shaft sticks out past the pinion.
- **Front motor and 4WD by shaft:** the shaft length is the motor's own shaft, which goes into the coupler. The coupler's position follows it, as it does now.

## 4. Library

- The FF-050 stays at 11.0 mm (measured).
- A new **Slimline, long shaft (FF-050, about 14.2 mm)** entry, unconfirmed until someone measures one, so a long-shaft motor can be picked without typing the length in. The same can be done for a long-shaft S-can if Beardy gives a length. The FF-130SH (11.55 mm) is already in the library.

## 5. Old files

- Old files load with the shaft length taken from the library and the pinion where it was, so every part comes out the same.
- A test checks that a rear-drive design's parts and pod are unchanged.

## 6. Tests

- Old files load unchanged.
- A longer shaft moves only the shaft end; the pinion and the motor stay put.
- Measuring from the back of the bulkhead adds the wall.
- The channel is cut in the pod behind the axle.
- Each Final check message fires when it should.
- The settings survive a save.

## 7. Open question

I read "from the front or rear of the motor support" as where the length is measured from: the face the can sits against, or the bulkhead's far side. If Beardy meant a motor fitted the other way round (bulkhead on the endbell side), the existing **Motor turned end for end** tick covers that, and the plan only needs the measuring choice.

## 8. Added: a shaft out of the endbell

Asked for after the build, for double-shaft motors such as the NSR Shark: **Shaft out of the endbell** (0 for none), measured the same way as the main shaft (from the motor, or from the back of the bulkhead). It is drawn in the top and 3D views, a channel is cut for it through the seat's back wall, the pod and the chassis, and Final check says when it runs into the other axle or a wheel, or sticks out past the chassis. With four-wheel drive by shaft the second shaft is the drive's own, so the setting is hidden there. The top view now draws both shafts as rods of their real diameter, from the can out.
