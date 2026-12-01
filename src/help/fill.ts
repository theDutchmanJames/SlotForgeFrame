// Help: the Fill menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'fill',
    tool: 'fill',
    title: 'Fill style',
    note: 'Chooses how the plate is filled between its outline and its features: a closed plate, a rail frame or a lattice.',
    words: 'closed plate rail frame lattice mesh lighten weight open frame spine cross rails pads bulge outer rail',
    related: ['rail', 'window', 'cutout', 'podOpening'],
    body: `<p>Pick one of the three tiles at the top. The panel shows the chassis weight in your printer's material, so you can see what each choice saves.</p>
<ul class="help-list">
<li><b>Closed</b> a completely filled plate: the stiffest and the simplest to print.</li>
<li><b>Frame</b> an outer rail with cross rails and length rails, like the makers' rail-frame chassis.</li>
<li><b>Lattice</b> an outer rail with an open diagonal mesh inside.</li>
</ul>
<h4>Rails (frame and lattice)</h4>
<ul class="help-list">
<li><b>Rail width</b> the width of the rails inside.</li>
<li><b>Outer rail</b> the width of the band round the edge.</li>
<li><b>Outer rail height (0: the plate’s)</b> lets the edge stand taller than the plate, stiff for its weight. Beside the pod it stays at the plate's height so the pod drops in, and on a kick-up it is left off.</li>
<li><b>Pad around features</b> the solid plate kept round every mount, joined to the rails.</li>
<li><b>Cell size</b> with Lattice, how large the openings in the mesh are.</li>
</ul>
<h4>Rails to add (frame)</h4>
<ul class="help-list">
<li><b>Centre rail</b>, <b>Rail under the front axle, between the brackets</b> and <b>Rail across the nose, from the guide holder to both sides</b> extra rails in those places.</li>
<li><b>Closed plate behind the rear wheels</b> a solid tail, as the makers' chassis have.</li>
<li><b>Nose struts, from the guide</b> <b>None</b>, <b>To the front axle brackets</b>, or <b>To the brackets and the pod opening</b>.</li>
</ul>
<h4>Cross and length rails (frame)</h4>
<ul class="help-list">
<li><b>Cross rails</b> each one's place along the car. <b>Cross rail</b> adds one; <b>Propose again</b> spreads them out afresh. Drag a cross rail's handle in the top view to slide it.</li>
<li><b>Length rails</b> each one's distance from the centre, on both sides. <b>Length rail</b> adds one.</li>
</ul>
<h4>Round the pod</h4>
<ul class="help-list">
<li><b>Bulge sides, angle to the edge (0: hug the pod)</b> where the pod or its motor reaches past the outline, the plate steps out in a flat-topped bulge whose sides fall back to the outline at this angle, clear of the tyres. At 0 it only follows the pod's corners.</li>
</ul>
<p>The chassis always runs all the way round the pod. A kicked-up area, a split cut and the area behind the rear wheels stay closed plate. Strips too thin to print are left out. Final check warns <b>The chassis is in … separate pieces</b> when the rails do not join up; add a rail or widen the outline.</p>
<p class="help-tip"><b>Tip:</b> a frame with a taller outer rail is light and still stiff. Keep the rails at least two nozzle widths wide so they print as solid lines.</p>`,
  },
  {
    id: 'rail',
    tool: 'rail',
    title: 'Rail',
    note: 'A rail of your own along a line you set, added to a frame or lattice.',
    words: 'extra rail brace strut frame member line spar',
    related: ['fill', 'window', 'cutout', 'arrange'],
    body: `<p>Use it where the frame needs a rail the <b>Fill style</b> does not give: a diagonal brace, a rail out to a body mount, or one that ties a loose part in. Add as many as you like with <b>Add rail</b>. The list switches each one off with the eye, or deletes it.</p>
<ul class="help-list">
<li><b>Along, from front axle</b> and <b>Side, from centre</b> the points the rail runs through. <b>Add a point at the end</b> makes it longer or bends it.</li>
<li><b>Width</b> how wide the rail is, never less than your printer's minimum wall.</li>
<li><b>Mirrored to the other side</b> adds the same rail on the other side of the car.</li>
</ul>
<p>Rails are part of the plate, the same thickness, and only show inside the outline. With a <b>Closed</b> fill the plate is solid already, so rails make no difference; the panel says so.</p>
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
