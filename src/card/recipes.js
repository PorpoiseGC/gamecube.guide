// What goes on each kind of card, and what to do with it afterwards. The tool and the written steps on the page both come from here, so they cannot disagree.

const S = 'swiss/', G = 'gekkoboot/', M = 'gcmm/';

export const MELEE = {
  'GALE-0-00': 'DOL-GALE-0-00 (North America)', 'GALE-0-01': 'DOL-GALE-0-01 (North America)', 'GALE-0-02': 'DOL-GALE-0-02 (North America)',
  'GALP-0-00': 'DOL-GALP-0-00 (Europe and Australia)',
  'GALJ-0-00': 'DOL-GALJ-0-00 (Japan)', 'GALJ-0-01': 'DOL-GALJ-0-01 (Japan)', 'GALJ-0-02': 'DOL-GALJ-0-02 (Japan)',
};

// Questions are shown in this order. `when` hides the ones that do not apply.
export const QUESTIONS = [
  { id: 'card', ask: 'Which console is this SD card for?', options: {
    gamecube: ['A GameCube', 'It holds Swiss and your own programs.'],
    wii: ['A Wii', 'You use the Wii to put a special save on a GameCube memory card.'],
  } },
  { id: 'adapter', ask: 'Where does the SD card plug in?', when: { card: 'gamecube' }, options: {
    slot: ['A memory card slot', 'GC2SD, SD Gecko and similar adapters.'],
    sp2: ['Under the console, SD2SP2', 'In Serial Port 2. Later consoles, marked DOL-101, do not have this port.'],
    sp1: ['Under the console, SD2SP1', 'In Serial Port 1, which every GameCube has.'],
  } },
  { id: 'start', ask: 'How does your GameCube start homebrew?', when: { card: 'gamecube' }, options: {
    chip: ['A PicoLoader, PicoBoot or other chip', 'Fitted inside the console.'],
    save: ['A game save', 'A special save on a memory card, such as the one for Melee.'],
    none: ['I don’t know yet', 'The card is prepared the same way. You can choose later.'],
  } },
  { id: 'hbc', ask: 'Does the Wii have the Homebrew Channel?', when: { card: 'wii' }, options: {
    yes: ['Yes', 'It is on the Wii Menu.'],
    no: ['No, not yet', 'We add what installs it.'],
  } },
  { id: 'boot', ask: 'Will the GameCube have an SD card too?', when: { card: 'wii' }, options: {
    sd: ['Yes, in a memory card slot or SD2SP2', 'Swiss lives on that SD card, so it is easy to update.'],
    memory: ['No, only the memory card', 'Swiss goes on the memory card itself. It takes 111 blocks, so a 59-block card is too small.'],
  } },
  { id: 'disc', ask: 'Which game disc will you use?', when: { card: 'wii' }, select: true, hint: 'For Super Smash Bros. Melee, read the code on the shiny side of the disc, around the hole in the middle. The code has to match exactly.', options: { ...Object.fromEntries(Object.entries(MELEE).map(([k, v]) => [k, ['Melee, ' + v]])), other: ['Another game with a save exploit'] } },
];

export const DEFAULTS = { card: 'gamecube', adapter: 'slot', start: 'chip', hbc: 'yes', boot: 'sd', disc: 'GALE-0-02' };
export const applies = (q, a) => Object.entries(q.when || {}).every(([k, v]) => a[k] === v);

// Files we may not pass on, or have not asked about. The person downloads these from the author and hands them to the page.
const NEEDS = {
  melee: { name: 'Home Bros., the Melee save', by: 'Extrems', url: 'https://files.extremscorner.org/gamecube/saves/ssbm/latest', about: 'https://www.gc-forever.com/forums/viewtopic.php?f=39&t=3023', accept: '.zip', sha256: '4404be4d32eaa83faa52a13786b25de91a0ce63735963c5deab16b7f7c001e85' },
  contentbomb: { name: 'contentbomb.zip', by: 'ioncodes', url: 'https://github.com/ioncodes/wii-exploits/releases/download/latest/contentbomb.zip', about: 'https://github.com/ioncodes/wii-exploits#contentbomb', accept: '.zip', sha256: 'b0be0bf942b0048aacee5b8d7af287a21587009e292cef71279194bd5291ff56' },
  other: { name: 'the save for your game', by: 'its author', about: 'https://github.com/GameCubeHomebrew/GameSave-Exploits', accept: '.gci,.gcs,.sav', sha256: null },
};

