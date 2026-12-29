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
