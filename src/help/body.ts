// Help: the Body menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'body',
    tool: 'body',
    title: 'Body and Anvil',
    note: 'Send the chassis and its body-mount spots to SlotForge Anvil, and load a body from Anvil to see that the chassis fits inside it.',
    words: 'body anvil shell stl ghost fit arches wheel arches posts mounts anvilchassis export import turn orientation up',
    related: ['trace', 'bodyMounts', 'inspect', 'check'],
    body: `<p>Frame and SlotForge Anvil share the body-mount spots: the chassis owns them, and Anvil builds the body's posts on them.</p>
    <h4>1 To Anvil</h4>
    <p>The panel shows how many body-mount spots there are, the wheelbase, and the height above the track where the posts end. <b>Export for Anvil</b> writes an <b>.anvilchassis</b> file with the chassis, the pod and the spots. In Anvil, open <b>Chassis › Chassis</b> and load it: Anvil shows the chassis inside the body and offers <b>Use the chassis's spots</b> under Posts. <b>Edit the body mounts</b> opens <b>Features › Body mounts</b>.</p>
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