const eject = 'Eject the card on your computer before you pull it out.';
const settings = 'The first time, Swiss opens its settings. Choose <b>Save &amp; Exit</b>: press B, then left, then A.';
const nameEntry = 'Start Melee and go to <b>VS. Mode</b>, then <b>Name Entry</b>. You do this each time you turn the console on.';

/** Takes the answers and returns { title, files, needs, steps, notes, tried }. A file has a `path` on the card and either `file`, one of ours, or `need` and `entry`, one of theirs. */
export function recipe(a) {
  return a.card === 'wii' ? wii(a) : gamecube(a);
}

function gamecube({ adapter, start }) {
  const files = [
    { path: 'ipl.dol', file: S + 'ipl.dol', what: 'Swiss' },
    { path: 'swiss/patches/apploader.img', file: S + 'apploader.img', what: 'Lets a game return to Swiss' },
  ];
  const steps = [eject], notes = [];
  steps.push({
    slot: start === 'save' ? 'With the GameCube off, put the SD adapter in <b>Slot B</b>. Slot A is for the memory card with the save.' : 'With the GameCube off, put the SD adapter in <b>Slot B</b>. Slot A then stays free for saves.',
    sp2: 'Turn the GameCube off and unplug it. Turn it over, open the cover marked <b>Serial Port 2</b> and push the SD2SP2 in.',
    sp1: 'Turn the GameCube off and unplug it. Turn it over, open the cover marked <b>Serial Port 1</b> and push the SD2SP1 in.',
  }[adapter]);
  if (start === 'chip') {
    steps.push('Turn the console on. Swiss should appear.', settings);
    notes.push('This card does not change the chip. If the chip is still empty, follow the instructions from <a href="https://makeo.github.io/PicoLoader/">PicoLoader</a> or <a href="https://github.com/webhdx/PicoBoot">PicoBoot</a> first. Their files are not interchangeable.');
    if (adapter === 'sp1') notes.push('Put Swiss itself on the chip. gekkoboot r9.4 does not look for a card in Serial Port 1.');
  } else if (start === 'save') {
    if (adapter === 'sp1') notes.push('gekkoboot, which the save starts, does not look for a card in Serial Port 1. Put Swiss on the memory card instead: when you prepare the Wii card, answer “No, only the memory card”.');
    steps.push('Put the memory card with the save in <b>Slot A</b>.', nameEntry + ' For another game, follow its own instructions.', settings);
    notes.push('No memory card with the save yet? <a href="?card=wii">Prepare a Wii card</a> to make one.');
  } else {
    steps.push('Choose how the console will start Swiss. A <a href="https://makeo.github.io/PicoLoader/">PicoLoader</a> or <a href="https://github.com/webhdx/PicoBoot">PicoBoot</a> goes inside the console. A <a href="?card=wii">game save</a> needs no changes to it, but takes longer each time.');
    notes.push('An SD adapter only holds files. A GameCube will not start from it without help.');
  }
  return { title: 'A GameCube SD card with Swiss', files, needs: [], steps, notes, programs: true, tried: 'Swiss started from files like these on one real GameCube, with the card in a memory card slot adapter. Other adapters have not been tried.' };
}

