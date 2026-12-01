// Help: the Outline menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'outline',
    tool: 'outline',
    title: 'Draw',
    note: 'Shape the chassis from above: you set the points of one side and the other side mirrors it.',
    words: 'outline draw shape points curve corner plate thickness bevel round chamfer edge top view mirror symmetric',
    related: ['trace', 'fill', 'wheels', 'units'],
    body: `<p>The outline is drawn in the top view. Drag the points there, or type their places in the panel.</p>
    <h4>1 Plate</h4>
    <ul class="help-list">
      <li><b>Plate thickness</b> how thick the chassis plate is.</li>
      <li><b>Corner round</b> rounds the corners of the outline.</li>
      <li><b>Bevel, top edge</b> and <b>Bevel, bottom edge</b> take the edge off all round, up to 1.5 mm.</li>
    </ul>
    <h4>2 Points</h4>
    <ul class="help-list">
      <li>Each row is one point: <b>Along, from front axle</b> and <b>Side, from centre</b>. Click a row to choose its point.</li>
      <li>The round button curves the outline past that point: the outline bends between the middles of the two lines that meet there. Click it again for a corner.</li>
      <li>The cross removes a point. An outline keeps at least three.</li>
      <li><b>Add a point after point</b> puts a new point halfway to the next one.</li>
      <li><b>Curve all</b> curves every point; <b>All corners</b> makes them all corners again.</li>
    </ul>
    <p>Under the list, the panel shows the overall length, the plate width and the width limit from your rules.</p>
    <p>Final check warns when a tyre touches the chassis, when the car is wider or longer than your rules allow, and when the chassis falls apart into pieces. Where the pod or its motor reaches past the outline, the plate steps out round it by itself, and Final check says so.</p>
    <p class="help-tip"><b>Tip:</b> a curved outline never reaches further than its points, so keep the points where the chassis must end, such as clear of the tyres. With a body from Anvil, <b>From body</b> gives you a starting outline to go on shaping here.</p>`,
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
] satisfies HelpArticle[];
