// Help: the Wings menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'wing',
    tool: 'wing',
    title: 'Start and place',
    note: 'Start from one of sixteen wings, and put it where it goes on the car.',
    words: 'rear wing spoiler place position body slope height wall start preset gt3 gt4 lmp hypercar dtm group c touring taco biplane ducktail whale tail real size kept wings spare sprint',
    related: ['wingShape', 'wingPlates', 'wingLegs', 'wingPrint', 'body'],
    body: `<p>The Wings menu has its own workspace: the wing from behind, from above, from the side and on the car, and in 3D. Drag the round handles in the drawings, or type the sizes in the panel. Hold <b>Alt</b> while you drag for finer steps.</p>
    <h4>Start from a wing</h4>
    <p>Sixteen to start from, sized for your scale: GT3 (three kinds), GT4, LMP, Hypercar, DTM, Group C (two), a high wing, a touring car, a Taco, a biplane, a classic flat wing, a ducktail and a whale tail. Picking one puts it on the car and keeps the place, the fixing and the way of printing you had. The sizes are typical for each class, not measured from one car.</p>
    <p><b>This car has a rear wing</b>: on, the wing shows on the car in 3D and <b>Final check</b> looks at it.</p>
    <h4>On the car</h4>
    <ul class="help-list">
      <li><b>Front edge behind the rear axle</b>: where the wing sits along the car. Or drag the handle on the car, at the bottom of the drawing. <b>To one side</b> moves it off the middle.</li>
      <li>With a body loaded, <b>Stand it on the body</b> takes the height, the slope and the wall from it, and shapes the feet to it.</li>
      <li>If the body file has a wing of its own, set <b>Skip the body above</b> just under that wing, so Frame looks at the body below it.</li>
      <li><b>Most past the tail</b>: a limit of your own. Final check says when the wing reaches further.</li>
      <li>Without a body, set <b>Body above the track there</b>, and the wall and the slope under <b>Legs and fixing</b>.</li>
    </ul>
    <h4>From a real wing</h4>
    <p>Type the real car's sizes in millimetres and choose <b>Use these sizes</b>: Frame brings them to your scale.</p>
    <h4>Kept wings</h4>
    <p><b>Keep a copy of this wing</b> stores it in this design: a sprint wing, a spare, one in TPU. <b>Put on the car</b> changes it for the one that is there. The library keeps wings for every design.</p>`,
  },
  {
    id: 'wingShape',
    tool: 'wingShape',
    title: 'Shape',
    note: 'The wing itself, its flaps, and how it changes from the middle to the tips.',
    words: 'span chord camber angle profile airfoil aerofoil gurney flap second third element taper sweep twist arch spoon dip stations biplane ducktail whale tail own profile svg flat side',
    related: ['wing', 'wingPlates', 'wingPrint'],
    body: `<h4>Kind</h4>
    <p><b>Wing on legs</b>, <b>Biplane</b>, <b>Ducktail</b> or <b>Whale tail</b>. The last two lie on the body, and their underside takes its shape.</p>
    <h4>The wing</h4>
    <ul class="help-list">
      <li><b>Span (between the endplates)</b>, <b>Chord (front to back)</b> and <b>Angle</b>.</li>
      <li><b>Thickness</b> and <b>Camber</b>, as a percentage of the chord. <b>Thinnest edge</b> keeps the trailing edge thick enough to print.</li>
      <li><b>Profile</b>: a race wing (a wing profile turned upside down, as on the real cars), a flat plate, or your own from an SVG. The left end of your drawing is the front of the wing.</li>
      <li><b>Flat side</b>: lets the wing print lying flat.</li>
    </ul>
    <h4>Across the car</h4>
    <ul class="help-list">
      <li><b>Chord at the tips</b>, <b>Tips further back</b>, <b>Tips lower</b>, <b>More angle at the tips</b> and <b>Rounded tips</b>.</li>
      <li><b>Deeper middle (spoon)</b>: the middle hangs lower, as on many GT3 wings. Set how wide it is and how long the change takes.</li>
      <li><b>Set it place by place</b> turns the shape into stations: at each, the chord, the extra angle, how high and how far back the wing is. Both halves are alike.</li>
    </ul>
    <h4>Flaps, Gurney flap and upper wing</h4>
    <p>Add a second and a third element, each with its chord, angle and gap; a flap can be narrower than the wing, and <b>Supports to the wing</b> hold it. A <b>Gurney flap</b> is a small lip on the trailing edge. A biplane has its upper wing's height, place and size.</p>
    <p class="help-tip"><b>Tip:</b> at this scale a wing does nothing for grip. The shape is there for the look.</p>`,
  },
  {
    id: 'wingPlates',
    tool: 'wingPlates',
    title: 'Endplates',
    note: 'The plates at the ends of the wing. Choose a shape and size it round the wing, or draw your own.',
    words: 'endplates end plates wing plates gt3 square rounded lmp tall corners none own shape svg points slots louvres cut-out lean toe foot edge',
    related: ['wing', 'wingShape', 'wingLegs', 'wingPrint'],
    body: `<h4>Shape and size</h4>
    <ul class="help-list">
      <li>Pick a shape, or <b>None</b>. <b>Set each corner</b> rounds or cuts every corner by its own size.</li>
      <li><b>Thickness</b>, and how far the plate reaches <b>above</b>, <b>below</b>, <b>ahead of</b> and <b>behind</b> the wing. Drag the handles in the side view.</li>
    </ul>
    <h4>Edges, lean, slots and foot</h4>
    <ul class="help-list">
      <li><b>Round the outer edge</b>, <b>Lean out at the top</b> and <b>Turned out at the back</b>.</li>
      <li><b>Slots</b>: how many, their size, angle and place. Several at an angle make louvres. A <b>cut-out</b> takes away the top back corner.</li>
      <li><b>Foot along the lower edge</b>: a small ledge inwards or outwards.</li>
    </ul>
    <h4>Your own shape</h4>
    <ol class="help-howto">
      <li>Choose the shape closest to what you want, then <b>Start from this shape</b>. Or bring in an outline drawn elsewhere with <b>Import SVG…</b>.</li>
      <li>Drag the points in the side view. <b>Add a point</b> and <b>Remove point</b> change how many there are.</li>
    </ol>
    <p>Your shape follows the wing: it stretches with the sizes above.</p>
    <p class="help-tip"><b>Tip:</b> endplates one or two nozzle lines thick are weak. Give them at least one and a half times the nozzle.</p>`,
  },
  {
    id: 'wingLegs',
    tool: 'wingLegs',
    title: 'Legs and fixing',
    note: 'How the wing stands on the body, and how it is fixed to it: melted pins, glue, metal pins, screws or pegs.',
    words: 'legs posts bent swan neck mounting pins melt melted soldering iron glue wire metal steel brass screw boss peg snap crash foot collar pad body wall lexan hard body slope uprights stands inner plate',
    related: ['wing', 'wingPrint', 'body'],
    body: `<h4>Legs</h4>
    <ul class="help-list">
      <li><b>Swan neck</b> (from above the wing), <b>Posts below</b>, <b>Bent posts</b>, or <b>Endplates down</b>: the endplates themselves reach the body.</li>
      <li>One to four <b>legs</b>, how far apart they stand, their height, width, depth and lean.</li>
      <li><b>Shape of the legs</b>: softer edges, feet further out, and the neck of a swan neck.</li>
      <li><b>Where they hold the wing</b>: how deep a leg goes into the wing, and a pad that spreads the load. A wing usually breaks here.</li>
    </ul>
    <h4>Fixed to the body</h4>
    <ul class="help-list">
      <li><b>Pins, melted inside</b>: push the pins through the body, then melt the ends over from inside with a soldering iron.</li>
      <li><b>Glued</b>: the foot takes the glue, with or without short pins to locate it. Thin CA glue suits a printed or hard plastic body; use a canopy glue on Lexan.</li>
      <li><b>Metal pins</b>: a hole up into each leg for steel or brass wire.</li>
      <li><b>Screw from inside</b>: a boss with a hole; the wing comes off again.</li>
      <li><b>Push-in pegs</b>: snap in from outside, and let go in a crash. Print a test piece first.</li>
      <li><b>A plate for inside the body</b>: a thin plate with the same holes, so a Lexan body does not tear.</li>
    </ul>
    <h4>Feet and the body</h4>
    <p>With a body loaded, the slope and the wall come from it and the underside of each foot is shaped to it. Without one, measure the wall (a hard plastic body is about 1 mm, Lexan much less), and set the slope and how much lower the body is at the wing's ends.</p>
    <p>A note above the panel says what is wrong or weak; most have a button that puts it right.</p>
    <p class="help-tip"><b>Tip:</b> how strong a joint is depends on your printer and material. Try one before you print them all.</p>`,
  },
  {
    id: 'wingPrint',
    tool: 'wingPrint',
    title: 'Print',
    note: 'Print the wing in one piece or in parts that fit together, try the fit first, and make a template to drill the body.',
    words: 'print wing export stl one piece kit parts apart endplate split middle supports drilling template test piece fit tpu material spare legs copies sets drill holes weight files',
    related: ['wing', 'wingLegs', 'printer'],
    body: `<ul class="help-list">
      <li><b>One piece</b>: upside down, the legs pointing up. The space under the wing needs supports. A tail lies on its underside; with printed pins it stands on them and needs supports, so use metal pins, a screw or glue.</li>
      <li><b>Legs apart</b>: the legs print lying on their side, which makes them strong, and the wing has a socket for each.</li>
      <li><b>All apart</b>: the wing, both endplates and the legs on their own. Give the wing a flat side (<b>Shape</b>) to print it lying flat.</li>
      <li><b>On an endplate</b>: standing up. Smooth faces and few supports, but it snaps more easily.</li>
      <li><b>Split in the middle</b>: two halves that lock together, for a wide wing or a small bed.</li>
    </ul>
    <p>Frame says which way suits this wing.</p>
    <h4>Material, fit and how many</h4>
    <p>The wing and its legs can each have a material of their own, TPU included, which counts for the weight shown. <b>Room in sockets and pockets</b> is on every side: more if your parts are tight. Print several sets, and spare legs with each.</p>
    <h4>Export</h4>
    <ul class="help-list">
      <li><b>Export the wing</b> writes one STL, or one for each part with <b>Each part as its own file</b>. A name with "print 2" means you need two of it.</li>
      <li><b>Test piece</b>: one leg, and the piece of the wing it goes into.</li>
      <li><b>Drilling template</b>: a thin strip with a hole for every pin and a notch on the car's centre line. Lay it on the body, notch to the front, and drill through. It can be shaped to the body.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> printed all apart with a flat top, the wing rests on its Gurney flap. Use a flat underside, or leave the flap off.</p>`,
  },
] satisfies HelpArticle[];