function wii({ hbc, boot, disc }) {
  const melee = disc !== 'other', files = [], needs = [], steps = [eject], notes = [];
  if (hbc === 'no') {
    needs.push({ id: 'contentbomb', ...NEEDS.contentbomb });
    files.push({ path: 'boot.elf', need: 'contentbomb', entry: 'boot.elf', what: 'Installs the Homebrew Channel' });
    for (const n of ['A000', 'A001', 'A002']) files.push({ path: `private/wii/title/${n}/content.bin`, need: 'contentbomb', entry: `private/wii/title/${n}/content.bin`, what: 'Starts the installer' });
  }
  files.push(
    { path: 'apps/gcmm/boot.dol', file: M + 'boot.dol', what: 'GCMM, the memory card manager' },
    { path: 'apps/gcmm/icon.png', file: M + 'icon.png', what: 'Its picture' },
    { path: 'apps/gcmm/meta.xml', file: M + 'meta.xml', what: 'Its description' },
  );
  const bootFile = boot === 'sd' ? 'gekkoboot_memcard.gci' : 'swiss_boot.gci';
  files.push(boot === 'sd' ? { path: 'MCBACKUP/' + bootFile, file: G + bootFile, what: 'Starts Swiss from the GameCube’s SD card' } : { path: 'MCBACKUP/' + bootFile, file: S + bootFile, what: 'Swiss, as a memory card file' });
  const save = melee ? `DOL-${disc}.gci` : null;
  if (melee) { needs.push({ id: 'melee', ...NEEDS.melee }); files.push({ path: 'MCBACKUP/' + save, need: 'melee', entry: save, what: 'The Melee save' }); }
  else { needs.push({ id: 'other', ...NEEDS.other }); files.push({ path: 'MCBACKUP/', need: 'other', what: 'The save for your game' }); }

  steps.push('Put the SD card in the front of the Wii.');
  if (hbc === 'no') steps.push(
    'On the Wii, open <b>Wii Options</b>, <b>Data Management</b>, <b>Channels</b>, then <b>SD Card</b>. Wait until at least two Contentbomb pictures show. Press <b>Back</b>, then <b>Yes</b>.',
    'Install the Homebrew Channel, then BootMii. <a href="https://wii.hacks.guide/">wii.hacks.guide</a> explains each screen.',
    '<b>Back up the Wii with BootMii before you do anything else.</b> Keep the two files it makes, <code>nand.bin</code> and <code>keys.bin</code>, somewhere private.',
  );
  steps.push(
    'Put the GameCube memory card in the Wii’s <b>Slot A</b>. Open the Homebrew Channel and start <b>GCMM</b>. Choose <b>Wii SD</b> if it asks.',
    'Back up the whole memory card first: B and Minus on a Wii Remote, or L and Y on a GameCube controller.',
    `Press Plus, or X on a GameCube controller, to restore. Restore <b>${save || 'the save for your game'}</b>, then <b>${bootFile}</b>. Do not use Restore All.`,
    melee ? 'Put the memory card in the GameCube’s Slot A. ' + nameEntry : 'Put the memory card in the GameCube’s Slot A, and follow the instructions that came with the save.',
  );
  if (melee) notes.push('Restoring the save replaces any Melee save already on the memory card. That is why the backup comes first.');
  notes.push('Any earlier <code>boot.dol</code> on the memory card is replaced too. Only one fits at a time.');
  if (boot === 'sd') notes.push('The GameCube needs its own SD card with Swiss. <a href="?card=gamecube&amp;start=save">Prepare that one next</a>.');
  if (hbc === 'no') notes.push('Wii Menus before 4.0 need an SD card of 2 GB or less.');
  return { title: 'A Wii SD card for writing a GameCube memory card', files, needs, steps, notes, programs: false,
    tried: melee && disc === 'GALE-0-02' ? 'This route worked on a real Wii and GameCube on 27 December 2026, with a small test program as the boot file. We have not tried the boot file this tool adds on a real console yet.' : melee ? 'This route worked on a real Wii and GameCube with the DOL-GALE-0-02 disc. We have not tried this version of the disc.' : 'We have only used this route with Melee. Other games are not tried.' };
}
