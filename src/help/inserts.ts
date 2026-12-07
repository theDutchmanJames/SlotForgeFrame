// Help: the Inserts menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'insertRear',
    tool: 'insertRear',
    title: 'Rear insert',
    note: 'Design a printed insert that presses into the pocket in the face of an aluminium wheel: from a pattern, a ready-made design, or layers of your own.',
    words: 'wheel insert inserts rim face hubcap spokes holes ring bolts nut nuts lug nuts centre lock knock-off spinner pattern jivko torq thrust bbs minilite fuchs halibrand cragar mesh turbine dish cone dome concave moon disc cup skirt spider stem raised centre edge wall deep dish layers svg pocket',
    related: ['insertFront', 'insertRing', 'wheels', 'printer'],
    body: `<p>The Inserts menu has a workspace of its own: the insert's face in the view, its section beside it, its layers in the list at the bottom left, and the insert alone in 3D. <b>One segment</b> shows the wedge a layer repeats in; <b>On the car</b> shows the inserts in the car's wheels. The sections fold, in working order.</p>
    <h4>1. Design</h4>
    <p>A gallery in three folders: <b>Patterns</b> (Frame's own, from 5-spoke to classic wheels), <b>Jivko Design</b> (ten ready-made inserts by Jivko) and <b>My library</b> (inserts you saved). A pattern replaces the layers; the wheel and the size stay. A Jivko design has no layers: set its <b>Diameter</b>, <b>Depth</b> and <b>Axle hole</b>. The diameter scales it across only, so the face keeps its height.</p>
    <h4>2. Wheel</h4>
    <p><b>Wheel Ø</b>, <b>Fit clearance</b>, <b>Pocket Ø</b> and <b>Pocket depth</b>. The pocket sizes are unconfirmed: measure your wheel. If the insert does not match the pocket, <b>Make it Ø…</b> sets it.</p>
    <h4>3. Shape</h4>
    <ul class="help-list">
      <li><b>Flat disc</b>, <b>Cup with skirt</b>, or <b>Spider on a stem</b> (only the spokes, on a stem that goes into the wheel's centre bore).</li>
      <li><b>Diameter</b> scales the whole pattern. Then <b>Centre Ø</b> sets the solid middle and <b>Outer ring</b> the band round the openings; the openings stretch between the two.</li>
      <li><b>Centre hole</b> (0: closed), <b>Face depth</b> sinks the face inside an edge, <b>Edge wall up</b> stands that edge higher for a deep wheel.</li>
      <li><b>Face</b>: <b>Round dish</b>, <b>Cone</b> (a concave wheel) or <b>Dome</b> (a moon disc).</li>
    </ul>
    <h4>4. Raised centre</h4>
    <p>Switch it on in its header. The middle stands above the face, with a <b>Height</b>, a <b>Diameter</b> and a <b>Square</b>, <b>Rounded</b> or <b>Chamfered</b> edge. Nuts sit on it; cut spokes run into it.</p>
    <h4>5. Pattern layers</h4>
    <p>Add <b>Spokes</b>, <b>Holes</b>, <b>Ring</b>, <b>Bolts &amp; nut</b>, <b>Wheel nuts</b> or <b>Draw your own</b>. Each repeats round the centre and is <b>Cut through</b>, <b>Sunk</b> or <b>Raised</b>. Layers are made top first. Spokes can bend, split, cross into a mesh or twist like fan blades. <b>Bolts &amp; nut</b> can carry a hex nut, a centre lock or a knock-off <b>Spinner</b>, which can print apart on two pegs. <b>Wheel nuts</b> is one centre nut or up to eight round the middle. Draw your own shape by dragging points, or <b>Import SVG…</b>.</p>
    <h4>6. Print &amp; export</h4>
    <p><b>Print face down</b> (a cup always should; the face must be flat). A pattern that turns one way can <b>Mirror the left-hand pair</b>. <b>Export the set of 4</b> writes two rear and two front inserts on one plate.</p>
    <p class="help-tip"><b>Tip:</b> warnings show spokes thinner than the nozzle, holes that run into each other, a pattern that cuts the insert apart, and an insert that stands out of its pocket. Small details print best with a 0.25 mm nozzle, or on a resin printer.</p>`,
  },
  {
    id: 'insertFront',
    tool: 'insertFront',
    title: 'Front insert',
    note: 'The insert for the front wheels: the same as the rear, or one of its own made with the same designer.',
    words: 'front insert front wheels same insert copy rear wheel insert pattern',
    related: ['insertRear', 'insertRing', 'wheels'],
    body: `<p>The front insert uses the same designer as the rear: the gallery, the wheel, the shape, the raised centre, the layers, and printing. See <b>Rear insert</b> for each setting.</p>
    <ul class="help-list">
      <li><b>Same insert front and rear</b>: ticked, the front wheels use the rear insert, and changes here change both.</li>
      <li>Untick it to give the front its own. If the front has no design of its own yet, it starts as a copy of the rear, so you can change only what differs, such as a smaller wheel or pocket.</li>
    </ul>
    <p>The tab above the list at the bottom left switches between the front and the rear insert. With different inserts, <b>Export the set of 4</b> still writes all four on one plate: two of each.</p>
    <p class="help-tip"><b>Tip:</b> front wheels are often narrower or smaller than the rear. Measure their pockets on their own, and pick a size for each from the calibration ring.</p>`,
  },
  {
    id: 'insertRing',
    tool: 'insertRing',
    title: 'Calibration ring',
    note: 'Seven plain discs round a size you set. Press each into your wheel: the one that goes in firmly and stays is the size to print.',
    words: 'calibration ring discs test fit press fit tolerance clearance insert size pocket',
    related: ['insertRear', 'insertFront', 'coupon'],
    body: `<p>Printers make discs a little larger or smaller than drawn, and wheel pockets vary. The ring finds the insert size that presses in firmly for your printer and your wheels.</p>
    <ol class="help-howto">
      <li>Set the <b>Middle disc (your best guess)</b> and the <b>Step between discs</b>. <b>Use the insert's size</b> (or the rear's, or the front's) takes the size from your design.</li>
      <li>Check the list of the seven sizes, then <b>Export the calibration ring</b> and print it with the same printer and material as the inserts.</li>
      <li>Press each numbered disc into the wheel's pocket.</li>
      <li>Under <b>Which one fitted</b>, click the number of the disc that went in firmly and stayed. With different front and rear inserts, there is a row for each.</li>
    </ol>
    <p>Picking a disc sets the insert to that size, and the clearance to match the pocket.</p>
    <p class="help-tip"><b>Tip:</b> leave the middle size as it was while you try the discs: the numbers refer to the sizes the ring was made with.</p>`,
  },
] satisfies HelpArticle[];
