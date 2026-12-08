// Help: the One piece menu (Peter's 1:43 Chassis).
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'op-main',
    tool: 'op-main',
    title: 'Chassis',
    note: "The sizes most one-piece chassis need, on one page. Untouched, they build Peter's 1:43 chassis exactly.",
    words: "one piece one-piece 1/43 1:43 peter peter's chassis motor built in compact scx carrera go wheelbase length width side pans link linked follows back to peter's ff-030 ff-050 sh-030 fc-130",
    related: ['op-plate', 'op-motor', 'op-rear', 'wheels'],
    body: `<p>A one-piece chassis has the motor in the chassis itself, with no separate pod. File › 1/43 one piece, in the top bar, starts from Peter's 1:43 Chassis (Home's 1/43 starts a drawn chassis instead). The <b>One piece</b> menu then takes the place of the chassis and pod menus: this page, and a page for each part.</p>
    <p>At the top a note says how many settings differ from Peter's. <b>Back to Peter's</b> puts them all back.</p>
    <ul class="help-list">
      <li><b>Motor</b>: every motor in the library. Picking one sizes the cradle to it (see Motor).</li>
      <li><b>Wheelbase</b>: moves the rear axle, the gear well's slot and the end of the plate together.</li>
      <li><b>Length</b>, <b>Centre width, front and rear</b>, and the <b>Side pans</b>' width, length and place from the front.</li>
      <li><b>Axle height, front and rear</b>, <b>Axle seats, front and rear: diameter</b> and their <b>key slots width</b> (0: none).</li>
      <li><b>Motor cradle</b>: length, width and height.</li>
      <li><b>Guide hole</b> and <b>Body mounts: holes from the middle</b>, then each <b>Body mount hole</b> along the car.</li>
    </ul>
    <h4>Linked settings</h4>
    <p>Some settings on the part pages follow one on this page, marked with a link button and greyed out: the side walls and the motor cradle start with the side pans, the rear plate, the rear axle's height and seats match the front, and the guide spine is as high as the post. Each keeps Peter's distance from the one it follows. Click the link to set it yourself; click it again to make it follow once more.</p>
    <p>The finer sizes wait on each part's page, folded under <b>More settings</b>.</p>
    <p class="help-tip"><b>Tip:</b> the tyres come from Car › Wheels and axles. With the <b>From</b> switch on Rear axle, positions along the car count from the rear axle.</p>`,
  },
  {
    id: 'op-plate',
    tool: 'op-plate',
    title: 'Plate and side pans',
    note: 'The floor of the one-piece chassis: narrow at the front and the back, the side pans full width in the middle, and the walls along the sides.',
    words: 'plate side pans floor walls side walls back wall front rear width thickness cut-out guide arc one piece 1/43',
    related: ['op-main', 'op-mounts', 'op-motor', 'op-guide'],
    body: `<p>Its first settings are the ones from the Chassis page and those that follow them:</p>
    <ul class="help-list">
      <li><b>Length</b>, <b>Side pans: width</b>, <b>Side pans: length</b> and <b>Side pans: from the front</b>.</li>
      <li><b>Front: width</b>: the centre's width.</li>
      <li><b>Rear: width</b> and <b>Rear: thickness</b>: linked to the front's.</li>
      <li><b>Side walls: from the front</b>: linked to where the side pans start.</li>
    </ul>
    <h4>More settings</h4>
    <ul class="help-list">
      <li><b>Side pans: thickness</b> and <b>Front: thickness</b>.</li>
      <li><b>Cut-out round the guide: radius</b> and <b>Cut-out: middle from the front</b>: the round notch in the nose.</li>
      <li><b>Side walls: thickness</b> and <b>Side walls: height</b>.</li>
      <li><b>Back wall: thickness</b>.</li>
    </ul>
    <p>Final check warns when the motor cradle cuts into the side walls, or through them, and when the side pans are wider than your rules allow. A wider centre makes room for the cradle.</p>`,
  },
  {
    id: 'op-guide',
    tool: 'op-guide',
    title: 'Guide post',
    note: 'A round post for the guide, joined to the motor bay by a spine with room for the front axle.',
    words: 'guide post guide hole spine blade pin one piece 1/43 notch front axle',
    related: ['op-main', 'op-front', 'guide'],
    body: `<p>The guide goes in a hole through a round post at the nose. A spine runs from the post back to the motor bay, with a notch so the front axle can pass.</p>
    <ul class="help-list">
      <li><b>Guide hole</b>: the hole for your guide's stem. It is on the Chassis page too.</li>
      <li><b>Spine: height</b>: linked to the post's height.</li>
    </ul>
    <h4>More settings</h4>
    <ul class="help-list">
      <li><b>From the front</b>: where the post stands.</li>
      <li><b>Post diameter</b> and <b>Post height</b>.</li>
      <li><b>Spine: width</b> and <b>Spine: from the bottom</b>.</li>
      <li><b>Room for the front axle</b>: the notch in the spine.</li>
    </ul>
    <p>Final check warns when the post's wall round the guide hole is thinner than two nozzle widths.</p>
    <p class="help-tip"><b>Tip:</b> measure your guide's stem and set the hole to it. Small holes print undersize, so try the guide in the printed part before you race.</p>`,
  },
  {
    id: 'op-front',
    tool: 'op-front',
    title: 'Front axle',
    note: 'Two eyes each side hold the front axle, each with a round seat and two small key slots so a bushing cannot turn.',
    words: 'front axle eyes seat bushing key slots keyed rails fillet axle height one piece 1/43',
    related: ['op-main', 'op-rear', 'op-guide'],
    body: `<p>The front axle runs through two eyes each side. Each eye has a round seat with a key slot above and below, so a bushing cannot turn. Rails join the eyes to the side walls.</p>
    <ul class="help-list">
      <li><b>Axle height</b>, <b>Seat diameter</b> and <b>Key slots: width (0: none)</b>: the same settings as on the Chassis page. The rear axle follows them.</li>
    </ul>
    <h4>More settings</h4>
    <ul class="help-list">
      <li><b>Axle from the front</b>: where the axle sits along the plate.</li>
      <li><b>Eyes: inside face from the middle</b>, <b>Eyes: thickness</b> and <b>Eyes: outside diameter</b>.</li>
      <li><b>Key slots: end to end</b>.</li>
      <li><b>Rails: inside face from the middle</b>, <b>Rails: height</b> and <b>Rails: fillet behind the eyes</b>.</li>
    </ul>
    <p>Final check warns when the eyes leave less than one nozzle width round the seat, and when the key slots break through the eye.</p>`,
  },
  {
    id: 'op-motor',
    tool: 'op-motor',
    title: 'Motor bay',
    note: 'An inline motor lying low in an oval cradle, open underneath, with a wall at each end and a slot for the shaft.',
    words: 'motor bay cradle inline ff-030 ff-050 sh-030 fc-130 fk-130 slimline can endbell shaft slot one piece 1/43',
    related: ['op-main', 'op-gear', 'op-plate', 'drivetrain'],
    body: `<p>The motor lies in an oval cradle along the car. The floor is open under it, so the motor sits low.</p>
    <p><b>Motor</b> offers every motor in the library. Peter drew the cradle for a short slimline FF-030. Picking another sets the cradle's length, width and height and the shaft slot to it, with the room Peter's cradle gives an FF-030. The back wall stays where it is, so a longer motor reaches further forward. You can still change every size by hand.</p>
    <ul class="help-list">
      <li><b>Cradle starts at</b>: linked to where the side pans start.</li>
      <li><b>Cradle length</b>, <b>Cradle width</b> and <b>Cradle height</b>.</li>
    </ul>
    <h4>More settings</h4>
    <ul class="help-list">
      <li><b>Cradle middle: height</b> and <b>Endbell pocket: length</b>.</li>
      <li><b>Front wall</b>: thickness and height. <b>Back wall: thickness</b>.</li>
      <li><b>Shaft slot</b>: width and height.</li>
      <li><b>Floor under the endbell: length</b>, and the <b>Thin floor</b>'s thickness and length.</li>
    </ul>
    <p>Final check warns when the cradle cuts into the side walls, and when it reaches the track on your tyres. A motor smaller than the cradle may still clear the track; bigger tyres or a higher cradle make sure.</p>`,
  },
  {
    id: 'op-gear',
    tool: 'op-gear',
    title: 'Gear well',
    note: 'Room for the crown gear on the rear axle, with a ramp down from the motor bay and a slot through the floor.',
    words: 'gear well crown gear slot floor ramp chamfer one piece 1/43',
    related: ['op-motor', 'op-rear', 'op-main'],
    body: `<p>Behind the motor bay the floor drops to make room for the crown gear, with a ramp down from the bay's back wall and a slot through the floor for the gear's teeth.</p>
    <p>All its settings are under <b>More settings</b>:</p>
    <ul class="help-list">
      <li><b>Floor thickness</b>: the floor of the well.</li>
      <li><b>Ramp: top</b> and <b>Ramp: length</b>.</li>
      <li><b>Floor slot: width</b>, <b>Floor slot: from the front</b>, <b>Floor slot: length</b> and <b>Floor slot: chamfer</b>.</li>
    </ul>
    <p>A new wheelbase moves the floor slot with the rear axle, so you do not need to move it by hand.</p>
    <p class="help-tip"><b>Tip:</b> if you fit a larger crown gear, widen and lengthen the floor slot, and check in 3D that the teeth stay clear of the track.</p>`,
  },
  {
    id: 'op-rear',
    tool: 'op-rear',
    title: 'Rear axle',
    note: 'Two eyes each side hold the rear axle, as at the front. The wheelbase sets where they are.',
    words: 'rear axle wheelbase eyes seat bushing key slots axle height ride height one piece 1/43',
    related: ['op-front', 'op-gear', 'op-main', 'wheels'],
    body: `<p>The rear axle runs in two eyes each side, with keyed seats as at the front.</p>
    <ul class="help-list">
      <li><b>Wheelbase</b>: sets where the eyes are. The gear well and the end of the plate move with them.</li>
      <li><b>Axle height</b>, <b>Seat diameter</b>, <b>Key slots: width (0: none)</b> and <b>Key slots: end to end</b>: linked to the front axle's. Click a link to set one apart.</li>
    </ul>
    <h4>More settings</h4>
    <ul class="help-list">
      <li><b>Eyes: inside face from the middle</b>, <b>Eyes: thickness</b> and <b>Eyes: outside diameter</b>.</li>
    </ul>
    <p>A note gives the wheelbase on the real car and how high the chassis rides. The rear axle stands at the middle of the rear tyres (Car › Wheels and axles), so the axle height and the tyres set the ride height.</p>
    <p>Final check warns when the chassis is too low, and when the eyes or key slots are too thin to print.</p>`,
  },
  {
    id: 'op-mounts',
    tool: 'op-mounts',
    title: 'Body mounts',
    note: 'Holes through the side pans for the body screws. One pair can stand on a boss.',
    words: 'body mounts holes screws boss post one piece 1/43',
    related: ['op-main', 'op-plate', 'bodyMounts'],
    body: `<p>The body is screwed on through pairs of holes in the side pans, one each side.</p>
    <ul class="help-list">
      <li><b>Holes from the middle</b>: how far out each pair sits.</li>
      <li><b>Holes, from the front</b>: one setting per pair. <b>Add a hole</b> (up to six) and <b>Remove the last</b>.</li>
      <li><b>Boss under</b>: <b>None</b>, or the pair that stands on a boss reaching out from the side wall.</li>
    </ul>
    <h4>More settings</h4>
    <ul class="help-list">
      <li><b>Hole diameter</b>.</li>
      <li><b>Boss: middle from the middle</b>, <b>Boss: diameter</b> and <b>Boss: height</b>.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> measure where your body's posts are and set the holes to match before printing.</p>`,
  },
] satisfies HelpArticle[];
