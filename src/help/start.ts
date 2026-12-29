// Help: getting started, and what is the same everywhere in Frame.
// One help article: what the Help window lists, searches and shows.
export interface HelpArticle {
  id: string;
  title: string;
  note: string; // one line in plain words
  words: string; // extra search words
  related?: string[]; // ids of the articles it leads to
  tool?: string; // the menu tool this article explains
  body: string; // HTML
}
export default [
  {
    id: 'first-chassis',
    title: 'Your first chassis',
    note: 'Start a design, enter your wheels, draw the outline, set up the motor and gears, check it and export it to print.',
    words: 'start begin tutorial guide quick steps how new first beginner',
    related: ['guided', 'homepage', 'wheels', 'outline', 'drivetrain'],
    body: `<ol class="help-howto">
      <li>On <b>Home</b>, under <b>Start a new chassis</b>, pick the scale: <b>1/32</b>, <b>1/24</b>, <b>1/43</b> or <b>1/64 HO</b>, or <b>Carrera 124</b> for Carrera's 1:24 cars, or <b>Rally</b> for rally and raid cars. Each starts with matching values for that scale. Then choose <b>Free</b>, or <b>Guided setup</b> to be taken through the steps below one at a time (see <b>The guided setup</b>).</li>
      <li>Under <b>Car › Wheels and axles</b>, type the wheelbase, the tyre and wheel sizes front and rear, and how far each wheel sits from the centre line. These are the bought parts the chassis is built around; they show as the blue preview.</li>
      <li>Under <b>Outline › Draw</b>, drag the points in the top view to shape one side. The other side mirrors it. With a body from Anvil, use <b>Outline › From body</b> to trace it instead.</li>
      <li>Under <b>Pod › Drivetrain</b>, choose the <b>Layout</b> (inline, sidewinder or anglewinder), the <b>Motor</b> and the <b>Gear set</b>. The pod is built round them.</li>
      <li>Under <b>Inside</b>, choose a layout: closed, a frame, fully open, or closed plate and lattice together. Then divide it or draw on it. Under <b>Features</b>, place the guide holder, the front axle, the body mounts and whatever else the car needs.</li>
      <li>Under <b>Print › Printer</b>, choose your material and nozzle. Print the <b>Calibration coupon</b> once and set the hole fixes.</li>
      <li>Click the check result in the top bar (<b>Ready to print</b>, or how many problems there are) to open <b>Final check</b>, and look at what it lists first.</li>
      <li>Choose <b>Export</b> and pick <b>Chassis STL</b>, <b>Pod STL</b> or <b>Both, as two files</b>.</li>
    </ol>
    <p>Shape, the other features, inserts and wings can wait until you need them. Every step can be changed later: the parts are built again each time.</p>
    <p class="help-tip"><b>Tip:</b> Frame keeps your design as you work, so it is there on Home next time. Choose <b>Save</b> as well, to have a <b>.frame</b> file you can back up or move to another computer.</p>`,
  },
  {
    id: 'carrera',
    title: 'Carrera 1:24 cars',
    note: 'A chassis for Carrera Digital 124 cars, with their motor, gears, decoder and hinged guide arm.',
    words: 'carrera digital 124 d124 exclusiv 1:24 1/24 85426 85494 85372 20763 fc-280 18d motor holder swing arm decoder replacement chassis',
    related: ['guide', 'chip', 'uprights', 'frontAxle', 'base', 'fitpiece'],
    body: `<p>On <b>Home</b>, pick <b>Carrera 124</b> and start. You get a chassis with Carrera's motor lying across the car, 10 / 50 gears, 3 mm axles in 3 × 6 mm bearings, the decoder behind the front axle and the guide on a hinged arm.</p>
    <ol class="help-howto">
      <li>Under <b>Library › Car presets</b>, use your car for its wheelbase, or type it in <b>Car › Wheels and axles</b>.</li>
      <li>For the BMW M1, pick the 46 / 14 gears in <b>Pod › Drivetrain</b>. Every pair adds up to 60 teeth, so the rest stays as it is.</li>
      <li>Shape the outline, and place the body mounts for your body.</li>
      <li>Print the <b>Fit test piece</b> (menu <b>Print</b>) and try your parts in it.</li>
    </ol>
    <h4>What you print and what you add</h4>
    <p><b>Export</b> writes the chassis, the motor holder, the axle bar, the motor strap, the guide arm and the front axle bar. You add the motor, the gears, both axles, four 3 × 6 mm bearings, a 1.5 mm steel pin, a leaf spring, the guide, the decoder and the screws.</p>
    <h4>With Carrera's own parts</h4>
    <p>To use Carrera's own motor holder, tick <b>I have this holder</b> in <b>Pod › Base plate</b>. For Carrera's own guide arm, tick <b>I have this arm</b> in <b>Features › Guide holder</b>. They are then left out of the export.</p>
    <h4>How sure the sizes are</h4>
    <p>The gears, the bearings and the motor's type (a Mabuchi FC-280) come from datasheets and shops. The screw places of the holder, the guide arm and the decoder's windows were worked out from photos, and can be 1 to 2 mm off. All of them can be changed.</p>
    <p class="help-tip"><b>Tip:</b> the motor gets warm in its holder. Print the holder in PETG or ASA rather than PLA.</p>`,
  },
  {
    id: 'rally',
    title: 'Rally and raid cars',
    note: 'A chassis with four-wheel drive, a sprung front axle, a drop arm and a stiff spine: low for tarmac, high for rough tracks.',
    words: 'rally raid dakar wrc 4wd 4x4 four wheel drive belt tarmac snow off-road raised high ride height clearance suspension spine scaleauto montecarlo',
    related: ['wheels', 'guide', 'fill', 'frontAxle', 'drivetrain'],
    body: `<p>On <b>Home</b>, pick <b>Rally</b>, then one of four: <b>tarmac</b> or <b>raid</b>, in 1/32 or 1/24. Tarmac cars run low, on plastic or wooden tracks. Raid cars stand high, for rough tracks.</p>
    <ol class="help-howto">
      <li>Set the wheelbase for your body in <b>Car › Wheels and axles</b>, and shape the outline.</li>
      <li>Set the height in <b>Chassis height</b> on the same page. The motor, the guide and the body mounts follow.</li>
      <li>For rear-wheel drive, choose <b>Rear</b> in <b>Pod › Drivetrain</b>.</li>
      <li>Look at <b>Features › Guide holder › Guide spacer</b>: how deep your guide sits in the slot.</li>
    </ol>
    <h4>What you print and what you add</h4>
    <p><b>Export</b> writes the chassis, the pod, the front axle bar, the guide arm and, when the car needs one, the guide spacer. You add the motor, the gears, the axles and bearings, two pulleys and a belt, a steel pin for the arm, up to two small springs over the front axle, the guide and the screws.</p>
    <h4>How sure the sizes are</h4>
    <p>Rally rules in Spain and Portugal ask for about 1 mm of clearance, and tarmac tyres are common sizes. No maker says how high its raid cars stand or how large their tyres are, so those starts are a first guess: measure your own wheels and body.</p>`,
  },
  {
    id: 'guided',
    title: 'The guided setup',
    note: 'A new chassis one step at a time: wheels, guide, the plate’s size, arches, shape, pod, body mounts, extras, and the check. Jump to any step whenever you like.',
    words: 'guided setup steps wizard step by step next back return skip free beginner order width length rectangle arches wheel arch',
    related: ['first-chassis', 'wheels', 'outline', 'check'],
    body: `<p>On Home, pick the scale under <b>Start a new chassis</b>, then choose <b>Guided setup</b>: it starts a new chassis in the guide. The steps come in the order the parts depend on each other, and each one shows <b>What to do</b> above its settings: the same settings as in the menus, so anything you set stays yours to change later.</p>
    <ol class="help-howto">
      <li><b>Scale</b>: picked on Home. A new scale starts the design again.</li>
      <li><b>Wheels and axles</b>: wheelbase, tyres, wheels, axles and ground clearance. Measure your own.</li>
      <li><b>Guide</b>: the guide, and how far ahead of the front axle it sits.</li>
      <li><b>Width and length</b>: how far the plate reaches past each axle, and its width. It starts as a plain rectangle; <b>Frame’s usual outline</b> brings back the shape a free design starts with.</li>
      <li><b>Wheel arches</b>: cut where the tyres meet the plate, fitted with 1 mm round them. Set each arch’s length and inner edge, and see the room beside each tyre.</li>
      <li><b>Shape</b>: drag, add and take away points, or trace your body with <b>From body</b>.</li>
      <li><b>Pod and motor</b>: layout, motor and gears, and the rest of the pod.</li>
      <li><b>Body mounts</b>: a mount under each of the body’s posts.</li>
      <li><b>Extras</b> (optional): fill, kick-ups, ribs, walls, weights, windows and the rest. <b>Skip</b> if you need none.</li>
      <li><b>Check and export</b>: what Final check found, each with <b>Go to step</b>, and <b>Export</b>.</li>
    </ol>
    <h4>Moving around</h4>
    <ul class="help-list">
      <li><b>Next</b> and <b>Back</b>, under the settings, go one step. Next never stops you: a step with something to fix gets a mark, and you can fix it later.</li>
      <li>Click a step in the list at the left to go straight to it. A step with more than one tool lists them under it. Click a part in the drawing (a tyre, the guide, the pod, a body mount, the plate) to go to its step.</li>
      <li>After you jump back, <b>Return to …</b> takes you to where you were in one click. Jumping back keeps everything you set in the later steps; a change that affects one of them marks it.</li>
      <li>In the list, a tick is a step you have been through with nothing left in it; a <b>!</b> is a step with something to fix or look at (a red dot to fix, an orange one to look at). Above the list, the bar has a segment per step in the same colours, and says how many are done, to look at and to go.</li>
    </ul>
    <p><b>Free</b>, at the top of the left column, closes the guide and gives you every menu and tool. <b>Guided</b> opens it again where you were; on a design you started freely, it opens at Wheels and axles with every step open to you. Where you are in the guide is kept with the design. A tool that has no step (inserts, wings, print) switches to Free.</p>
    <p class="help-tip"><b>Tip:</b> Peter’s 1:43 one piece (<b>File › 1/43 one piece</b>) has pages of its own, in its One piece menu.</p>`,
  },
  {
    id: 'homepage',
    title: 'Home and Your designs',
    note: 'Where Frame opens: carry on with the design you had open, start a new one, or pick one of yours.',
    words: 'home start page recent designs list open duplicate rename remove search filter sort carry on new',
    related: ['first-chassis', 'files', 'library', 'settings'],
    body: `<p>A line at the top says what is new in this version; <b>✕</b> puts it away until the next one.</p>
    <h4>Continue</h4>
    <p>The large card shows the design you had open, with its picture, scale and motor, its wheelbase, width, clearance and guide lead, where Final check stands, and (in the line above the name) whether it has changes not saved to a file. <b>Open in the editor</b> goes back to it. <b>Save to a file…</b> and <b>Export STL</b> are there too.</p>
    <h4>Start a new chassis</h4>
    <p>First pick the scale. <b>1/32</b> and <b>1/24</b> start a chassis and pod. <b>1/43</b> starts a one-part chassis with the motor mount built in, for an FF-030 slimline. <b>1/64 HO</b> starts a one-part HO chassis round an N20 can. Then choose how to start:</p>
    <p><b>From scratch</b>, with no body needed:</p>
    <ul class="help-list">
      <li><b>Guided setup</b>: one step at a time from a plain plate, from the wheels to the export. The one to choose for a first chassis: it is marked while you have no other designs.</li>
      <li><b>Free</b>: a ready-made chassis for the scale, already shaped and filled, with every menu and tool open.</li>
      <li><b>Blank</b>: a plain rectangular plate that fits between the tyres, solid, with only the axles, the guide holder and the pod (or the built-in motor mount). Body mounts, the kick-up and every shaping feature are off, ready to add from the menus. For a universal or test chassis. It opens in Free with the <b>Outline</b> tool.</li>
    </ul>
    <p><b>From what you have</b>:</p>
    <ul class="help-list">
      <li><b>From a body</b> asks for a body's STL, starts a design with the body on it and opens <b>Outline › From body</b>.</li>
      <li><b>From the library</b> starts a design and opens the Library at its chassis, to choose one.</li>
    </ul>
    <p>Peter's 1:43 one-piece chassis is under <b>File › 1/43 one piece</b> in the editor's top bar, and in the Library. The design you had open stays in Your designs.</p>
    <h4>Your designs</h4>
    <ul class="help-list">
      <li><b>All</b>, <b>1/24</b>, <b>1/32</b>, <b>1/43</b>, <b>1/64</b> show one scale only.</li>
      <li><b>Find a design</b> searches the names. The list next to it sorts by <b>Latest first</b>, <b>By name</b> or <b>By scale</b>.</li>
      <li><b>Open</b> opens a design. Each card says whether it is only kept here, changed since saved, or saved to a file.</li>
      <li><b>⋯</b> offers <b>Save to a file…</b>, <b>Duplicate</b>, <b>Rename</b> and <b>Remove from the list</b>. Removing cannot be undone, but files you saved stay where they are.</li>
      <li>The list shows your other designs: the one you have open is <b>Continue</b>, above.</li>
      <li>A design you have not named is called after what it is, such as <i>1/32 Inline · Short can</i>, in italics. Type a name in the editor's top bar, or use <b>Rename</b>.</li>
    </ul>
    <p>At the foot of Home: the printer the design is set up for, with <b>Change</b>, and what your library holds, with <b>Open the Library</b>.</p>
    <p>Frame keeps every design you work on, with a picture of its outline, in the same file on this computer as the library. A design can be reopened even if you never saved it to a file.</p>
    <p class="help-tip"><b>Tip:</b> the <b>Home</b> button in the top bar brings you back here at any time. To open straight on your last design, choose <b>Settings › Start on › The last design</b>.</p>`,
  },
  {
    id: 'workspace',
    title: 'The workspace and its views',
    note: 'The menus and tools down the left, the view of the car in the middle, the settings on the right, and the status bar at the bottom.',
    words: 'window layout menu toolbar view top 3d panel sections how it works parts list steps status bar mouse orbit rotate pan zoom camera chassis pod both measure track body solid inserts',
    related: ['first-chassis', 'units', 'check', 'arrange'],
    body: `<h4>Along the top</h4>
    <p>The top bar holds the <b>Home</b> button, the design's name (click to change it) with one line on what it is, <b>File</b>, <b>Save</b>, <b>Undo</b>, <b>Redo</b>, the check result, <b>Export</b>, Light and Dark, <b>Help</b> and <b>Settings</b>. <b>File</b> holds a new chassis at each scale, <b>Open…</b> (Ctrl+O), the imports (changes from SlotForge Anvil, an STL as a chassis or pod, a body STL) and the <b>Library</b>. The check result says <b>Ready to print</b> (with how many values are still to test-fit) or how many problems there are; click it to open <b>Final check</b>. An orange dot on <b>Save</b> means changes not saved to a file. <b>? Help F1</b> on a panel's title, or the F1 key, opens the article for that tool beside the design.</p>
    <h4>Down the left</h4>
    <p><b>Guided</b> and <b>Free</b> at the top switch between the guided setup and free editing. In Free, the menus follow, in groups and roughly in the order you build a car: <b>Car</b>; <b>Outline</b>, <b>Shape</b>, <b>Inside</b> and <b>Features</b>; <b>Pod</b>; <b>Body</b>, <b>Inserts</b> and <b>Wings</b>; and <b>Print</b>. A one-piece design has a <b>One piece</b> menu in place of the chassis and pod menus. Click a menu to open its tools under it; each tool shows what it is set to. In the guided setup, the steps take the menus' place.</p>
    <p>Two tabs under Guided and Free: <b>Tools</b> (the menus) and <b>Parts</b>, which lists every feature of the chassis or the pod (<b>Chassis</b> and <b>Pod</b> above the list): click one to open it, or use the eye to switch it off. The tab shows how many each has. For an insert, the second tab holds its layers.</p>
    <h4>The view</h4>
    <ul class="help-list">
      <li><b>Top</b> shows the car from above: drag the points and handles, or click a part to open its settings. <b>3D</b> shows the built parts.</li>
      <li><b>Chassis</b>, <b>Pod</b> and <b>Both</b> choose which part you see.</li>
      <li><b>Show</b> chooses what is drawn besides the chassis and pod: <b>Parts</b> (the wheels, axles, motor and gears), the <b>Body</b> and, in 3D, a <b>Solid body</b>, the <b>Wheel inserts</b> and the <b>Track</b>. The number beside Show is how many are on.</li>
      <li><b>Fit</b> and <b>Measure</b> are always at the right; they work in the top view. Measure: click two places to read the distance, along and across.</li>
      <li>In 3D, drag with the left mouse button to turn the view; press the mouse wheel and drag (or drag with the right button, or Shift and the left) to move it; turn the wheel to zoom. The top view works the same way: the wheel zooms in where the pointer is, dragging with the wheel pressed (or the right button) moves it, and <b>Fit</b> shows the whole drawing again. Click a part to open its settings; orange handles move it. Shift-click adds a feature to Arrange.</li>
    </ul>
    <h4>On the right</h4>
    <p>The panel holds the tool's settings in sections that fold. A folded section shows its values under its name. The longer explanations wait in <b>How it works</b> at the end.</p>
    <h4>At the bottom</h4>
    <p>The status bar shows the scale and what it builds (chassis and pod, or one part), the printer with its material and nozzle, <b>Measure from</b> (front or rear axle) and <b>Units</b> (mm or in). The car's sizes are in the drawing and the panels.</p>`,
  },
  {
    id: 'check',
    tool: 'check',
    title: 'Final check',
    note: 'One list of what matters before you print: clearances, fit, gear mesh, parts that would not print, and your rules.',
    words: 'final check verify ready print warnings notes problems errors validate rules unconfirmed test fit clearance mesh',
    related: ['rules', 'printer', 'coupon', 'inspect'],
    body: `<p>Open it with the check result in the top bar. At the top, the verdict: <b>Ready to print</b>, how many problems there are to fix, or <b>Cannot be built</b> with the reason, with how many checks pass, how many values are to test-fit and how many problems there are.</p>
    <ul class="help-list">
      <li><b>Look at first</b> lists the problems, then what is to test-fit, each with what to do and a button to where it is set.</li>
      <li><b>Passes</b> lists every check that passes, one line each, with its figure or limit.</li>
      <li>At the end: the weight of the chassis and the pod in your material, and <b>Export</b>.</li>
    </ul>
    <h4>What it looks at</h4>
    <ul class="help-list">
      <li><b>Rules</b> the width, length, height with the body on, guide lead, ground clearance and number of traction magnets, against <b>Car › Rules</b>.</li>
      <li><b>The motor and gears</b> the gear ratio, whether the motor hangs below the underside, whether the pinion meets the gear, and an anglewinder angle that differs from the gears.</li>
      <li><b>Fit</b> tyres that touch the chassis or the pod, the pod in its opening, parts that run into each other, and a body that the chassis runs into.</li>
      <li><b>Printing</b> a chassis that falls apart into pieces, walls and holders too thin to print, and a kick-up or side profile that needs supports.</li>
      <li><b>Values to test-fit</b> sizes nobody publishes or has measured, such as the motor-to-axle distance. Measure them, or test-fit before racing.</li>
    </ul>
    <p>Each tool can add its own rows. The tools' own Help articles say which.</p>
    <p>Some rows are reminders rather than faults: values to test-fit, axle holes printed small to drill, a finer nozzle for 1/64, and neodymium magnets at 1/64. They never stop a design being ready to print.</p>
    <p class="help-tip"><b>Tip:</b> the check result in the top bar says the same as the verdict while you work, so you do not have to open Final check to see that something changed.</p>`,
  },
  {
    id: 'files',
    title: 'Save, open and export',
    note: 'Save the design as a .frame file, open one again, and export the parts as STL files to print.',
    words: 'save open load file project frame export stl print download backup ctrl s chassis pod both wheel inserts rear wing anvil',
    related: ['homepage', 'library', 'body', 'check'],
    body: `<h4>Save and open</h4>
    <ul class="help-list">
      <li><b>Save</b> (Ctrl+S) writes a <b>.frame</b> file with the whole design, imported parts included. Once you change something, an orange dot on <b>Save</b> says the design is not saved to a file.</li>
      <li><b>File › Open…</b> (Ctrl+O) opens a .frame file. The design you had open stays in Your designs on Home. Dropping a .frame file on the window does the same.</li>
      <li>Under <b>File</b>, the imports: <b>Changes from SlotForge Anvil</b> (what you moved in Anvil: see <b>Body and Anvil</b>), <b>STL as a chassis or pod</b> and <b>Body STL</b>. Opening or dropping an .anvilchassis file does the same as Changes from SlotForge Anvil.</li>
    </ul>
    <p>Frame also keeps every design you work on by itself. The .frame file is for backups, for moving a design to another computer and for sharing it.</p>
    <p>In the desktop app, the save window opens in the folder you saved to last, also after a restart.</p>
    <h4>Export</h4>
    <ul class="help-list">
      <li><b>Chassis STL</b> the chassis, laid flat for printing. A split chassis comes out as its two parts. Small parts printed on their own, such as a guide plate or a body plate, come with it.</li>
      <li><b>Pod STL</b> the motor pod, with a motor strap or axle spacers when the design has them.</li>
      <li><b>Both, as two files</b> the chassis and the pod together.</li>
      <li><b>Wheel inserts, set of 4</b> the inserts from <b>Inserts</b>, on one plate.</li>
      <li><b>Rear wing</b> the wing from <b>Wings</b>.</li>
      <li><b>For SlotForge Anvil</b> the chassis, the pod, the body-mount spots and the design, as an <b>.anvilchassis</b> file for Anvil (see <b>Body and Anvil</b>).</li>
    </ul>
    <p>The menu shows the weight of the chassis and the pod. A one-piece design, or one with the motor mount built in, has no pod to export. <b>For SlotForge Anvil</b> is the same as <b>Export for Anvil</b> under <b>Body › Body and Anvil</b>.</p>
    <p class="help-tip"><b>Tip:</b> look at <b>Final check</b> before you export. When the design cannot be built yet, Export tells you why instead.</p>`,
  },
  {
    id: 'units',
    title: 'Undo, units and measuring from an axle',
    note: 'Take back a change, work in millimetres or inches, and count positions along the car from the front or the rear axle.',
    words: 'undo redo ctrl z ctrl y mm millimetres inches imperial units from front axle rear axle zero origin datum',
    related: ['workspace', 'wheels', 'outline', 'arrange'],
    body: `<h4>Undo and redo</h4>
    <p><b>Undo</b> (Ctrl+Z) takes back the last change, and <b>Redo</b> (Ctrl+Y or Ctrl+Shift+Z) makes it again. The buttons are in the top bar. While you type in a field, the keys work on the text instead.</p>
    <h4>Millimetres or inches</h4>
    <p>The <b>Units</b> switch (<b>mm</b> or <b>in</b>) at the right of the status bar sets how lengths are shown and typed. Frame keeps every size in millimetres, so switching changes nothing in the design. Angles and counts stay as they are.</p>
    <h4>Measuring from an axle</h4>
    <p>The <b>Measure from</b> switch in the status bar sets where positions along the car count from: <b>Front axle</b> or <b>Rear axle</b>.</p>
    <ul class="help-list">
      <li>With <b>Front axle</b>, positions count back from the front axle.</li>
      <li>With <b>Rear axle</b>, every position along the car in the panels, the lists and the readouts counts forward from the rear axle. Behind it is negative. A bold 0 marks the rear axle in the top view.</li>
    </ul>
    <p>Both switches are saved with the design. The design itself does not change: only how its positions are shown.</p>
    <p class="help-tip"><b>Tip:</b> measure from the rear axle when you work on the pod and the rear of the car, as many chassis drawings do. A feature can also keep its place from an axle when the wheelbase changes: see its <b>Position reference</b> section.</p>`,
  },
  {
    id: 'library',
    title: 'The Library',
    note: 'Your chassis, pods, wheel inserts and rear wings, with motors, gear sets, bearings, guides, printers, rule sets and car presets, to use in any design and share.',
    words: 'library parts components motors gears bearings guides printers rule sets car presets share framelib import export stl built in yours',
    related: ['homepage', 'files', 'drivetrain', 'rules'],
    body: `<p>Open it with <b>File › Library</b> in the top bar, or from the buttons in many panels, which open it at the right kind. The list on the left holds the kinds of entry; <b>Add</b> and <b>Share</b> at the top hold what you can do.</p>
    <h4>What it holds</h4>
    <ul class="help-list">
      <li><b>Made and imported</b> pods, chassis, wheel inserts and rear wings. Peter's 1:43 Chassis and the ready-made wheel inserts are built in.</li>
      <li><b>Components</b> motors, gear sets, bearings and guides.</li>
      <li><b>Setup</b> printers, rule sets and car presets.</li>
    </ul>
    <p>Above the list, filters show all entries, only yours, imported ones or the built-in ones. Built-in entries cannot be changed: <b>Duplicate to edit</b> makes a copy of your own. <b>New motor</b> (or gear set, and so on) starts an empty one. Tick <b>I measured these, or the maker publishes them</b> on a component of your own when its sizes are sure; otherwise it shows as <b>Unconfirmed</b>.</p>
    <h4>Using and adding</h4>
    <ul class="help-list">
      <li><b>Use in this design</b> puts the chosen entry to work. A chassis replaces the chassis and the car's sizes; a pod replaces the pod and drivetrain; a car preset sets the wheelbase and, where known, the tyres and track.</li>
      <li><b>Add › This design's pod</b>, <b>chassis</b>, <b>rear wing</b> or <b>insert</b> adds that part of the open design.</li>
      <li><b>Add › Import an STL</b> adds a pod or chassis you bought or downloaded. Frame measures it and finds its screw holes.</li>
    </ul>
    <h4>Sharing</h4>
    <p><b>Export this part</b> or <b>Share › Export the whole library</b> writes a <b>.framelib</b> file. <b>Share › Open a library file</b> adds the parts from one. <b>Delete</b> removes one of your own entries; it cannot be undone.</p>`,
  },
  {
    id: 'settings',
    title: 'Settings and updates',
    note: 'Choose what Frame opens on, and check for a new version.',
    words: 'settings preferences start on home last design updates new version download check now release',
    related: ['homepage', 'files', 'library'],
    body: `<p>Open <b>Settings</b> with the sliders button in the top bar.</p>
    <h4>Start on</h4>
    <ul class="help-list">
      <li><b>Home</b> Frame opens on Home: carry on, start a new design, or pick one of yours.</li>
      <li><b>The last design</b> Frame opens straight back into what you had open.</li>
    </ul>
    <h4>Updates</h4>
    <p>In the desktop app, Settings also shows <b>Updates</b>:</p>
    <ul class="help-list">
      <li><b>This version</b>, <b>Newest version</b> and <b>Last checked</b>.</li>
      <li><b>Check when Frame starts</b> on, a window shows a new version and what is new in it. Off, Frame only checks when you ask.</li>
      <li><b>Check now</b> asks GitHub for the newest version number.</li>
      <li>When a newer version is out, a button opens its window, with <b>Download</b> and <b>Skip this version</b>.</li>
    </ul>
    <p><b>Download</b> saves the new version in your Downloads folder; then close Frame and install it. Frame never installs anything by itself, and nothing about you or your designs is sent when it checks. Your designs, library and settings stay where they are when you update.</p>
    <p class="help-tip"><b>Tip:</b> Frame keeps your designs and library in its data folder. <b>Help › Show data folder</b> in the window's menu opens it, for backups.</p>`,
  },
] satisfies HelpArticle[];
