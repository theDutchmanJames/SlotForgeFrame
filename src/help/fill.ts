// Help: the Inside menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'fill',
    tool: 'fill',
    title: 'Layout and areas',
    note: 'What is inside the edge: closed plate, lattice, a frame or nothing, for the whole chassis or for each part of it.',
    words: 'reinforcement brace gusset slope curve height raise strengthen stiffen fill style closed plate rail frame lattice mesh lighten weight open areas divide shape line draw rectangle freeform honeycomb diamond triangle ribs magnet snap spine cross rails pads bulge outer rail delete join',
    related: ['hand', 'edge', 'rail', 'window', 'cutout'],
    body: `<p>Start from one of the eight layouts, then change what you like. The panel shows the weight of the chassis and of each area.</p>
<h4>Layouts</h4>
<ul class="help-list">
<li><b>Closed</b> a completely filled plate: the stiffest and the simplest to print.</li>
<li><b>Frame</b> an outer rail with cross rails and length rails, like the makers' rail-frame chassis. Its own settings are below.</li>
<li><b>Fully open</b> only the edge, the ring round the pod and the mounts. Draw the rest yourself.</li>
<li><b>Closed ends, lattice between</b>, <b>Closed at the motor</b>, <b>Lattice at the motor</b>, <b>Lattice all over</b> and <b>Side pans open</b> closed plate and openings together.</li>
<li><b>Rally spine</b>: a middle as thick as the plate with an edge along each side, and thinner plates beside it, as on printed rally chassis. Set its <b>Spine width</b>, <b>Edges, above the plate</b>, <b>Edge thickness</b> and <b>Side plates, thickness</b>; <b>Fit it to this car</b> keeps it clear of a drop arm and under the front axle. It is made of an area, a shape and a line: change those and it is yours.</li>
</ul>
<h4>Areas</h4>
<ul class="help-list">
<li><b>Divide the plate</b> cuts the chosen area in two, across the car. Drag the blue line to move it, or set its place in the panel, measured from an axle or from the pod. Its middle can lie further back than its sides.</li>
<li><b>Closed</b>, <b>Lattice</b>, <b>Frame</b> or <b>Open</b> the fill of the chosen area. Click an area in the drawing or in the list to choose it.</li>
<li><b>Thickness</b> an area can be thinner than the plate. It stays flush underneath, so it prints flat.</li>
<li><b>Delete</b> with the × in the list or on the blue line, or with the Delete key. The area ahead takes over the space; a chassis always keeps one area.</li>
</ul>
<h4>Lattice</h4>
<ul class="help-list">
<li><b>Pattern</b> diamond, triangle, honeycomb, square or ribs, with the length and width of its cells, the width of its lines and how far it is turned.</li>
<li><b>Denser towards the back</b> makes the cells smaller towards the back, or with a minus towards the front.</li>
<li><b>Close cells smaller than</b> closes the scraps of cells along the edges.</li>
</ul>
<h4>Drawing on it</h4>
<ul class="help-list">
<li><b>Rectangle</b> and <b>Free shape</b> choose a fill, then draw. A shape lies over the areas; drag it, or its corners, to change it.</li>
<li><b>Line</b> connects pieces of the chassis: click from place to place, or drag. Each line has its own width and height.</li>
<li><b>Both sides</b> draws it on the other side of the car too.</li>
<li><b>Magnets</b> green dots show what a place pulls to: the outline's points, the pod, the axle mounts, the guide holder, the body mounts and what you drew. What you put there goes along when that part moves. Hold Alt for no magnets.</li>
</ul>
<h4>Reinforcements: a line that slopes</h4>
<p>Any line can be a brace, anywhere on the chassis. Choose it, then <b>Slope this line</b>.</p>
<ul class="help-list">
<li><b>Start</b> and <b>End</b> each have a height of their own. Drag them in the side view, or type them.</li>
<li><b>Follow the height of what stands at the start</b> keeps the line level with a mount, or as far below its top as you set, also when the mount changes.</li>
<li><b>Straight</b>, <b>Curved in</b>, <b>Curved out</b>, <b>S-curve</b> or <b>Own points</b> how it slopes. Curved in is the lightest; curved out keeps the most height.</li>
<li><b>Keep that height for</b> stays level for that many millimetres first.</li>
</ul>
<p>It leaves a hole for the front axle, stays low beside the pod, and <b>Final check</b> warns when it touches a tyre.</p>
<p>A part that is not joined to the rest shows orange. <b>Join them for me</b> draws lines to it.</p>
<h4>Frame</h4>
<ul class="help-list">
<li><b>Rail width</b>, <b>Outer rail</b> and <b>Outer rail height (0: the plate’s)</b> the rails inside, and the band round the edge, which can stand taller than the plate.</li>
<li><b>Pad around features</b> the solid plate kept round every mount, joined to the rails.</li>
<li><b>Centre rail</b>, <b>Rail under the front axle, between the brackets</b>, <b>Rail across the nose</b>, <b>Closed plate behind the rear wheels</b> and <b>Nose struts, from the guide</b> extra rails in those places.</li>
<li><b>Cross rails</b> and <b>Length rails</b> each one's place. <b>Propose again</b> spreads the cross rails out afresh; drag a cross rail's handle in the top view to slide it.</li>
</ul>
<p>Divide a frame, or draw on it, and its rails become areas and lines you can change one by one.</p>
<h4>Round the pod</h4>
<p>Where the pod or its motor reaches past the outline, the plate steps out in a flat-topped bulge whose sides fall back to the outline at the angle you set. At 0 it only follows the pod's corners. The chassis always runs all the way round the pod, whatever the fill.</p>
<p class="help-tip"><b>Tip:</b> Frame can't work out how much a lattice bends. Print one and feel it before you race it. Versions of Frame before 0.22 can't open a chassis built in areas, and Anvil gets it as a finished model.</p>`,
  },
  {
    id: 'hand',
    tool: 'hand',
    title: 'By hand',
    note: 'Closes or opens single cells of a lattice, or turns an area into points and lines you move yourself.',
    words: 'cells lines points edit lattice manual own pattern delete line move',
    related: ['fill', 'rail', 'edge'],
    body: `<p>It works on an area with a lattice or a frame. Choose the area in the list first when there is more than one.</p>
<h4>Cells</h4>
<p>Click a cell to close it, or a closed one to open it. The other side of the car follows when the area is the same on both sides. Another pattern, size or angle starts the cells again.</p>
<h4>Your own lines</h4>
<ul class="help-list">
<li><b>Edit the lines by hand</b> turns the pattern into points and lines. The chassis stays as it was until you move something.</li>
<li><b>Drag</b> a point to move it, or onto another point to join the two.</li>
<li><b>Click</b> a line to choose it: set its width, put a point in its middle, or delete it with the Delete key.</li>
<li><b>Draw lines</b> then click from place to place. Esc stops.</li>
<li><b>Click</b> inside a cell to close it, and again to open it.</li>
</ul>
<p>Orange points are lines that stop without reaching anything. <b>Back to the pattern</b> throws your lines away and fills the area with its pattern again; Undo brings them back.</p>`,
  },
  {
    id: 'rail',
    tool: 'rail',
    title: 'Rail',
    note: 'A rail of your own along a line you set, added to a frame or lattice.',
    words: 'extra rail brace strut frame member line spar',
    related: ['fill', 'window', 'cutout', 'arrange'],
    body: `<p>Use it where the frame needs a rail the layout does not give: a diagonal brace, a rail out to a body mount, or one that ties a loose part in. Add as many as you like with <b>Add rail</b>. The list switches each one off with the eye, or deletes it.</p>
<ul class="help-list">
<li><b>Along, from front axle</b> and <b>Side, from centre</b> the points the rail runs through. <b>Add a point at the end</b> makes it longer or bends it.</li>
<li><b>Width</b> how wide the rail is, never less than your printer's minimum wall.</li>
<li><b>Mirrored to the other side</b> adds the same rail on the other side of the car.</li>
</ul>
<p>Rails are part of the plate, the same thickness, and only show inside the outline. With the <b>Closed</b> layout the plate is solid already, so rails make no difference; the panel says so.</p>
<p class="help-tip"><b>Tip:</b> when Final check says the chassis is in separate pieces, a rail from the loose part to the outer rail is often the fix.</p>`,
  },
  {
    id: 'window',
    tool: 'window',
    title: 'Window',
    note: 'A rectangular opening cut through the plate, whatever the fill.',
    words: 'opening hole lighten cut out rectangle slot weight saving',
    related: ['cutout', 'fill', 'level', 'rail'],
    body: `<p>Use windows to take weight out of a closed plate, or to open a frame further in one place. Add as many as you like with <b>Add window</b>.</p>
<ul class="help-list">
<li><b>From, along</b> and <b>To, along</b> where the window starts and ends along the car.</li>
<li><b>From, side</b> and <b>To, side</b> where it starts and ends across the car, from the centre.</li>
<li><b>Corner round</b> rounds its corners.</li>
<li><b>Mirrored to the other side</b> adds the same window on the other side.</li>
</ul>
<p>A window cuts through whatever is there, rails and pads included. If it cuts the chassis apart, Final check says the chassis is in separate pieces.</p>
<p class="help-tip"><b>Tip:</b> rounded corners make the plate less likely to crack at the window. For any other shape, or to sink a shape in instead of cutting through, use <b>Cut-out</b>.</p>`,
  },
  {
    id: 'cutout',
    tool: 'cutout',
    title: 'Cut-out',
    note: 'Any closed shape you draw, cut right through the plate or sunk into it.',
    words: 'shape hole recess free shape sink engrave lighten polygon',
    related: ['window', 'level', 'fill', 'arrange'],
    body: `<p>Where a <b>Window</b> is always a rectangle, a cut-out takes any shape you give it by its points. Add as many as you like with <b>Add cut-out</b>.</p>
<ul class="help-list">
<li><b>Along, from front axle</b> and <b>Side, from centre</b> the corners of the shape. <b>Add a point at the end</b> adds another; the shape closes from the last point back to the first.</li>
<li><b>Sunk in (0 = right through)</b> 0 cuts through the plate; more sinks the shape into the top by that much.</li>
<li><b>Corner round</b> rounds the corners.</li>
<li><b>Mirrored to the other side</b> adds the same shape on the other side.</li>
</ul>
<p>A sunk cut-out always leaves 0.4 mm of plate under it. A cut-out right through can cut the chassis apart; Final check then says it is in separate pieces.</p>
<p class="help-tip"><b>Tip:</b> a shallow sunk cut-out is a light way to take weight off a closed plate while keeping its stiffness underneath.</p>`,
  },
] satisfies HelpArticle[];
