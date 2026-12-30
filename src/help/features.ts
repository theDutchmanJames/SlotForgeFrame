// Help: the Features menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'guide',
    tool: 'guide',
    title: 'Guide holder',
    note: 'Where the guide sits and turns, ahead of the front axle. Hold it in a boss, in a guide plate you can slide, on a sprung tongue that lets it rise over bumps, or on a hinged arm: solid as in Carrera’s 1:24 cars, or a V-shaped drop arm.',
    words: 'guide recess pocket underneath lower nose ground clearance braid thickness turn swing guide spacer slot depth flange post hinged arm hinge pin carrera digital 124 exclusiv 85372 swing arm rocker schwingarm leaf spring drop arm v-shaped clips hooks guide blade guide pin guide flag guide lead boss guide plate tongue sprung flex pivot nose slot braid feeder clips eyelets wires swing opening free nose',
    related: ['frontEnd', 'bodyMounts', 'rules', 'check'],
    body: `<p>The guide turns in a hole in the nose. Tick <b>Use a guide holder</b>, then pick your guide and say how it is held. The panel shows the <b>Guide lead</b> (from the guide to the rear axle) beside the <b>Limit</b> from your rules.</p>
    <h4>Guide</h4>
    <ul class="help-list">
      <li><b>Guide</b>: the guide you use, from the library. <b>Guides in the library</b> opens the list; add your own there.</li>
      <li><b>Ahead of the front axle</b> and <b>Side, from centre</b> place the holder. You can also drag its handle in the top view.</li>
      <li><b>Hole</b>: comes with the guide you pick. It is marked <b>unconfirmed</b> until someone has measured that guide.</li>
      <li><b>The guide is held in</b>: <b>A boss</b>, <b>A guide plate</b>, <b>A sprung tongue</b> or <b>A hinged arm</b>.</li>
    </ul>
    <h4>Guide spacer</h4>
    <p>On a car that stands high, the guide hangs too far above the track. A spacer is a loose printed ring between the guide and what holds it. <b>Fit it</b> makes it as high as the car needs, or says that none is needed: under about 2 mm of clearance the guide's own flange is enough. On a hinged arm it also keeps the arm level, so the guide stands upright; press <b>Lifted off</b> to see the arm drop.</p>
    <p>Frame reckons with the guide's depth, flange and post from <b>Library › Guides</b>. Most of these are unconfirmed: put in your own guide's sizes there. When the post is known, <b>Fit it</b> also lowers the boss so that the post still reaches through. <b>Export › Chassis STL</b> writes the spacer as a file of its own.</p>
    <h4>A boss</h4>
    <p>A round post on a pad. Set its <b>Boss diameter</b>, <b>Boss height</b> and <b>Pad diameter</b>. The chassis always keeps a ring round the guide's post, even where the outline is narrower: as large as the pad, but never into the braid feeder's reach.</p>
    <h4>Braid feeder</h4>
    <p>On top of the guide, just in front of its post, stands the raised feeder that holds the braid. It swings with the guide, so the plate round the post is a ring, smaller than the gap between the post and the feeder, and nothing of the plate may be where the feeder goes. With a guide in a boss, choose:</p>
    <ul class="help-list">
      <li><b>Held at the nose</b>: as on most makers' and scratch-built chassis, the chassis ends at that ring round the guide's post and nothing reaches ahead of it; the feeder and the braid swing in open air. The outline editor stops the nose at the guide holder, and an outline drawn past it is marked red: <b>Pull it back</b> brings it in.</li>
      <li><b>An opening round it</b> (the default): the plate may reach ahead of the guide, with an opening where the feeder sweeps and a rail round it.</li>
      <li><b>Not kept free</b>: the plate as drawn.</li>
    </ul>
    <p>Set the feeder to your guide: <b>Post to the feeder's face</b>, <b>Feeder depth, along the car</b>, <b>Feeder width, with the braid</b>, and <b>The guide turns, each way</b> (40° each way, 80° in all, to start). While you shape the outline, the Top view shows the room it sweeps in amber. Final check says when the room cuts the plate apart, when the feeder would hit the boss, and when a body post stands in its way.</p>
    <h4>Guide recess</h4>
    <p>The guide's flange and the braid lie under the chassis, so the nose cannot ride lower than they are thick. A recess in the underside gives them room to turn in.</p>
    <ul class="help-list">
      <li><b>Depth</b>: how deep it goes. 0 means no recess. <b>Fit it</b> works it out from the clearance, the flange of your guide (<b>Library › Guides</b>) and <b>Braid under the flange</b>.</li>
      <li><b>Length ahead of the post</b>, <b>Length behind the post</b> and <b>Width</b>: the room the guide and its braid need. Measure yours; the first values are only a start.</li>
      <li><b>The guide turns, each way</b>: the recess is as wide as the guide's swing. The Top view shows it in amber.</li>
      <li><b>Added on top</b>: plastic over the recess, so the nose stays strong. <b>Fit it</b> adds as much as the recess takes away. A hinged arm and a guide plate have no room for it: make the chassis or the arm thicker instead. With an arm, the plate round it gets the same recess.</li>
    </ul>
    <p>At least 0.4 mm always stays over the recess. A body mount above it has its screw head sunk that much deeper. Print it with support, because its roof hangs free. Final check says when the guide lifts the nose, when little plate is left, when the nose slopes too much for it, and when something still stands in the guide's way.</p>
    <h4>A guide plate</h4>
    <p>A slotted plate of its own lies on the chassis with the guide through its front end. One screw through its slot goes into a row of holes in the chassis. Loosen it and slide the guide to change the guide lead without reprinting.</p>
    <ul class="help-list">
      <li><b>The plate</b>: <b>Length</b>, <b>Width</b>, <b>Thickness</b>, <b>Slot length</b>, <b>Slot width</b> and <b>Slot ends short of the rear end</b>. <b>Short</b>, <b>Normal</b> and <b>Long</b> set the length for you.</li>
      <li><b>Screw holes in the chassis</b>: <b>Holes</b>, <b>Hole pitch</b>, <b>First hole behind the guide</b> and <b>Screw hole</b>. <b>Centre the holes under the slot</b> lines them up.</li>
    </ul>
    <p>The panel shows how far it slides back and forward, and the guide leads it can be set to. <b>Export › Chassis STL</b> writes the plate as a file of its own.</p>
    <h4>A sprung tongue</h4>
    <p>The boss sits on a strip joined to the plate behind the guide, with a gap all round. It bends, so the guide can rise over a bump without lifting the car. Set <b>Length, guide to root</b>, <b>Width</b>, <b>Thickness</b> and <b>Gap round it</b>. A tongue thinner than the plate is thinned from below and bends more easily.</p>
    <p>When you choose the tongue, or move or resize it, a body post that stands on it moves back behind its root, so the body does not move with the guide.</p>
    <h4>A hinged arm</h4>
    <p>The guide sits on an arm of its own that lies in an opening in the plate, passes under the front axle and hinges behind it, so the guide stays in the slot when the car lifts.</p>
    <ul class="help-list">
      <li><b>Shape</b>: <b>Solid</b>, as in Carrera's Digital 124 cars, or <b>V-shaped</b>: two legs with the middle left open.</li>
      <li><b>Hinge</b>: <b>A steel pin</b> through ears on the plate, or <b>Clips on</b>: hooks on the arm that snap over round bars in the chassis, without a pin. <b>Play in the hooks</b> is how much wider they are than the bar; the fit test piece has three to try. Print an arm with hooks in PETG or nylon; PLA hooks break.</li>
      <li><b>Bar over the arm, with a screw</b> (always there on a V-shaped arm): a fixed bar on the chassis over the arm. The screw goes loosely through the bar and bites in the arm, so the arm drops until the screw's head meets the bar. Turn it in for less drop, or all the way in to hold the arm up. <b>Bar and screw, behind the guide</b> sets its place. Under a front axle bar, as on the Carrera start, there is no room for a spring: let the cables press and let the guide rise 1 mm at most. Without this bar, a bar across the arm lands on the plate at the drop you typed.</li>
      <li><b>Hinge to guide</b> and <b>Gap round it</b>. In the Top view, drag the round handle to move the hinge.</li>
      <li><b>Head, round the guide</b>: <b>Angled</b>, <b>Round</b>, <b>Square</b> or <b>Drawn</b>, with its width, its length ahead of and behind the guide, and its thickness. A drawn head has points you drag in the Top view, or type; add and remove as many as you like.</li>
      <li><b>Legs</b> of a V-shaped arm: their width at the head and at the hinge, their thickness, how far apart they end, how much they bow out or in, and <b>Rounding between the legs</b>. A solid arm has a <b>Neck</b> with its width at the hinge.</li>
      <li><b>The guide drops</b> and <b>rises, at most</b>: Final check moves the arm all the way up and down and says when it touches the front axle, the decoder or the chassis.</li>
      <li><b>Pressed down by</b>: a V-shaped leaf spring under a bar over the hinge (as Carrera has it, for a solid arm on a pin), a coil spring (round the screw, if there is one), the motor's cables, or nothing.</li>
      <li><b>I have this arm</b>: the chassis is made for the arm you have, and no arm is exported: Carrera's with a steel pin, or a ready-made 64 mm V-shaped drop arm with clips. <b>Carrera's own sizes</b> puts in the sizes of arm 85372, read off photos to about 2 mm; <b>64 mm drop arm</b> those of that arm, read off a photo to a few millimetres.</li>
      <li>That 64 mm arm needs its hinge about 55 mm behind the guide. On a short 1/32 chassis the motor pod is in the way there, and Final check says so. Let Frame make a shorter V-shaped arm instead.</li>
    </ul>
    <p>Without the bar over it, the arm goes in from above, before the front axle. With that bar it goes in from below; if it clips on, put the legs up through the opening first and then swing the guide up. Push the pin through the ears or press the hooks over the bars. Body posts in the way of the arm move out to the sides when you choose it. <b>Export › Chassis STL</b> writes the arm as a file of its own.</p>
    <h4>Final check</h4>
    <ul class="help-list">
      <li>The guide lead against your rules.</li>
      <li>How deep the guide sits in the slot: a warning under 4 mm, a fault under 2. Also a spacer that lifts the nose, a guide that leans on its arm, a post that is too short, and a blade that touches the bottom of the slot.</li>
      <li>Guide plate: a slot too narrow for its screw, a slot that runs into the guide's hole, no screw hole that lines up with the slot, the plate sitting on something, or a screw hole off the chassis.</li>
      <li>Tongue: how far the guide rises under a light push (1 N, about 100 g). It warns when the tongue is <b>very thin</b> (less than two nozzle widths), narrower than its boss, or when a body post still stands on it.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> print a short, a normal and a long guide plate, and change them at the track.</p>`,
  },
  {
    id: 'shoes',
    tool: 'shoes',
    title: 'Pickup shoes',
    note: 'Two sprung copper shoes under an HO (1/64) car that ride on the rails and carry the current to the motor.',
    words: 'pickup shoe shoes ho 1/64 1:64 copper rail rails current spring hook lead wire t-jet aurora afx tomy pick-up',
    related: ['holder', 'wheels', 'wire', 'check'],
    body: `<p>HO cars take their current from the rails through two copper shoes, not from braid at the guide. A new 1/64 design starts with them. Tick <b>Use pickup shoes</b> to add them to another design.</p>
    <p>Each shoe lies in a shallow recess in the underside. Its front end hooks up through a window in the plate, and a coil spring in a pocket behind presses it down onto the rail. Where the plate is too thin for the pocket, a boss on top makes room. The lead to the motor goes up through a hole beside the spring.</p>
    <h4>The shoes</h4>
    <ul class="help-list">
      <li><b>Shoe's front, along from the front axle</b> and <b>Side, from the slot</b> place them. Both shoes are mirrored about the slot.</li>
      <li><b>Shoe length</b> and <b>Shoe width</b>.</li>
      <li><b>Sunk into the underside</b>: how deep the recess is.</li>
      <li><b>Room round the shoe</b>: play so the shoe can move.</li>
      <li><b>On the rails</b> puts them at your track's rail spacing, from <b>Car › Wheels and axles › Track</b>. A note shows when they are somewhere else.</li>
    </ul>
    <h4>Hook, spring and lead</h4>
    <ul class="help-list">
      <li><b>Hook window, at the shoe's front</b>: the slot the hook goes up through.</li>
      <li><b>Spring Ø</b>, <b>Spring pocket depth</b> and <b>Spring, from the shoe's front</b>.</li>
      <li><b>Lead hole Ø (0: none)</b>.</li>
    </ul>
    <h4>Final check</h4>
    <ul class="help-list">
      <li>How far the underside passes over the rails, which stand proud of the track.</li>
      <li>The shoes are off the rails, the spring is past the end of the shoe, or the shoes run into each other.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> no HO maker publishes shoe, spring or rail sizes. The starting sizes follow an Aurora T-Jet. Measure your own shoes, springs and track.</p>`,
  },
  {
    id: 'frontAxle',
    tool: 'frontAxle',
    title: 'Front axle',
    note: 'The two uprights that carry the front axle: a plain hole or slot, or a bearing in each, with stub axles and camber if you want them, or a loose bar over the axle. You also set the front ride height here.',
    words: 'loose bar cap saddle carrera digital 124 exclusiv spring front axle bracket uprights bearing bushing bearings stub axle camber ride height raise lower grub screw shim plafit brm spherical flange eccentric axle tube',
    related: ['uprights', 'wheels', 'frontEnd', 'check'],
    body: `<p>Under <b>The axle runs</b>, choose <b>In the uprights</b> (a hole or slot in a printed bracket) or <b>In bearings</b> (a bearing or bushing in each upright, as on metal chassis). A new 1:24 design starts in flanged 3 × 6 mm bearings.</p>
    <p>If the chassis outline is narrower than the uprights, so that one stands mostly past the plate, Frame does not leave it loose: the plate reaches out to both in a bar across the car under the front axle, and Final check says so. Draw the outline out to them to shape that part yourself.</p>
    <h4>In the uprights</h4>
    <p>Tick <b>Use front axle brackets</b>.</p>
    <ul class="help-list">
      <li><b>Uprights</b>: <b>Along, from front axle</b>, <b>Spread, centre to centre</b>, <b>Upright length</b>, <b>Upright thickness</b> and <b>Grub screw hole</b>, which runs up from below for an M2 grub screw.</li>
      <li><b>Open slot, so the axle drops in from above</b>.</li>
      <li><b>Axle travel, up and down</b>: lets the axle float in its slot.</li>
      <li><b>A second grub screw from above (closes the slot)</b>: the axle then goes in from the side.</li>
      <li><b>Each front wheel on its own stub axle</b>: the uprights become at least 5 mm thick to hold them.</li>
    </ul>
    <h4>In bearings</h4>
    <p>Tick <b>Use front axle uprights</b>. They take every seat the rear uprights do.</p>
    <ul class="help-list">
      <li><b>Place</b>: <b>Along, from front axle</b> and <b>Spread, centre to centre</b>.</li>
      <li><b>Seat</b>: <b>Straight</b> or <b>Spherical</b>. Straight takes a <b>Bearing</b> from the library, a <b>Holder</b> (<b>Closed</b>, <b>Snap-in</b> or <b>Clamp</b>), the <b>Bearing seat</b>, <b>Upright thickness</b> and <b>Wall round the bearing</b>, then a flange, an eccentric offset and a shoulder. Spherical takes the ball's sizes.</li>
      <li><b>Axle</b>: one axle, <b>One axle tube through both uprights</b>, or <b>Each front wheel on its own stub axle</b> with its <b>Stub length, from the outside of the wheel</b> and <b>Camber</b>. Negative camber leans the wheel's top in; the wheels lean in 3D too.</li>
      <li><b>Cross brace under the axle</b> and <b>Lube hole under each seat</b>.</li>
    </ul>
    <h4>Under a loose bar</h4>
    <p>As in Carrera's 1:24 cars: the bearings lie in two saddles that are open at the top, and one bar with two screws holds both down. Set the <b>Bearing</b>, where the screws go, and under <b>The axle can rise</b> how much the axle may move, with a pocket for a spring above it if you like. <b>Export › Chassis STL</b> writes the bar as a file of its own.</p>
    <h4>Ride height</h4>
    <p><b>Move the axle hole up (+) or down (−)</b>. Up lowers the front of the chassis by as much, as BRM does with shims or taller holders. In 3D the chassis stays level and the front wheels move.</p>
    <h4>Final check</h4>
    <ul class="help-list">
      <li>Ground clearance at the front axle, when the hole is moved.</li>
      <li>Brackets: the axle sits very low, or its travel reaches the plate.</li>
      <li>Bearings: a thin wall, bearings or a flange reaching below the chassis, a flange no bigger than its seat, an upright too thin for the recess, the ball or shoulder, and stub axles that stop inside the uprights or meet in the middle.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> closed holders are the strongest. Snap-in holders tend to crack in PLA; use PETG or nylon. BRM does not publish its camber; 1 to 2° is a common start.</p>`,
  },
  {
    id: 'frontEnd',
    tool: 'frontEnd',
    title: 'Sliding front end',
    note: 'The front axle and the guide on a part of their own that slides on two arms, so you can change the wheelbase by loosening two screws.',
    words: 'sliding front end adjustable wheelbase slide front part arms slots channels evo kasaboe two part split',
    related: ['frontAxle', 'guide', 'split', 'wheels'],
    body: `<p>The chassis is cut across behind the front axle. The front part carries the front axle, the guide and everything ahead of the cut. Two slotted arms reach back from it and lie in channels on the chassis, held by a screw each. Loosen the screws, slide the front, and the wheelbase changes. Tick <b>Use a sliding front end</b>.</p>
    <ul class="help-list">
      <li><b>The cut</b>: <b>Cut, from front axle</b> and <b>Room to slide back (gap at the cut)</b>. You can also drag the cut's handle in the top view.</li>
      <li><b>The arms</b>: <b>Arms, each side of centre</b>, <b>Arm length, behind the cut</b>, <b>Arm width</b>, <b>Arm thickness</b>, <b>Arm root, into the front part</b>, <b>Channel depth in the plate</b> and <b>Play round the arms</b>.</li>
      <li><b>Slots and screws</b>: <b>Slot length</b>, <b>Slot width</b>, <b>Slot ends short of the arm end</b>, <b>Screw hole in the plate</b>, <b>Holes per arm</b>, <b>Hole pitch</b> and <b>First hole behind the cut</b>. <b>Centre the holes under the slots</b> lines them up.</li>
    </ul>
    <p>The panel shows the wheelbases it can be set to, how far it slides each way, and the weight of each part. A frame or lattice gets closed plate under the channels. <b>Export › Chassis STL</b> writes the two parts.</p>
    <h4>Final check</h4>
    <ul class="help-list">
      <li>The wheelbase range, or that no screw hole lines up with the slots.</li>
      <li>The cut runs through the front axle mounts or the guide holder, or leaves one part empty.</li>
      <li>The arms run into something on the chassis or reach the pod opening.</li>
      <li>The front end or the chassis behind it falls into pieces, or little plate is left under the channels.</li>
      <li>Slots too narrow for the screws.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> M2 screws are usual: 2.2 mm slots, and 1.8 mm holes for the screw to cut its own thread. The sliding front end already makes two parts, so switch off <b>Shape › Split part</b>.</p>`,
  },
  {
    id: 'bodyMounts',
    tool: 'bodyMounts',
    title: 'Body mounts',
    note: 'The spots where the body screws on, as posts on the chassis. SlotForge Anvil builds its body posts on the same spots.',
    words: 'loose body float floating rock rocking lean play sleeve washer height heights own separate different body mount mounts post posts screw spot anvil body post m2 clip clips afx mega g ho 1/64 head recess',
    related: ['tab', 'bodyPlate', 'guide', 'body'],
    body: `<p>Each spot is a post on the chassis with a screw hole. A spot off the centre line makes a pair, one each side. Tick <b>Use body mounts</b>.</p>
    <h4>Spots</h4>
    <ul class="help-list">
      <li>The list gives each spot's place: along from the front axle, and side from the centre. Type over them or drag the handles in the top view.</li>
      <li><b>Height</b>: type one to give that spot its own height above the plate, for a body with posts of different lengths. The other spots follow <b>Post height above plate</b>. <b>All the same height</b> brings them back together.</li>
      <li><b>Add a mount</b> adds a spot. The cross removes one.</li>
      <li><b>Two on the centre line</b> puts one mount between the guide and the front axle and one behind the rear axle.</li>
    </ul>
    <h4>Loose body</h4>
    <p>Racers leave the body screws a little loose, so the body can move by itself. <b>The body floats, with its screws tight</b> does that exactly: a small printed sleeve goes through each mount, a little longer than the mount is thick, and the screw clamps it on the body's own post with a washer. Set how far <b>the body floats</b>; the panel says how far it leans and how much its edge comes down. The mounts get wider for it.</p>
    <h4>Posts</h4>
    <ul class="help-list">
      <li><b>Post diameter</b> and <b>Post height above plate</b>.</li>
      <li><b>Screw hole</b>.</li>
      <li><b>Head recess</b> and <b>Recess depth</b>: a recess for the screw head under the chassis.</li>
    </ul>
    <p>These spots go to SlotForge Anvil with <b>Export for Anvil</b> (<b>Body › Body and Anvil</b>), and Anvil builds the body's posts on them, each down to its own mount. <b>File › Changes from SlotForge Anvil</b> brings back posts you moved in Anvil.</p>
    <h4>At 1/64</h4>
    <p>HO bodies such as AFX and Mega G clip on rather than screw down. A new 1/64 design starts with its body mounts switched off, and with two <b>Body support</b> tabs each side for the body's clips. Tick <b>Use body mounts</b> if your body screws on.</p>
    <h4>Final check</h4>
    <p>With the guide on a sprung tongue, it warns when a post stands on the tongue: the body would move with the guide. Frame moves such a post back behind the tongue's root when you choose the tongue.</p>
    <p class="help-tip"><b>Tip:</b> keep the posts clear of the motor and the pod opening, and of the wheels when the body sits low.</p>`,
  },
  {
    id: 'bodyPlate',
    tool: 'bodyPlate',
    title: 'Body plate',
    note: 'A separate H-shaped plate that the body mounts on. It rests on four posts on the chassis through holes larger than the screws, so the body floats.',
    words: 'floating body plate float body float h plate evo kasaboe washers o-ring lead weight ballast pocket mould casting bracket pin',
    related: ['bodyMounts', 'holder', 'printer', 'check'],
    body: `<p>A floating body plate lets the body move a little on the chassis, which helps the car settle in corners. The plate has two side bands joined by a cross bar. It rests on four mounts on the chassis, screwed down through holes larger than the screws, under washers. The body fixes to the plate, so it rides with the plate. Tick <b>Use a floating body plate</b>.</p>
    <h4>The plate</h4>
    <ul class="help-list">
      <li><b>Middle, from front axle</b>, <b>Length</b>, <b>Width</b> and <b>Thickness</b>.</li>
      <li><b>Side bands, each</b>, <b>Cross bar width</b>, <b>Cross bar, from front axle</b> and <b>Corner round</b>.</li>
    </ul>
    <h4>Mounts on the chassis</h4>
    <ul class="help-list">
      <li><b>Mounts apart, along the car</b> and <b>Mounts apart, across</b>.</li>
      <li><b>Mount diameter</b> and <b>Mount height above the chassis</b>.</li>
      <li><b>Screw</b>, <b>Screw hole in the mounts</b> and <b>Hole in the plate (float)</b>. The float is half the difference between the plate's hole and the screw.</li>
      <li><b>Washers under the screw heads</b>, with <b>Washer outside</b>, <b>Washer hole</b> and <b>Washer thickness</b>.</li>
    </ul>
    <h4>Pockets for lead</h4>
    <ul class="help-list">
      <li><b>Pocket length</b>, <b>Pocket width</b> and <b>Pocket depth</b>, in the side bands. Length 0 means no pockets.</li>
      <li><b>Also a casting mould for the pockets' lead</b>, with <b>Mould wall</b> and <b>Casting smaller than the pocket, all round</b>.</li>
    </ul>
    <h4>Holding the body</h4>
    <ul class="help-list">
      <li><b>Add a body post</b> puts posts on the plate. Set <b>Post diameter</b>, <b>Post height above the plate</b> and <b>Screw hole</b>.</li>
      <li><b>Side brackets with pin holes for the body</b>: <b>Bracket length</b>, <b>Bracket height</b>, <b>Bracket thickness</b>, <b>Pin hole</b>, <b>Pin holes from the ends</b> and <b>Pin holes below the top</b>.</li>
    </ul>
    <p>The panel shows how far the plate floats each way and what the plate and washers weigh. <b>Export › Chassis STL</b> writes the plate and its washers as files of their own.</p>
    <h4>Final check</h4>
    <ul class="help-list">
      <li>How far the plate floats, or that its holes are too small for the screws.</li>
      <li>The plate sits on something, reaches a tyre, or runs into the pod or the motor mount. A mount is off the chassis.</li>
      <li>Washers that would pull through the plate, or whose hole is too small. Screws that do not bite in their posts.</li>
      <li>Pockets wider than the side bands, or as deep as the plate allows. With a mould, what the casting weighs in lead.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> tighten the screws only so far that the plate still moves. Rubber O-rings can take the place of the washers. A printed mould melts long before lead does: use it with a low-melting alloy, for lead shot in epoxy, or as a pattern.</p>`,
  },
  {
    id: 'tab',
    tool: 'tab',
    title: 'Body support',
    note: 'A tab that reaches out from the edge of the plate for the body to rest on. At 1/64 the same tabs take the clips of AFX and Mega G bodies.',
    words: 'body support tab tabs ledge rest clip clips afx mega g ho 1/64 side tab body clip',
    related: ['bodyMounts', 'outline', 'arrange', 'check'],
    body: `<p>Body supports give the body's sides something to sit on, or at 1/64 something for its clips to catch. You can have as many as you like. <b>Add body support</b> adds one; pick one in the list to set it, switch it off with the eye, or delete it with the bin.</p>
    <ul class="help-list">
      <li><b>Along, from front axle</b>: where the tab sits. It follows the edge of the plate there.</li>
      <li><b>Length</b>: how long it is along the car.</li>
      <li><b>Reaches past the edge by</b>: how far it sticks out of the outline.</li>
      <li><b>Block on it, high</b>: a block standing on the tab, to lift the body. 0 leaves a flat tab.</li>
      <li><b>Mirrored to the other side</b>: a matching tab on the other side.</li>
    </ul>
    <p>A new 1/64 design starts with two tabs each side, 4 mm long and reaching 1 mm out, for the body's clips. Move and size them to your body.</p>
    <h4>Final check</h4>
    <p>The tyre check covers the tabs: <b>A tyre touches the chassis</b> means a tab reaches a wheel. Keep them clear of the tyres.</p>
    <p class="help-tip"><b>Tip:</b> to space several tabs evenly or copy them along the car, use <b>Features › Arrange features</b>.</p>`,
  },
  {
    id: 'podMounts',
    tool: 'podMounts',
    title: 'Pod mounts',
    note: 'The four screw points the motor pod sits on. Their places come from the pod.',
    words: 'height thicker raise raised rail rails between recess screw head countersink pod hangs low gap pod mounts pod screws screw points four screw pattern mounting holes self-tapping 2.2 lugs',
    related: ['podOpening', 'lugs', 'base', 'check'],
    body: `<p>The pod is screwed to the chassis at four points. Each is a pad on the chassis with a pilot hole for a 2.2 mm self-tapping screw. Tick <b>Use pod mounts</b>.</p>
    <h4>Mounts</h4>
    <ul class="help-list">
      <li><b>Screw hole</b>: the pilot hole. An imported pod brings its own size.</li>
      <li><b>Pad diameter</b>: the solid pad round it, kept in a frame or lattice.</li>
      <li><b>Height above the plate</b>: makes the mounts thicker than the plate. The lugs of a pod made in Frame move up with them. For an imported pod whose lugs lie higher than the plate, <b>Match the pod's lugs</b> sets the height for you, so the pod does not hang below the chassis.</li>
      <li><b>Raised round the pads</b>: raises the plate round each mount too, this far.</li>
    </ul>
    <h4>Rails between the mounts</h4>
    <p><b>Along</b> joins the mounts on each side, <b>Across</b> joins left and right at the front and the back. The rails have their own width and height, and stop where the pod goes. With a pod as wide as its mounts, the way along is taken by the pod: use <b>Across</b>.</p>
    <h4>Screw heads</h4>
    <p><b>Head recess</b> and <b>Recess depth</b> sink the head of a screw put in from under the chassis. A depth of 0 leaves the underside flat.</p>
    <p>The panel shows the <b>Pattern</b> and the number of <b>Screws</b>. The default pattern is 63.2 × 20 mm. Change it under <b>Pod › Mount lugs</b>. With an imported pod, the mounts follow the screw holes Frame found in it.</p>
    <p>When the motor mount is built into the chassis (<b>Pod › Base plate</b>), the pod mounts are not used and the panel says so.</p>
    <h4>Final check</h4>
    <p>With an imported pod it measures how high the lugs lie, and says when they do not rest on the mounts. It also says when the gear is drawn on the side where the pod is closed. Both have a button that puts it right.</p>
    <p>A recess that leaves too little for the screw to hold is a problem too, and so is a mount that is not joined to the rest: <b>The chassis is in separate pieces</b>.</p>
    <p class="help-tip"><b>Tip:</b> print the calibration coupon to see how your printer makes the screw holes, and adjust the hole if a screw is too tight or too loose.</p>`,
  },
  {
    id: 'podOpening',
    tool: 'podOpening',
    title: 'Pod opening',
    note: 'The cut-out in the chassis that the motor pod drops into. It follows the pod, with a gap round it.',
    words: 'pod opening cut-out cutout hole gap float pod float clearance motor pod',
    related: ['podMounts', 'base', 'lugs', 'check'],
    body: `<p>The opening is cut to the pod's shape, so it changes when you change the pod. Tick <b>Cut the pod opening</b>.</p>
    <ul class="help-list">
      <li><b>Gap around the pod</b>: room between the pod and the chassis. The gap lets the pod float on its screws; more gap gives more movement.</li>
    </ul>
    <p>The panel shows the size of the <b>Opening</b>. The chassis always runs all the way round the pod, even where the pod reaches past the outline.</p>
    <p>When the motor mount is built into the chassis (<b>Pod › Base plate</b>), there is no opening and the panel says so.</p>
    <h4>Final check</h4>
    <ul class="help-list">
      <li><b>Pod fits its opening</b>, or <b>Pod and chassis overlap</b>: widen the opening or its gap.</li>
      <li><b>The pod cannot float in its opening</b>: the gap is less than half the float set under <b>Pod › Mount lugs</b>.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> 0.5 mm is a usual gap. Too much gap leaves less plate round the pod.</p>`,
  },
  {
    id: 'holder',
    tool: 'holder',
    title: 'Magnet / ballast',
    note: 'A walled pocket on the plate for a traction magnet or a weight. Give its weight and it counts in the centre of gravity.',
    words: 'magnet traction magnet ballast weight lead lead weight tungsten pocket holder ceramic polymer neodymium neo downforce mould casting centre of gravity balance hopra',
    related: ['bodyPlate', 'shoes', 'rules', 'check'],
    body: `<p>You can have as many holders as you like. <b>Add magnet / ballast holder</b> adds one; pick one in the list to set it, switch it off with the eye, or delete it with the bin.</p>
    <ul class="help-list">
      <li><b>It holds</b>: <b>A weight</b>, <b>Ceramic magnet</b>, <b>Polymer magnet</b> or <b>Neodymium</b>. Magnets count towards your rules.</li>
      <li><b>Round</b> or <b>Bar</b>: a <b>Diameter</b>, or a <b>Length</b> and <b>Width</b>.</li>
      <li><b>Along, from front axle</b> and <b>Side, from centre</b>.</li>
      <li><b>Height of the magnet or weight</b> and <b>Wall</b>.</li>
      <li><b>Plate left under it (0 = open)</b>: open underneath, a magnet sits closest to the rails.</li>
      <li><b>What goes in it weighs</b>: in grams, for the weight and balance.</li>
      <li><b>Mirrored to the other side</b>: a second holder on the other side.</li>
      <li><b>Over the rails</b> puts it at your track's rail spacing.</li>
      <li><b>Also a casting mould for the weight</b>, with <b>Mould wall</b> and <b>Casting smaller than the pocket, all round</b>.</li>
    </ul>
    <p>Below the settings the panel shows the weight of the printed parts, the magnets and weights, and where the centre of gravity lies.</p>
    <h4>Final check</h4>
    <ul class="help-list">
      <li>The number of traction magnets against your rule set. A mirrored holder counts as two.</li>
      <li>At 1/64, <b>Neodymium magnets</b>: HOPRA allows them only in its Neo-Mod and Unlimited classes; the others take ceramic or polymer ones.</li>
      <li>With a mould, what the casting weighs in lead.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> a printed mould melts long before lead does. Use it with a low-melting alloy, for lead shot set in epoxy, or as a pattern for a plaster or silicone mould. <b>Export › Chassis STL</b> writes it as a file of its own.</p>`,
  },
  {
    id: 'wire',
    tool: 'wire',
    title: 'Wire guide',
    note: 'Two small posts on the plate that hold a lead wire between them, so it stays clear of the gears and the track.',
    words: 'wire guide lead wire leads cable clip wire post motor wires braid wires routing',
    related: ['chip', 'shoes', 'arrange'],
    body: `<p>Lead wires run from the guide, or the pickup shoes, to the motor. Wire guides keep them in place. You can have as many as you like. <b>Add wire guide</b> adds one; pick one in the list to set it, switch it off with the eye, or delete it with the bin.</p>
    <ul class="help-list">
      <li><b>Along, from front axle</b> and <b>Side, from centre</b>: where it sits.</li>
      <li><b>Gap for the wire</b>: the room between the two posts. Make it a little less than the wire for a firm hold.</li>
      <li><b>Height</b> and <b>Length</b> of the posts.</li>
      <li><b>Post thickness</b>.</li>
      <li><b>Mirrored to the other side</b>: a matching pair on the other side.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> thin posts may break when you push the wire in. Keep the <b>Post thickness</b> at least your printer's least wall, and two nozzle widths or more.</p>`,
  },
  {
    id: 'chip',
    tool: 'chip',
    title: 'Chip mount',
    note: 'Holds a digital chip: in a low tray on the plate, or on two screw posts above it, with windows for its light and switch.',
    words: '20763 20762 posts board infrared led light window switch chip mount digital chip decoder carrera digital scalextric digital ssd tray holder',
    related: ['wire', 'arrange', 'check'],
    body: `<p>For digital racing the car carries a chip. The chip mount is a tray with low walls that holds it in place. You can have as many as you like. <b>Add chip mount</b> adds one; pick one in the list to set it, switch it off with the eye, or delete it with the bin.</p>
    <ul class="help-list">
      <li><b>Along, from front axle</b> and <b>Side, from centre</b>: where it sits.</li>
      <li><b>Chip length</b> and <b>Chip width</b>: the size of your chip.</li>
      <li><b>Wall height</b> and <b>Wall thickness</b>.</li>
      <li><b>Play round the chip</b>: room so it drops in.</li>
    </ul>
    <h4>On two screw posts</h4>
    <p>Tick <b>On two screw posts, above the plate</b> for a larger board, such as Carrera's. Set the <b>Post height</b>, how far <b>apart</b> the posts are, and how far <b>behind the front edge</b> of the board. The board then lies free above the plate, and above the hinged guide arm if you have one.</p>
    <p><b>Window for the light underneath</b> and <b>Window for the switch</b> cut holes in the plate. The track reads a digital car through that light, so its window has to stay open.</p>
    <p><b>Carrera 20763</b> fills in Carrera's Digital 124 decoder: a board of 42 × 38 mm with its posts and windows. The windows are read off a photo, to about a millimetre. For another chip, measure yours and type it in.</p>
    <p class="help-tip"><b>Tip:</b> check the chip clears the body and the motor. With a body loaded, <b>Print › Clearance inspection</b> can measure the gap between the body and the chassis.</p>`,
  },
  {
    id: 'arrange',
    tool: 'arrange',
    title: 'Arrange features',
    note: 'Move, copy, mirror, line up and group repeatable features such as ribs, rails, pockets and holders, and keep features in place from an axle when the wheelbase changes.',
    words: 'arrange select selection group groups duplicate copy mirror align distribute space evenly move reference anchor position reference shift click 3d drag handles',
    related: ['rib', 'holder', 'tab', 'inspect'],
    body: `<p>Arrange works on the repeatable features: ribs, edge walls, tunnels, upright panels, levels, windows, rails, magnet and ballast holders, wire guides, chip mounts, body supports and cut-outs. It needs an editable drawn chassis. All distances here are in millimetres.</p>
    <h4>Select</h4>
    <p>Tick features in the list, or Shift-click them in 3D. A button for each group selects all its members.</p>
    <h4>Move, copy and line up</h4>
    <ul class="help-list">
      <li><b>Along Δ</b> and <b>Side Δ</b>: how far to move or copy.</li>
      <li><b>Move selected</b> moves them. <b>Duplicate</b> makes copies that far away.</li>
      <li><b>Mirror copy</b> copies them to the other side. It needs the feature's own <b>Mirror</b> switched off.</li>
      <li><b>Align along centres</b> lines them up with the first one.</li>
      <li><b>Space along evenly</b> spaces three or more between the first and the last.</li>
    </ul>
    <p>Body supports and upright panels move only along the car. A design can hold at most 80 repeatable features.</p>
    <h4>Groups</h4>
    <p>Type a <b>Group name</b> and choose <b>Group selected</b>. <b>Ungroup selected</b> takes them out again. Groups are kept when you save or copy.</p>
    <h4>Position reference</h4>
    <p>Many feature panels have a <b>Position reference</b> section at the end. There you can name the feature and choose <b>Position along the car</b>: <b>Front axle</b>, <b>Rear axle</b> or <b>Wheelbase centre</b>, with an offset. The feature then keeps its size and that offset when the wheelbase changes. <b>Existing resize behaviour</b> lets it stretch with the wheelbase as before.</p>
    <h4>In 3D</h4>
    <p>Click a part in 3D to open its settings. Orange handles move it along or across the car, as one undo step.</p>
    <p class="help-tip"><b>Tip:</b> older versions of Frame open projects with groups and references, but leave them out when they save.</p>`,
  },
] satisfies HelpArticle[];
