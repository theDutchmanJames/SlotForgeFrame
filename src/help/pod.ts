// Help: the Pod menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'drivetrain',
    tool: 'drivetrain',
    title: 'Drivetrain',
    note: 'Which wheels the motor drives, where it sits, and its gears. The pod and its holders are built round them.',
    words: 'drivetrain shaft length long shaft double shaft dual shaft endbell shaft back shaft rear shaft motor shaft cut shaft pinion position bulkhead front motor front engine drive shaft driveshaft propshaft coupler spring tube shaft support bushing front wheel drive fwd front drive mini four wheel drive 4wd awd belt pulley toothed belt tensioner overdrive one-way scaleauto birdcage crown slot gear slot rubbing mesh motor gear gears gear set pinion crown spur ratio inline sidewinder anglewinder angle offset mesh endbell reverse can short-can long-can slim-can',
    related: ['motorSeat', 'uprights', 'base', 'wheels'],
    body: `<p>Start the pod here. Pick how the motor lies and which motor and gears you race with; Frame places the motor so that the pinion meets the gear. The blue preview shows the axle, wheels, motor, pinion and gear in place, in the top view and in 3D.</p>
    <ul class="help-list">
      <li><b>Layout</b>: <b>Inline</b> (the motor along the car, a crown gear), <b>Sidewinder</b> (across the car, a spur gear) or <b>Anglewinder</b> (at an angle you set). For an inline motor, <b>Gear beside the pinion, on the</b> sets which side the crown sits; for the others, <b>The motor drives the</b> right or left rear wheel.</li>
      <li><b>Motor</b> and <b>Gear set</b> come from the library. <b>Motors in the library</b> and <b>Gear sets</b> open it to add your own. Tick <b>Motor turned end for end</b> for a motor whose shaft comes out of its endbell.</li>
      <li><b>Shaft length</b>: how long the motor's shaft is, <b>Measured from</b> the motor (its can) or from the back of the motor seat's bulkhead (what you can measure on a built chassis). It starts at the library's length; <b>Library length</b> puts it back. Slimline motors and some S-cans come with a long shaft, just over 14 mm; set it here and the chassis takes the shaft as it is, so the motor need not be cut. On an inline motor a longer shaft moves the motor forward by as much, so the pinion stays on the crown.</li>
      <li><b>Pinion's middle, from the can</b>: where the pinion sits on the shaft (at its end unless you set it; <b>Pinion at the end</b> puts it back). The shaft past the pinion turns in a channel kept free through the pod and the chassis, with <b>Room round the shaft end</b> round it. Final check says when the shaft's end runs into the axle or a wheel, or sticks out past the chassis, and when the pinion runs off the shaft.</li>
      <li><b>Shaft out of the endbell</b>: a double-shaft motor (an NSR Shark, say) has a second shaft out of its back end. Set its length, measured the same way (from the endbell, or from the back of the bulkhead behind it); 0 for none. It is drawn in the views and turns in its own channel through the seat's back wall, the pod and the chassis. Final check says when it runs into the other axle or a wheel, or sticks out past the chassis. (With four-wheel drive by shaft the second shaft is the drive's own: Front crown and shaft.)</li>
      <li><b>Offset (axle above shaft)</b>: how far the rear axle sits above the motor shaft.</li>
      <li><b>Motor face to axle</b> (inline), <b>Shaft to axle</b> (sidewinder) or <b>Pinion ahead of the axle</b> (anglewinder): the distance the gears need.</li>
      <li><b>Move motor along</b> and <b>Move motor sideways</b> shift the motor from where the gears put it.</li>
      <li><b>Motor angle to the rear axle</b> (anglewinder only), in degrees.</li>
    </ul>
    <h4>Driven wheels</h4>
    <p>The first section says which wheels the motor drives and where it sits. Picking one moves what it needs to (a short pod, the front axle's height, the front mounts), and a note says what moved. Every value stays yours to change.</p>
    <ul class="help-list">
      <li><b>Rear</b>, motor <b>In the pod</b>: the usual podded car.</li>
      <li><b>Rear</b>, motor <b>Up front</b>: a front-motor car, as Fly, MRRC and Scalextric make them, or a 1/24 Maserati Birdcage with a detailed cockpit. The motor sits on the chassis (most builders put it just behind the front axle) and drives the rear crown through a long shaft. Its seat is the pod's own (Pod › Motor seat), built on the plate. The pod keeps only the rear axle and the <b>pinion block</b>, the support that holds the pinion in mesh.</li>
      <li><b>Front</b>: front-wheel drive, as on TTS's 1/24 Mini and Abarth. The pod is turned round onto the front axle, its motor facing back into the car, and the axle bracket (Features › Front axle bracket) carries the rear wheels. Build it as a separate pod or into the chassis (Pod › Base plate). The guide stays ahead of the front axle. Front drive runs out of grip early, and too much front grip into a turn can lift the guide: keep the power modest.</li>
      <li><b>All four</b>, by <b>A belt</b>: the rear axle driven as usual, and a toothed belt from a pulley on it to one on the front axle, down one side of the car, as on Scaleauto, Slot.it and Avant 4WD cars. The front axle runs through, in bearings.</li>
      <li><b>All four</b>, by <b>A shaft</b>: a second shaft out of the motor's endbell runs forward to a pinion and a crown on the front axle (as on SCX rally cars). The motor needs a shaft at its endbell.</li>
    </ul>
    <h4>Front motor and drive shaft</h4>
    <ul class="help-list">
      <li><b>Motor's middle, along the car</b>: where the motor sits. The pinion stays where an inline motor in the pod would put it, so it meshes as before.</li>
      <li><b>Drive shaft Ø</b> (2 mm steel rod on most front-motor cars), <b>Shaft past the pinion</b>, and <b>Room round the shaft</b> kept free through the chassis and the pod.</li>
      <li><b>Coupler</b>: a spring coupler, a silicone or rubber tube, or a solid sleeve, with its diameter and length. A spring or a tube forgives a little misalignment.</li>
      <li><b>The pinion block</b>: in the pod (with the crown, the truest mesh), on the chassis, or none, and how far ahead of the pinion it stands.</li>
    </ul>
    <h4>Shaft supports</h4>
    <p>Blocks on the chassis, each with a seat for a bushing or a small bearing round the shaft: where they stand along the car, the seat, the block's thickness and wall, and a closed or snap-in seat. A Ø2 shaft wants holding at least every 50 mm, or it whips and lifts the pinion off the crown: Final check says when a span is longer, or a support stands off the shaft.</p>
    <h4>Front crown and shaft</h4>
    <p>Four-wheel drive by shaft: the front gear set (the same as the rear unless you pick another), how far the second shaft comes out of the endbell, and the front pinion's block. The front axle has to sit as far above the shaft as the rear one does; Frame sets the front axle's height in its mounts to that when you pick it. Gear the front a few percent faster than the rear, so it pulls rather than drags.</p>
    <h4>Belt</h4>
    <p>The side the belt runs on, the pulleys' teeth, the belt's tooth pitch, the pulleys' width and flange, how far in from the tyre they sit, the belt's width and thickness, and the room kept round them. Frame works out the belt's length and the nearest number of teeth; enter <b>Your belt's teeth</b> and it says when that belt is too long or too short. A <b>tensioner</b> is a post beside the belt with a pin across for a roller that presses its upper run down. The front runs faster by the percentage shown: a smaller front pulley does that, and one-way front hubs (Slot.it) stop the front braking. Belts for slot cars are <b>MXL</b>: 2.032 mm from tooth to tooth and about 2 mm wide, sold in 40 to 100 teeth. Pulleys come in 11 to 20 teeth. A car made in Frame 0.26 or older still has 1.8 mm, which gives too many teeth: Final check says so, and has a button that puts it right.</p>
    <h4>Crown gear slot</h4>
    <p>Inline only. Where the crown gear dips below the plate it runs in a slot, in the pod's floor and in the chassis behind it. The crown's teeth reach in past the pinion's edge as deep as they mesh, so the slot starts inside it. Measured across the car from the motor's shaft towards the gear:</p>
    <ul class="help-list">
      <li><b>Starts inside the pinion's edge</b>: if the crown's teeth rub on the slot's inner edge and will not mesh fully, make this larger.</li>
      <li><b>Slot width</b> and <b>Room past the gear's rim</b>, front and back.</li>
    </ul>
    <p>Below the settings Frame shows the axle and shaft heights above the underside, the gear ratio, and what the gears ask for. If an anglewinder's angle differs from the angle its gears are cut for, a warning says so: <b>Follow the gears</b> sets the motor to it.</p>
    <p>The motor-face and shaft-to-axle distances are marked <b>unconfirmed</b>: no maker publishes them. Measure a real pod if you can, and test-fit before racing.</p>
    <p class="help-tip"><b>Tip:</b> Final check says when the pinion does not meet the gear, when the motor hangs below the pod, and when the gear touches a rear tyre. Move the pod sideways under <b>Base plate</b> if the gear comes too close to the tyre.</p>`,
  },
  {
    id: 'base',
    tool: 'base',
    title: 'Base plate',
    note: 'The floor of the pod, and whether the motor mount is a separate pod or built into the chassis.',
    words: 'own holder carrera original motor holder base plate pod floor podless no pod narrow open wheel stands on the chassis plate built in motor mount one part plafit scholer metal chassis separate pod on top rests rails drop sideways offset width thickness',
    related: ['drivetrain', 'lugs', 'podOpening', 'podMounts'],
    body: `<p>First choose <b>How the motor mount is held</b>:</p>
    <ul class="help-list">
      <li><b>Separate pod</b>: a pod of its own, in an opening in the chassis, screwed on with its lugs and free to float.</li>
      <li><b>Built into the chassis</b>: the motor seat and the rear bearing uprights stand on the chassis plate and the whole car prints as one part, as on Plafit- and Schöler-style metal chassis. The lugs, the pod mounts and the opening's gap are not used, and Export gives one STL. Everything else in Pod works as before. You can switch back and forth at any time.</li>
      <li>Built in, <b>What the motor mount stands on</b> sets how wide the chassis is at the rear. <b>Its own base plate</b> joins the pod's floor to the chassis, so the chassis is at least as wide as the bearing uprights and as long as the pod there. <b>The chassis plate</b> leaves the base plate out: the motor seat stands on the chassis where the motor is, and a bar as long as the bearing holders runs across under the rear axle from one upright to the other. The chassis outline decides the rest, so an open-wheel chassis can be little wider than its motor while the rear bearings stay where they are. Beside the motor the chassis ends at the seat's wall: the seat's own floor and walls close it there, with no rail or bulge round them (make the wall thinner under <b>Pod › Motor seat</b> for a narrower chassis). Where an upright stands past the outline, the bar's ends reach out to it. If the seat or the bar does not stand on the plate, the check <b>The motor mount does not join the chassis</b> says so.</li>
    </ul>
    <h4>The plate</h4>
    <ul class="help-list">
      <li><b>Width</b> and <b>Thickness</b> of the pod's floor. The base is never narrower than the bearing holders or the motor need, and its length follows the screw pattern.</li>
      <li><b>Move the pod sideways</b>: moves the whole pod with its motor, gear, holders and screws, to the right (+) or the left (−). When the gear comes too close to a rear tyre, a note gives the distance that clears it: <b>Move it there</b> sets it.</li>
    </ul>
    <h4>Printed, or yours</h4>
    <p>For a chassis that takes a motor holder you already have, such as Carrera's own: tick <b>I have this holder</b>. The pod you see then stands for yours: the chassis is made to fit it and the checks count it, but only the chassis is exported. The pod mounts get slots 2 mm longer than round, because the places of such screws are seldom known exactly (<b>Features › Pod mounts › Slots</b>).</p>
    <h4>On top of the chassis</h4>
    <p>For a separate pod only. Tick <b>The pod sits on top of the chassis</b> and the pod rests on the chassis rails instead of dropping into its opening, as on the makers' chassis.</p>
    <ul class="help-list">
      <li><b>Rests on the chassis by</b>: how far the pod rests on the rails. The rails beside and behind the pod are wider by as much.</li>
      <li><b>Motor and axle, up or down in the pod</b>: they go down through the pod's floor so they sit where they did. If the chassis then rides higher or lower than the ground clearance you asked for, a note says by how much: <b>Do that</b> sets them to the plate's thickness, downward.</li>
    </ul>`,
  },
  {
    id: 'motorSeat',
    tool: 'motorSeat',
    title: 'Motor seat',
    note: 'Two bulkheads that hold the motor by its bosses, room for its solder tabs, and an optional strap screwed down over the motor.',
    words: 'motor seat bulkhead bulkheads motor mount boss screws screw holes screw line tilt slimline play clearance strap clamp hold down motor strap ears solder tabs terminals wires endbell slots open end',
    related: ['drivetrain', 'uprights', 'base', 'printer'],
    body: `<p>The motor seat holds the motor in the pod. The bulkhead on the shaft side takes the motor's screws; the other holds its back boss. Untick <b>Build the motor seat</b> to leave it off.</p>
    <h4>Bulkheads</h4>
    <ul class="help-list">
      <li><b>Wall thickness</b> of each bulkhead.</li>
      <li><b>Play around the motor</b>: the room left round the can.</li>
    </ul>
    <h4>Motor screw holes</h4>
    <p>The two screw holes in the shaft-side bulkhead, looking at the motor's face (the end the shaft comes out of). They are the motor's own, from the library: on the 20 mm cans level, on the slimlines on a line falling 30° to the right, so the left screw is the higher one. Press <b>Set them here</b> to set them for this design, starting from the motor's:</p>
    <ul class="help-list">
      <li><b>Screws apart, centre to centre</b> (0: no screw holes).</li>
      <li><b>Line through them, from level</b>: + rising to the right, − falling to the right.</li>
      <li><b>Middle, across from the shaft</b> (+ to the right) and <b>Middle, up from the shaft</b>: for a motor whose holes do not sit round its shaft.</li>
    </ul>
    <p><b>Screw hole</b> sets the holes' size either way. <b>Use the motor's screw holes again</b> goes back. The holes stay true to the motor however it sits: with the gear on the left, or the motor turned end for end. To fix a motor for every design, change it in the library (<b>Screw spacing</b> and <b>Screw line, from level</b>).</p>
    <h4>Endbell end</h4>
    <p>The motor's two solder tabs stick out of its endbell, and the motor drops into the seat from above. What the seat does at that end:</p>
    <ul class="help-list">
      <li><b>Tab slots</b>: the bulkhead still holds the endbell's boss, with a slot for each tab, open to the top and right through the wall, so the wires leave out of the back. A strip of wall too thin to print, left between two slots, is taken away with them.</li>
      <li><b>Open end</b>: no bulkhead at the endbell. The shaft-side bulkhead and the motor's screws (and the strap) hold the motor; any tabs fit, and the wiring has the most room.</li>
      <li><b>Closed</b>: the bulkhead with only the opening for the boss, for a motor whose tabs are cut off or bent flat.</li>
    </ul>
    <p>On a motor turned end for end the endbell faces the gear, and the slots go to that bulkhead.</p>
    <h4>Solder tabs</h4>
    <p>Where the tabs are: each tab's middle from the shaft, looking at the endbell from behind the motor (<b>across</b>, + to the right; <b>up</b>, + above the shaft), its width and height, and how far it sticks out of the endbell. They are the motor's own, from the library, until you press <b>Set them here</b>: then every value is yours to change for this design, starting from the motor's. <b>Use the motor's tabs again</b> goes back.</p>
    <ul class="help-list">
      <li><b>Room round the tabs</b> (with Tab slots): added on every side of each tab, for the solder and the wire.</li>
    </ul>
    <p>The built-in motors' tabs are estimates: no maker publishes where they are. Measure yours with calipers and set them here, or give your own motor its tabs in <b>Library › Motors</b>. The 3D view shows the tabs on the motor.</p>
    <p class="help-tip"><b>Tip:</b> Final check says when a solder tab runs into anything printed, the pod or the chassis. With the motor's estimated tabs it is a warning, since your motor's may sit elsewhere; with tabs you set here, or a closed end, it is a fault.</p>
    <h4>Strap over the motor</h4>
    <p>Tick <b>A strap over the motor, screwed down</b> for a strap of its own that holds the motor in its seat. It helps with a motor without screw holes, or one you swap often. Where the rear axle is too close behind the motor, as on most sidewinders, the strap is held at the front only; from 9 mm wide it then gets two screws.</p>
    <ul class="help-list">
      <li><b>Strap, from the motor's middle</b>: where it crosses the motor.</li>
      <li><b>Strap width</b>, <b>Strap thickness</b> and <b>Gap above the motor</b>.</li>
      <li><b>Ears past the wall</b>: how far it reaches past the bulkheads to its screws.</li>
      <li><b>Hole in the strap</b> and <b>Screw hole in the pod</b>.</li>
    </ul>
    <p><b>Export › Pod STL</b> writes the strap as a file of its own. Final check warns when the strap runs into a bulkhead, when its holes are too small for its screws, and when its blocks have no room beside the pod. A strap is left off a motor that slides for other gear sets.</p>`,
  },
  {
    id: 'uprights',
    tool: 'uprights',
    title: 'Axle uprights',
    note: 'The two holders for the rear axle, with seats for your bearings or bushings. Both seats are cut in one pass, so they are always in line.',
    words: 'loose bar axle bar backlash gear play mesh carrera digital 124 solder tab notch uprights bearing holders bearing bushing bushings seat ball bearing spherical ch14 sloting plus flange flanged eccentric shoulder snap-in clamp closed axle tube combi spread ride height raise lower gear sets spare holes slot spacers brace buttress lube',
    related: ['drivetrain', 'coupon', 'frontAxle', 'printer'],
    body: `<h4>Seat</h4>
    <ul class="help-list">
      <li><b>Straight</b>: a seat for a ball bearing or bushing. Pick the <b>Bearing</b>, then the <b>Holder</b>: <b>Closed</b> is the strongest, <b>Snap-in</b> is only advised for PETG or nylon, <b>Clamp</b> is split at the top to pinch or glue shut. Set the <b>Seat diameter</b>, <b>Wall around seat</b> and <b>Upright thickness</b>.</li>
      <li><b>Flanged</b>: the flange rests against the upright, on the wheel side, the motor side or both. <b>Sink the flange into the upright</b> puts it in a recess.</li>
      <li><b>Eccentric offset</b> for a bushing that turns to set the axle's height, with a mark on each upright. A <b>shoulder on the motor side</b> stops a bearing without a flange.</li>
      <li><b>Spherical</b>: a round snap-in socket for a ball bushing such as Slot.it CH14, which tilts with the axle. Set the ball's size, the <b>Opening in the lip</b>, the slits, the wall and the thickness.</li>
    </ul>
    <h4>Spread and tube</h4>
    <p><b>Spread, outside</b> sets how far apart the uprights stand; the motor always fits between them. <b>One axle tube through both uprights</b> (such as a Sloting Plus Combi Plus) lets the tube's length set the spread instead. A tube cannot be used with an inline motor.</p>
    <h4>Ride height</h4>
    <p><b>Move the axle hole up (+) or down (−)</b>. Up lowers the rear of the chassis by as much. The motor moves with the axle, so the gears still mesh.</p>
    <h4>Loose bar</h4>
    <p>For a motor that lies across the car. <b>The two holders on a loose bar</b> makes them a part of their own, held by two screws in slots, as in Carrera's 1:24 cars. Loosen the screws, lay a strip of paper between the gears, press the axle towards the motor and tighten: that sets the play. The pod gets a tail that lies on the chassis plate behind the axle, where the screws bite. <b>Export › Pod STL</b> writes the bar as a file of its own.</p>
    <h4>Room for other gear sets</h4>
    <p><b>Spare axle holes</b> puts the same seat again further back (+) or nearer the motor (−), as <b>Separate holes</b> or <b>A slot with spacers</b>, printed for each place. <b>Motor slides</b> (sidewinder only) turns the motor's screw holes into slots. <b>Add a place</b>, or add one for a gear set from the library; the panel lists the gear sets that fit each place.</p>
    <h4>Extras</h4>
    <p><b>Cross brace under the axle</b>, <b>Buttress on the motor side</b>, <b>Lube hole under each seat</b> and <b>Room for the motor's solder tab</b>: a notch in the holder where a tab of a motor across the car would meet it.</p>
    <p>The brace's <b>top, above the floor</b> is worked out when left at 0: 1.2 mm under the axle, 5 mm at most. Set your own height and <b>width, along the car</b> to make it stiffer or lower. On an inline the crown gear turns over the brace with its hub towards the upright, so the brace is cut away under the crown and its hub, with <b>Room round the gear and its hub</b> round them, whatever its height.</p>
    <p class="help-tip"><b>Tip:</b> the printer's fix for sideways holes is added to the seat. Print the calibration coupon to find it. Sizes marked unconfirmed are worth measuring.</p>`,
  },
  {
    id: 'lugs',
    tool: 'lugs',
    title: 'Mount lugs',
    note: 'The four screw points of the pod. The chassis takes its pod mounts from these.',
    words: 'lugs mount lugs screws screw pattern float play pod screws 63.2 x 20 slot.it hole bosses',
    related: ['podMounts', 'podOpening', 'base', 'coupon'],
    body: `<p>The lugs are where the pod is screwed to the chassis. The chassis's pod mounts follow them. With the motor mount built into the chassis (<b>Pod › Base plate</b>) they are not used. Untick <b>Build the lugs</b> to leave them off.</p>
    <ul class="help-list">
      <li><b>Pattern, along</b> and <b>Pattern, across</b>: the distance between the screws. The default 63.2 × 20 was measured on printed Slot.it-compatible chassis and pods.</li>
      <li><b>Front screws, apart</b>: when they are closer together or wider apart than the rear ones, as on Carrera's holder. 0 keeps them the same.</li>
      <li><b>Rear screws behind the axle</b>: where the pattern sits along the pod.</li>
      <li><b>Lug diameter</b> and <b>Lug thickness</b>.</li>
      <li><b>Screw hole</b>: the hole through each lug. The printer's fix for upright holes is added to it.</li>
      <li><b>Float: play on the screws</b>: makes the pod's screw holes that much larger, so a pod on loosened screws can move.</li>
    </ul>
    <p>The pod opening's gap must leave half the float all round. Final check warns when the pod cannot float in its opening, and when the bearing holders reach past the pod's base.</p>
    <p class="help-tip"><b>Tip:</b> the pod lug's hole is one of the sizes on the calibration coupon. Print it to see which hole your screws fit.</p>`,
  },
] satisfies HelpArticle[];
