// Help: the Outline menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'outline',
    tool: 'outline',
    title: 'Draw',
    note: 'Shape the chassis from above: you set the points of one side and the other side mirrors it.',
    words: 'outline draw shape points add point drag snap curve corner round radius width narrower wider start again wrap parts between wheels cigar tyre room pull back plate thickness bevel chamfer edge top view 3d mirror symmetric keys delete moves with wheelbase',
    related: ['trace', 'fill', 'wheels', 'units'],
    body: `<p>The outline is the chassis from above. You shape one side, and the other side mirrors it. Shape it on the drawing, in <b>Top</b> or <b>3D</b>, or type the sizes in the panel.</p>
    <h4>On the drawing</h4>
    <ul class="help-list">
      <li><b>Add a point:</b> move over the outline's edge; a point with a + shows where. Press, and the point is added right there; keep the button down to drag it straight away.</li>
      <li><b>Move a point:</b> drag it, on either side. Both sides move together.</li>
      <li><b>Snapping:</b> a dragged point snaps to the tyres' room, the width limit, the pod or motor seat, the axle uprights, the axles and the other points, and a label says to what. Hold <b>Alt</b> to drag freely.</li>
      <li>The <b>label</b> on the chosen point gives its width and how far along the car it is.</li>
      <li>The <b>tyres' room</b> is shaded red: 1 mm round each tyre. Where the outline runs into it, the outline turns red, and the panel offers <b>Pull it back</b>.</li>
      <li>The <b>amber dot</b> beside the chosen point rounds its corner: drag it out.</li>
      <li><b>Keys:</b> Delete removes the chosen point, R rounds it or makes it a corner again, and the arrows move it (along the car, or wider and narrower) by 0.1 mm, or 1 mm with Shift.</li>
    </ul>
    <h4>The chosen point</h4>
    <ul class="help-list">
      <li><b>Along, from front axle</b> and <b>Width</b>: the full width of the chassis at the point. A point with no width sits on the centre line, as a pointed nose or tail does.</li>
      <li><b>The corner:</b> <b>Corner</b>, <b>Round</b> (a circle of the radius you set, as far as its two lines allow) or <b>Curve</b> (the outline bends from the middle of one line to the middle of the next).</li>
      <li><b>When the wheelbase changes, it moves with:</b> the nearer axle (as before), the front axle, the rear axle, or both, so that it stretches with the wheelbase.</li>
      <li><b>Remove point</b>, and <b>Add one after it</b> (halfway to the next point).</li>
    </ul>
    <h4>Points along the car</h4>
    <p>Every point, named by where it is (Nose, Front axle, Between the axles, Beside the pod, Rear axle, Tail), with its place and width. Click one to choose it.</p>
    <h4>The whole outline</h4>
    <ul class="help-list">
      <li><b>Narrower / wider</b> moves every point in or out by 0.5 mm on each side.</li>
      <li><b>Curve all</b> curves every point; <b>All corners</b> makes them corners again.</li>
      <li><b>Start again…</b> replaces the outline with a shape to go on from: <b>Wrap the parts</b> (as narrow as the guide, the axle uprights and the pod or motor seat allow, with the margin you set and a pointed or flat nose), <b>Between the wheels</b> (full width where the tyres leave room) or <b>Cigar</b>. Undo brings the old outline back.</li>
    </ul>
    <h4>Plate</h4>
    <p><b>Plate thickness</b>, <b>Corner round, everywhere</b> and the <b>bevels</b> on the top and bottom edges, up to 1.5 mm.</p>
    <p>Final check warns when a tyre touches the chassis, when the car is wider or longer than your rules allow, and when the chassis falls apart into pieces. Where the pod or its motor reaches past the outline, the plate steps out round it by itself, and Final check says so.</p>
    <p class="help-tip"><b>Tip:</b> for an open-wheel car, <b>Start again… › Wrap the parts</b> gives the narrowest chassis in one go. With a body from Anvil, <b>From body</b> gives you an outline that follows it.</p>`,
  },
  {
    id: 'trace',
    tool: 'trace',
    title: 'From body',
    note: 'Traces the underside of a body from Anvil, its sides and bumpers, open at the wheel arches, as an outline you go on shaping.',
    words: 'trace body anvil stl outline fit inside under gap sills bumpers wheel arches wells automatic',
    related: ['body', 'outline', 'fill', 'kickup'],
    body: `<ol class="help-howto">
      <li>Export the body from SlotForge Anvil as an STL. Choose <b>Load a body STL</b>; it shows as a ghost over the chassis.</li>
      <li>Under <b>Body › Body and Anvil</b>, make sure it sits right: the right way up, the right way round and with the axles in its wheel arches.</li>
      <li>Under <b>The chassis goes</b>, choose <b>Inside the body</b> or <b>Under the body: the body stands on it</b>.</li>
      <li>Set the sizes, then choose <b>Trace the body</b>.</li>
      <li>Go on shaping the outline with <b>Edit the points</b>.</li>
    </ol>
    <h4>Inside the body</h4>
    <ul class="help-list">
      <li><b>Gap to the body</b> how far the outline stays from the body's walls, sills and bumpers.</li>
      <li><b>Height of body to look at</b> measured up from the body's lower edge. Keep it low to follow the sills and bumpers; raise it when the lower edge is not level.</li>
      <li><b>Keep clear above the plate</b> raise it when a kick-up or a rib runs into the body.</li>
    </ul>
    <h4>Under the body</h4>
    <ul class="help-list">
      <li><b>Reaches out from under the body</b> 0 is flush with the body's lower edge; a negative amount keeps the plate that far inside.</li>
      <li><b>Height of the lower edge to follow</b> only this much of the body counts, so a bumper or wing that juts out higher up is not followed.</li>
    </ul>
    <p>Both have <b>Room beside the tyres</b> and <b>Room ahead of and behind the tyres</b>, for the open wheel arches.</p>
    <p>Tracing replaces the outline; <b>Undo</b> brings it back. The guide holder, kick-up folds and cross rails move along when they would fall off the new shape. Under the body, the body is set down on the plate and a kick-up is switched off, since the plate must be flat.</p>
    <p class="help-tip"><b>Tip:</b> Final check then says whether the chassis and wheels stay inside the body, and whether the body runs into the chassis in 3D.</p>`,
  },
  {
    id: 'edge',
    tool: 'edge',
    title: 'Edge',
    note: 'How wide and how high the edge of the chassis is, all round or for a part of it.',
    words: 'outer rail border rim width height nose thicker stretch',
    related: ['outline', 'fill', 'wall'],
    body: `<ul class="help-list">
<li><b>All round</b> the width of the edge, and its height from the underside. At 0 it is as high as the plate.</li>
<li><b>Parts of the edge</b> click the point of the outline where a part starts, then the one where it ends. It gets a width and a height of its own; width 0 leaves the edge out there. The other side of the car follows.</li>
</ul>
<p>Beside the pod the edge stays at the plate's height, so the pod drops in, and on a kick-up it is not made higher.</p>
<p class="help-tip"><b>Tip:</b> on a closed plate the edge only shows when it is higher than the plate. For a wall that stands on the edge, use <b>Shape › Edge wall</b>.</p>`,
  },
] satisfies HelpArticle[];
