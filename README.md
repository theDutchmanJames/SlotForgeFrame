<p align="left">
  <img src="desktop/build/icon.png" alt="SlotForge Frame icon" width="96" align="right">
  <img src="docs/images/slotforge-brand.png" alt="SlotForge — Slotcar App Collection" width="400">
</p>
<br clear="both">

# SlotForge Frame

**Built from the ground up: a printable chassis and motor pod for your slotcar.**

SlotForge Frame designs a 3D-printable slotcar chassis around the parts you race with: your wheels, guide, motor, gears and bearings. Draw the outline, or trace it from the body. Choose a closed plate or a light rail frame, shape a raised rear with strakes, and place the guide holder, the front axle brackets, the body mounts, magnets and wire guides wherever you want them.

The motor pod is designed with it, for inline, sidewinder and anglewinder motors, with bearing holders that are sized for your printer. A live preview shows the axles, wheels, motor and gears in place, and a final check goes through what matters before you print.

**A desktop app for Windows, macOS and Linux. Your designs stay on your computer. No account required.**

[Download Frame](https://github.com/theDutchmanJames/SlotForgeFrame/releases/latest) · [See the app](#pictures-of-the-app) · [Explore the features](#features-and-functionality) · [How to install](#how-to-install) · [Report a problem](#reporting-problems)

## SlotForge App Collection

SlotForge Frame is part of the **SlotForge App Collection**—apps for running your races, designing and 3D printing tracks, bodies and chassis, managing your cars, designing their appearance and exploring their performance.

- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeTiming/main/build/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Timing](https://github.com/theDutchmanJames/SlotForgeTiming)** — Time laps, manage races and championships, and create custom race displays for analogue slotcar tracks.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeGrid/main/build/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Grid](https://github.com/theDutchmanJames/SlotForgeGrid)** — Race management for digital tracks with Slot.it oXigen and Carrera Digital: control the cars and race up to 39 of them.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgePaddock/main/assets/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Paddock](https://github.com/theDutchmanJames/SlotForgePaddock)** — Organize your slotcar collection, photographs, parts, setups and maintenance in a virtual garage and workshop.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeCircuit/main/app/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Circuit](https://github.com/theDutchmanJames/SlotForgeCircuit)** — Design slotcar tracks, including routed and FreeForm layouts, and export track data for Timing's Live Tracker.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeFoundry/main/assets/slotforge-foundry.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Foundry](https://github.com/theDutchmanJames/SlotForgeFoundry)** — Turn slotcar track into printable parts, plan a layout and edit any STL.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeAnvil/main/desktop/build/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Anvil](https://github.com/theDutchmanJames/SlotForgeAnvil)** — Turn any car model into a light, printable slotcar body.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeTelemetry/main/assets/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Telemetry](https://github.com/theDutchmanJames/SlotForgeTelemetry)** — Explore gearing, motors, tyres and weight, compare setups, and analyse recorded lap times.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeLivery/main/assets/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Livery](https://github.com/theDutchmanJames/SlotForgeLivery)** — Plan paint schemes, stripes, race numbers and decals on editable 2D car templates.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeDecals/main/assets/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Decals](https://github.com/theDutchmanJames/SlotForgeDecals)** — Size and arrange artwork into decal sheets, then export a PDF for printing.

Visit each app's repository for its features, downloads and getting-started guide.

## Pictures of the app

**The chassis and its pod in 3D** — a 1/32 rail-frame chassis with a raised rear and an anglewinder pod, with the wheels, axles, motor and gears shown in place.

[![A rail-frame chassis with a raised rear and an anglewinder motor pod in the 3D view](docs/screenshots/view-3d.png)](docs/screenshots/view-3d.png)

| Draw the outline | From body | Rail frame |
| :---: | :---: | :---: |
| [![The outline tool: one side of the chassis as points in the top view](docs/screenshots/outline.png)](docs/screenshots/outline.png) | [![An outline traced from a body, open at the four wheel arches](docs/screenshots/from-body.png)](docs/screenshots/from-body.png) | [![The Fill tool with a rail frame, cross rails and pads](docs/screenshots/rail-frame.png)](docs/screenshots/rail-frame.png) |
| You shape one side; the other side mirrors it. | Trace the body from Anvil: sides, bumpers and wheel arches. | A closed plate, a rail frame or a lattice. |

| Drivetrain | Final check | Calibration coupon |
| :---: | :---: | :---: |
| [![The Drivetrain panel with an anglewinder motor and its gears](docs/screenshots/drivetrain.png)](docs/screenshots/drivetrain.png) | [![The final check listing what was checked](docs/screenshots/final-check.png)](docs/screenshots/final-check.png) | [![The calibration coupon with every hole size the design uses](docs/screenshots/coupon.png)](docs/screenshots/coupon.png) |
| Inline, sidewinder or anglewinder, at the angle you set. | Everything that matters before printing. | Print it once to make every hole fit. |

| Library | Light theme |
| :---: | :---: |
| [![The library with parts, components, printers, rule sets and car presets](docs/screenshots/library.png)](docs/screenshots/library.png) | [![The guide holder tool in the light theme](docs/screenshots/light-theme.png)](docs/screenshots/light-theme.png) |
| Your chassis, pods and components, shareable as a file. | Light or Dark, shared with the other SlotForge apps. |

Click any picture to open it at full size.

## Features and functionality

Frame works along eight menus, roughly in the order you build a car: **Car, Outline, Shape, Inside, Features, Pod, Body and Print**. Every part of the design is a feature in the list on the right, with its own numbers: where it sits and how large it is are always yours to set. Undo and redo work as you expect.

Every panel is laid out the same way: its settings in numbered sections that fold, in the order you work through them. A folded section shows its values in one short line, so a long panel stays short and you see at a glance how it is set. The longer explanations wait in a folded **How it works** section at the end; warnings stay in sight.

### Home

Frame opens on **Home**. The design you had open waits in a large **Carry on** card, with its picture, scale, motor, whether Final check passes and whether it has changes not yet saved to a file. Tiles start a new 1/32, 1/24, 1/64 (HO) or 1/43 one-piece design, or one from a library chassis or from a body's STL. **Your designs** holds every design you have worked on, kept by Frame with a picture of its outline, so a design can be reopened even if you never saved it to a file: filter them by scale, find one by name, sort them, and open, save to a file, duplicate, rename or remove each one. Starting or opening another design no longer replaces the one you had: both stay in the list. The **Home** button in the top bar goes back to it at any time; Settings › **Start on** opens Frame on the last design instead.

### Help & Guides

**? Help** in the top bar opens Help & Guides, as in SlotForge Anvil: a start page with your first chassis step by step (it ticks off the steps your design has done), the articles you read lately, the articles grouped by Frame's menus, and search. Every tool has an article: what it is for, each setting in the order the panel shows it, what Final check warns about, and tips. **? Help F1** on a panel's title, or the F1 key, opens that tool's article in a drawer at the right, beside the design; pick another tool and the drawer follows.

### Start from your car

- **1/32 and 1/24:** start a new chassis in either scale, with matching starting values. **1/43:** start from Peter's 1:43 Chassis, a one-piece chassis (see below).
- **Carrera 1:24:** a complete chassis round the motor, gears, decoder and guide of Carrera's Digital 124 cars. Some sizes were read off photos, so print the **fit test piece** (Print menu) first to try your own parts.
- **Rally and raid:** four starts, low for tarmac or high for rough tracks, in 1/32 and 1/24: four-wheel drive by belt, a sprung front axle, a drop arm and a stiff spine. The raid sizes are a first guess, because no maker publishes them.
- **Moving centre (experiment):** a chassis in two parts on two pins, so the guide stays down when the nose lifts, or in one print that twists on two thin rails. You set how far it moves, and see it move.
- **Raid chassis:** side plates, a shock absorber at each wheel, a shaft in the middle and a belt to each axle, for rough tracks. In 1/32 and for trucks and 1:24, with the motor lengthwise or across. Every size can be set, and you see the axles move.
- **Sprung pod (experiment):** the pod on coil springs, on magnets that push apart, on springs printed in the chassis itself, or on a pivot with two shock absorbers behind it. Frame works out how hard they press and how far the pod can move.
- **Shock absorbers (experiment):** each front wheel on a spring of its own, in a tower on the chassis, for raid and rally cars.
- **Steering (experiment):** the front wheels turn with the guide, on king pins, with wire rods. Frame works out the linkage for your car and cuts the arches for it.
- **Lighten it (experiment):** compares your plate with others by weight and stiffness, then opens the holes that cost the least stiffness.
- **Loose body:** the body floats by exactly what you set, with its screws tight.
- **Flex test (experiment):** how much your chassis twists and bends, where it bends most, and how it compares with another one. A test strip measures your own plastic.
- **Chassis height:** raise the chassis between its wheels or put bigger tyres on, with a side view you can drag. The motor, the guide and the body mounts follow.
- **1/64 (HO):** New › 1/64 starts an HO chassis as printed HO chassis are made: one part round a bare N20 can (N30 too), 7 / 25 gears on a 1/16" rear axle in plain holes or bronze bushings, a 1.2 mm front axle, a guide pin, pickup shoes and two traction magnets over the rails, clip tabs for AFX and Mega G bodies, and a 0.25 nozzle. Final check holds it to HOPRA's limits: 33.3 mm wide, 76.2 mm long, 19 mm high with the body on (it gives the height without the body and what that leaves the body), a wheelbase of at least 31.75 mm, and two traction magnets; it flags neodymium ones, which HOPRA allows only in its Neo-Mod and Unlimited classes, and checks that the underside passes over the rails. Rule sets can now give a longest length, a greatest height and the most magnets too.
- **Magnet or weight:** each holder says what it holds: a weight, or a ceramic, polymer or neodymium magnet.
- **Axle holes to drill:** Car › Wheels and axles can print the axle holes and bearing seats a little under size, to drill or ream to size afterwards, as HO builders do.
- **Pickup shoes (HO):** Features › Pickup shoes: two copper shoes, each in a recess in the underside, hooked up through a window, pressed down by a spring in a pocket (with a boss on top when the plate is too thin), with a hole for the lead. Their length, width and place are settings; **On the rails** puts them, or a pair of magnet holders, over your track's rails.
- **Track:** Car › Wheels and axles › Track: how far the rails lie from the slot and how high they stand. No HO track maker publishes this: measure your own.
- **Wheels and axles:** wheelbase, ground clearance, axle diameter, and tyre diameter, aluminium wheel diameter, tyre width and track for the front and the rear. In 3D the rubber tyre runs from the wheel out to the tyre's diameter.
- **Rules:** the widest car, the longest guide lead and the least clearance your club allows. The final check compares the design with them.
- **Car presets and rule sets** come from the library, and you can add your own. A car preset sets the wheelbase, and the tyres and the track where its maker publishes them (Policar, BRM, Carrera Digital 124 and more); length, width and weight are there to compare with.

### Draw the outline

- **Draw:** shape one side as points in the top view; the other side mirrors it. Drag the points or type them in. Mark a point as curved and the outline bends past it; round the corners and bevel the top or bottom edge.
- **From body:** load the body you made in SlotForge Anvil and trace it. The chassis goes inside the body, a gap from its walls, sills and bumpers, or under it, with the body standing on the plate and the plate reaching out by an amount you set. The trace follows the body's lower edge, not a bumper or exhaust that sticks out, and leaves the wheel arches open. The result is an outline you go on shaping by hand.
- **Plate thickness** and every other size in millimetres.
- **Measure from the front or the rear axle:** the **From** switch at the bottom of the window sets where positions along the car count from. With **Rear axle** chosen, every along position in the panels, the lists and the readouts counts forward from the rear axle (behind it is negative), a red 0 marks it in the top view, and new shaping features keep their place from the rear axle when the wheelbase changes. The choice is saved with the design; the design itself does not change.

### Shape it

- **Kick-up:** tilt the rear upward behind a fold line, over the full width, only the centre or only the sides, with strakes underneath like a diffuser. A front kick-up does the same at the nose.
- **Side profile:** let the plate follow a height line along the car, for a stepped or rising floor.
- **Ribs and strakes, edge walls, tunnels, upright panels, levels and pockets:** stiffen the plate and shape it, each placed and sized freely and mirrored if you want. Ribs and walls can have a rounded root where they meet the plate.
- **Split part:** print a long chassis as two parts that key into each other.
- **Floating body plate:** an H-shaped plate of its own that the body mounts on, resting on four posts on the chassis through holes larger than the screws, under washers, so the body floats on the chassis. You set its size, side bands and cross bar, the mounts (spacing, size, height, holes), the float, the washers, pockets for lead, body posts on it and side brackets with pin holes. Export writes the plate and its washers as files of their own.
- **Casting moulds:** a magnet or ballast holder, or the body plate's pockets, can come with a mould for their weight: a block with the weight's shape sunk into it, a little smaller than the pocket. The checks say what the casting weighs in lead. (A printed mould melts long before lead does: use it with a low-melting alloy, for lead shot in epoxy, or as a pattern.)
- **Room for other gear sets:** spare rear axle holes (the same seat again further back or nearer the motor, for gear sets that put the axle elsewhere), as one slot along the car with a set of printed spacers for each place that holds the bearing there (for changes of any size), or a sidewinder motor that slides in slots across its bulkheads. You set each place, or add one for a gear set from the library; the panel lists which gear sets fit each place.
- **Motor strap:** a strap of its own over the motor's top, screwed into blocks on the pod, with its place, width, thickness, gap, ears and holes set by you. Export writes it with the pod.
- **Hinged guide arm:** the guide on an arm of its own that drops into the slot: solid or V-shaped, on a steel pin or clipped onto bars in the chassis, pressed down by a spring, the cables or its own weight. A screw through a bar over it can set how far it drops. You shape its head (angled, round, square, or drawn with points) and its legs.
- **Guide spacer:** a loose ring that brings the guide down to the track on a car that stands high. Final check says how deep your guide sits in the slot.
- **Guide plate:** the guide in a slotted plate of its own that lies on the chassis, held by one screw into a row of holes, so the guide lead can be changed without reprinting. You set its length, width, thickness, slot and holes (or pick short, normal or long); the panel shows the guide leads it can be set to, and Export writes the plate as a file of its own.
- **Sliding front end:** the front axle and the guide on a part of their own, held by two slotted arms that lie in channels on the chassis. Loosen two screws and slide the front to change the wheelbase. You set the cut and its gap, the arms (place, length, width, thickness), their channels, the slots, the screw holes and their pitch; the panel shows the wheelbases it can be set to, and Export writes the two parts.

### Inside: closed plate, lattice, a frame, or your own

- **Closed:** a full plate.
- **Rail frame:** an outer rail with cross rails and lengthwise rails, pads under every feature, a spine, struts in the nose, a rail under the front axle and a closed plate behind the rear wheels. Frame proposes where the cross rails go; move, add or remove them. The chassis always runs all the way round the motor pod.
- **Fully open:** only the edge, the ring round the pod and the mounts, for you to fill in.
- **Areas:** divide the plate and make each part closed, lattice, frame or open, such as closed ends with a lattice between them. An area can be thinner than the plate.
- **Lattice:** diamond, triangle, honeycomb, square or ribs, with the size of the cells, the width and angle of the lines, and denser towards one end.
- **Draw your own:** rectangles and free shapes with a fill of their own, and lines that connect pieces of the chassis. Magnets hold them on to the outline, the pod, the axle mounts and the guide holder, and they go along when those move.
- **Reinforcements:** give any line a height at each end and let it slope straight or in a curve, for instance from the top of an axle mount down to the plate. It can follow the height of what it touches.
- **By hand:** close or open single cells, or turn a lattice into points and lines you move yourself.
- **Edge:** a width and height for the edge, all round or for a part of it.
- **Rails, windows and cut-outs:** draw extra rails of your own, cut windows out of a closed plate, or cut any closed shape through the plate or sink it in.

### Guide, front axle and mounts

- **Guide holder:** for the common guides, or your own sizes, anywhere ahead of the front axle. Hold it in a boss, in a guide plate, or on a **sprung tongue**: a strip joined to the plate behind the guide with a gap round it, so the guide can rise over a bump without lifting the car. Final check says how far it rises for a light push, and warns when it is too thin to print. Choosing the tongue moves a body post that stands on it back behind its root.
- **Round the pod:** where the pod or its motor reaches past the outline, the plate steps out in a flat-topped bulge with straight sides (at an angle you set), clear of the tyres, instead of a point round the motor's corner.
- **A taller outer rail:** Outline › Edge lets the frame's edge stand taller than the plate, stiff for its weight, as on the Ninco + Slot.it frame; beside the pod it stays at the plate's height so the pod drops in.
- **Front axle brackets:** their spread, height and wall, with an axle slot that fits your printer. Give the axle travel up and down, grub screws from below and above, or a stub axle for each wheel.
- **Front axle in bearings:** the same seats as the rear uprights. A new 1:24 design starts this way, in flanged 3 × 6 mm bearings, as BRM, Plafit and Scaleauto chassis do. Choose a straight seat or a spherical socket; a closed, snap-in or clamp holder; and a flange on either face, sunk or proud. You can also add an eccentric bushing's mark, a shoulder, lube holes, a cross brace, or one axle tube through both uprights.
- **Stub axles with camber:** in bearings, each front wheel can turn on its own stub axle, as on BRM's 1:24 chassis. Set the stub's length from the outside of the wheel, and lean each seat by the camber you want; the wheels lean with it in 3D.
- **Front ride height:** move the front axle's hole up or down in its mounts, in bearings or brackets. Up lowers the front of the chassis by as much, as BRM does with shims or taller holders; the checks show the clearance at the front axle.
- **Rear ride height:** the same for the rear axle uprights. The motor moves with the axle, so the gears still mesh.
- **Body mounts and supports:** as many mount spots as you need, each with its own height if you like, shared with SlotForge Anvil, and tabs that reach out from the edge of the plate for the body to rest on.
- **Magnet and ballast holders, wire guides and a chip mount:** walled pockets for magnets or weights, posts that hold the lead wires, and a tray for a digital chip, each where you put it.
- **Pod mounts and pod opening:** the default four-screw pattern is 63.2 × 20 mm; change it, or let it follow an imported pod. Make the mounts thicker than the plate, add rails between them, and sink the screw heads into the underside.

### The motor pod

- **Inline, sidewinder and anglewinder,** for short-can, long-can and slim-can motors, driving the right or the left rear wheel. The anglewinder's angle to the rear axle is yours to set, and the app says when it differs from what the gears are cut for. A motor that drives from its endbell can be turned end for end.
- **Gears:** pick a crown or spur gear set; the motor is placed so that the gears mesh. A gear set says how its gear is built (disc, boss and which way it points), and the chassis is cut free for it.
- **In its opening or on top:** the pod drops into its opening, or sits on top of the chassis rails as on the makers' chassis, with the motor and axle dropped through its floor. Move it sideways, and give it float on its screws.
- **Bearing holders:** closed, snap-in or clamp, with a buttress on the motor side, a brace between them and room to oil the bearing.
- **Motor seat, base plate and mount lugs,** each with its own sizes.
- **Live preview:** axles, wheels, tyres, motor, pinion and gear are drawn in place in the top view and in 3D.

### One-piece chassis (1/43)

- **Peter's 1:43 Chassis:** a one-piece 1/43 chassis with the motor in the chassis itself, built in (New, and the library). Untouched, it builds the very same part as Peter's own model; a test in the app keeps it so.
- **Every size is yours:** the plate and side pans, the guide post, the front and rear axle eyes (with keyed seats, so a bushing cannot turn), the motor cradle, the gear well and the body mounts each have their own settings in the **One piece** menu, which takes the place of the chassis and pod menus. The wheelbase moves the rear axle, the gear well and the end of the plate together. The app says how many settings differ from Peter's, and **Back to Peter's** puts them back.
- **The main sizes on one page:** **One piece › Chassis** holds the sizes most chassis need: wheelbase, length, centre width, side pans, axle height and seats, the motor cradle, the guide hole and the body mount holes. Some settings follow these, marked with a link: the side walls and the motor cradle start with the side pans, the rear axle's height and seats and the rear plate match the front, and the guide spine is as high as the post. Each keeps Peter's distance from the one it follows; click the link to set it yourself. The finer sizes are folded away under **More settings** on each part's page.
- **Pick the motor:** the **Motor** choice on the Chassis and Motor bay pages offers every motor in the library, built-in and your own: the 1:43 short slimline FF-030 (SCX Compact, Carrera GO!!!) Peter drew the cradle for, the longer FF-050, the small SH-030 and the 20 mm FC-130 and FK-130 cans. Picking one sizes the cradle to it (length, width, height and the shaft slot), with the room Peter's cradle gives an FF-030. The back wall stays where it is, so a longer motor reaches further forward. Every size can still be changed by hand.
- **Checks:** axle eyes and key slots too thin to print, a motor cradle that cuts into the side walls, a chassis or a motor cradle that reaches the track on your tyres, and a chassis wider than your rules allow.
- Designed by Peter (SlotForum), included with the designer's permission.

### Motor mount built in (podless)

- **Separate pod, or built into the chassis:** Pod › Base plate. Built in, the motor seat and the rear bearing uprights stand on the chassis plate and the whole car prints as one part, as on Plafit- and Schöler-style metal chassis. Inline, sidewinder and anglewinder at any angle, every motor, gear set and bearing work as with a pod; only the lugs, the pod mounts and the opening's gap are not used. Switch back and forth at any time.
- **Front axle in bearings:** Features › Front axle can carry the axle in two bearing uprights instead of a bracket: a bearing from the library (such as a 6 mm bearing for a 3 mm axle on a 1/24 car), its seat, the upright's thickness, the wall round it, and a recess for a flanged bearing's flange. The starting sizes follow Plafit's front holder.

### Wheel inserts

- **Inserts for aluminium wheels:** a disc, or a cup with a skirt, that presses into the pocket in the face of an insert wheel. Set the wheel's diameter and its pocket, and the insert's size follows, with a fit clearance you choose.
- **Patterns from layers:** spokes (straight, bent, split, or crossed into a mesh), holes (round, slot or window), rings, bolts with a hex or centre-lock nut, and shapes you draw yourself or import as SVG. Each layer repeats round the centre by itself and is cut through, sunk into the face or raised from it. The face sits flush with the outer ring, or as deep below it as you set, with a dish and a centre hole if you want them.
- **Start from a pattern:** 5-spoke, split 10, mesh, 8-hole, turbine, slots, windows and dish, all of them only layers you can change.
- **The panel:** folding sections in working order (design, wheel, shape, raised centre, pattern layers, print and export), each showing its values in a short line when folded. The design gallery has three folders: Frame's own patterns, the ready-made Jivko designs, and the inserts you saved in your library.
- **Classic wheels to start from:** 39 patterns, among them Torq Thrust, Halibrand Sprint, kidney bean and pin drive, Cragar S/S, Minilite, BBS RS and LM, a Porsche centre-lock, a Ferrari F40 five-spoke, Gotti, Fuchs, Campagnolo, Enkei RPF1, OZ rally, Superturismo and double spokes, HRE 501, 505 and 454, a Group C aero disc, a twisted turbofan, a concave multi-spoke, a moon disc, a deep BRM-style insert and a spider on a stem. Each is Frame's own take on the style and changes like any other pattern.
- **Shapes for them:** kidney and arc slots, hex bolt heads, a knock-off spinner (raised with the insert, or printed apart on two pegs and exported as a file of its own), spokes with round ends, rounded window corners, twisted fan blades, a cone or dome face, an edge wall standing up round the face for a deep wheel, and a spider: only the spokes, on a stem that goes into the wheel's centre bore.
- **Wheel nuts:** one big centre nut, or two to eight lug nuts round the middle, hex or round, each with its own size and height and, if you like, the end of its stud showing.
- **Size it, then refine it:** the diameter scales the whole pattern; then **Centre Ø** sets the solid middle inside the openings (bolts, nut and raised centre grow with it) and **Outer ring** the band round them, and the openings stretch between the two.
- **Raised centre:** switched on in its section's header, the middle of a disc or cup insert stands above the face, as high and as wide as you set, with a square, rounded or chamfered top edge. The pattern's layers work on it too: a nut sits on top of it, and the gaps between cut spokes run into it.
- **Ready-made designs by Jivko:** ten inserts (Abstract, Aero One, Aero Two, B29, Eight, Retro 4, Sci-Fi, Six, Sport Star and Star), built into the app and the library as "Jivko Design - …". Set the diameter (or let the pocket and the clearance set it), the depth and an axle hole. The diameter scales the design across only, so the face keeps its height and detail as drawn; the depth makes the plain back behind it deeper or shallower, never less than the face needs. Frame checks that the axle hole stays inside the solid hub. Designed by Jivko and included with the designer's permission.
- **On the car:** in 3D the inserts sit in the car's wheels, in aluminium rims, with the body from Anvil round them: **See it on the car** in the Inserts panel (or **On the car** above the 3D view) shows the car while you try patterns and designs. The **Inserts** switch above the car's 3D view turns them off.
- **Front and rear:** the same insert all round, or one of each. The set of four prints on one plate, face up or face down (a cup always face down, so that its face is not printed in the air; Frame checks that the face is flat); a pattern that bends one way is mirrored for the other side of the car.
- **Fit and checks:** a calibration ring of seven numbered discs, round a middle size you set and a step you choose, finds the size that presses in firmly. Frame warns about spokes thinner than the nozzle, holes that run into each other, a pattern that cuts the insert into loose pieces, and an insert that stands out of its pocket.

### Rear wings

- **Sixteen to start from**, sized for your scale: GT3 (swan neck, curved, on posts), GT4, LMP, Hypercar, DTM, Group C (two), a high wing, a touring car, a Taco, a biplane, a classic flat wing, a ducktail and a whale tail. The sizes are typical for each class. Trying another keeps its place on the car, its fixing and how it prints.
- **On the car:** drag the wing to where it goes. With a body loaded, Frame reads the height, the slope and the wall there and shapes the feet, or a tail's whole underside, to it. The wing shows on the car in 3D.
- **Shape:** span, chord, angle, thickness, camber and profile (a race wing, a flat plate or your own SVG); tapered, swept, arched, twisted, with a deeper middle or rounded tips, or set place by place across the car. Up to two flaps, a Gurney flap, and an upper wing. Most of it can be dragged in the drawings: from behind, from above, from the side and on the car.
- **Endplates:** ready-made shapes, each corner by itself, or your own points or SVG, with slots and louvres, a cut-out, softer edges, lean and a foot along the lower edge.
- **Legs and fixing:** one to four swan necks, posts or bent posts, or the endplates down to the body, with a pad where they hold the wing. Pins melted over inside, glue, metal pins, a screw from inside or push-in pegs, and a plate for inside the body.
- **Print:** in one piece, with the legs apart, all apart, standing on an endplate or split in the middle, as one file or a file for each part; with spare legs, a test piece to try the fit, and a drilling template that can be shaped to the body. The wing and its legs can have a material of their own, TPU included.
- **Checks:** what is too thin to print, does not hold, reaches into the body or a tyre, or is outside your rules, most with a button that puts it right. The weight is shown.
- **Kept wings:** a design holds up to twelve more, such as a sprint wing and a spare.

### Bought and shared parts

- **Rear axle seats:** a straight seat for a ball bearing or bushing, or a round snap-in socket for a spherical bushing (Slot.it CH14, Sloting Plus ball joints) that tilts with the axle. A flanged bearing or bushing gets its flange on the wheel or motor side, sunk into a recess or standing out of the face, or two flanges with the upright held between them; any bearing, your own included, can have one. Eccentric bushings, which turn to set the axle's height, get a mark on each upright, and a bearing without a flange can sit against a shoulder. The flanged ball bearings come at NSK's catalogue sizes. Or one axle tube through both uprights, such as a Sloting Plus Combi Plus, which sets how far apart they stand.
- **Import an STL** of a pod or a chassis you bought or downloaded. Frame measures it, finds its screw holes, and fits the chassis round an imported pod. An imported chassis can be made editable: its shape becomes your outline.
- **Library:** every chassis, pod, wheel insert and rear wing you make or import, kept in one file on your computer, with motors, gear sets, bearings, guides, printers, rule sets and car presets beside them. Add components of your own.
- **Share:** export a part, or the whole library, as a `.framelib` file for other SlotForge Frame users, and open theirs.

### Work with SlotForge Anvil

- **Export for Anvil:** an `.anvilchassis` file with the chassis, the pod and the body-mount spots. Anvil shows them inside the body and builds the posts on those spots.
- **Body from Anvil:** load the body's STL and turn it the right way up. It shows over the chassis as a ghost or solid. Frame finds its wheel arches and fits the wheelbase and the axles to them, says whether the chassis and the wheels stay inside it, and checks in 3D that nothing of the chassis runs into the body.

### Arrange, select and inspect

- **Position references:** a feature can keep its place from the front axle, the rear axle or the middle of the wheelbase, by an offset you set, so it holds its size and position when the wheelbase changes. Features without a reference resize as before.
- **Arrange features** (Features menu): duplicate, move, mirror-copy, align and space out ribs, rails, pockets and other repeatable features, and keep them as named groups. Groups and references are saved in projects and in the library.
- **Select and drag in 3D:** click a part of the chassis or pod in 3D to open its settings; orange handles move it along or across the car, as one undo step. Shift-click adds features to Arrange.
- **Clearance inspection** (Print menu): section planes across, along or level with the car to look inside; a point-to-point measurement between two clicked surfaces; and the smallest gap, or the overlap, between the chassis, the pod and the body, measured on the real solids.
- Older versions of Frame can open projects with groups and references, but they leave the groups and references out when they save.

### Check, then print

- **Printer and material:** nozzle, minimum wall and the fixes for holes that print undersize.
- **Calibration coupon:** a small test piece with every hole size your design uses. Print it once per printer and material, try your parts in it, and tell the app which holes fitted.
- **Final check:** one list of what matters before printing (one solid piece, tyres clear of the chassis, the pod in its opening, gear mesh, wall thickness, your rules), each row saying what to change and where. Sizes that no maker publishes are marked **unconfirmed**, so you know what to measure.
- **Weight and balance:** the weight of the printed parts with the weights you add, and where the centre of gravity lies.
- **Millimetres or inches,** and a measuring tool in the top view.
- **Export STL:** the chassis and the pod, laid flat for printing, and split parts as their own files.
- **Projects:** your design is kept on this computer and opens again next time. **Save** writes a `.frame` file with everything in it, imported parts included.

### Make Frame look the way you want

**Light** and **Dark** themes, shared with the other SlotForge apps on the same computer.

## How to install

Open the **[latest release](https://github.com/theDutchmanJames/SlotForgeFrame/releases/latest)** and expand **Assets**. Choose the finished app for your computer. **Desktop downloads need no Node.js, coding or terminal commands.** GitHub's automatic Source code downloads are for building it yourself.

| Your computer | Choose this download |
| --- | --- |
| **Windows · Intel/AMD 64-bit** | **Portable-x64.exe** to try the app, or **Setup-x64.exe** to install it for regular use. The **Windows-x64.zip** is the same app to unzip anywhere. |
| **macOS · Apple Silicon and Intel** | **mac-universal.dmg**, or the **.zip** of the same app. |
| **Linux · Debian/Ubuntu-based** | **.deb** (amd64 or arm64), opened with your package installer. |
| **Linux · other distributions** | **.AppImage** (x86_64 or arm64), with permission to execute enabled. |

### Windows

Start **Portable-x64.exe** to try Frame without installing it. To install, run **Setup-x64.exe**; you can choose the folder, and it adds a desktop and Start menu shortcut.

Frame is not code-signed. If Windows SmartScreen appears, choose **More info → Run anyway**.

### macOS

Open the **.dmg** and drag **SlotForge Frame** to **Applications**. Frame is not notarised: the first time, macOS blocks it. Open **System Settings → Privacy & Security** and choose **Open Anyway**.

### Linux

**Debian/Ubuntu-based systems:** open the **.deb** with your software/package installer, choose **Install**, then start Frame from the applications menu.

**AppImage:** save the file, open **Properties → Permissions**, enable **Allow executing file as program** or your distribution's equivalent, then double-click it. AppImage support depends on your distribution and FUSE configuration; the DEB is an alternative on Debian-based systems.

### Run or build from source

See [Developing SlotForge Frame](docs/DEVELOPMENT.md) for running the app from the code, the tests and the builds.

### Your first chassis

1. Choose **New** and pick **1/32**, **1/24** or **1/64**.
2. Under **Car › Wheels and axles**, type the wheelbase and the tyre sizes of your car.
3. Under **Outline › Draw**, drag the points to shape one side. With a body from Anvil, use **Outline › From body** to trace it.
4. Under **Pod › Drivetrain**, choose the layout, the motor and the gears.
5. Under **Print › Printer**, choose your material. Print the **calibration coupon** once and set the two hole fixes.
6. Choose **Final check**, fix what it points out, then **Export**.

### Updating, backups and moving computers

Frame checks for a new release when it starts and shows what's new. Choose **Download** to save the new version in your Downloads folder, or **Skip this version**. Open **Settings** (the sliders button in the top bar) to **Check now** or switch off the check at start. Your designs, library and settings stay where they are when you update.

Frame keeps your last design, the library and its settings in its user-data folder. On Windows this is normally `%APPDATA%/SlotForge Frame/`, on macOS `~/Library/Application Support/SlotForge Frame`, and on Linux `~/.config/SlotForge Frame`. **Help → Show data folder** opens it; the library is the file `library.sqlite`.

To keep a design safe or move it to another computer, choose **Save**: the `.frame` file holds the whole design. Export the library as a `.framelib` file to take your parts and components along.

## Reporting problems

Open a [GitHub issue](https://github.com/theDutchmanJames/SlotForgeFrame/issues) and include:

- Your app version and operating system.
- What you expected, what happened, and the steps needed to reproduce it.
- A screenshot and the exact error message, if one appears.
- For design problems: the `.frame` file, if you are allowed to share the imported parts in it.
- For fit and print problems: your printer, material and nozzle, the two hole fixes you use, the part that did not fit and a photo of the print.

Use a small example where possible, and remove private information before sharing files.

## License and copyright

SlotForge Frame is made by theDutchmanJames. Copyright 2026 theDutchmanJames and contributors.

SlotForge Frame is provided under the **SlotForge Source-Available License 1.0 — No Software Sales or Paid Access**.

- Personal, educational, club and internal business use are permitted without charge.
- You may study, modify and share free copies, keeping the license and notices and identifying your modifications.
- Selling the app, including modified versions or copies bundled into paid offerings, or charging for access requires separate written permission.
- You may use or sell your own chassis designs, STL files and printed parts, subject to the rights in any parts you import. This does not permit selling the app itself.
- Voluntary donations are allowed when access and use do not depend on payment.

See [LICENSE](LICENSE) for the full terms. Third-party components retain their own licenses: see [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

Imported chassis, pods and bodies belong to their makers. Only use and share parts you are allowed to; Frame does not include any maker's parts. The names of makers and their products are used only to say which bought parts a design fits.
