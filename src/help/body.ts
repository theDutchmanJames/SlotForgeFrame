// Help: the Body menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'body',
    tool: 'body',
    title: 'Body and Anvil',
    note: 'Send the chassis and its body-mount spots to SlotForge Anvil, and load a body from Anvil to see that the chassis fits inside it.',
    words: 'body anvil shell stl ghost fit arches wheel arches posts mounts anvilchassis export import turn orientation up share placement nose mounts from anvil round trip',
    related: ['trace', 'bodyMounts', 'inspect', 'check'],
    body: `<p>Frame and SlotForge Anvil share the body-mount spots: the chassis owns them, and Anvil builds the body's posts on them.</p>
    <h4>1 To Anvil</h4>
    <p>The panel shows how many body-mount spots there are, the wheelbase, the height above the track where the posts end, and whether a body is loaded here. <b>Export for Anvil</b>, or <b>Export › For SlotForge Anvil</b> in the top bar, writes an <b>.anvilchassis</b> file with the chassis and the pod as one model, and each spot with where its mount ends. In Anvil, open <b>Chassis › Chassis</b> and load it: the chassis lands under the body as it sits here, and Anvil offers <b>Use the chassis's spots</b> under Posts. Each post reaches down to its own mount.</p>
    <ul class="help-list">
      <li>With a body loaded here, the file also says where the body sits: how far the front axle is behind its nose, and how high its underside is (<b>Underside above the track</b>). Anvil uses that when the body it is opened on is the same length. Without one, Anvil puts the front axle at the body's front arch.</li>
      <li>A mount on a raised part, such as a kick-up, stands higher than the others, and its post is shorter to match.</li>
      <li>The file also carries this design (without the body), so when you move a post or the guide in Anvil, Anvil rebuilds the chassis with Frame's own builder: the mounts, the plate round them and the fill follow. A design with an imported chassis or pod goes as a model only, and Frame says so.</li>
      <li><b>Edit the body mounts</b> opens <b>Features › Body mounts</b>.</li>
    </ul>
    <h4>Mounts from Anvil</h4>
    <p>In Anvil, moving a post moves its mount. Use <b>Keep these spots with the chassis</b>, then <b>Share as a file</b>, and load that file here with <b>Mounts from Anvil</b>: the body mounts move onto Anvil's posts, one for each post or pair, in Anvil's order. If Anvil has more or fewer posts, the list is replaced. The mounts have one height: it is set from the lowest post, since mounts on a raised part stand higher by themselves. Frame says so when the heights differ, and when Anvil's wheelbase is not this chassis's. <b>Undo</b> puts the mounts back.</p>
    <h4>2 From Anvil</h4>
    <ul class="help-list">
      <li><b>Load a body STL</b> loads the body exported from Anvil. It shows as a ghost over the chassis; <b>Body</b> and <b>Solid</b> above the view show or hide it.</li>
      <li><b>Move along the car</b> and <b>Underside above the track</b> place it.</li>
      <li><b>Up in the file</b> which way is up in the STL. <b>Quarter turn</b> and <b>Turn it around</b> turn it until the front is at the front.</li>
      <li><b>Fit the axles to the arches</b> appears when Frame finds two wheel arches. It sets the wheelbase and moves the body so both axles sit in the middle of their arch. The rear of the chassis moves with the rear axle.</li>
      <li><b>Remove</b> takes the body away.</li>
    </ul>
    <p>With a body loaded, the panel and Final check say whether the axles sit in the wheel arches, whether the chassis and the wheels stay inside the body seen from above, and whether the body runs into the chassis or the pod, checked in 3D. It names the worst place.</p>
    <p class="help-tip"><b>Tip:</b> when no wheel arches are found, set the wheelbase under <b>Car › Wheels and axles</b> and move the body by hand. With the body in place, <b>Outline › From body</b> can trace the chassis from it.</p>`,
  },
] satisfies HelpArticle[];
