// Help: the Car menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'wheels',
    tool: 'wheels',
    title: 'Wheels and axles',
    note: 'The bought parts the chassis is built around: wheelbase, ground clearance, axles, tyres, wheels and track. They show as the blue preview.',
    words: 'chassis height raise raised lift ride height rally raid bigger tyres slot depth open wheels open-wheel f1 formula indy wheels outside body wheelbase clearance ride height axle diameter tyre tire wheel rim aluminium track width centre to side rails ho drill ream car preset',
    related: ['rules', 'drivetrain', 'frontAxle', 'check'],
    body: `<h4>1 Car</h4>
    <ul class="help-list">
      <li><b>The wheels</b>: <b>Covered by the body</b>, or <b>Open wheels</b> for an F1, Indy or other open-wheel car. With open wheels, Final check does not warn that the wheels stick out of the body (it still checks that the chassis stays inside it), and the car's width over the tyres is shown as something to look at rather than a problem: open-wheel classes often measure it another way. Set <b>Car › Rules › Widest allowed</b> to your class's limit.</li>
      <li><b>Wheelbase</b> from the front axle to the rear axle. The rear of the chassis and the pod move with it.</li>
      <li><b>Ground clearance</b> how high the underside of the chassis rides above the track.</li>
      <li><b>Axle diameter</b> the rear axle, and the front axle too unless you set <b>Front axle, if thinner (0: the same)</b>.</li>
      <li><b>Axle holes printed small, to drill (0: as drawn)</b> prints the axle holes and bearing seats this much under size, to drill or ream to size afterwards, as HO builders do.</li>
    </ul>
    <h4>2 Chassis height</h4>
    <p>For a car that stands higher, such as a rally or raid car. The drawing shows it from the side, on the track.</p>
    <ul class="help-list">
      <li><b>Raise the chassis</b>: the tyres and the body stay where they are, and the chassis goes up between them. Use the slider, type the clearance, or drag the chassis in the drawing. The text says how high these tyres and this motor allow.</li>
      <li><b>Bigger tyres</b>: the front and rear tyres grow by as much, and the whole car goes up by half of that.</li>
      <li><b>Let the rest follow</b>: the motor moves up or down with its offset, so that it stays above the underside; the guide gets a spacer; the drop of a hinged arm and the height of the body mounts change along. The table shows each before and now. All of them stay yours to change.</li>
    </ul>
    <p>With the motor along the car, the pinion can be 1.5 mm above the axle at most. To go higher, turn the motor across the car. A motor above or below the axle also moves a little along the car, so that the gears stay as far apart as they should. The tool isn't there for a pod from an STL or a one-piece chassis: their axles are where they are.</p>
    <h4>3 Front wheels and 4 Rear wheels</h4>
    <ul class="help-list">
      <li><b>Tyre Ø</b> the outside of the tyre.</li>
      <li><b>Wheel Ø (aluminium)</b> the outside of the wheel under the tyre. In 3D the rubber runs from it out to the tyre Ø.</li>
      <li><b>Tyre width</b> across the tread.</li>
      <li><b>Centre to side</b> from the car's centre line to the middle of the tyre: half the track.</li>
    </ul>
    <h4>5 Track</h4>
    <ul class="help-list">
      <li><b>Rail centre, from the middle of the slot</b> and <b>Rail height above the track</b>, for pickup shoes and magnets over the rails.</li>
      <li><b>Slot depth (0: not known)</b>: with it, Final check says when the guide's blade touches the bottom of the slot.</li>
    </ul>
    <p>Below, the panel shows the front and rear axle heights above the underside and the overall width. The axle heights follow from the tyre size and the clearance. <b>Car presets in the library</b> sets the wheelbase, and the tyres and track where the maker publishes them.</p>
    <p>Final check warns when a tyre touches the chassis or the pod, when the motor hangs below the underside, when the clearance is under your rules, and, with pickup shoes, when the underside would ride on the rails. The panel warns when an insert is too big for the wheel.</p>
    <p class="help-tip"><b>Tip:</b> no HO track maker publishes its rail spacing. Measure your own track from the middle of the slot to the middle of a rail.</p>`,
  },
  {
    id: 'rules',
    tool: 'rules',
    title: 'Rules',
    note: 'The limits of your club or class, which Final check compares the design with.',
    words: 'rules limits class club regulations hopra width length height magnets guide lead clearance rule set',
    related: ['check', 'wheels', 'holder', 'library'],
    body: `<p>A new design starts with the values for its scale. Type in your own club's limits, or pick one under <b>Rule sets in the library</b>. A limit of 0 means there is none.</p>
    <ul class="help-list">
      <li><b>Widest allowed</b> the widest the car may be, over the tyres or the chassis.</li>
      <li><b>Longest allowed (0: no limit)</b> the length of the chassis.</li>
      <li><b>Highest allowed, body on (0: no limit)</b> Final check gives the height without the body and how much that leaves for the body.</li>
      <li><b>Most traction magnets (0: no limit)</b> magnet holders count; a mirrored pair counts as two.</li>
      <li><b>Longest guide lead</b> from the rear axle to the guide.</li>
      <li><b>Least clearance</b> the lowest the underside may ride, at the axles and anywhere something hangs below the plate.</li>
    </ul>
    <p>Each limit becomes a row in Final check, with the design's value and the limit. The drawing shows the guide lead as you work, and the check result in the top bar says when a limit is passed.</p>
    <p>At 1/64, Final check also holds the design to HOPRA's shortest wheelbase (31.75 mm), and notes neodymium magnets, which HOPRA allows only in its Neo-Mod and Unlimited classes.</p>
    <p class="help-tip"><b>Tip:</b> make a rule set of your own for your club in the Library (<b>New rule set</b> under Rule sets), so every new design can use it.</p>`,
  },
] satisfies HelpArticle[];
