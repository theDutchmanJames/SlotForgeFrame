// Help: the Wings menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'wing',
    tool: 'wing',
    title: 'Wing',
    note: 'A rear wing for the body, printed apart and fixed to it with pins through the body. Start from a wing, then make it yours.',
    words: 'rear wing spoiler aerofoil airfoil profile span chord camber angle gurney flap second element gt3 lmp dtm group c swan neck flat side',
    related: ['wingPlates', 'wingLegs', 'wingPrint', 'body'],
    body: `<p>The Wings menu has its own workspace: the wing from the side and from behind, and in 3D. The steps on the right go wing, endplates, legs, print.</p>
    <h4>Start from a wing</h4>
    <p>Six to start from, sized for your scale: <b>GT3 swan neck</b>, <b>GT3 on posts</b>, <b>LMP</b>, <b>DTM two element</b>, <b>Group C</b> and <b>Classic flat</b>. Picking one sets every size; change any of them after.</p>
    <h4>The wing</h4>
    <ul class="help-list">
      <li><b>Span (between the endplates)</b> and <b>Chord (front to back)</b>.</li>
      <li><b>Thickness</b> and <b>Camber</b>, as a percentage of the chord. The section is a wing profile turned upside down, as on the real cars.</li>
      <li><b>Angle</b>, in degrees.</li>
      <li><b>Gurney flap</b>: a small lip on the trailing edge (0: none).</li>
      <li><b>Thinnest edge</b>: keeps the trailing edge thick enough to print.</li>
      <li><b>Flat side</b>: <b>Curved all round</b>, <b>Flat underside</b> or <b>Flat top</b>. A flat side lets the wing print lying flat.</li>
    </ul>
    <h4>Flap</h4>
    <p>Tick <b>A second element behind it (a flap)</b> and set its <b>Flap chord</b>, <b>Flap angle</b> and <b>Gap to the wing</b>.</p>
    <p>Warnings say when the wing is thinner than two nozzle lines, when the trailing edge is thinner than the nozzle, and when the flap's gap is so small it prints closed.</p>
    <p class="help-tip"><b>Tip:</b> at this scale a wing does nothing for grip. The angle and the flaps are there for the look.</p>`,
  },
  {
    id: 'wingPlates',
    tool: 'wingPlates',
    title: 'Endplates',
    note: 'The plates at the ends of the wing. Choose a shape and size it round the wing, or draw your own.',
    words: 'endplates end plates wing plates gt3 square rounded lmp tall own shape svg points',
    related: ['wing', 'wingLegs', 'wingPrint'],
    body: `<h4>Shape and size</h4>
    <ul class="help-list">
      <li>Pick a shape: <b>GT3</b>, <b>Square</b>, <b>Rounded</b> or <b>LMP, tall</b>. <b>Your own</b> shows once you have made one.</li>
      <li><b>Thickness</b> of each plate.</li>
      <li><b>Above the wing</b>, <b>Below the wing</b>, <b>Ahead of the wing</b> and <b>Behind the wing</b>: how far the plate reaches past the wing each way.</li>
    </ul>
    <h4>Your own shape</h4>
    <ol class="help-howto">
      <li>Choose the shape closest to what you want, then <b>Start from this shape</b>. Or bring in an outline drawn elsewhere with <b>Import SVG…</b>.</li>
      <li>Drag the points in the side view. <b>Add a point</b> and <b>Remove point</b> change how many there are.</li>
    </ol>
    <p>Your shape follows the wing: it stretches with the sizes above.</p>
    <p>Warnings say when the endplates are very thin for your nozzle, and when they reach into the body.</p>
    <p class="help-tip"><b>Tip:</b> endplates one or two nozzle lines thick are weak. Give them at least one and a half times the nozzle.</p>`,
  },
  {
    id: 'wingLegs',
    tool: 'wingLegs',
    title: 'Legs and mounting',
    note: 'How the wing stands on the body, and how it is fixed to it: pins melted over from inside, or glued.',
    words: 'legs posts swan neck mounting pins melt melted soldering iron glue foot collar body wall lexan hard body slope uprights stands',
    related: ['wing', 'wingPrint', 'body'],
    body: `<h4>Legs</h4>
    <ul class="help-list">
      <li><b>Swan neck</b> (from above the wing) or <b>Posts below</b>.</li>
      <li><b>Legs</b>: one or two. With two, <b>Apart, centre to centre</b>.</li>
      <li><b>Height above the body</b>, <b>Leg width (from behind)</b> and <b>Leg depth (from the side)</b>.</li>
      <li><b>Lean</b> (posts only), and <b>Holds the wing at</b>, as a percentage of the chord.</li>
    </ul>
    <h4>Fixed to the body</h4>
    <ul class="help-list">
      <li><b>Pins, melted inside</b>: push the pins through the body, then melt the ends over from inside with a soldering iron, so each becomes a small head. Tick <b>A collar on the body</b> so the wing always stands at the same height.</li>
      <li><b>Glued</b>: a flat foot under each leg takes the glue, with or without short pins to locate it.</li>
      <li><b>Pin diameter</b> and <b>Pins per leg</b> (0: none).</li>
      <li><b>Body wall</b> and <b>Body slope</b>: the wall's thickness and how steeply the body falls away towards the tail where the wing goes.</li>
    </ul>
    <p>The body wall is unconfirmed: measure it. A hard plastic body is about 1 mm, Lexan much less.</p>
    <p>Warnings say when the legs are too thin or slender, stand outside the wing or too close together, when the pins are wider than the legs or too thin to melt over, and when melted fixing has no pins.</p>
    <p class="help-tip"><b>Tip:</b> thin CA glue suits a printed or hard plastic body; use a canopy glue on Lexan.</p>`,
  },
  {
    id: 'wingPrint',
    tool: 'wingPrint',
    title: 'Print',
    note: 'Print the wing in one piece, as a kit with the legs apart, or all apart, and make a template to drill the body.',
    words: 'print wing export stl one piece kit parts apart supports drilling template drill holes weight',
    related: ['wing', 'wingLegs', 'printer'],
    body: `<ul class="help-list">
      <li><b>One piece</b>: prints upside down, the top of the wing towards the bed and the legs pointing up. The strongest; the space under the wing needs supports.</li>
      <li><b>Kit: legs apart</b>: the legs print lying on their side, which makes them strong, and the wing has a socket for each. Glue them in.</li>
      <li><b>All apart</b>: the wing, both endplates and the legs print on their own. The endplates lie flat with a pocket the wing's end fits into, so their faces come out clean. Give the wing a flat side (under <b>Wing</b>) to print it lying flat. You can paint the parts before you glue them.</li>
    </ul>
    <p>Frame shows the weight in your material and the width over the endplates. A warning says when the wing is wider than your rules allow.</p>
    <ul class="help-list">
      <li><b>Export the wing</b> writes the STL.</li>
      <li><b>Drilling template</b>: a thin strip with a hole for every pin and a notch on the car's centre line. Lay it on the body, notch to the front, and drill through.</li>
      <li><b>Library</b> keeps the wing to use again.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> printed all apart with a flat top, the wing rests on its Gurney flap. Use a flat underside, or leave the flap off.</p>`,
  },
] satisfies HelpArticle[];
