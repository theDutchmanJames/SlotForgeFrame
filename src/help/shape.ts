// Help: the Shape menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'kickup',
    tool: 'kickup',
    title: 'Kick-up',
    note: 'Tilts the plate behind a fold line upward, for a raised rear or a diffuser with strakes underneath.',
    words: 'raised rear diffuser fold tilt angle tail lift strakes upsweep ramp',
    related: ['kickfront', 'profile', 'fill', 'split'],
    body: `<p>Use it to lift the tail clear of the track, or to make a diffuser. Everything behind the fold line turns upward about that line. Tick <b>Use a kick-up</b> to switch it on.</p>
<h4>Fold</h4>
<ul class="help-list">
<li><b>Fold line, from front axle</b> where the plate bends. You can also drag its handle in the top view.</li>
<li><b>Angle</b> how steeply the plate rises, from 0° to 80°.</li>
<li><b>What rises</b> <b>Full width</b>, <b>Centre only</b> or <b>Sides only</b>. With centre or sides, <b>Centre zone, each side of centre</b> sets how wide the centre part is.</li>
<li><b>Rise at the tail</b> shows how high the end of the plate comes.</li>
</ul>
<h4>Strakes</h4>
<ul class="help-list">
<li><b>Strakes underneath, filled to floor level</b> adds fins under the raised plate that reach down to the bed. Without it there are no strakes.</li>
<li><b>Strakes</b> how many, spread evenly over the part that rises.</li>
<li><b>Strake thickness</b> how thick each fin is.</li>
</ul>
<p>In a frame or lattice the raised part is always closed plate. Body mounts on it stay upright and end at the same height as the others; other holes there turn with the plate.</p>
<p>Final check says <b>Kick-up needs support</b> unless strakes filled to floor level carry it, and <b>Kick-up fold is off the chassis</b> when the fold line misses the plate.</p>
<p class="help-tip"><b>Tip:</b> strakes filled to floor level let the raised rear print without supports, and they work as a diffuser on the car.</p>`,
  },
  {
    id: 'kickfront',
    tool: 'kickfront',
    title: 'Front kick-up',
    note: 'Tilts the plate ahead of a fold line upward, for a raised nose or a splitter.',
    words: 'raised nose splitter front fold tilt angle lift strakes ramp',
    related: ['kickup', 'profile', 'guide', 'frontAxle'],
    body: `<p>The same as the rear <b>Kick-up</b>, at the other end: everything ahead of the fold line turns upward about it. Tick <b>Use a front kick-up</b> to switch it on. You can use both on one chassis.</p>
<h4>Fold</h4>
<ul class="help-list">
<li><b>Fold line, from front axle</b> where the plate bends. Drag its handle in the top view to move it.</li>
<li><b>Angle</b> how steeply the nose rises, from 0° to 80°.</li>
<li><b>What rises</b> <b>Full width</b>, <b>Centre only</b> or <b>Sides only</b>, with <b>Centre zone, each side of centre</b> for the width of the centre part.</li>
<li><b>Rise at the nose</b> shows how high the front edge comes.</li>
</ul>
<h4>Strakes</h4>
<ul class="help-list">
<li><b>Strakes underneath, filled to floor level</b> adds fins under the raised nose down to the bed.</li>
<li><b>Strakes</b> and <b>Strake thickness</b> how many fins, and how thick.</li>
</ul>
<p>Final check gives <b>Front kick-up needs support</b> unless strakes carry it, and <b>Front kick-up fold is off the chassis</b> when the line misses the plate.</p>
<p class="help-tip"><b>Tip:</b> the guide holder usually sits in the nose. Keep the fold ahead of it, or choose <b>Sides only</b> so the centre with the guide stays flat.</p>`,
  },
  {
    id: 'profile',
    tool: 'profile',
    title: 'Side profile',
    note: 'Lets the plate follow a height line along the car, for a stepped or rising floor.',
    words: 'height line stepped floor rising floor lift ramp raise plate side view',
    related: ['kickup', 'kickfront', 'split', 'level'],
    body: `<p>Where a kick-up bends the plate at one line, a side profile lifts it by a set amount at points along the car, with straight slopes between them. What stands on the plate stays upright. Tick <b>Use a side profile</b> to switch it on.</p>
<p>The small side view at the top of the panel shows the height line, stretched upward so that a few millimetres show.</p>
<h4>Height line</h4>
<ul class="help-list">
<li><b>Along, from front axle</b> where each point sits along the car.</li>
<li><b>Lift above the flat plate</b> how far the plate is raised at that point.</li>
<li><b>Add a point at the end</b> adds another point; the cross removes one.</li>
</ul>
<p>Give at least two points, with a lift on one of them. Ahead of the first point and behind the last, the plate keeps the lift it has there.</p>
<p>The pod stays where it is. Raise the plate only ahead of or behind the pod, unless the pod should sit proud of it.</p>
<p>Final check always says <b>Side profile needs support</b>: a plate that rises leaves the print bed.</p>
<p class="help-tip"><b>Tip:</b> to print without supports, put a <b>Split part</b> cut at a step, so each part can lie flat on the bed.</p>`,
  },
  {
    id: 'rib',
    tool: 'rib',
    title: 'Rib / strake',
    note: 'A fin along a line you set, with its own height at each end. On top it stiffens the plate; underneath it is a strake.',
    words: 'fin stiffener strake brace ridge web gusset stiffen',
    related: ['wall', 'kickup', 'arrange', 'check'],
    body: `<p>Use ribs to stiffen a thin plate or a long nose, or as strakes under the floor. A design can have as many as you like. The list at the top shows each one; the eye switches it off, the bin deletes it, and <b>Add rib / strake</b> makes a new one.</p>
<ul class="help-list">
<li><b>Along, from front axle</b> and <b>Side, from centre</b> the points of the line the rib follows. <b>Add a point at the end</b> makes it longer or bends it.</li>
<li><b>On top</b> or <b>Underneath</b> which side of the plate it stands on.</li>
<li><b>Height at the start</b> and <b>Height at the end</b> the height at the first and last point; it changes evenly between them.</li>
<li><b>Thickness</b> how thick the fin is. It is never thinner than your printer's minimum wall.</li>
<li><b>Rounded root</b> a fillet on both faces where the rib meets the plate, which makes it stronger.</li>
<li><b>Mirrored to the other side</b> adds the same rib on the other side of the car.</li>
</ul>
<p>A rib underneath hangs below the plate and takes away ground clearance. Final check shows the lowest point of the chassis above the track against your rules. Behind a kick-up fold an underneath rib turns upward with the plate.</p>
<p class="help-tip"><b>Tip:</b> to repeat a rib in a row, or copy it to another place, use <b>Features › Arrange features</b>.</p>`,
  },
  {
    id: 'wall',
    tool: 'wall',
    title: 'Edge wall',
    note: 'A wall standing on part of the outline: a flared side, a lip or an end plate.',
    words: 'side wall lip flare end plate edge skirt rim fence',
    related: ['outline', 'rib', 'panel', 'printer'],
    body: `<p>An edge wall follows the outline between two of its points. Use it for a stiff side, a lip at the tail or an end plate. Add as many as you like with <b>Add edge wall</b>; the list switches each one off or deletes it.</p>
<ul class="help-list">
<li><b>From outline point</b> and <b>To outline point</b> where the wall starts and ends. The points are numbered under <b>Outline › Draw</b>.</li>
<li><b>Height</b> how tall the wall stands above the plate.</li>
<li><b>Thickness</b> how thick it is, never less than your printer's minimum wall.</li>
<li><b>Lean outward</b> tilts the wall out (plus) or in (minus), from −45° to 60°.</li>
<li><b>Rounded root</b> a fillet on the inner face where the wall meets the plate.</li>
<li><b>Mirrored to the other side</b> adds the same wall on the other side.</li>
</ul>
<p>When you add or remove outline points, the wall stays on the same points.</p>
<p class="help-tip"><b>Tip:</b> a wall that leans outward further than your printer's steepest overhang (set under <b>Print › Printer</b>) needs support when printed. The panel says what that angle is.</p>`,
  },
  {
    id: 'tunnel',
    tool: 'tunnel',
    title: 'Tunnel',
    note: 'A hollow box duct along the car, open at both ends.',
    words: 'duct box channel venturi air tunnel hollow',
    related: ['rib', 'level', 'printer', 'kickup'],
    body: `<p>A tunnel stands on the plate as a box with walls and a roof, open at the front and back. Add as many as you like with <b>Add tunnel</b>.</p>
<ul class="help-list">
<li><b>Starts, from front axle</b> and <b>Ends, from front axle</b> where the tunnel begins and stops along the car.</li>
<li><b>Side, from centre</b> where its middle sits across the car.</li>
<li><b>Width</b> and <b>Height</b> its outside size.</li>
<li><b>Wall</b> how thick its sides and roof are, never less than your printer's minimum wall.</li>
<li><b>Open floor (cut the plate away inside)</b> removes the plate under the tunnel, so it is open underneath too.</li>
<li><b>Mirrored to the other side</b> adds the same tunnel on the other side.</li>
</ul>
<p>The roof has nothing under it while it prints: it is a bridge as wide as the inside of the tunnel. The panel compares that with your printer's <b>Longest bridge</b> (<b>Print › Printer</b>).</p>
<p class="help-tip"><b>Tip:</b> keep the inside narrower than your longest bridge, or the roof will sag. A narrow tunnel with a thicker wall prints cleaner than a wide one.</p>`,
  },
  {
    id: 'panel',
    tool: 'panel',
    title: 'Upright panel',
    note: 'A wall across the car with windows in it: a rear frame or a fence.',
    words: 'bulkhead cross wall fence rear frame windows bars upright',
    related: ['wall', 'rib', 'bodyMounts', 'printer'],
    body: `<p>An upright panel stands across the car, centred on it, with a row of windows cut in it. Use it as a rear frame, a fence, or to stiffen the plate across. Add as many as you like with <b>Add upright panel</b>.</p>
<ul class="help-list">
<li><b>Along, from front axle</b> where it stands along the car.</li>
<li><b>Width across the car</b>, <b>Height</b> and <b>Thickness</b> its size.</li>
<li><b>Windows</b> how many openings, side by side. 0 gives a solid panel.</li>
<li><b>Bar width</b> the bars round and between the windows.</li>
<li><b>Lean back</b> tilts the panel, from −45° to 60°.</li>
</ul>
<p>The thickness and bars are never thinner than your printer's minimum wall.</p>
<p class="help-tip"><b>Tip:</b> print a chassis with a tall panel with supports, or lean the panel to ease the overhang. Keep it clear of the body: check it with the body loaded under <b>Body › Body and Anvil</b>.</p>`,
  },
  {
    id: 'level',
    tool: 'level',
    title: 'Level / pocket',
    note: 'An area raised above the plate, or sunk into it for a magnet or ballast.',
    words: 'pocket recess raised area step pad ballast lead magnet sink lower',
    related: ['holder', 'cutout', 'window', 'profile'],
    body: `<p>A level is a box-shaped area of the plate made thicker or thinner. Raise it for a stiff pad or a seat for something; sink it for a magnet, lead or a lighter plate. Add as many as you like with <b>Add level / pocket</b>.</p>
<ul class="help-list">
<li><b>From, along</b> and <b>To, along</b> where the area starts and ends along the car.</li>
<li><b>From, side</b> and <b>To, side</b> where it starts and ends across the car, from the centre.</li>
<li><b>Raise (+) or sink (−)</b> how far the area stands up, or how deep it is sunk from the top.</li>
<li><b>Mirrored to the other side</b> adds the same area on the other side.</li>
</ul>
<p>Only the part that lies on the plate is used. A pocket always leaves 0.4 mm of floor, however deep you ask for. A raised area stops at the pod opening.</p>
<p class="help-tip"><b>Tip:</b> for a magnet or weight with a wall round it and its weight counted in the balance, use <b>Features › Magnet / ballast</b> instead.</p>`,
  },
  {
    id: 'split',
    tool: 'split',
    title: 'Split part',
    note: 'Cuts the chassis across into two parts that key together with dovetails, so each can print in its best position.',
    words: 'two parts dovetail join cut in half long chassis printer bed too small key socket glue',
    related: ['profile', 'kickup', 'frontEnd', 'files'],
    body: `<p>Use it when the chassis is too long for your printer's bed, or when a kick-up or side profile would print better as two flat parts. Tick <b>Split the chassis for printing</b> to switch it on.</p>
<h4>The cut</h4>
<ul class="help-list">
<li><b>Cut, from front axle</b> where the chassis is cut across. You can also drag its handle in the top view.</li>
</ul>
<h4>Keys</h4>
<ul class="help-list">
<li><b>Keys</b> how many dovetails, from 1 to 8.</li>
<li><b>Keys spread, each side of centre</b> how far the outer keys sit from the centre.</li>
<li><b>Key depth</b> how far each key reaches into the front part.</li>
<li><b>Key width at the cut</b> and <b>Key width at its head</b> a head wider than the neck is what stops the joint pulling apart.</li>
<li><b>Play in the joint</b> how much larger the sockets are than the keys.</li>
</ul>
<p>The panel shows what the front and rear parts weigh. The rear part carries the keys; the front part has the sockets. A frame or lattice gets a closed band at the cut to hold them.</p>
<ol class="help-howto">
<li>Put the cut where the plate is solid, away from the guide holder and the pod opening.</li>
<li>Look at Final check: it says <b>The chassis prints in two parts</b> when the split works.</li>
<li>Use <b>Export › Chassis STL</b>. It writes the two parts as two files.</li>
<li>Print both, then slide the keys into the sockets from above.</li>
<li>Glue the joint.</li>
</ol>
<p>Final check warns <b>The split leaves one part empty</b> when the cut misses the chassis, and <b>A split part falls into pieces</b> when the cut or the keys land on open rails. With a <b>Sliding front end</b> on, the chassis is already in two parts and it says <b>Not split</b>.</p>
<p class="help-tip"><b>Tip:</b> the play starts at 0.15 mm. If the joint is too tight or too loose on your printer, change it a little and print the two parts again.</p>`,
  },
] satisfies HelpArticle[];
