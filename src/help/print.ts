// Help: the Print menu.
import type { HelpArticle } from './start.ts';
export default [
  {
    id: 'printer',
    tool: 'printer',
    title: 'Printer',
    note: 'Tell Frame your printer and material, so it sizes holes, rails and walls to print true. It also shows the weight and the centre of gravity.',
    words: 'which holes clearance exclude leave out own fix group screw holes loose tight grub body pod printer material petg pla abs asa nylon sls mjf nozzle 0.4 0.25 hole fix undersize tolerance minimum wall weight balance centre of gravity cog grams',
    related: ['coupon', 'check', 'inspect', 'library'],
    body: `<h4>Printer and material</h4>
    <ul class="help-list">
      <li><b>Material</b>: <b>PETG</b>, <b>PLA+</b>, <b>ABS / ASA</b> or <b>SLS / MJF nylon</b>. It sets the weight, and snap-in holders are only advised for PETG or nylon.</li>
      <li><b>Nozzle</b>: many checks compare walls, spokes, pins and eyes with it.</li>
      <li><b>Fix for upright holes</b>: added to every hole that stands upright in the print, such as screws and the guide. <b>Which holes get it</b>, below, lets you leave some out.</li>
      <li><b>Fix for sideways holes</b>: added to holes that lie sideways, such as bearing seats and axle slots.</li>
      <li><b>Minimum wall</b>: the thinnest wall your printer makes well. Frame warns about walls below it.</li>
    </ul>
    <p>Small holes print undersize, so the two fixes make them come out at the size you typed. <b>Calibration coupon</b> finds both for your printer. <b>Printers in the library</b> opens the printers kept in the library.</p>
    <h4>Which holes get it</h4>
    <p>The upright holes come in groups: the <b>Body mount screws</b>, the <b>Pod screws</b>, the <b>Front axle grub screws</b> (or the screws of a loose axle bar), the <b>Guide post</b> and <b>The other upright holes</b>. Each group has three choices, and shows the size it gets:</p>
    <ul class="help-list">
      <li><b>Printer’s</b>: the fix set above. Every group starts here.</li>
      <li><b>Own</b>: type how much to add to these holes only. That way the body and pod screws can have more room while the grub screws stay tight.</li>
      <li><b>None</b>: the hole is drawn at the size you typed. It prints a little smaller than that, so a screw that has to pass freely may get stuck.</li>
    </ul>
    <p>Final check warns when the front axle's holes get wider than their screws. These choices belong to the design: they stay when you pick another printer from the library. The fit test piece uses them too.</p>
    <h4>Weight and balance</h4>
    <p>The weight of the chassis and the pod in your material, with the magnets and weights you give. Below, where the centre of gravity lies: behind the front axle (or ahead of the rear axle, with the <b>From</b> switch on Rear axle), above the track, and to the side if it is off the centre line. The bought parts are not counted: motor, wheels, axles, gears, guide and body.</p>
    <p class="help-tip"><b>Tip:</b> an HO chassis prints truer with a 0.25 mm nozzle; Final check suggests it when the nozzle is larger.</p>`,
  },
  {
    id: 'coupon',
    tool: 'coupon',
    title: 'Calibration coupon',
    note: 'A small test piece with every hole size this design uses. Print it once per printer and material, try your parts in it, and tell Frame which holes fitted.',
    words: 'calibration coupon test piece test print hole fit tolerance undersize screws guide bearing seat axle slot fix columns',
    related: ['printer', 'uprights', 'insertRing', 'check'],
    body: `<p>The coupon holds a row for each upright hole size in your design (the guide, pod mount, body mount and lug screws, the front axle's grub screw), the bearing seat in its back wall and the axle slot in its front wall. Holes of the same size share a row. Each hole is printed six times, in columns numbered 0 to 5: the number is the tenths of a millimetre added, so column 0 is the size as typed and column 3 is 0.3 mm larger. The plate is as thick as the chassis.</p>
    <ol class="help-howto">
      <li><b>Export the coupon</b> and print it with the same printer, material and settings as the chassis.</li>
      <li>Try your parts in it: the screws and the guide in the upright holes, the bearing in the back wall's seat, the axle in the front wall's slot.</li>
      <li>Under <b>What fitted</b>, click the column where the screws and the guide fit best, for <b>Upright holes</b>.</li>
      <li>Click the column that takes the bearing with a firm push, for <b>Sideways holes</b>.</li>
    </ol>
    <p>These set the <b>Fix for upright holes</b> and the <b>Fix for sideways holes</b> under <b>Printer</b>. The coupon is built again when the design's holes change.</p>
    <p class="help-tip"><b>Tip:</b> the fixes belong to this design. Save them as a printer under <b>Library › Printers</b> to use them in other designs.</p>`,
  },
  {
    id: 'fitpiece',
    tool: 'fitpiece',
    title: 'Fit test piece',
    note: 'Your motor, pod screws, hinge pin, guide and decoder on one small plate, to try them before you print a whole chassis.',
    words: 'fit test piece try parts motor seat screws hinge pin guide decoder posts carrera digital 124 unconfirmed sizes',
    related: ['coupon', 'carrera', 'motorSeat', 'lugs'],
    body: `<p>Some sizes come from photos or from sellers, not from a drawing. This small print tells you whether they are right for your parts. It has what your design uses, in this order: the motor's seat, the places of the pod's screws, three holes for the hinge pin, the guide's hole and the decoder's posts.</p>
    <ol class="help-howto">
      <li><b>Export the test piece</b> and print it with the settings you use for the chassis.</li>
      <li>Try your motor, guide and pin in it, and lay the decoder and your own motor holder on it.</li>
      <li>Change what doesn't fit where the list in the panel says, and print it again if you want to be sure.</li>
    </ol>
    <p>The <b>Calibration coupon</b> is something else: it finds how much smaller your printer makes every hole.</p>`,
  },
  {
    id: 'inspect',
    tool: 'inspect',
    title: 'Clearance inspection',
    note: 'Look inside the assembled car in 3D: cut it with a section plane, measure between two points, and find the smallest gap between the chassis, the pod and the body.',
    words: 'clearance inspection section cut plane measure distance gap overlap interference collision body chassis pod 3d',
    related: ['check', 'body', 'podOpening', 'printer'],
    body: `<p>Use it in 3D when you want to be sure two parts do not touch, or to see inside the car. Section cuts change only the view, not the design.</p>
    <h4>Section</h4>
    <ul class="help-list">
      <li><b>Section plane</b>: <b>No section</b>, <b>Across the car (X)</b>, <b>Along the car (Y)</b> or <b>Horizontal (Z)</b>.</li>
      <li><b>Section position (mm)</b>: where the plane cuts.</li>
      <li><b>Show other side</b>: shows the part on the other side of the plane.</li>
    </ul>
    <p>Cut faces are open, not capped.</p>
    <h4>Measure a distance</h4>
    <p>Tick <b>Measure between two clicked surfaces</b>, then click two surfaces you can see in 3D. The point-to-point distance shows in the panel. <b>Clear measurement</b> starts again.</p>
    <h4>Minimum gap</h4>
    <ul class="help-list">
      <li><b>Minimum gap between</b>: <b>Chassis / pod</b>, and with a body loaded, <b>Body / chassis</b> or <b>Body / pod</b>.</li>
      <li><b>Search distance (mm)</b>: how far to look. A larger gap is reported as at least this distance.</li>
      <li><b>Measure minimum gap</b>: measures on the real, uncut solids. An overlap is highlighted red.</li>
    </ul>
    <p>The gap check needs closed solids. Parts meant to touch can give a zero gap. It is a check of the shapes as they stand: it does not account for flex, movement or gear teeth.</p>`,
  },
] satisfies HelpArticle[];
