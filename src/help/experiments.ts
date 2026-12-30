// Help: the Experiments menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'centre',
    tool: 'centre',
    title: 'Moving centre',
    note: 'A chassis in two parts that turn on two pins, or in one print that twists: the front can lift or roll while the guide stays in the slot.',
    words: 'iso-fulcrum iso fulcrum isofulcrum flexi hinge flexi-hinge hinged chassis floating pod pan hinge pivot pins stop bar lock block tail inner part outer part twist torsion rails tongue drop guide lift nose experiments',
    related: ['flex', 'guide', 'bodyMounts', 'fill'],
    body: `<p>On an ordinary chassis everything is one stiff piece: when a front wheel lifts, the guide lifts too. A moving centre lets the front go its own way. It works in 1/32 and 1/24, with rear-wheel drive and a pod of its own.</p>
    <h4>In two parts</h4>
    <p>The <b>inner part</b> holds the guide, the motor and the rear axle. The <b>outer part</b> holds the front axle, the sides and the body. Two short steel pins beside the pod join them. When the nose lifts, the guide drops and stays in the slot. Builders called this the iso-fulcrum in the 1960s.</p>
    <ul class="help-list">
      <li><b>The guide drops</b> and <b>rises, at most</b>: a bar on the outer part stops the inner one on its way up; the head of a screw through that bar stops it on its way down.</li>
      <li><b>The two parts</b>: the inner part's width at the nose, its edge round the pod, and the gap. <b>The tail goes with</b> either part; <b>Best</b> gives it to the outer part when there is room past the rear tyres.</li>
      <li><b>Pins and stop</b>: where the pins and the bar are, and how thick the pins and the screw are. <b>Best place</b> puts the pins as far back as they fit.</li>
      <li><b>Lock block</b>: a small printed block that goes under the bar. With a shorter screw tightened on it, nothing moves.</li>
    </ul>
    <p>Such cars run best on fast, flowing tracks. On tight ones they do not recover once they start to tip.</p>
    <h4>Twisting</h4>
    <p>One print, cut across between the front axle and the pod. Two thin rails keep front and rear together, and a steel pin along the middle lets them twist but not sag. A bar over the tongue stops it at the angle you set.</p>
    <ul class="help-list">
      <li><b>Rails and pin</b>: a longer cut and rails closer to the middle twist more easily. The panel says how far these rails can go before they bend too much.</li>
      <li>Take the pod out and push the pin in from behind.</li>
    </ul>
    <h4>Good to know</h4>
    <ul class="help-list">
      <li>The slider moves the drawing and the 3D view.</li>
      <li>When you switch it on, Frame moves body mounts that stand in the way. <b>Move the body mounts out</b> does it again.</li>
      <li>It cannot go with pickup shoes, a drop arm, a sprung tongue, a guide plate, a sliding front end or a split chassis. The panel says what is in the way.</li>
      <li><b>Export › Chassis STL</b> writes the outer part, the inner part (as <b>moving centre</b>) and the lock block as files of their own.</li>
    </ul>`,
  },
  {
    id: 'springs',
    tool: 'springs',
    title: 'Sprung pod',
    note: 'The pod pressed on the chassis by coil springs, magnets or printed springs, so it can move by itself over bumps and in corners.',
    words: 'pivot nose rear shock absorbers shocks suspension sprung pod motor pod springs coil spring sleeve washer lock nut magnets magnetic suspension repel push neodymium leaf spring printed spring strip travel preload stiffness gram soft hard float rock experiments',
    related: ['shocks', 'podMounts', 'lugs', 'centre', 'flex'],
    body: `<p>The pod stands on the rear wheels, and the rear of the chassis hangs on the pod's screws. With springs on those screws, the pod comes off its mounts when a wheel is pushed up, and the chassis stays calmer. It works in 1/32 and 1/24, with a pod of its own.</p>
    <h4>Sleeves</h4>
    <p>At each sprung screw a printed sleeve stands on the chassis, through a wider hole in the pod's lug. <b>Tighten the screw fully:</b> it clamps the sleeve, and the sleeve's wide part stops the pod. So the sleeve sets the travel, not the screw.</p>
    <h4>At the front screws</h4>
    <ul class="help-list">
      <li><b>Coil springs</b>: round the sleeve, under a washer. Type the sizes of your springs, or the grams per mm if you measured them. <b>Room for the spring</b> sets how hard it presses.</li>
      <li><b>Magnets</b>: two on the pod's nose and two in a loose bridge over it. They have to push each other away: try a pair before you glue it.</li>
      <li><b>Printed springs</b>: two strips cut free in the chassis plate. There is nothing to buy, but print in PETG or nylon. A small clip beside each strip is its stop.</li>
      <li><b>Loose</b>: no springs there. A sleeve leaves the pod 0.2 mm of play.</li>
      <li><b>On a pivot</b>: one screw in the middle of the pod’s nose. The pod tips and rolls on it, so it can move much further, up to 5 mm. Made to go with shocks at the rear.</li>
    </ul>
    <h4>At the rear screws</h4>
    <p><b>Shocks</b>: two shock absorbers between the pod’s tail and two arms on the chassis, on two steel pins. Pick a size that is sold, or type your own. They need a flat tail, so Frame switches the rear kick-up off. With a spring that is a little soft, the car sinks on them, and the rear wheels can drop as well as rise.</p>
    <p><b>Coil springs</b> or <b>Loose</b>. The car's weight hangs here, so Final check says when the springs are too weak for it. Set <b>Weight on the rear screws</b> to what your chassis and body weigh there.</p>
    <h4>Good to know</h4>
    <ul class="help-list">
      <li>The chassis sinks as far as the pod lifts, so you need that much more clearance. The tyres also move up in the body.</li>
      <li>No maker gives the sizes of its springs. Frame's starting sizes are a first guess.</li>
      <li><b>From below, with a nut</b> holds better in a thin plate than a screw from above.</li>
      <li>With a moving centre, use coil springs. It does not go with a split chassis or a sliding front end.</li>
      <li><b>Export › Chassis STL</b> writes the sleeves, the bridge and the stops as files of their own.</li>
    </ul>`,
  },
  {
    id: 'shocks',
    tool: 'shocks',
    title: 'Shock absorbers',
    note: 'Each front wheel on a spring of its own, in a tower on the chassis. Made for raid and rally cars.',
    words: 'shock absorber shocks damper suspension front axle spring tower cap saddle shim ride height raid rally dakar travel droop bump soft hard experiments',
    related: ['frontAxle', 'springs', 'guide', 'wheels'],
    body: `<p>At each side a tower stands on the chassis, with an upright slot for the front axle's bearing. A cap with a spring in it closes the tower. The chassis hangs on the axle, so the spring sits above it.</p>
    <ul class="help-list">
      <li><b>The axle goes up</b> and <b>drops, at most</b>: how far it moves in the slot. The slider shows it, and moves the car in 3D.</li>
      <li><b>Springs</b>: type the sizes of yours, or the grams per mm if you measured them, and the weight on both front wheels. Frame makes the caps as deep as they need to be, so the car stands at the height you set.</li>
      <li><b>Shim on the spring</b>: a small ring that lifts the nose, to set the car up at the track. It works up to the distance the axle can drop.</li>
      <li><b>Towers and caps</b>: where they are and how thick. <b>With rings</b> gives the caps the look of a spring outside.</li>
    </ul>
    <p>To put it together: drop the axle with its bearings into the towers, lay a saddle on each bearing, set the spring on it, and screw the cap on.</p>
    <h4>The guide</h4>
    <p>With a guide that is fixed in the chassis, the nose stops when the guide's flange is on the track, often after less than half a millimetre. A drop arm or a sprung tongue keeps the guide down while the nose moves. The panel says how far your car can go.</p>
    <h4>Good to know</h4>
    <ul class="help-list">
      <li>You can also pick it under <b>Features › Front axle</b>, as <b>On shock absorbers</b>. It takes the place of the other mounts.</li>
      <li>It works with belt drive, not with gears or the motor on the front axle, nor with the sliding front end.</li>
      <li>The caps stand about as high as the tyres. Look whether your body has room.</li>
    </ul>`,
  },
  {
    id: 'steer',
    tool: 'steer',
    title: 'Steering',
    note: 'The front wheels turn with the guide, on king pins, with two wire rods. For the looks: it does not make the car faster.',
    words: 'steer steering steerable front wheels king pin kingpin knuckle tie rod drag link ackermann guide pin fork stub axle turn curve radius linkage experiments',
    related: ['frontAxle', 'guide', 'bodyMounts', 'shocks'],
    body: `<p>Each front wheel stands on a stub axle in its own knuckle, which turns on an upright pin in a fork on the chassis. A steel wire goes from each knuckle to one pin in the rear of the guide. It works in 1/32 and 1/24, with the guide in a boss and rear-wheel drive.</p>
    <ul class="help-list">
      <li><b>How it turns</b>: the slider turns the guide, in the drawing and in 3D. The panel shows what the inner and the outer wheel do.</li>
      <li><b>The guide turns, each way</b>: the slot in the plate stops the guide there. The tightest usual curve, 198 mm, needs the most.</li>
      <li><b>Best linkage</b> finds the place of the guide's pin and the arms that follow the curves best for your car.</li>
      <li><b>King pins</b>: how far out and how far ahead of the axle. Ahead of it, the wheels straighten up by themselves.</li>
    </ul>
    <h4>Before you start</h4>
    <ul class="help-list">
      <li>Frame cuts larger front arches for the turned tyres. The tyres also reach further out, so look at the room in your body.</li>
      <li>A body mount in the way of the rods moves. The body's own post then has to move too.</li>
      <li>You put a small steel pin in the rear of your own guide's deck.</li>
    </ul>
    <h4>Putting it together</h4>
    <p>Glue the stub axles in the knuckles. The wheels turn loose on them, each held by a small collar. Hang the knuckles in the forks and push the king pins in from above. Bend the ends of the wire rods and hook them in the arms and round the guide's pin: one rod under its arm, the other over it.</p>
    <p class="help-tip"><b>Tip:</b> little play matters more than anything. A tenth of a millimetre at the arm is half a degree at the wheel.</p>`,
  },
  {
    id: 'lighten',
    tool: 'lighten',
    title: 'Lighten it',
    note: 'Finds a plate that is lighter and stiffer than yours, then opens the holes that cost the least stiffness.',
    words: 'lighten lighter weight mass grams stiff stiffness optimise optimize topology holes cells lattice honeycomb triangle diamond pattern plate compare chart remove material experiments',
    related: ['flex', 'fill', 'printer', 'check'],
    body: `<p>Frame builds your chassis with other plates, tests how much each one twists and bends, and puts them in a chart next to yours. Then it can open the cells of one of them, those that do the least work first.</p>
    <h4>1. Compare plates</h4>
    <p>Press <b>Compare plates</b>. Each point in the chart is a plate: further left is lighter, higher is stiffer. Choose one in the table. A pattern of your own is in the list too.</p>
    <p><b>Close the nose and the tail</b> makes those parts solid in every plate: stronger in a crash, but heavier.</p>
    <h4>2. Open what does least</h4>
    <p>Frame closes the plate between the front axle and the back of the pod, and then opens a few cells at a time, on both sides alike. <b>Stiffest at my weight</b> stops where it weighs as much as your chassis now. <b>Keep some stiffness</b> stops at the percentage you type, of the closed plate. Move the slider to go lighter or stiffer. The nose and the tail stay as the pattern has them: the guide, the body mounts and most crashes pull there, and this test does not see that.</p>
    <h4>Use this plate</h4>
    <p>Your chassis gets the plate, and undo brings the old one back. You can still open and close single cells under <b>Inside › Layout and areas</b>. If you change the chassis after comparing, Frame asks you to compare again.</p>
    <ul class="help-list">
      <li>It takes from some seconds to about a minute. <b>Stop</b> ends it, and nothing changes.</li>
      <li>With a moving centre in two parts, lighten first and switch that on afterwards.</li>
      <li>The numbers are calculated, for comparing. They know twisting and bending, not crashes.</li>
    </ul>`,
  },
  {
    id: 'flex',
    tool: 'flex',
    title: 'Flex test',
    note: 'How much the chassis twists and bends, where it bends most, and how it compares with another one.',
    words: 'flex flexible stiffness stiff soft torsion twist bend bending heat map colours compare grams nmm material modulus petg pla nylon test strip grip handling experiments',
    related: ['centre', 'fill', 'printer', 'check'],
    body: `<p>Frame works out how stiff your chassis is, straight from the parts it built. Builders say twist gives grip in the corner, and bend gives grip coming out of it.</p>
    <ul class="help-list">
      <li><b>Twist</b>: held at the pod mounts, with the front axle mounts pushed one up and one down. The number is the force it takes for each degree. Higher is stiffer.</li>
      <li><b>Bend</b>: held at the pod mounts and the front axle, and pressed halfway between. The number is the weight for each millimetre.</li>
      <li><b>The colours</b> in the top view show where it bends: red the most. That is where a rail more or less changes the most.</li>
      <li><b>Keep this one to compare</b> remembers the numbers. Change the chassis, or open another, and see how much stiffer or softer it is.</li>
      <li><b>Show it twisted in 3D</b> draws the chassis bent, far more than it really is.</li>
    </ul>
    <p>A chassis with a moving centre in two parts is tested one part at a time, because the parts turn on their pins.</p>
    <p>A split chassis or a sliding front end is tested as one piece: the real one is softer.</p>
    <h4>Your own plastic</h4>
    <p>Every filament is a little different. Under <b>Measure your own plastic</b>, save the test strip and print it lying flat. Clamp it with 80 mm sticking out, hang a weight at its tip, and type how far the tip sinks. Frame then uses your plastic's own number.</p>
    <p class="help-tip"><b>Tip:</b> use the numbers to compare. They are calculated, not measured: a real print is weaker across its lines and layers, and the pod stiffens the rear more than Frame knows.</p>`,
  },
] satisfies HelpArticle[];
