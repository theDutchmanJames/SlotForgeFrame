// Help: the Raid menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'raid-main',
    tool: 'raid-main',
    title: 'Raid chassis',
    note: 'Two side plates, a shock absorber at each wheel and a shaft in the middle, as raid racers build them for rough tracks.',
    words: 'raid dakar rally offroad off-road 4x4 4wd truck camion side plates suspension long travel shock absorbers middle shaft belts scaleauto mitoos apo madmax remonslot baja bumps dunes articulate',
    related: ['raid-axles', 'raid-shocks', 'raid-belts', 'rally', 'springs'],
    body: `<p>Start one from <b>Home › Rally</b>: <b>1/32 raid, side plates</b> or <b>Truck / 1:24, side plates</b>. The <b>Raid</b> menu then takes the place of Outline, Inside, Features and Pod, with a page for each part.</p>
    <h4>How it works</h4>
    <p>Each axle runs in upright slots in the two side plates. The shock absorbers hang on arms at the top of the plates and push the axles down, so the springs carry the car. When a wheel meets a bump, its end of the axle goes up. Over a dip it drops.</p>
    <p>The motor stands still. It turns a shaft in the middle of the car, and a toothed belt runs from there to each axle, so the wheels are driven wherever they are.</p>
    <ul class="help-list">
      <li><b>The motor lies</b> lengthwise or across. Lengthwise leaves the most room beside the plates, and its crown gear turns between them. Across, the gear runs outside, against the plate. Frame picks gears that fit.</li>
      <li><b>The belts drive</b> all four wheels, or only the rear ones.</li>
      <li><b>See it move</b>: the sliders lift and tilt each axle, in the drawing and in 3D. <b>Front and rear crossed</b> shows the most it can do.</li>
      <li><b>The car</b>: wheelbase, clearance, tyres and track.</li>
      <li><b>What you need</b>: the belts, pulleys, shocks, bearings, pins and screws for this car.</li>
    </ul>
    <h4>What you print</h4>
    <p><b>Export › Chassis STL</b> writes the floor, the two side plates, the bar over the motor and the guide arm, each laid flat. Printed shocks come as eyes and caps.</p>
    <h4>Where the sizes come from</h4>
    <p>From what shops sell for these cars and from the rules of raid races: tyres, belts, shocks, wheelbase, width and clearance. Nobody has printed this chassis yet, so print one side plate first and try your bearings and shocks in it.</p>`,
  },
  {
    id: 'raid-axles',
    tool: 'raid-axles',
    title: 'Axles and travel',
    note: 'How far each axle goes up and down in its slots, and the bearing that slides in them.',
    words: 'axle slot travel droop bump bearing bushing seat play lean clearance articulation twist',
    related: ['raid-main', 'raid-shocks', 'raid-belts', 'wheels'],
    body: `<ul class="help-list">
      <li><b>Goes up</b> and <b>drops, at most</b>: from where the car stands. Raid cars have about 8 mm in all.</li>
      <li><b>Bearing, outside</b> and its <b>play</b>: the slot is as wide as the bearing and its play. A 3/32" bearing of 4.75 mm is the usual one.</li>
      <li><b>Slot leans back</b>: some chassis let the slots lean with the shocks. It takes the side load off the axle, but the belt then gets longer and shorter as the axle moves.</li>
    </ul>
    <p>One end of the axle can be up while the other is down. The wheels stand much further out than the plates, so one wheel then stands far higher than the other. The page says how far.</p>
    <p><b>Left over the track</b> is what remains under the floor, the gear and the motor with both axles all the way up. The car sinks as far as the axles rise.</p>`,
  },
  {
    id: 'raid-shocks',
    tool: 'raid-shocks',
    title: 'Shock absorbers',
    note: 'The shocks between the arms and the axles: their size, their spring, and whether you buy or print them.',
    words: 'shock absorbers amortiguador damper spring rate grams per mm mitoos m164 m150 m166 pro std mini evo monoshock mono shock pin rod eye cap printed lean ride height',
    related: ['raid-axles', 'raid-plates', 'shocks'],
    body: `<ul class="help-list">
      <li><b>Two</b>, <b>One</b> in the middle, or <b>None</b>. One in the middle lets the axle tilt freely; the slots stop it.</li>
      <li><b>Size</b>: long (27 mm), middle (21.5) and short (19) are sold for raid cars. Or type your own length and travel.</li>
      <li><b>Pressed in, car standing</b>: the part of the travel used when the car stands. Half leaves as much to go up as down.</li>
      <li><b>Leans back</b>: the more it leans, the softer it works and the lower the arms.</li>
      <li><b>From the plate, sideways</b>: close to the plate keeps the car more upright in corners.</li>
    </ul>
    <h4>The spring</h4>
    <p>Type the <b>weight on each wheel</b>, and Frame says which spring holds the car at the height you see. To measure yours, press it on a kitchen scale and count the grams for each millimetre. Type that number, and Frame says how much lower or higher the car stands.</p>
    <h4>Printed shocks</h4>
    <p>Frame prints an eye that goes round the axle and a cap that hangs on the pin. You add a steel rod, glued in the eye, and a spring round it. The rod slides through the cap, past the pin. The eye is wider at its sides, because the axle tilts in it.</p>`,
  },
  {
    id: 'raid-plates',
    tool: 'raid-plates',
    title: 'Side plates',
    note: 'The two upright plates with the slots and the arms: their size, their openings, and how they are printed.',
    words: 'side plate plates wall thickness arm arms screw separate flat strong layers openings windows lighten height',
    related: ['raid-floor', 'raid-shocks', 'raid-main'],
    body: `<p><b>Side plates of their own</b> are printed lying flat and screwed to the floor. That is the strong way: printed standing up, an arm can break off between two layers in a crash.</p>
    <ul class="help-list">
      <li><b>Between them</b>: 0 makes them fit the motor. Further apart, the car leans less in corners, but there is less room for the pulleys.</li>
      <li><b>Plate over the slots</b>: this stops the axle, so leave at least 2 mm.</li>
      <li><b>Arms, width</b> and <b>rounded corners</b>: wider and rounder is stronger.</li>
      <li><b>Openings</b> take weight out. Frame keeps them clear of everything that needs its wall.</li>
    </ul>`,
  },
  {
    id: 'raid-floor',
    tool: 'raid-floor',
    title: 'Floor and blocks',
    note: 'The floor between the plates, and the blocks the plates are screwed to.',
    words: 'floor plate block blocks screw pocket opening thickness slit',
    related: ['raid-plates', 'raid-motor', 'raid-arm'],
    body: `<p>The motor lies in a pocket in the floor, so the floor stays closed under it. The slit at the front is for the guide arm.</p>
    <ul class="help-list">
      <li><b>Blocks</b>: Frame puts three on each side. Switch <b>Frame picks their places</b> off to move, add or remove them.</li>
      <li><b>Openings</b> take weight out of the floor between the guide arm and the middle shaft.</li>
    </ul>`,
  },
  {
    id: 'raid-motor',
    tool: 'raid-motor',
    title: 'Motor and shaft',
    note: 'Which motor and gears, where the motor sits, what holds it, and the shaft in the middle.',
    words: 'motor can gear gears pinion crown spur middle shaft bar strap screws lengthwise across transverse longitudinal bearing',
    related: ['raid-belts', 'raid-main', 'drivetrain'],
    body: `<ul class="help-list">
      <li><b>Motor</b> and <b>Gears</b>: from the library. With the motor across, the gears also set how far the middle shaft is from it. A small pair may not reach past the motor: Final check says so.</li>
      <li><b>From the rear axle to the motor</b>, <b>higher than the rear axle</b> and <b>off the middle</b>: where it sits. The middle shaft goes with it.</li>
      <li><b>A bar over the motor</b> holds it down and ties the plates together. Lengthwise, the motor’s own screws can hold it at its shaft end too.</li>
      <li><b>Middle shaft</b>: its diameter and the bearings in the plates.</li>
    </ul>`,
  },
  {
    id: 'raid-belts',
    tool: 'raid-belts',
    title: 'Belts and pulleys',
    note: 'The two toothed belts: how many teeth to buy, the pulleys, and the slack.',
    words: 'belt belts pulley pulleys teeth tooth mxl pitch 2.032 slack tension 4wd 4x4 flange',
    related: ['raid-motor', 'raid-axles', 'drivetrain'],
    body: `<p>Frame works out the belts for your car. Each is long enough for the farthest point of its axle’s travel, so it has a little slack with the car standing. A shorter belt would stop the axle.</p>
    <ul class="help-list">
      <li><b>Pulleys</b>: 11 to 20 teeth are sold. A smaller one on the front axle runs the front wheels a little faster.</li>
      <li><b>Your belt</b>: type its teeth, and Frame says whether it is too short or hangs loose.</li>
      <li><b>Air to the plate</b>: the pulleys tilt with their axle. 0 lets Frame work it out.</li>
      <li><b>Swap the belts’ sides</b>: with the motor lengthwise.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> belts for slot cars are MXL, 2.032 mm from tooth to tooth and 2 to 2.3 mm wide.</p>`,
  },
  {
    id: 'raid-arm',
    tool: 'raid-arm',
    title: 'Guide arm',
    note: 'The long arm that keeps the guide in the slot while the car goes up and down over it.',
    words: 'guide arm drop arm hinge pin tail stop spring rubber swing arm slot flag',
    related: ['raid-floor', 'guide', 'raid-axles'],
    body: `<ul class="help-list">
      <li><b>Guide</b>: from the library, with the hole its post needs. <b>Guide, along</b> sets the guide lead.</li>
      <li><b>Hinge</b>: how far back it is, how high, and its steel pin. A longer arm keeps the guide more level.</li>
      <li><b>Drops, at most</b>: the arm’s tail runs under a small bridge that stops it. Let the guide drop further than the front axle, or it leaves the slot when the nose lifts.</li>
      <li><b>Hole for a spring or rubber</b>: something light has to push the guide down.</li>
    </ul>`,
  },
  {
    id: 'raid-body',
    tool: 'raid-body',
    title: 'Body posts',
    note: 'Lugs on the side plates that the body is screwed to.',
    words: 'body post posts mount mounts lug screw height anvil',
    related: ['raid-plates', 'body', 'bodyMounts'],
    body: `<p>Each post has a place along the car, a distance from the middle and a height. <b>The same on both sides</b> makes a pair of each. Add as many as your body needs.</p>
    <p>The arms and the shocks stand about 35 mm over the track with long shocks. Load your body under <b>Body</b> to see whether they fit, or use shorter shocks.</p>`,
  },
] satisfies HelpArticle[];
