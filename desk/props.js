// props.js — what each object on the desk says when you pick it up.
//
// kind:  'card'   fly to the object and show its card (default)
//        'screen' fly into the monitor and use the computer
//        'toggle' flip something on the spot (the lamp)
// view:  optional camera tweaks: dir (direction from the object toward the camera), zoom (distance multiplier)
// wall:  hung on the wall, so it stays put when focused instead of lifting and swaying (which would clip it into the wall)
// actions: buttons on the card. { app, opts? } opens an app on the PC, { url } opens a link,
//          { run, label, labelOn } toggles something on the desk itself (see RUN in main.js).
// photo:   id of a photo in VFS.PHOTOS (os/fs.js) pinned to the card; gallery: several, as thumbnails.

const SCUBAGO = 'https://github.com/OmarOzalp/scubago';
const SCUBAGO_LIVE = 'https://scuba-go.com';

export const PROPS = {
  computer: { name: 'OZ-CRT 17', hint: 'Use the computer', kind: 'screen' },
  keyboard: { name: 'Keyboard', hint: 'Use the computer', kind: 'screen' },
  tower: { name: 'OZ-PC 98', hint: 'Use the computer', kind: 'screen' },
  lamp: { name: 'Desk lamp', hint: 'Click to toggle', kind: 'toggle' },

  mask: {
    name: 'Dive mask',
    kicker: 'Scuba diving',
    title: 'Dive mask',
    body: [
      'My favorite place to be is underwater.',
      'I liked it so much I built ScubaGo: a map of dive sites around the world and the marine life people actually see there.'
    ],
    photo: 'dive-crew',
    actions: [{ label: 'Try ScubaGo', url: SCUBAGO_LIVE }, { label: 'Load ScubaGo on the PC', app: 'projects', opts: { project: 'scubago' } }, { label: 'ScubaGo on GitHub', url: SCUBAGO }],
    view: { zoom: 1.5 }
  },

  headgear: {
    name: 'Wrestling headgear',
    kicker: 'Wrestling',
    title: 'Wrestling headgear',
    body: [
      'Wrestling taught me to stay calm while someone is actively trying to fold me in half.',
      'It also taught me discipline, and a healthy respect for weigh-in day.'
    ],
    photo: 'wrestling',
    actions: [],
    view: { zoom: 1.45 }
  },

  spikes: {
    name: 'Track spikes',
    kicker: 'Track & field',
    title: 'Track spikes',
    body: [
      'I run track. Ask me about my PRs.'
    ],
    actions: [],
    view: { zoom: 1.45 }
  },

  sketchbook: {
    name: 'Sketchbook',
    kicker: 'Sketching',
    title: 'Sketchbook',
    body: [
      'Where most of my ideas start. Half drawings, half circuit diagrams that look like drawings.'
    ],
    actions: [],
    view: { zoom: 1.35, dir: [0, 1.3, 0.75] }
  },

  drill: {
    name: 'Power drill',
    kicker: 'Building things',
    title: 'Power drill',
    body: [
      'For the projects that don\'t compile: shelves, mounts, and the occasional "how hard could it be?"',
      'Latest build: letters taller than I am.'
    ],
    photo: 'workshop',
    actions: [],
    view: { zoom: 1.45 }
  },

  mouse: {
    name: 'Gaming mouse',
    kicker: 'Gaming',
    title: 'Gaming mouse',
    body: [
      'It works on this computer too. Click the screen. Yes, there\'s Minesweeper.'
    ],
    actions: [{ label: 'Play Minesweeper', app: 'minesweeper' }, { label: 'Play Snake', app: 'snake' }],
    view: { zoom: 1.4 }
  },

  pennant: {
    name: 'Duke pennant',
    kicker: 'Duke University',
    title: 'Go Blue Devils',
    body: [
      'I study Electrical & Computer Engineering, Computer Science and Math at Duke.',
      'I\'m also a brother of Delta Sigma Pi, Duke\'s co-ed business fraternity.'
    ],
    photo: 'me',
    actions: [{ label: 'See my experience', app: 'experience' }, { label: 'About me', app: 'about' }],
    view: { dir: [0, 0.15, 1], zoom: 1.25 },
    wall: true
  },

  turntable: {
    name: 'Turntable',
    kicker: 'Hardware project',
    title: 'Bluetooth turntable',
    body: [
      'A Bluetooth speaker built as a record player. Lift the tonearm and the platter spins up and the music starts. Put it back and the music pauses and the platter slows to a stop.',
      'I wrote the CAD in Python, 3D-printed the parts, and programmed a Raspberry Pi Pico and an ESP32 screen to run it. I built it as a birthday gift.'
    ],
    actions: [{ label: 'Play it', labelOn: 'Stop the record', run: 'turntable' }, { label: 'Open it on the PC', app: 'projects', opts: { project: 'turntable' } }],
    view: { dir: [-0.3, 0.45, 1], zoom: 1.5 },
    wall: true
  },

  floppies: {
    name: 'Floppy disks',
    kicker: 'Projects',
    title: 'Project disks',
    body: [
      'Every project gets its own floppy. SCUBAGO is my dive-site map, TURNTABLE is the record player on the shelf, and PORTFOLIO \'98 is this site.',
      'The red one is whatever I build next.'
    ],
    actions: [{ label: 'Load projects on the PC', app: 'projects' }, { label: 'Try ScubaGo', url: SCUBAGO_LIVE }, { label: 'ScubaGo on GitHub', url: SCUBAGO }],
    view: { zoom: 1.7, dir: [0, 1.2, 0.8] }
  },

  resume: {
    name: 'Resume',
    kicker: 'Paperwork',
    title: 'Resume',
    body: [
      'Open the full version on the computer, or grab the plain page if you\'re in a hurry.'
    ],
    actions: [{ label: 'Open Resume.doc on the PC', app: 'resume' }, { label: 'Plain version', url: 'plain.html' }, { label: 'Email Omar', url: 'mailto:omar_ozalp@duke.edu' }],
    view: { zoom: 1.05, dir: [0, 1.6, 0.55] }
  },

  photos: {
    name: 'Photo string',
    kicker: 'Camera roll',
    title: 'Life outside the terminal',
    body: [
      'A dive trip out of Cairns, a yellowtail, the team rushing the mat, and a day in the shop.',
      'Click one to open it on the computer.'
    ],
    gallery: ['dive-crew', 'yellowtail', 'wrestling', 'workshop'],
    actions: [{ label: 'Open My Pictures on the PC', app: 'pictures' }],
    view: { dir: [0, 0.12, 1], zoom: 0.85 },
    wall: true
  }
};
