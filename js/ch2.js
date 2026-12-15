// =====================================================================
//  CHAPTER TWO — "The Dark Forest"
//  From Lisa's book, chapters 3 (The Dark Forest), 4 (Lesterfield), 5 (The Inn) and 6 (The Book).
//  Built in stages; marked `preview` until finished, so it only appears with ?preview.
//  Stage 1: the Dark Forest (book chapter 3). See docs/chapter-2-plan.md.
// =====================================================================
(() => {
  const { F, has, say, think, nar, L, journalAdd, pick, startQuest, finishQuest } = STORY.H;

  const ITEMS = {
    flatRock: { name: 'Flat Rock', icon: 'flatRock', desc: 'A flat, heavy stone. Sturdy enough to hold something up.' },
    lanternLit: { name: 'Golden Lantern (lit)', icon: 'lanternLit', desc: 'Your lantern, burning steady behind its glass. Raise it high to light up the darkness further.' },
  };

  const QUESTS = {
    darkforest: { title: 'The Dark Forest', desc: 'Lead the caravan safely through the Dark Forest to Lesterfield.', xp: 40, steps: [
      { t: 'Help Ronald with his loose wheel', done: s => s.flags.wheelFixed, hint: ['See the quest <b>A Loose Wheel</b>, and ask for a hint there.'] },
      { t: 'Light your lantern', done: s => s.flags.lanternLit, hint: ['It is getting dark, and you have everything you need in your satchel.', `Open your satchel, choose your flint and steel, {btn:Combine…}, then choose your lantern.`] },
      { t: 'Find the way through the mist', done: s => s.flags.trailFound, hint: ['The path vanishes into thick mist. What could cut through it?', `Stand by the old waymarker stone at the edge of the mist and {press:light} to hold your lantern high.`] },
      { t: 'Reach Lesterfield', done: s => s.flags.reachedLesterfield, hint: ['Keep following the path south.', 'Follow the glowing trail through the bog, all the way to the bottom of the map.'] },
    ] },
    wheel: { title: 'A Loose Wheel', parent: 'darkforest', desc: "Ronald's old wagon has a loose wheel. He needs the barrels off the back to mend it.", giver: 'Ronald', xp: 25, steps: [
      { t: "Take the barrels off Ronald's wagon", done: s => s.flags.barrelsOff, hint: ["The barrels are on the back of Ronald's wagon.", "{Act:Ronald's wagon}."] },
      { t: 'Find something to prop up the wagon', done: s => s.flags.gotFlatRock || s.flags.rockPlaced, hint: ['Ronald needs something flat and sturdy. Round things roll.', "There is a flat rock just off the path, up near Ronald's wagon on the right, peeking out from behind a pine."] },
      { t: 'Prop up the wagon', done: s => s.flags.rockPlaced, hint: ['Put it under the wagon.', `Open your satchel, choose the flat rock, {btn:Use…}, then {act:Ronald's wagon}.`] },
      { t: 'Load the barrels back on', done: s => s.flags.barrelsBack, hint: ['The wheel is mended.', "{Act:Ronald's wagon} again."] },
    ] },
    lumina: { title: 'The Lumina', side: true, desc: 'A lumina, a little living light, is floating near the path. Nobody has ever caught one.', xp: 20, steps: [
      { t: 'Try to catch the lumina', done: s => s.flags.wispFaded && s.flags.wispTries >= 3, hint: ['It is floating just off the path.', 'Walk up to the glowing light and try to take hold of it, more than once.'] },
    ] },
    owls: { title: 'The Owls', side: true, desc: 'A rare kind of owl, perched with its mate, staring back at you.', xp: 15, steps: [
      { t: 'Watch the owls', done: s => s.flags.owlsWatched, hint: ['Something is watching from the trees.', 'Two owls are perched on a dead tree on the left side of the misty forest.'] },
    ] },
  };

  const ACT = {}, USE = {}, SELF = {};

  // ---- the caravan: Luminara drives her own wagon; Aldric and Ronald drive theirs behind her
  function party() {
    const f = F();
    return [
      { kind: 'drive', id: f.shod ? 'clover' : 'biscuit', char: f.shod ? 'horse' : 'horseCream', name: f.shod ? 'Clover' : 'Biscuit' },
      { id: 'aldric', kind: 'rig', char: 'horseDark', driver: 'aldric', name: 'Aldric', color: '#4a7a9a', gap: 90 },
      { id: 'ronald', kind: 'rig', char: 'horseGrey', driver: 'ronald', name: 'Ronald', color: '#7a5a3a', gap: 90 },
    ];
  }

  // ================================================================ STARTING THE CHAPTER
  async function begin() {
    const f = F(); f.ch2Started = true; if (!has('comb')) G.give('comb', true);
    G.loadMap('forest_path', 'north'); G.setParty(party()); G.music('forest');
  }
  async function forestIntro() {
    const f = F();
    await nar('Luminara the Light-Bearer\n— Chapter Two —\nThe Dark Forest', { big: true });
    await nar('Tall black spruce trees enclosed the travellers as they journeyed through the Dark Forest. There was a faint smell of damp moss in the crisp cold air. A mist emerged, and a chill breeze swept across their path.');
    await nar('The three wagons trundled over the uneven ground as the rocky path gradually gave way to dark, damp soil. The conditions were ideal for moss and white mushrooms to grow, but made the path slippery for the horses.');
    f.ch2Intro = true;
    startQuest('darkforest');
  }

  // ================================================================ RONALD'S WHEEL
  async function wheelStop() {
    const f = F(); if (f.wheelStopped) return;
    f.wheelStopped = true;
    await say('ronald', 'Stop!');
    await nar('Luminara reined her horse to a halt and turned around.');
    // she climbs down from her wagon; the three wagons stand in a line on the path
    await G.fade(true, 450); G.setParty([]); G.loadMap('forest_path', 'wheel'); await G.wait(150); await G.fade(false, 450);
    await L('What is the matter?');
    await say('ronald', 'My right wheel is loose.');
    await nar('His wagon was old and had broken down many times before.');
    await say('ronald', 'Come and help me with the wheel. I need the barrels off the back of my wagon.');
    startQuest('wheel');
  }
  ACT.ronWagon = async () => {
    const f = F();
    if (!f.barrelsOff) {
      await G.fade(true, 350); G.sfx('door'); f.barrelsOff = true; G.refresh(); await G.wait(300); await G.fade(false, 350);
      await nar('Ronald, Aldric and Luminara all helped move the barrels off the wagon, so Ronald could repair it.');
      await say('aldric', "At least it's not as though the wheel has come off, Ron.");
      await say('ronald', 'Hmph. I need something flat and sturdy under the axle, to hold her up while I work.');
      return;
    }
    if (!f.rockPlaced) return has('flatRock') ? think("The flat rock would hold the wagon up. I should use it here.") : say('ronald', 'Something flat and sturdy, under the axle. A round stone would roll right out.');
    if (!f.barrelsBack) return loadBarrels();
  };
  USE.ronWagon = async (item) => { if (item !== 'flatRock') return false; await propWagon(); return true; };
  USE.ronaldF = USE.ronWagon;
  async function propWagon() {
    const f = F();
    if (!f.barrelsOff) { await say('ronald', "Barrels off first, or we'll never lift her."); return; }
    if (f.rockPlaced) return;
    G.take('flatRock'); f.rockPlaced = true; G.refresh(); G.sfx('land');
    await nar('Luminara wedged the flat rock under the axle, and the wagon held steady.');
    await nar('Aldric and Luminara offered help to repair the wheel.');
    for (let i = 0; i < 3; i++) { G.sfx('hammer'); await G.wait(260); }
    await say('ronald', "There. Good as new. Well, good as old. Now let's get those barrels back on.");
  }
  async function loadBarrels() {
    const f = F();
    await G.fade(true, 350); G.sfx('door'); f.barrelsBack = true; G.refresh(); await G.wait(300); await G.fade(false, 350);
    await nar('Once they finished repairing the wheel, they lifted the barrels onto the wagon once again and returned to their own wagons.');
    // back up onto her wagon, at the front of the line
    await G.fade(true, 400); f.wheelFixed = true; G.loadMap('forest_path', 'drive'); G.setParty(party()); await G.wait(150); await G.fade(false, 400);
    await L("Why don't we stay in Lesterfield tonight?");
    await nar('Aldric and Ronald nodded.');
    finishQuest('wheel');
    // the clouds come in
    f.clouds = true;
    await nar('As dark clouds began to form overhead, they blocked the sunlight from reaching the forest floor, making it appear to be later in the day than it actually was.');
    await think("It's getting dark. It would be a good idea to light my lantern.");
  }
  ACT.ronaldF = async () => {
    const f = F();
    if (!f.barrelsOff) return say('ronald', 'The barrels need to come off the back first. Give us a hand?');
    if (!f.rockPlaced) return say('ronald', 'Something flat and sturdy, under the axle. A round stone would roll right out.');
    return say('ronald', "Wheel's mended. Just the barrels to go back on.");
  };
  ACT.aldricF = async () => {
    const f = F();
    if (!f.rockPlaced) return say('aldric', pick(["Ron's wagon is older than the both of us put together.", "At least it's not as though the wheel has come off."]));
    return say('aldric', "Nearly there. Lesterfield before dark, I'd say.");
  };
  // the other two wagons, waiting on the path while the wheel is mended
  ACT.myWagon = async () => {
    const name = F().shod ? 'Clover' : 'Biscuit';
    await think(`My wagon. ${name} is resting in the harness. We'll be on our way again once Ronald's wheel is mended.`);
  };
  ACT.aldWagon = async () => nar("Aldric's wagon. Juniper, his dark bay, flicks an ear and waits patiently in the harness.");
  USE.myWagon = USE.aldWagon = async (item) => { if (item !== 'flatRock') return false; await think("It's Ronald's wagon that needs propping up, not this one."); return true; };
  ACT.flatRock = async () => {
    F().gotFlatRock = true; G.give('flatRock'); G.refresh();
    await think('A flat, heavy stone. Sturdy, too.');
  };

  // ================================================================ LIGHTING THE LANTERN
  async function lightLantern() {
    const f = F();
    if (f.lanternLit) return think('My lantern is already burning bright.');
    if (!f.clouds) return think("It's still light enough to see. I'll save the tallow for when it gets dark.");
    await nar('She picked up her flint and steel and began to start a small fire.');
    await G.flintGame();
    f.lanternLit = true; G.take('lanternReady'); G.give('lanternLit', true); G.hud();
    G.notice('Your lantern is <b>lit</b>', 'lanternLit', { kind: 'item', desc: ITEMS.lanternLit.desc });
    await nar('Using the burning tinder, she lit her lantern. She closed the glass door and snuffed out the fire from the tinder with moist dirt from the ground.');
    await nar('Along with her lantern, she also carried her compass and a map, which she used frequently on her trips. Once she was confident that she was travelling in the right south-west direction towards Lesterfield, she placed both the map and the compass back into her satchel.');
    G.addXP(10);
    await G.tip('light');
  }
  const COMBOS = { 'flint+lanternReady': lightLantern };
  SELF.lanternReady = lightLantern;
  SELF.lanternLit = () => nar('The flame burns steady behind the glass. {Press:light} to hold it high.');

  // ================================================================ THE LUMINA
  const WISP_SPOTS = [[20, 33], [8, 35], [19, 38]];
  function spawnWisp(x, y) {
    if (G.npc('lumina')) return G.npc('lumina');
    const n = G.addNPC({ id: 'lumina', char: 'wisp', x, y, dir: 'down', name: 'Lumina', act: 'lumina', voice: 2 });
    n.glow = 34; n.glowC = '160,255,170'; n.speed = 36; return n;
  }
  async function wispAppears() {
    const f = F(); if (f.wispSeen) return; f.wispSeen = true;
    spawnWisp(3, 31); G.walk('lumina', 18, 32, 30);
    await nar('On her way, Luminara recognised what appeared to be a small, living, glowing green light moving across her path. It was no larger than a grapefruit. Its motion changed from bobbing up and down to swiftly surging forward.');
    await nar('She had seen these creatures before. She always called them light wisps, or by their formal name, Lumina, which was the origin of her name.');
    await nar('The lumina were seen on very rare occasions by Luminara. Many times she had tried to catch one and discover what they truly were. They seemed to be enchanted. *Perhaps it is a wandering spirit,* Luminara wondered. But she could never know for sure, as nobody had ever been able to take hold of one to study it.');
    journalAdd('lumina');
    startQuest('lumina');
  }
  ACT.lumina = async () => {
    const f = F(); f.wispTries = (f.wispTries || 0) + 1;
    const [x, y] = WISP_SPOTS[(f.wispTries - 1) % WISP_SPOTS.length];
    G.sfx('magic'); G.walk('lumina', x, y, 95);
    if (f.wispTries === 1) return think('Almost…!');
    if (f.wispTries === 2) return think('It slipped right through my fingers!');
    await think("It's no use. Nobody has ever been able to take hold of one.");
    await wispFades();
    finishQuest('lumina');
  };
  async function wispFades() {
    const f = F(), n = G.npc('lumina'); if (f.wispFaded) return; f.wispFaded = true;
    if (n) { n.fade = 1; for (let i = 0; i < 20; i++) { n.fade -= 0.05; await G.wait(60); } G.removeNPC('lumina'); }
    await nar("The wisp began to fade away, leaving her and the crew travelling through the misty forest with only her lantern's light.");
  }

  // ================================================================ THE MISTY BOG
  async function bogArrive() {
    const f = F();
    if (f.wispSeen && !f.wispFaded) { f.wispFaded = true; await nar("The wisp began to fade away, leaving her and the crew travelling through the misty forest with only her lantern's light."); }
    if (f.bogIntro) return;
    f.bogIntro = true;
    await nar('It was about an hour into the journey when they took a turn from the path. A gentle pitter-patter of rain could be heard against the roofs of the wagons.');
    await nar('As the rain began at a slow pace, the ground became boggier, forcing Luminara and the crew to slow down. The companions continued along the muddy ground together.');
    await nar('The whispering sounds of the woods grew louder and louder, until they could hear the songbirds and woodland animals chattering in the light rain.');
  }
  ACT.owls = async () => {
    const f = F();
    if (f.owlsWatched) return nar(pick(['The owls blink slowly, side by side.', 'One owl ruffles its feathers against the rain. Its mate does not move at all.']));
    G.sfx('hoot');
    await nar('Luminara looked up in the trees and spotted a rare kind of owl. It was perched upon a tree branch with its mate, and staring back at Luminara.');
    await think('*What are the owls thinking? It would be such a great experience to be able to fly like a bird.*');
    const c = await G.choice('luminara', '*She watches them for a while…*', ['Imagine flying like a bird', 'Leave them in peace']);
    if (c === 0) {
      await G.fade(true, 600); G.music('wonder');
      await nar('For a moment, Luminara imagined spreading her arms like wings, rising over the black spruce, through the rain and into the clouds…');
      await G.fade(false, 400);
      await G.flapMini(4, { label: `Beat your wings: {press:jump} when the ring turns <b style="color:#ffd860">gold</b>.`, icon: '🪶', msgs: ['Higher!', 'Over the treetops!', 'Into the clouds!', 'Flying!'] });
      await G.fade(true, 500); G.music('forest'); await G.fade(false, 500);
      await think('Someday, perhaps.');
    }
    f.owlsWatched = true; journalAdd('owls'); finishQuest('owls');
  };
  ACT.marker = async () => {
    const f = F();
    if (f.trailFound) return nar('The old waymarker, green with moss. Beyond it, small stones glow faintly along the trail.');
    await nar('An old waymarker stone, green with moss. Beyond it, the mist is as thick as wool.');
    if (!f.markerSeen) { f.markerSeen = true; await think("I can't see the path at all. Even my lantern only reaches a little way into it."); }
  };
  // Raising the lantern near the waymarker burns the mist back and shows the trail (further away with the sunstone).
  async function onFlash(r) {
    const f = F();
    if (G.M.id !== 'forest_bog' || f.trailFound) return;
    const mk = { x: 12 * 16 + 8, y: 18 * 16 };
    if (Math.hypot(G.player.x - mk.x, G.player.y - mk.y) > r + 24) return;
    f.trailFound = true; G.sfx('magic');
    for (let i = 0; i < 30; i++) G.particles({ kind: 'smoke', x: 16 + Math.random() * 448, y: 320 + Math.random() * 60, vx: (Math.random() - 0.5) * 20, vy: -6, r: 3 + Math.random() * 4, t: 1.5 + Math.random() });
    G.refresh();
    await nar("Luminara held her lantern high. The light spread out across the mist, and the mist drew back from it, curling away between the trees. Small stones glowed faintly along a hidden trail.");
    G.addXP(15);
    await nar('Luminara also wondered about the rumours of the gateway in the Dark Forest. Perhaps during their journey they might spot it, but the odds were quite slim, since they were only travelling through the shortest route in the Dark Forest.');
  }

  // ================================================================ "AWOOOO…" AND THE UPRIGHT DEER
  async function awoo() {
    const f = F(); if (f.deerSeen) return; f.deerSeen = true;
    G.sfx('snort');
    await nar("They were headed to Lesterfield, which was now only half an hour away. Luminara's horse snorted and huffed. It had obviously heard the strange noises coming from the north-west. The sound resembled a mournful cry.");
    G.sfx('howl');
    await nar('"Awooooo…"', { big: true });
    await nar('The cry echoed through the trees. The sound was muffled, as it was off in the distance. Luminara was uncertain about the type of creature making the unusual sound.');
    const d = G.addNPC({ id: 'deer', char: 'deerUpright', x: 2, y: 25, dir: 'left', name: '?', voice: 0.4 }); d.speed = 10;
    await G.camTo(d.x + 40, d.y - 20);
    await nar('There was a faint silhouette of a deer in the distance. It appeared to be standing on its hind legs, walking upright.');
    G.walk('deer', 0, 22, 10);
    await G.wait(1200);
    await nar('Luminara knew the sound could not have come from a deer, but what this creature could have been, she did not know.');
    for (let i = 0; i < 16; i++) { d.fade = 0.9 - i * 0.06; await G.wait(70); }
    G.removeNPC('deer');
    await G.camTo(null);
    await nar('She continued on her way through the forest, while keeping a sharp eye out for danger.');
    journalAdd('deer');
  }
  async function sunShower() {
    const f = F(); if (f.sunShower) return; f.sunShower = true;
    await nar('Time passed slowly for the travellers as they continued through the damp forest. Luminara glanced back to see the other two travellers still with her. It was only a short trip to Lesterfield, and there was no sign of any strange creatures in the bushes, which was a relief.');
    await nar('There was a shimmer of light beaming down from between the trees. Luminara looked up and saw the sun breaking through the clouds. Although it was still spitting with rain, a sun shower was better than pouring rain.');
    await nar('She was very pleased they were nearing Lesterfield, as she could see the opening through the trees ahead.');
  }

  // =====================================================================================================================
  //  STAGES 2–4: LESTERFIELD (book ch4), THE INN (book ch5), MARKET MORNING (book ch6)
  //  Time of day: afternoon on arrival → evening once Gus has the horses (gusPaid) → night in the inn (slept) → morning.
  // =====================================================================================================================
  Object.assign(ITEMS, {
    comb: { name: 'Comb', icon: 'comb', desc: 'A wooden comb. Luminara always comes prepared.', self: true, selfLabel: 'Comb your hair' },
    squareKey: { name: 'The Changing Key', icon: 'squareKey', desc: 'The strongbox key, changed in your satchel: once round with a jagged edge, now square with softer edges. Jorren says it changes shape near magical things. Take good care of it.' },
    leafKey: { name: 'The Changing Key', icon: 'leafKey', desc: 'It changed shape once more as it neared the lock of a strange little book. Return it to the guild master once the quest is done.' },
    letter: { name: 'Letter for the Guild Master', icon: 'sealedWrit', desc: "Jorren's letter, sealed with red wax, for Guild Master Henry in Kraxenville. You will hear about the quest once you deliver it." },
    paper: { name: 'Sheet of Paper', icon: 'paper', desc: 'Fresh letter paper from the table in your room.' },
    kaloraMap: { name: 'A Hidden Map', icon: 'kaloraMap', desc: 'Found between the middle pages of The Book of Aetheryon. It leads into the Dark Forest, and is signed: Kalora. It belongs in the book.' },
    mapPaper: { name: 'Map and Paper', icon: 'kaloraMap', desc: "The hidden map with a fresh sheet of paper laid over it. In this dim light, the lines don't show through." },
    mapCopy: { name: "Kalora's Map (copy)", icon: 'mapCopy', desc: 'Your own copy of the hidden map, traced against the glass of your lantern. It leads into the Dark Forest, where travellers rarely venture.' },
    plumJam: { name: 'Plum Jam', icon: 'plumJam', desc: 'A jar of plum jam with beeswax over the top. Your second favourite (the blackberry was sold out).' },
  });
  const KEY = () => has('leafKey') ? 'leafKey' : has('squareKey') ? 'squareKey' : 'guildKey';
  const isKey = it => it === 'guildKey' || it === 'squareKey' || it === 'leafKey';
  const delivered = s => s.flags.cellarDone && s.flags.jorrenDone;
  // pay what something costs; nothing the story needs may ever be out of reach, so a short purse gets a kind line
  function pay(n) { if (G.S.coins >= n) { G.addCoins(-n); return true; } G.S.coins = 0; G.hud(); return false; }

  Object.assign(QUESTS, {
    delivery: { title: 'Delivery to Lesterfield', desc: 'Deliver the last barrels to the Lesterfield Tavern, and the strongbox to Jorren.', giver: "Merchants' Guild", xp: 40, steps: [
      { t: 'Unload the barrels into the tavern cellar', done: s => s.flags.cellarDone, hint: ['The barrels go down to the cellar, beneath the tavern.', 'In the Lesterfield Tavern, take the steps down in the bottom right corner, then {act:the barrels} the crew carried down.'] },
      { t: 'Deliver the strongbox to Jorren', done: s => s.flags.jorrenDone, hint: ['Lorden, the bartender, will know where Jorren is.', 'Go up the stairs in the top right corner of the tavern. Jorren is at the small table.'] },
      { t: 'Have a hearty meal by the fire', done: s => s.flags.stewEaten, hint: ['All this work makes a carrier hungry.', '{Act:the table by the fireplace} in the tavern.'] },
      { t: 'Leave the horses with Gus at the stables', done: s => s.flags.gusPaid, hint: s => delivered(s) ? ['The Lesterfield Inn Stables are beside the inn.', 'Walk east along the street, past the inn. Gus is in the stable yard with his pitchfork.'] : ['Finish the delivery first.', 'The barrels and the strongbox come first. Then the horses.'] },
    ] },
    inn: { title: 'A Night at the Inn', desc: 'Stay the night at the Lesterfield Inn.', xp: 40, steps: [
      { t: 'Book a night at the Lesterfield Inn', done: s => s.flags.innBooked, hint: ['Gwendolyn looks after the inn.', 'Go into the Lesterfield Inn, on the east street, and talk to Gwendolyn at the front bench.'] },
      { t: 'Find something good to read', done: s => s.flags.guideRead, hint: ['Luminara is an avid reader, and there are books in her room.', '{Act:the bookshelf} in your room, and choose the one that sounds most like your kind of book.'] },
      { t: 'Go down to dinner', done: s => s.flags.dinnerEaten, hint: ['Gwendolyn said she would keep the kitchen open.', 'Go downstairs and talk to Gwendolyn at the front bench.'] },
      { t: 'Read a little more before bed', done: s => s.flags.aethRead, hint: ['Another book on the shelf catches your eye.', '{Act:the bookshelf} again, and look for The Book of Aetheryon.'] },
      { t: 'Get some sleep', done: s => s.flags.slept, hint: ['It is late, and tomorrow is a busy day.', '{Act:your bed}.'] },
      { t: 'Put the book back on the shelf', done: s => s.flags.mapFound, hide: s => !s.flags.slept, hint: ['You left something out.', '{Act:The Book of Aetheryon}, still on the table.'] },
      { t: 'Make a copy of the hidden map', done: s => s.flags.mapCopied, hide: s => !s.flags.mapFound, hint: s => !has('paper') && !has('mapPaper') ? ['You will need something to draw on.', 'There is paper on the small table in your room. {Act:the table}.'] : ['Light shines through paper.', `Open your satchel, choose the hidden map, {btn:Use…}, then {act:your lantern} on the table.`] },
      { t: 'Return the map to the book, and the book to the shelf', done: s => s.flags.bookShelved, hide: s => !s.flags.mapCopied, hint: s => ['The original belongs in the book.', s.flags.mapReturned ? '{Act:the book} again to put it on the shelf.' : 'Open your satchel, choose the hidden map, {btn:Use…}, then {act:the book} on the table.'] },
      { t: 'Back to bed until morning', done: s => s.flags.morning, hide: s => !s.flags.bookShelved, hint: ['It is the middle of the night.', '{Act:your bed}.'] },
      { t: 'Get ready for the day', done: s => s.flags.hairBraided && !s.flags.lanternOnTable, hide: s => !s.flags.morning, hint: s => !s.flags.hairBraided ? ['Your hair is knotted and tangled.', 'Open your satchel and use your comb.'] : ['Do you have all your belongings?', 'Your lantern is still on the table.'] },
      { t: 'Say goodbye to Gwendolyn', done: s => s.flags.gwenBye, hide: s => !s.flags.morning, hint: ['Gwendolyn is downstairs.', 'Go downstairs and talk to Gwendolyn at the front bench.'] },
    ] },
    market: { title: 'Market Morning', desc: 'A morning at the Lesterfield market before heading home.', xp: 40, steps: [
      { t: 'Browse the market stalls', done: s => s.flags.helenaMet, hint: ['The market square is full of stalls this morning.', 'Walk into the market square, and stop at the trinket stall with the teal awning.'] },
      { t: 'Find the bookshop you walked past', done: s => s.flags.libVisited, hint: ['Did you walk past something on your way?', 'Look at the narrow wooden shop between the market square and the inn, with books piled up in its window.'] },
      { t: 'Open the locked book', done: s => s.flags.bookOpened, hint: ['The bookkeeper cannot open it. Can you?', 'Open your satchel, choose your key, {btn:Use…}, then {act:the locked book} on the counter.'] },
      { t: 'Buy the book', done: s => s.flags.bookBought, hint: ['The bookkeeper would like it to go to a good home.', 'Talk to the bookkeeper.'] },
      { t: 'Meet Aldric and Ronald at the stables', done: s => s.flags.ch2Done, hint: ['They are waiting with the wagons.', 'Walk east along the street to the stable yard, past the inn.'] },
    ] },
    goodRead: { title: 'A Good Read', side: true, desc: 'A little library of old books in your room at the inn.', xp: 20, steps: [
      { t: 'Masters of the Dragons', done: s => s.flags.readDragons, hint: ['On the bookshelf in your room.'] },
      { t: 'Needlepoint and Embroidery', done: s => s.flags.readNeedle, hint: ['On the bookshelf in your room.'] },
      { t: 'Survival Guide to the Dark Forest', done: s => s.flags.guideRead, hint: ['On the bookshelf in your room.'] },
    ] },
    beatrice: { title: 'Madame Beatrice', side: true, desc: 'Helena met a lady at the market who tells fortunes: palm readings, tea leaves and stones.', giver: 'Helena', xp: 15, steps: [
      { t: 'Have your fortune read', done: s => s.flags.beatriceDone, hint: ['She has a crow on her shoulder.', 'Madame Beatrice is at the stall with the purple awning, at the top right of the market square.'] },
    ] },
    jam: { title: 'Plum Jam', side: true, desc: 'A stall of jams and conserves, with beeswax over the jars.', xp: 10, steps: [
      { t: 'Buy a jar of jam', done: s => s.flags.jamBought, hint: ['Talk to the jam seller.'] },
    ] },
    song: { title: 'The Song of Aetheryon', side: true, desc: 'The musicians of Lesterfield sing about the ancient spirits, the dragons, and Aetheryon.', xp: 20, steps: [
      { t: 'Hear all three verses', done: s => s.flags.verse1 && s.flags.verse2 && s.flags.verse3, hint: s => ['Three musicians play around the market square.', 'Still to hear: ' + [['verse1', 'the lute player'], ['verse2', 'the drummer'], ['verse3', 'the flute player']].filter(([k]) => !s.flags[k]).map(([, w]) => w).join(', ') + '.'] },
    ] },
  });

  // ================================================================ ARRIVING IN LESTERFIELD
  async function arriveLesterfield() {
    const f = F(); if (f.lArrived) return;
    f.lArrived = true; f.reachedLesterfield = true; G.refresh();
    if (!has('comb')) G.give('comb', true);
    finishQuest('darkforest');
    await nar('The companions arrived at their destination, Lesterfield. The town was bustling with villagers, so they took their time moving along the road. They continued into town until they spotted the Lesterfield Tavern.');
    const sm = G.npc('smith');
    if (sm) await G.camTo(sm.x, sm.y - 16);
    for (let i = 0; i < 3; i++) { G.sfx('hammer'); await G.wait(220); }
    await nar('As they moved through the town, they heard a metallic scraping sound coming from the weaponsmith. He was working hard on straightening a long broadsword.');
    await think('*Perhaps it would be used by a knight or a great warrior.*');
    await G.camTo(null);
    startQuest('delivery');
    await think("The last barrels go to the Lesterfield Tavern, and the strongbox to Jorren.");
  }
  ACT.smith = async () => say('smith', pick(["Fine steel, this. Takes patience to straighten a blade this long.", "A knight's sword, or a great warrior's. I don't ask, and they don't tell.", 'Mind the sparks, Light-Bearer!']));
  ACT.smithyDoor = async () => nar('The weaponsmith works out front today. Blades and armour hang in the window.');
  ACT.myWagonL = async () => think(F().jorrenDone ? "The barrels are delivered. The horses will want the stables soon." : "My wagon, parked outside the tavern. The strongbox is safe in my satchel.");
  ACT.otherWagonL = async () => nar('One of the guild wagons, with the last barrels for the tavern on the back.');
  ACT.yardHorse = async (t) => { const n = t.ent ? t.ent.name : 'The horse'; await nar(F().morning ? `${n} is rested and ready for the road.` : `${n} munches hay in the stable yard, settled for the night.`); };
  ACT.stableDoor = async () => nar(F().gusPaid ? 'Inside, the horses rustle in the straw.' : 'The stables. Gus keeps them spotless.');
  ACT.townsfolk = async (t) => say(t.id, pick(F().morning ? ['Lovely morning for the market!', 'Have you heard the musicians? They sing about Aetheryon. My grandmother sang that song.', 'The jam stall has plum today. Get there before it goes!'] : ["They say a gateway has opened in the Dark Forest. All sorts of creatures coming out of it.", 'The Light-Bearer! Bringing goods from Kraxenville again?', "Lorden's rabbit stew is the best in Lesterfield. Don't tell the inn I said so."]));
  ACT.crewL = async (t) => {
    const f = F(), al = /aldric/.test(t.id), who = al ? t.id : t.id;
    if (!f.tavIntro) return say(who, al ? "The tavern's right there. Let's get these barrels inside." : 'I doubt the barrels will carry themselves.');
    if (!f.cellarDone) return say(who, al ? "Into the corner with the rest of the ale, Light-Bearer." : 'Heavy as anything, these. Mind your back.');
    if (!f.gusPaid) return say(who, al ? (f.jorrenDone ? "When you're ready, we'll take the horses to Gus for the night." : "We'll wait here. Go and see this Jorren, then we'll take the horses to the stables.") : pick(["I doubt I'll ever get used to Lorden's ale.", "Go on, we'll be here."]));
    if (!f.morning) return say(who, al ? "A good day's work. Lesterfield before dark, just like you said." : 'I doubt I will sleep a wink. That deer…');
    if (!f.bookBought) return say(who, al ? "We'll head off once you're done at the market. Kraxenville by midday!" : 'I doubt we will make midday. But go on.');
    return stableEnd();
  };

  // ================================================================ THE TAVERN, THE CELLAR AND JORREN
  async function tavernIntro() {
    const f = F(); if (f.tavIntro) return; f.tavIntro = true; G.refresh();
    await nar('The companions entered the tavern. They heard loud conversations and smelled the aromas of fresh bread, cooked meat and wood smoke. Luminara loved a warm fire, especially during the colder months.');
    await say('lorden', "Ah, the barrels from Kraxenville! Down the cellar steps with them, if you would. The ale corner's at the back.");
    await say('aldric', 'Right you are. Come on, Ron.');
    await think('The cellar steps are in the corner.');
  }
  async function cellarIntro() {
    const f = F(); if (f.cellarIntro) return; f.cellarIntro = true;
    await nar('They met with the tavern keepers and unloaded the final barrels into the wine cellar, beneath the tavern. The cellar was built from cobblestone. It was chilly in the cellar. There was a faint smell of old wood from the beams above.');
    await nar('An assortment of alcoholic beverages was stored in wooden barrels and crates. Expensive wines lined the shelves of a wine rack that covered an entire wall of the room. In the corner of the room, barrels of ale were stored.');
    await say('ronaldC', 'Where do these go, then?');
    await say('aldricC', 'In the corner, with the rest of the ale.');
  }
  ACT.cellarBarrels = async () => {
    const f = F(); if (f.cellarDone) return;
    await G.tip('heave');
    await G.cellarPuzzle();
    f.cellarDone = true; G.sfx('done'); G.addXP(15);   // (no refresh yet: Aldric and Ronald stay for their lines)
    await nar('The crew heaved the heavy barrels over to the corner with the rest of the ale.');
    await say('ronaldC', 'I doubt my back will ever be the same.');
    await say('aldricC', 'You said that in Brushwood, Ron.');
    // Lorden comes down to see, and pays the guild's wage for the delivery
    const lo = G.addNPC({ id: 'lordenC', char: 'lorden', x: 2, y: 3, dir: 'down', name: 'Lorden', color: '#7a3a3a', voice: 0.8 });
    G.sfx('creak'); await G.walk('lordenC', 4, 4, 50);
    await say('lordenC', "All here, and not a drop spilled! The guild's wage for the delivery, with my thanks: six silver.");
    G.addCoins(60); f.wagePaid = true;
    await say('lordenC', 'Come up to the front bench if you need anything.');
    await G.walk('lordenC', 2, 3, 60); G.removeNPC('lordenC');
    if (!f.jorrenDone) await think('Now, the strongbox. Jorren must be somewhere in the tavern.');
    G.refresh();   // Aldric and Ronald have gone back up to the wagons
  };
  ACT.lorden = async () => {
    const f = F();
    if (!f.tavIntro) return tavernIntro();
    if (!f.cellarDone) return say('lorden', "The barrels first, if you please. The cellar steps are in the corner.");
    if (has('strongbox') && !f.askedLorden) {
      f.askedLorden = true;
      await L('This is for Jorren, I have been informed. Where shall I carry it?');
      await nar('Lorden pointed towards the staircase in the corner of the room.');
      return say('lorden', 'Over there. Up the stairs.');
    }
    if (!f.stewEaten) return say('lorden', "Hungry? Sit yourself down by the fire, and the stew will find you.");
    return say('lorden', pick(['Safe travels, Light-Bearer.', "Busy night ahead. It's always busy when the Kraxenville caravan's in.", 'The ale from Kraxenville keeps my regulars very happy.']));
  };
  ACT.maid = async () => say('maid', F().stewEaten ? pick(['Was the stew to your liking?', "We'll have bread out of the oven again soon."]) : "The rabbit stew's hot. Take a seat by the fire, and I'll bring you a bowl.");
  ACT.patrons = async (t) => say(t.id, pick(['…and I said, a gateway? In the Dark Forest? Pull the other one!', 'Shh, the Light-Bearer is here. She goes through that forest all the time.', "A deer walking on two legs? You've had too much ale, friend.", 'To the Kraxenville caravan!']));
  ACT.fireTable = async () => {
    const f = F();
    if (f.stewEaten) return nar('A warm table by the fire. The empty bowl has been licked clean.');
    await nar('Luminara ordered a hearty meal and sat down at a nearby table by the warm fire.');
    const m = G.npc('maid'); if (m) { await G.walk('maid', 5, 6, 50); G.face('maid', 'left'); }
    G.sfx('munch');
    await nar('Luminara saw the kitchen maid approaching her table. She could smell the hot stew that she had ordered. It was a rabbit stew with root vegetables. She relished each mouthful, as she was starving. She had been looking forward to this meal for some time now.');
    f.stewEaten = true; G.S.hearts = G.S.maxHearts; G.hud(); G.refresh(); G.addXP(5);
    if (m) G.walk('maid', 13, 5, 50);
    if (f.jorrenDone && f.cellarDone && !f.gusPaid) { f.lateSaid = true; await nar('It was late afternoon, and there was still time to spare.'); await think('Time to take the horses to the stables for the night. Gus will have the stalls ready.'); }
  };
  async function upstairs() {
    const f = F(); if (f.jroomIntro || !has('strongbox')) return; f.jroomIntro = true;
    G.sfx('creak');
    await nar('Luminara heaved the heavy strongbox up the narrow stairs. Step by step, she heard a creaking of each plank beneath her feet. Once she reached the top of the stairs she met with Jorren. He was seated at a small table, smoking a pipe and organising papers. He looked to be middle-aged.');
  }
  ACT.guestDoor = async () => nar(F().jorrenDone ? 'One of the small guest rooms. The strongbox is inside, locked once more.' : 'The door to one of the small guest rooms.');
  ACT.jorren = async () => {
    const f = F();
    if (f.jorrenDone) return say('jorren', pick(['Take good care of that key, Light-Bearer.', 'The guild master will tell you everything, once you deliver the letter.', 'We trust you, Light-Bearer.']));
    if (!has('strongbox')) return say('jorren', 'I am expecting a delivery from Kraxenville.');
    return jorrenTest();
  };
  USE.jorren = async (item) => { if (item !== 'strongbox' && !isKey(item)) return false; if (F().jorrenDone) return false; await jorrenTest(); return true; };
  async function jorrenTest() {
    const f = F();
    await L('Are you Jorren? I heard that this is a delivery for you.');
    await say('jorren', 'I am, thank you.');
    G.take('strongbox'); G.sfx('door');
    await nar('He stood up, placed his pipe down upon the table, then took the chest to one of the small guest rooms.');
    await say('jorren', 'You have the key?');
    await L('I do. Here it is.');
    G.sfx('magic');
    await nar('Luminara opened her satchel. Luminara stared at the key in disbelief. The key had changed shape. Previously, it had been round at the top with a jagged edge, but it had morphed into what appeared to be a square key with softer edges.');
    G.take('guildKey', true); G.give('squareKey'); journalAdd('keyShape');
    await nar('She handed the key to Jorren. He used it to unlock the chest and open it. Inside of it were metal pieces. All sorts of scrap pieces. It didn\'t seem to be of any value.');
    await say('jorren', 'You have passed the test. Well done.');
    await say('jorren', 'The simple test was that you delivered the chest safely without opening it. See, I left a hair in the side here so that if anyone opened it, then it would break, or fall out. I would know if someone had tampered with the chest.');
    await nar('Luminara was surprised.');
    if (f.tempted) await think("*I'm so glad I never gave in and opened it.*");
    await say('jorren', 'Now, your next task is to deliver this letter to the guild master in Kraxenville.');
    G.give('letter');
    await think('*What test? What quest? Am I going to be asked to do something important?*');
    await say('jorren', 'You will be notified of the quest once you return to the guild master. We trust you, Light-Bearer.');
    await nar('Jorren closed the chest and locked it. He returned the magical key to Luminara.');
    await say('jorren', "As this key nears magical objects it will change shape. I don't know all of its secrets, but I do know that it will be useful to you on your quest. Take good care of it. Once you've completed the quest, return the key to the guild master.");
    await say('jorren', 'I wish you the best in your travels, Luminara. Have a nice day.');
    await L('You, too. And thank you for the key.');
    f.jorrenDone = true; journalAdd('jorren'); G.addXP(25);
    await think('*A quest. How exciting!*');
    if (!f.stewEaten) await think("And now, I'm starving. Something hot by the fire downstairs, I think.");
  }

  // ================================================================ THE STABLES: GUS
  async function gusHello() {
    const f = F(); if (f.gusMet) return; f.gusMet = true;
    await say('gus', 'Well, hello there, Luminara!');
    await nar('The stablemaster held a pitchfork in his hands as he shovelled hay for the horses. Augustus had a rough-looking beard and wore a white cotton tunic, a dirty brown leather apron, and a leather belt with hooks. His hands were calloused from years of hard labour.');
    await L("It's good to see you again, Gus.");
    await nar('His full name was Augustus, but formalities were unnecessary between the two of them. They had been friends since childhood. Augustus moved from Kraxenville when his parents began working at the stables in Lesterfield, but Luminara kept in touch with him throughout their youth.');
    await nar('They used to play ball together, and a game called "touch", where one person would run while the other tried to tag them.');
    journalAdd('gus');
  }
  ACT.gus = async () => {
    const f = F();
    if (f.morning) { if (f.bookBought) return stableEnd(); return say('gus', pick(['Morning, Luminara! The horses are rested and ready whenever you are.', 'Off to the market first? Aldric and Ronald will keep the wagons warm.'])); }
    if (f.gusPaid) return say('gus', pick(["The horses are settled for the night. Off to the inn with you!", "Sleep well, Luminara. I'll see you in the morning."]));
    await gusHello();
    if (!delivered(G.S)) {
      await L("We've a delivery to finish at the tavern first. We'll bring the horses over after.");
      return say('gus', "I'll have the stalls ready for them.");
    }
    return stableHorses();
  };
  async function stableHorses() {
    const f = F();
    await G.fade(true, 600);
    f.gusPaid = true; G.refresh();   // the horses and wagons are now in the yard
    G.addNPC({ id: 'ronaldS', char: 'ronald', x: 40, y: 27, dir: 'right', name: 'Ronald', color: '#7a5a3a', voice: 0.7 });
    G.addNPC({ id: 'aldricS', char: 'aldric', x: 40, y: 28, dir: 'right', name: 'Aldric', color: '#3a6a9a', voice: 1.05 });
    await G.wait(200); await G.fade(false, 600);
    await nar((f.lateSaid ? '' : 'It was late afternoon, and there was still time to spare. ') + 'The companions made their way to the Lesterfield Inn Stables to leave the horses overnight.');
    await say('ronaldS', 'The horses have been fed and need only a place to stay for the night.');
    await say('gus', 'Thanks for letting me know. Hey, I am sure you have heard about the new mysterious creatures that have spontaneously appeared in the Dark Forest. What have you seen while you have journeyed through there?');
    await L("Well, there was, in fact, some creature that looked like a deer that was up on its hind legs and walking. I don't know what kind of creature it is, but it's not local to the area. Have you ever seen a creature like it?");
    await say('gus', "That is peculiar. Rumours have it that these creatures have exited from a gateway. That's probably where it has come from.");
    await L('Perhaps you are right, dear Gus. I know the ways of the Dark Forest, but this is a new mystery to me.');
    await say('gus', "I'll see you tomorrow, then. That will be three silver coins, thank you.");
    if (pay(30)) await nar('Luminara gave Augustus his coins and the crew departed from the stables. They headed next to the Lesterfield Inn.');
    else { await say('gus', "Short? Pay me what you can, and the rest next time. I know you're good for it."); await nar('The crew departed from the stables, and headed next to the Lesterfield Inn.'); }
    G.removeNPC('ronaldS'); G.removeNPC('aldricS');
    G.refresh(); G.addXP(10);
    finishQuest('delivery'); startQuest('inn');
    G.music('dawn');
    await nar('It was now early evening, and the companions were getting tired as daylight began to fade into night.');
  }

  // ================================================================ THE INN: GWENDOLYN
  async function innArrive() {
    const f = F(); if (!f.gusPaid || f.innIntro) return; f.innIntro = true;
    G.sfx('creak');
    await nar('Luminara, Aldric and Ronald wandered towards the Lesterfield Inn, with Luminara carrying her lantern. They strolled along the road and approached the wooden door to the Lesterfield Inn. As Luminara opened the door she heard a creaking sound.');
    await nar('She crossed the room and over to the front bench. Aldric and Ronald were not too far behind her. They were chatting.');
  }
  async function gwenHello() {
    const f = F(); if (f.gwenMet) return; f.gwenMet = true;
    await nar('{friend} stood there beaming at the front bench, her smile grew from ear to ear. Luminara and {friend} were dear friends. They had first met during one of Luminara\'s earlier travels to Lesterfield. It was around that time that Luminara began working for the Kraxenville Guild.');
    await nar('{friend} had a soft, kind-hearted personality that could not be forgotten. Luminara noticed how she would always play with her hair as she spoke. Her hair was as golden as the sun. It was long and incredibly smooth. Her eyes were blue like the ocean, and her smile was enchanting.');
    await L('How are you, Gwen?');
    G.emote('luminara', '♥'); G.emote('gwen', '♥');
    await say('gwen', 'I am very well, and you?');
    await L('I am fine. But there have been rumours of strange happenings in the Dark Forest. Have you heard of the magical gateway?');
    await say('gwen', 'Of course I have. It has been all over town since yesterday. I would love to go on an adventure with you sometime to explore the forest, because you know how much I enjoy mysteries and magic. We could find if this gateway is genuinely real.');
    await say('gwen', 'Were there many travellers on the road?');
    await L("Not that I saw. Just us and perhaps another carriage along the way. We can definitely explore the forest together one day, but first I need to bring the wagons to the Merchants' Guild in Kraxenville.");
    journalAdd('gwen');
  }
  ACT.gwen = async () => {
    const f = F();
    if (f.gwenBye) return say('gwen', pick(['Safe travels, Luminara!', "Don't forget our adventure!"]));
    if (f.morning) return gwenGoodbye();
    if (f.innBooked) {
      if (f.guideRead && !f.dinnerEaten) return dinner();
      if (f.dinnerEaten) return say('gwen', pick(['Sleep well, Luminara.', "Is your room comfortable? The books on that shelf have been there for years. Nobody else ever reads them."]));
      return say('gwen', "Settle in and have a good read. I'll keep the kitchen open for you.");
    }
    await gwenHello();
    if (!f.gusPaid) { await L("I'll see to the horses first. Gus will have them for the night."); return say('gwen', "Then come back after, and I'll have a room ready for you."); }
    await say('gwen', 'Would you like to book a night here? I assume that is why you have come.');
    await L('Yes, we will. Just one night, as we have to return to the Kraxenville Guild by midday.');
    await say('gwen', 'That will be one silver coin, thank you.');
    await nar('Luminara opened her coin purse and looked for a silver coin to give to {friend}.');
    if (pay(10)) await L('Here. One silver coin.');
    else await say('gwen', "Oh, Luminara, put your purse away. You can pay me next time.");
    f.innBooked = true;
    await nar('{friend} led her to the guest room.');
    await G.fade(true, 500); G.loadMap('lroom', 'door'); await G.wait(150); await G.fade(false, 500);
    await settleIn();
  };
  async function settleIn() {
    const f = F(); if (f.lanternOnTable || f.settled) return; f.settled = true;
    G.addNPC({ id: 'gwenR', char: 'friend', x: 6, y: 6, dir: 'up', name: 'Gwendolyn', nameFn: true, color: '#3a7ad8', voice: 1.3 });
    await say('gwenR', 'Here is your lovely room.');
    await nar('Luminara entered. There was a small table off in the corner. She walked over to it and placed her lantern down.');
    G.take('lanternLit', true); f.lanternOnTable = true; G.refresh();
    await nar('There was a small library of old books on a shelf in the room. As Luminara was an avid reader, she was keen to look at what had been placed there.');
    await say('gwenR', 'Enjoy your stay. Is there anything you need from me while I am here?');
    await L(f.stewEaten ? "Nothing for the moment, thank you, but I will have a hot meal later in the evening. Perhaps I'll order something light, as I've eaten recently." : 'Nothing for the moment, thank you, but I will have a hot meal later in the evening.');
    await say('gwenR', "Anything for you, Luminara. I'll make sure the kitchen is still open for when you are ready to eat.");
    await nar('{friend} returned to her post down the stairs and served other guests.');
    G.removeNPC('gwenR');
  }
  async function dinner() {
    const f = F();
    await say('gwen', f.stewEaten ? 'Something light, as promised!' : "You must be starving. Sit yourself down!");
    G.sfx('munch');
    await nar(f.stewEaten ? '{friend} brought her a bowl of soup and a slice of warm bread. She ate.' : '{friend} brought her a hot bowl of stew and a slice of warm bread. She ate.');
    f.dinnerEaten = true; G.S.hearts = G.S.maxHearts; G.hud();
    await think('Now back to my room to read some more. I do love to learn.');
  }
  ACT.innGuest = async () => say('guest1', pick(['The stew here is lovely, but the company is better. {friend} knows everyone!', 'Are you the Light-Bearer? My cousin says you know every path in the Dark Forest.']));

  // ================================================================ YOUR ROOM: BOOKS, THE BOOK OF AETHERYON, KALORA'S MAP
  ACT.bookshelf = async () => {
    const f = F();
    if (f.slept && !f.bookShelved) return f.mapFound ? think('The Book of Aetheryon belongs back here, once the map is back inside it.') : think('Oh! I forgot to put The Book of Aetheryon back on the shelf. It is still on the table.');
    const opts = [['Masters of the Dragons', readDragons], ['Needlepoint and Embroidery', readNeedle], ['Survival Guide to the Dark Forest', readGuide]];
    if (f.dinnerEaten && !f.aethRead) opts.push(['The Book of Aetheryon, Part I', readAeth]);
    const c = await G.choice('luminara', '*A small library of old books. Which shall I read?*', [...opts.map(o => o[0]), 'None for now']);
    if (c < opts.length) await opts[c][1]();
  };
  function goodReadCheck() { const f = F(); startQuest('goodRead'); if (f.readDragons && f.readNeedle && f.guideRead) finishQuest('goodRead'); }
  async function readDragons() {
    const f = F();
    await nar('One of the books read: Masters of the Dragons. It sounded quite whimsical, and she wondered if it was a fictional novel.');
    if (!f.readDragons) {
      await nar('It told of dragon masters in the mountains of Vosmos, who could calm a dragon with a quiet word and a steady hand.');
      f.readDragons = true; journalAdd('bookDragons'); goodReadCheck();
    }
  }
  async function readNeedle() {
    const f = F();
    await nar('She selected another book: Needlepoint and Embroidery. It did not interest her very much…');
    if (!f.readNeedle) {
      await nar('…but one page made her stop: a pattern of little leaves, just like the embroidery her mother had stitched along the hood of her cloak.');
      G.emote('luminara', '♥');
      f.readNeedle = true; journalAdd('bookNeedle'); goodReadCheck();
    }
  }
  async function readGuide() {
    const f = F();
    if (f.guideRead) return nar('Survival Guide to the Dark Forest. She had learned much from it already.');
    await nar('She found another book: Survival Guide to the Dark Forest. That seemed more her kind of book.');
    await nar('She sat in a chair and began reading…');
    await G.fade(true, 900); await G.wait(500); await G.fade(false, 900);
    await nar('It had been many hours since she began reading the Survival Guide. It was dinner time, so she closed the heavy book and placed it back on the shelf. She had learned much about surviving in the Dark Forest. She hoped she would be prepared for anything coming her way.');
    f.guideRead = true; journalAdd('bookGuide'); G.addXP(10); goodReadCheck();
    await think('Dinner time. Downstairs, then.');
  }
  async function readAeth() {
    const f = F();
    await nar('She opened a book: The Book of Aetheryon, Part I. She turned the first few pages, which were stained and worn. As it was darker now, Luminara used her lantern to see. The title of the first chapter read: The Essence of Aetheryon. She continued reading…');
    G.music('wonder');
    await nar('The Book of Aetheryon explained the mythology and religion of Aetheryon. Aetheryon was spoken of throughout the lands but never seen. He was the great spirit who was known to be the bringer of life. Many claimed he was a spirit who took the form of a mighty black dragon who resided in the high heavens.');
    await nar('There were other stories that were spoken about Aetheryon, saying that he was once everything, and everything was once Aetheryon. It was said he divided himself to form the first being and, from there, created all that exists in the realm.');
    await nar("Luminara didn't believe any of the legends but still enjoyed a good read, so she continued turning the pages.");
    f.aethRead = true; G.refresh(); journalAdd('aetheryon'); G.addXP(5);
    G.music('dawn');
    await think("It's late. Time for bed.");
  }
  ACT.innBed = async () => {
    const f = F();
    if (!f.innBooked) return nar('A soft, clean bed.');
    if (f.morning) return nar('The bed is neatly made. Time to start the day.');
    if (!f.slept) {
      if (!f.guideRead) return think("It's still early. I'd love to read something first.");
      if (!f.dinnerEaten) return think("Not before dinner! Gwen's keeping the kitchen open for me.");
      if (!f.aethRead) return think("Just a little more reading first. I do love to learn.");
      return sleepNight();
    }
    if (has('kaloraMap') || has('mapPaper')) return think("That map isn't mine to take. It belongs back in the book.");
    if (!f.mapFound) return think('I forgot to put The Book of Aetheryon back on the shelf. It is still on the table.');
    if (!f.mapCopied) return think("I'd love a copy of that map before I go back to sleep.");
    if (!f.bookShelved) return think('First, the book goes back on the shelf, where it belongs.');
    return sleepMorning();
  };
  async function sleepNight() {
    const f = F();
    await nar('When she had finished reading the chapter, she closed the book, lay in bed, and fell fast asleep.');
    await G.fade(true, 1200); G.music('wonder');
    f.slept = true; G.loadMap('lroom', 'bed'); G.refresh();
    await G.wait(900); await G.fade(false, 1200);
    await nar('In the middle of the night, Luminara awoke and hopped out of bed. She had forgotten to put The Book of Aetheryon back on the shelf.');
  }
  async function sleepMorning() {
    const f = F();
    await nar('She placed the copied map in her satchel, returned to bed, and slept until morning.');
    await G.fade(true, 1400); G.music('dawn');
    f.morning = true; f.playerSprite = 'luminaraTangled'; G.loadMap('lroom', 'bed'); G.refresh(); G.hud();
    G.sfx('tweet'); await G.wait(800); await G.fade(false, 1400);
    await nar("It was early morning, and Luminara's hair was knotted and tangled.");
    await think('Oh dear. I can\'t go anywhere looking like this!');
  }
  ACT.aethBook = async () => {
    const f = F();
    if (!f.slept) return nar('The Book of Aetheryon, Part I. Stained and worn.');
    if (!f.mapFound) {
      await nar('She went to grab it, but there was a piece of paper between the middle pages. She wondered what was written on it, so she opened the bookmarked pages and held the paper in her hand.');
      await nar('It was a map. The map had a signature at the bottom. It appeared to be Kalora.');
      G.give('kaloraMap'); f.mapFound = true;
      await think('*Who was Kalora? Why would someone hide a map in this book? Perhaps it leads somewhere magical. Maybe they accidentally left it behind. Who knows?*');
      await nar('The map led into the Dark Forest, where travellers rarely ventured. Although she was tired, Luminara wanted to discover what it revealed. She decided she would take a copy of the map and leave the original in the book.');
      journalAdd('kalora');
      return;
    }
    if (!f.mapCopied) return think('First, a copy of the map. There are letter-writing tools and paper on the table.');
    if (!f.mapReturned) { if (has('kaloraMap')) return returnMap(); return think('The map goes back between the middle pages.'); }
    if (!f.bookShelved) {
      await nar('She placed the book back on the shelf.');
      f.bookShelved = true; G.refresh(); G.addXP(10);
      return think('Now, back to bed.');
    }
  };
  USE.aethBook = async (item) => { if (item !== 'kaloraMap' && item !== 'mapPaper') return false; if (!F().mapCopied) { await think('First, a copy of the map.'); return true; } await returnMap(); return true; };
  async function returnMap() {
    const f = F();
    G.take('kaloraMap', true); G.take('mapPaper', true);
    await nar('When she had finished, she returned the map to the book.');
    f.mapReturned = true;
    await think('And now the book goes back on the shelf.');
  }
  // The book, the paper and the lantern all sit on this small table, so whichever a player clicks (or walks up to and
  // presses the button at), the table does what comes next with the things on it.
  ACT.roomTable = async () => {
    const f = F();
    if (f.morning && f.lanternOnTable) return ACT.roomLantern();
    if (f.slept && !f.morning && !f.mapFound) return ACT.aethBook();
    if (f.mapCopied && !f.bookShelved) return ACT.aethBook();
    if (f.mapFound && !f.mapCopied && has('mapPaper')) return USE.roomLantern('mapPaper');
    if (f.mapFound && !f.mapCopied && !has('paper') && !has('mapPaper')) {
      await nar('There were letter-writing tools and paper on the table in her room, so she could draw a copy of the map to bring with her.');
      G.give('paper'); G.refresh(); return;
    }
    await nar(f.slept && !f.morning ? 'Letter-writing tools, and the lantern glowing softly.' : 'A small table in the corner, with letter-writing tools and paper.');
  };
  ACT.roomLantern = async () => {
    const f = F();
    if (f.morning) { f.lanternOnTable = false; G.give('lanternLit', true); G.refresh(); G.sfx('pick'); return think('My lantern. I never go anywhere without it.'); }
    if (f.mapFound && !f.mapCopied) return think('If I held the map up to the glass, the light would shine right through it…');
    return nar('Your lantern, glowing softly on the table.');
  };
  async function traceMap() {
    const f = F();
    G.take('kaloraMap', true); G.take('paper', true); G.take('mapPaper', true);
    G.sfx('swish');
    await nar('She held the original map against the glass of her lantern and carefully drew the path she needed to take to reach the destination.');
    G.give('mapCopy'); G.give('kaloraMap', true); f.mapCopied = true; G.refresh(); G.addXP(15);
  }
  USE.roomLantern = async (item) => {
    if (item === 'mapPaper') { await traceMap(); return true; }
    if (item === 'kaloraMap') { if (has('paper')) { await traceMap(); return true; } await think('The light shines through the old paper. With a fresh sheet over it, I could trace the path.'); return true; }
    if (item === 'paper') { await think(has('kaloraMap') ? 'The map goes behind the paper, against the glass.' : 'Nothing to trace yet.'); return true; }
    return false;
  };
  USE.roomTable = async (item) => (F().mapCopied && (item === 'kaloraMap' || item === 'mapPaper')) ? USE.aethBook(item) : USE.roomLantern(item);
  COMBOS['kaloraMap+paper'] = async () => { G.take('kaloraMap', true); G.take('paper', true); G.sfx('combine'); G.give('mapPaper', true); G.notice('Laid the paper over the <b>map</b>', 'kaloraMap', { kind: 'item', desc: ITEMS.mapPaper.desc }); await think("In this dim light, I can't see the lines through the paper. I need light behind it."); };
  SELF.kaloraMap = async () => think('The path winds deep into the Dark Forest. And that signature: Kalora.');
  SELF.mapCopy = async () => think('My copy of the hidden map. It leads into the Dark Forest, where travellers rarely venture.');
  SELF.comb = async () => {
    const f = F();
    if (!f.morning || f.hairBraided) return think('My hair is neatly braided.');
    await nar('She took a comb from her satchel. She always came prepared. She spent some time braiding her hair.');
    f.hairBraided = true; delete f.playerSprite; G.hud(); G.sfx('swish');
    if (f.lanternOnTable) await think("Much better. Now, my lantern, and I'm ready.");
  };
  SELF.letter = async () => think('Sealed with red wax, for Guild Master Henry. I mustn\'t open it.');
  SELF.plumJam = async () => think("I'll save it for later. Plum jam makes any supper better.");
  async function gwenGoodbye() {
    const f = F();
    await nar('After having something quick to eat, she made sure to say goodbye to her friend.');
    G.sfx('munch');
    await L('Thank you for everything, Gwen.');
    await say('gwen', "Come back soon. And don't you forget: one day, an adventure in the forest, you and me!");
    G.emote('luminara', '♥'); G.emote('gwen', '♥');
    await nar('She gave {friend} a warm hug.');
    f.gwenBye = true; G.S.hearts = G.S.maxHearts; G.hud();
    finishQuest('inn');
    await think("I'll go straight to the stables after the market, to meet Aldric and Ronald and bring the wagons home.");
  }

  // ================================================================ MARKET MORNING
  async function marketMorning() {
    const f = F(); if (!f.morning || f.marketIntro) return; f.marketIntro = true;
    f.playerSprite = 'luminaraHood'; G.hud();
    await nar("Luminara stepped outside the warm and cosy inn into the brisk air. She pulled her cloak's hood over her head and put on her woollen gloves. She strolled through the crowded street, walking beneath the overhanging buildings. The path was laid with smooth, light-grey cobblestone.");
    G.sfx('tweet');
    await nar('There were young children running around the market square, and the families who lived in Lesterfield were out and about, enjoying the beautiful morning. There were birds flying overhead and sounds of music being played by the local musicians.');
    G.sfx('lute');
    await nar('She heard the music and listened to the lyrics. They sang songs about the ancient spirits, the dragons, and something about Aetheryon, which she had read about the previous night.');
    startQuest('market');
  }
  const VERSES = [
    ['musicA', 'verse1', '♪ Before the hills, before the sea, before the first leaf on the first tree, there was Aetheryon, and all was he… ♪'],
    ['musicB', 'verse2', '♪ He split himself, the old tales say, to light the night and wake the day; the ancient spirits found their way… ♪'],
    ['musicC', 'verse3', '♪ High in the heavens, black of wing, the mighty dragon, spirit king. So sing, Lesterfield, sing! ♪'],
  ];
  ACT.musician = async (t) => {
    const f = F(), v = VERSES.find(v => v[0] === t.id); if (!v) return;
    G.sfx('lute'); startQuest('song');
    await say(v[0], v[2]);
    if (!f[v[1]]) {
      f[v[1]] = true; G.addXP(3, true);
      const n = VERSES.filter(v => f[v[1]]).length;
      if (n === 3) { journalAdd('songAeth'); finishQuest('song'); await think('The whole song of Aetheryon! Just like the book said: once everything, and everything was once Aetheryon.'); }
      else await think(n === 1 ? 'A verse about Aetheryon! The other musicians must sing the rest.' : 'Another verse. One more to go.');
    }
  };
  ACT.lkids = async (t) => say(t.id, pick(["Tag! You're it! We're playing touch!", "You can't catch me!", 'Bea always wins at touch. It isn\'t fair!']));
  ACT.trinketStall = async () => {
    const f = F();
    if (!f.helenaMet) return trinketScene();
    await say('trinket', pick(['Necklaces, bracelets, luminous rocks! Something with meaning, perhaps?', 'That blue stone you wear, a family piece? It is beautiful.']));
  };
  let trinketBusy = false;
  async function trinketScene() {
    const f = F(); if (f.helenaMet || trinketBusy) return; trinketBusy = true;
    await nar('She continued walking until she saw a stall that sold little treasures, such as necklaces, bracelets, and luminous rocks. As Luminara was a practical woman, she didn\'t ever see the need to buy jewellery unless they had a purpose.');
    await nar('She only ever wore a blue stone necklace, which was a keepsake from her mother. She was searching for something worth spending her money on, something that might hold special meaning for her. Perhaps something magical.');
    journalAdd('necklace');
    const p = G.player, h = G.addNPC({ id: 'helenaM', char: 'helena', x: Math.round(p.x / 16) + 2, y: Math.round(p.y / 16) + 2, dir: 'up', name: 'Helena', color: '#2a6a4e', voice: 1.25 });
    G.face('luminara', 'up');
    await G.walk('helenaM', p.x / 16 - 0.5, p.y / 16 + 0.6, 110);
    G.sfx('pop'); G.emote('luminara', '!');
    await nar('As she looked at the stones, a woman by the name of Helena came rushing over to Luminara and gave her a great big hug from behind, startling her. Luminara spun around.');
    G.face('luminara', 'down'); G.face('helenaM', 'up');
    await L('Why, hello there, Helena.');
    await say('helenaM', 'Hello. Did I scare you?');
    await nar('Helena chuckled.');
    await L('Yes, you did, a little. How are you this morning?');
    await say('helenaM', 'Excellent! Hey, I met this lady who tells your fortune. She\'s over here. Come and see. Maybe you can have your fortune read. She does palm readings, tea-leaf readings, and stone readings.');
    f.helenaMet = true; G.refresh(); startQuest('beatrice');
    if (f.beatriceDone) {
      await L("I've already had my cards read this morning! A man who will lead me through a dangerous place, she said.");
      await say('helenaM', 'How exciting! And a little bit spooky.');
      G.removeNPC('helenaM'); G.setParty(helenaParty()); return;
    }
    const c = await G.choice('luminara', '*Have your fortune read?*', ["I'm not really a believer in all those things, but okay, let's see what she has to say.", 'Maybe a little later, Helena.']);
    G.removeNPC('helenaM'); G.setParty(helenaParty());
    if (c === 0) { await nar('She followed Helena to see Madame Beatrice.'); await G.walk('luminara', 28, 19, 80); G.face('luminara', 'up'); await fortune(); }
    else await say('helena', "She's at the stall with the purple awning, whenever you're ready!");
  }
  const helenaParty = () => [{ id: 'helena', char: 'helena', kind: 'human', name: 'Helena', color: '#2a6a4e', voice: 1.25, gap: 22 }];
  ACT.helena = async () => say('helenaL', pick(['So many books! I could stay here all morning.', 'Look at this one: The Hedgehog Who Wanted Wings. Ha!']));
  ACT.beatrice = async () => { if (F().beatriceDone) return say('beatrice', pick(['The cards have spoken, dear.', 'Keep an eye out for that man, Light-Bearer.'])); await fortune(); };
  async function fortune() {
    const f = F(), withHelena = !!G.followers.find(x => x.id === 'helena');
    await nar('She approached the stall where the old woman was sitting. Madame Beatrice had a cloth draped over the table in front of her and a deck of cards beside her. She had a black crow perched on her shoulder. She was adorned with silver jewellery: necklaces, bracelets, and earrings. A strong scent of floral perfume came from the stall.');
    G.sfx('caw');
    if (withHelena) await say('helena', 'This is my friend Luminara. She would like to have her fortune read today.');
    await nar('The old woman studied Luminara with interest. She scanned her, and spoke with a crackled voice.');
    await say('beatrice', 'You are Luminara, the Light-Bearer?');
    await L("Yes, that's me.");
    await say('beatrice', 'And you would like me to tell you your fortune? Would you prefer the cards or a palm reading?');
    const c = await G.choice('luminara', '*Luminara thought for a moment.*', ['I would like the cards, please.', 'Not today, thank you.']);
    if (c !== 0) return say('beatrice', 'The cards will wait for you, dear. They always do.');
    startQuest('beatrice');
    await say('beatrice', 'That will be one silver coin.');
    await nar(withHelena ? "That seemed to be quite expensive, but Helena had insisted, and Luminara's curiosity got the better of her." : "That seemed to be quite expensive, but Luminara's curiosity got the better of her.");
    if (!pay(10)) await say('beatrice', 'Your purse is light, dear. Never mind. The crow likes you.');
    G.sfx('swish');
    await nar('So the old woman picked up her deck of cards and began shuffling them swiftly. She placed three cards on the mat in front of her, with the deck beside her.');
    await say('beatrice', 'Now, there are three readings here. One will tell your past, another your present, and the other your future.');
    await nar('Madame Beatrice flipped over the cards to reveal what was on them. She then examined the cards closely.');
    await say('beatrice', 'Hmmm. Let me see here.');
    await nar('Luminara waited patiently as the woman took her time reading the cards.');
    await say('beatrice', 'Ah yes, of course! You have a relative who passed away, and they were very close to you. I see your present is… very positive, and it seems you are eager and busy getting things done. And lastly, your future.');
    await nar('She paused for a moment and took her time before continuing.');
    G.sfx('caw');
    await say('beatrice', 'You will meet a man, and he will lead you through a dangerous place. Keep an eye out for this man, and when you meet him, make sure you are prepared for wherever he takes you.');
    await nar("The reading seemed very general for her past and present readings but was oddly specific for the future reading. Luminara knew many men and often ventured into dark and mysterious places, such as the Dark Forest, so the reading wasn't entirely inaccurate. Even so, she remained sceptical. She thanked Madame Beatrice for her time and walked onward.");
    f.beatriceDone = true; journalAdd('fortune'); finishQuest('beatrice');
  }
  ACT.jamStall = async () => {
    const f = F();
    if (f.jamBought) return say('jamseller', pick(['Enjoy that plum jam, love!', "Blackberry's back next week, if you're passing."]));
    await nar('There was a stall that sold jams and conserves. They had beeswax covering the glass jars.');
    startQuest('jam');
    const c = await G.choice('luminara', '*Jars of every colour.*', ['Have you any blackberry jam?', 'Just looking, thank you.']);
    if (c !== 0) return;
    await say('jamseller', "Sold out, I'm afraid! The blackberry always goes first.");
    await L("Then plum, please. It's my second favourite.");
    await say('jamseller', 'Three copper, love.');
    if (!pay(3)) await say('jamseller', "Oh, take it. You can owe me next time you're through.");
    G.give('plumJam'); f.jamBought = true;
    await nar('She purchased a jar and carried it along with her lantern.');
    finishQuest('jam');
  };

  // ================================================================ THE ENCHANTED LIBRARY
  async function libNotice() {
    const f = F(); if (f.libNoticed || !f.helenaMet) return; f.libNoticed = true; G.refresh();
    await nar('When they were finished browsing, they began retracing their steps. Luminara noticed a second-hand bookshop she had walked past and missed. She drew closer to the bookshop.');
    await nar('It said on the sign: The Enchanted Library.');
  }
  ACT.libDoor = async () => {
    const f = F();
    if (!f.morning || !f.helenaMet) return nar('A dusty shop window, piled high with old books.');
    if (!f.libNoticed) await libNotice();
    return G.go('library', 'door');
  };
  async function libraryIn() {
    const f = F(); if (f.libVisited) return; f.libVisited = true;
    await nar("She went through the books, one after the other. She couldn't find one that interested her.");
  }
  ACT.libShelf = async () => nar(pick(['Second-hand books, one after the other. Nothing catches her eye.', 'A Field Guide to Wockville Mushrooms. Hmm, maybe not.', 'Poems about the sea, by somebody who had clearly never seen it.']));
  ACT.bookkeeper = async () => {
    const f = F();
    if (!f.libTalk) {
      f.libTalk = true;
      await say('bookkeeper', 'Luminara, I have heard all about you from Jorren. I am glad you have come to pay a visit here. How are you?');
      await L('I am well, and you?');
      await say('bookkeeper', "I'm fine. Have you met with Jorren recently? I heard he has a quest for you.");
      await L('I have. I am still unsure what the quest is about, though.');
      await say('bookkeeper', "It's a journey into the Dark Forest, I have heard. Here, I have something to offer you, if you are looking for a unique book. I was given this book from a merchant a few days ago. I understand you are a trustworthy and responsible person, so I think this book might have a safe, new home.");
      await say('bookkeeper', 'The previous owner was travelling south from Vosmos. She said she required coin to travel west through the Dark Forest. I purchased the book from her and she went on her way without saying a word. I cannot seem to open this book, as I have not the key.');
      return;
    }
    if (!f.bookOpened) return say('bookkeeper', 'Such a shame. A book nobody can open is a book nobody can read.');
    if (!f.bookBought) return buyBook();
    return say('bookkeeper', pick(['Look after that book. It was meant for you.', 'And remember: show that key to no one!']));
  };
  ACT.lockedBook = async () => {
    const f = F();
    if (f.bookOpened) return nar('The little leather book, unlocked. A cross with a soft sky-blue agate stone at its centre, surrounded by a green wreath.');
    await nar('A small leather-bound book with a lock. The bookkeeper cannot open it.');
    if (!f.libTalk) return ACT.bookkeeper();
  };
  USE.lockedBook = async (item) => { if (!isKey(item)) return false; await openBook(); return true; };
  USE.bookkeeper = USE.lockedBook;
  async function openBook() {
    const f = F(); if (f.bookOpened) return;
    if (!f.libTalk) { f.libTalk = true; await say('bookkeeper', "Ah, Luminara! Jorren told me all about you. This book came from a merchant travelling south from Vosmos. I cannot open it, as I have not the key."); }
    await L('I have a key, here, let me see if I can open it.');
    G.sfx('magic');
    await nar('She took the magical key from her satchel. As the key neared the lock, it changed shape once more and unlocked the sacred book.');
    G.take(KEY(), true); G.give('leafKey');
    await say('bookkeeper', 'Look at that! Where did you find a magical key like that? Make sure not to show anyone this key! This book has been waiting for someone special to come and read it. I see the book was meant for you.');
    await nar('The book appeared to be smaller in size. It was leather-bound. The symbol in the middle was a cross with a soft sky-blue agate stone at its centre. It was surrounded by a green wreath.');
    f.bookOpened = true; journalAdd('agateBook');
    if (G.npc('helenaL')) {
      await nar('Helena had been busy reading the book covers in one of the piles over near the shopfront window. She overheard the conversation and came over to listen.');
      await G.walk('helenaL', 9, 5, 70);
      await say('helenaL', 'What is this I hear about a magical key? Please, let me see.');
      await nar("Helena's eyes opened wide with eager excitement. Luminara showed her the key in her hand and explained how it had been used to open the strongbox the previous day.");
      await say('helenaL', 'What an incredible find! You are a lucky woman to have such a prized possession.');
      await L('Thank you very much.');
    }
    G.refresh(); G.addXP(15);
    await say('bookkeeper', "It's yours for one silver coin, if you would like it.");
  }
  async function buyBook() {
    const f = F();
    const c = await G.choice('luminara', '*The little leather book with the sky-blue agate.*', ['Buy the book (1 silver)', 'Not just yet']);
    if (c !== 0) return say('bookkeeper', "Take your time. It isn't going anywhere without you.");
    if (!pay(10)) await say('bookkeeper', 'Keep your coins. The book chose you, not your purse.');
    f.bookBought = true; G.refresh();
    await nar('Luminara then purchased the book, not knowing what was inside, and carried it with her lantern. She tried to fit it into her satchel, but there wasn\'t enough room. As her hands were quite full, she asked her friend to help carry the book to the stables with her.');
    if (f.helenaMet) { await L('Helena, would you carry it for me, as far as the stables?'); await say('helenaL', 'I would be honoured!'); }
    G.removeNPC('helenaL');
    G.addXP(10);
  }

  // ================================================================ THE END OF CHAPTER TWO: THE STABLES
  let ending = false;
  async function stableEnd() {
    const f = F(); if (f.ch2Done || !f.bookBought || ending) return; ending = true;
    await nar('Luminara and Helena arrived at the stables.');
    await say('gus', 'Morning, Luminara! The horses are rested and ready.');
    await say('aldricY', "There you are! Ready to head home?");
    await say('ronaldY', 'I doubt we will make it by midday.');
    await say('aldricY', 'We will if we leave now.');
    f.ch2Done = true; G.S.chapterDone = Math.max(G.S.chapterDone || 0, 2); delete f.playerSprite;
    finishQuest('market'); G.setParty([]);
    await G.fade(true, 1200);
    await nar('End of Chapter Two', { big: true });
    G.save();
    await G.chapterSummary(STORY.summaryHTML(G.S, 2));
    const next = STORY.nextChapter(2);
    if (next) { G.S.chapter = 3; G.save(); await nar('Next: Chapter Three — The Quest', { big: true }); }
    else await nar('Next: Chapter Three — The Quest\n(coming soon)', { big: true });
    G.showCredits([
      '#Luminara the Light-Bearer', 'Chapter Two', '', '',
      '#Story & World', 'Lisa', '', '',
      '#Made with love by', 'Dad', '', '',
      '#Starring', 'Luminara, the Light-Bearer', 'Aldric & Ronald', 'Lorden of the Lesterfield Tavern', 'Jorren', 'Augustus "Gus", the stablemaster', 'Gwendolyn of the Lesterfield Inn', 'Helena', 'Madame Beatrice (and her crow)', 'The bookkeeper of the Enchanted Library', 'The musicians of Lesterfield', 'a lumina, two owls,', 'and something walking upright…', '', '',
      `#Your journey`, `Level ${G.S.lvl} · ${G.S.xp} experience`, '', '',
      '#Played by', G.S.playerName || '', '', '', '#To be continued…', 'Chapter Three: The Quest', '', '', '',
    ]);
  }

  // ================================================================ GATES, ARRIVALS, GOALS
  const GATES = {
    toBog: () => F().lanternLit ? true : "It's getting too dark to see the path. I should light my lantern first.",
    toLesterfield: () => F().sunShower ? true : 'The trail goes on through the trees.',
    lesterNorth: () => F().morning ? "The road home goes north through the Dark Forest, but the wagons are at the stables. I'll meet Aldric and Ronald there." : "We've only just arrived. The road home is for tomorrow.",
    lesterWest: () => 'The road west leads on to Wockville. We head home to Kraxenville tomorrow.',
    innStairs: () => F().innBooked ? true : (F().gwenMet ? "I haven't booked a room yet." : 'The guest rooms are upstairs. I should talk to whoever looks after the inn.'),
    innDoor: () => {
      const f = F();
      if (f.innBooked && !f.morning) return f.slept ? 'Everyone is asleep.' : "It's getting late, and I have a room upstairs. I'll stay in tonight.";
      if (f.morning && !f.gwenBye) return "I can't leave without saying goodbye to Gwen.";
      return true;
    },
    roomDoor: () => {
      const f = F();
      if (f.slept && !f.morning) return f.bookShelved ? "Everyone is asleep. I'll go back to bed." : 'Everyone is asleep. I should put that book back first.';
      if (f.morning && !f.hairBraided) return "My hair is knotted and tangled! I can't go out like this.";
      if (f.morning && f.lanternOnTable) return "I mustn't forget my lantern.";
      return true;
    },
  };
  const onEnter = {
    forest_path: async () => {
      const f = F();
      if ((f.wheelFixed || !f.wheelStopped) && !(G.S.party && G.S.party.length)) G.setParty(party());
      if (f.wheelStopped && !f.wheelFixed && G.S.party && G.S.party.length) G.setParty([]);  // the wagons are stopped: she's on foot
      if (!f.ch2Intro) await forestIntro();
      if (f.wispSeen && !f.wispFaded) { const [x, y] = WISP_SPOTS[((f.wispTries || 0) + WISP_SPOTS.length - 1) % WISP_SPOTS.length]; spawnWisp(x, y); }
    },
    forest_bog: async () => { if (!F().lArrived && !(G.S.party && G.S.party.length)) G.setParty(party()); await bogArrive(); },
    lesterfield: async () => { if (!F().lArrived) await arriveLesterfield(); if (F().morning) await marketMorning(); },
    ltavern: tavernIntro,
    lcellar: cellarIntro,
    jroom: upstairs,
    linn: innArrive,
    lroom: settleIn,
    library: libraryIn,
  };
  async function mistEdge() { if (!F().trailFound) await think("The mist is too thick. I can't see where the path goes from here."); }
  const ZONES = { wheelStop, luminaWisp: wispAppears, awoo, sunShower, mistEdge, trinketHug: trinketScene, libNotice, stableEnd };

  function goal() {
    const f = F();
    if (!f.wheelStopped) return ['Lead the caravan into the Dark Forest', 'forest_path', 14, 9];
    if (!f.wheelFixed) {
      if (!f.barrelsOff) return ["Help Ronald: take the barrels off his wagon", 'forest_path', 14, 4];
      if (!f.rockPlaced) return has('flatRock') ? ["Prop up Ronald's wagon", 'forest_path', 14, 4] : ["Find something to prop up Ronald's wagon", null];
      return ["Load the barrels back onto Ronald's wagon", 'forest_path', 14, 4];
    }
    if (!f.lanternLit) return ['Light your lantern', null];
    if (!f.bogIntro) return ['Follow the path south through the Dark Forest', 'forest_path', 14, 47];
    if (!f.trailFound) return ['Find the way through the mist', 'forest_bog', 12, 18];
    if (!f.reachedLesterfield) return ['Follow the trail to Lesterfield', 'forest_bog', 15, 43];
    // Lesterfield
    if (!f.cellarDone) return !f.tavIntro ? ['Take the barrels into the Lesterfield Tavern', 'ltavern', 9, 6] : ['Take the barrels down to the tavern cellar', 'lcellar', 5, 6];
    if (!f.jorrenDone) return ['Take the strongbox up to Jorren', 'jroom', 4, 4];
    if (!f.stewEaten && !f.gusPaid) return ['Have a hearty meal by the fire', 'ltavern', 4, 7];
    if (!f.gusPaid) return ['Take the horses to Gus at the stables', 'lesterfield', 43, 28];
    // the inn
    if (!f.innBooked) return ['Book a night at the inn with {friend}', 'linn', 9, 5];
    if (!f.guideRead) return ['Find something good to read in your room', 'lroom', 6, 4];
    if (!f.dinnerEaten) return ['Go down to dinner', 'linn', 9, 5];
    if (!f.aethRead) return ['Read a little more before bed', 'lroom', 6, 4];
    if (!f.slept) return ['Get some sleep', 'lroom', 2, 5];
    if (!f.mapFound) return ['Put The Book of Aetheryon back on the shelf', 'lroom', 9, 5];
    if (!f.mapCopied) return ['Make a copy of the hidden map', 'lroom', 9, 5];
    if (!f.mapReturned) return ['Put the map back in the book', 'lroom', 9, 5];
    if (!f.bookShelved) return ['Put the book back on the shelf', 'lroom', 9, 5];
    if (!f.morning) return ['Back to bed until morning', 'lroom', 2, 5];
    if (!f.hairBraided) return ['Do something about your hair', null];
    if (f.lanternOnTable) return ['Take your lantern', 'lroom', 9, 5];
    if (!f.gwenBye) return ['Say goodbye to {friend}', 'linn', 9, 5];
    // market morning
    if (!f.helenaMet) return ['Browse the market stalls', 'lesterfield', 16, 19];
    if (!f.libVisited) return ['Retrace your steps through town', 'lesterfield', 33, 19];
    if (!f.bookOpened) return ['Try to open the locked book', 'library', 7, 5];
    if (!f.bookBought) return ['Buy the book from the bookkeeper', 'library', 7, 5];
    if (!f.ch2Done) return ['Meet Aldric and Ronald at the stables', 'lesterfield', 42, 27];
    return ['Chapter Two complete! Chapter Three is coming soon…', null];
  }

  Object.assign(STORY.LINKS, { forest_path: { forest_bog: [14, 47] }, forest_bog: { forest_path: [14, 0], lesterfield: [15, 43] } });
  STORY.LINKS.lesterfield.forest_bog = [22, 0];

  STORY.register({
    n: 2, title: 'The Dark Forest', subtitle: 'Chapter Two · The Dark Forest', preview: true,
    items: ITEMS, quests: QUESTS, act: ACT, use: USE, combos: COMBOS, gates: GATES, onEnter, self: SELF, zones: ZONES, caravan: party,
    speakers: { aldric: { name: 'Aldric', color: '#3a6a9a', voice: 1.05 }, ronald: { name: 'Ronald', color: '#7a5a3a', voice: 0.7 } },
    // In Lesterfield nobody follows Luminara about, except Helena on market morning (carrying the book to the stables).
    partyFor: id => ['lesterfield', 'ltavern', 'lcellar', 'jroom', 'linn', 'lroom', 'library'].includes(id) ? (id === 'lesterfield' && F().helenaMet && !F().ch2Done ? helenaParty() : []) : null,
    intro: async () => { }, goal, onFlash,
    onLoad: async () => { if (!F().ch2Started) await begin(); },
    // Starting here for a play-test: Chapter One finished along its main story (no side stories), as if just left Brushwood.
    startState: s => {
      Object.assign(s.flags, { hasSatchel: 1, teaMade: 1, teaDrunk: 1, cloak: 1, gotCompass: 1, hasLantern: 1, gotRations: 1, arrivedTown: 1,
        metFredrick: 1, metCrew: 1, cargoDone: 1, gotStrongbox: 1, lanternReady: 1, departed: 1, atBrushwood: 1, horsesDone: 1, lastBarrel: 1,
        pouchFilled: 1, paid: 1, ateRations: 1, ch1Done: 1 });
      for (const k of ['move', 'goal', 'quests', 'menu', 'satchel', 'xp', 'coins', 'journal', 'hint', 'combine', 'use', 'compass', 'hearts']) s.flags['tip_' + k] = 1;
      s.inv = ['compass', 'flint', 'strongbox', 'guildKey', 'lanternReady', 'comb'];
      s.q = { morning: 'done', totown: 'done', journey: 'done', lantern: 'done', brushwood: 'done' };
      s.journal = ['father', 'mother', 'song', 'strongbox'];
      Object.assign(s, { xp: 200, lvl: 4, hearts: 6, maxHearts: 6, light: 6, maxLight: 6, coins: 16, chapterDone: 1, map: 'brushwood' });
      s.met = Object.assign(s.met || {}, { Aldric: 1, Ronald: 1, Gerald: 1, Fredrick: 1, Kalen: 1, Winston: 1 });
    },
    musicFor: id => (id === 'forest_path' || id === 'forest_bog') ? 'forest' : id === 'lroom' && F().slept && !F().morning ? 'wonder' : id === 'lesterfield' && F().gusPaid && !F().morning ? 'dawn' : null,
    tintFor: id => id === 'forest_bog' && F().sunShower ? 'gold' : id === 'lesterfield' ? (F().morning ? null : F().gusPaid ? 'dusk' : 'gold') : null,
    // While Ronald's wagon is broken, the screen around the wagons is the whole area: walking off its top or bottom edge
    // gets a line from Luminara instead of an invisible wall. The top of the path always says why it's closed.
    boundsFor: id => {
      if (id !== 'forest_path') return null;
      const f = F();
      if (f.wheelStopped && !f.wheelFixed) return { view: 1.5,
        up: "Brushwood is back the way we came. Let's mend Ronald's wheel and carry on to Lesterfield.",
        down: "I can't go on without the others. Ronald's wheel needs mending first." };
      return { top: 1.6, up: "Brushwood is back the way we came. We're bound for Lesterfield." };
    },
    darkFor: id => {
      const f = F();
      if (id === 'forest_path') return f.clouds ? 0.6 : 0.3;
      if (id === 'forest_bog') return f.sunShower ? 0.25 : 0.6;
      if (id === 'lesterfield') return f.gusPaid && !f.morning ? 0.4 : null;
      if (id === 'lroom') return f.slept && !f.morning ? 0.74 : f.aethRead && !f.morning ? 0.5 : f.innBooked && !f.morning ? 0.3 : null;
      if (id === 'linn') return f.gusPaid && !f.morning ? 0.2 : null;
      if (id === 'lcellar') return 0.35;
      return null;
    },
    particlesFor: id => id === 'forest_bog' ? (F().sunShower ? 'drizzle' : 'rain') : null,
    journal: {
      lumina: ['The Lumina', 'A small, living, glowing green light, no larger than a grapefruit. I call them light wisps, or by their formal name, Lumina: the origin of my name. Nobody has ever been able to take hold of one.'],
      owls: ['The Owls', 'A rare kind of owl, perched with its mate in the Dark Forest, staring back at me. What are they thinking? It would be such a great experience to fly like a bird.'],
      keyShape: ['The Changing Key', 'The strongbox key changed shape in my satchel: once round at the top with a jagged edge, now square with softer edges. Jorren says it changes shape as it nears magical objects, and that it will be useful on my quest. I must take good care of it, and return it to the guild master when the quest is done.'],
      jorren: ["Jorren's Test", 'The strongbox was full of scrap metal! It was a test: Jorren left a hair in the side, so he would know if anyone had opened it. I passed. Now I carry a letter for the guild master in Kraxenville, and I will hear about the quest when I deliver it. "We trust you, Light-Bearer."'],
      gus: ['Dear Gus', 'Augustus, the stablemaster at the Lesterfield Inn Stables, has been my friend since childhood. We used to play ball together, and "touch", where one person runs while the other tries to tag them. He says the strange creatures may have come out of a gateway.'],
      gwen: ['{friend}', '{friend} has a soft, kind heart, hair as golden as the sun, and eyes blue like the ocean. She plays with her hair as she speaks. One day we will explore the forest together, and find out if the gateway is genuinely real.'],
      bookDragons: ['Masters of the Dragons', 'A whimsical old book about dragon masters in the mountains of Vosmos, who could calm a dragon with a quiet word and a steady hand. Surely only a story…'],
      bookNeedle: ['Needlepoint and Embroidery', 'Not really my sort of book. But one page made me stop: a pattern of little leaves, just like the embroidery Mother stitched along the hood of my cloak.'],
      bookGuide: ['Survival Guide to the Dark Forest', 'Keep a fire burning at night, with your back to something solid. Wolves are seldom alone. Find running water before dark. Never eat a berry you cannot name. I read for hours, and I hope I will be prepared for anything coming my way.'],
      aetheryon: ['The Book of Aetheryon', 'Aetheryon, the great spirit, the bringer of life: spoken of throughout the lands, but never seen. Many claim he takes the form of a mighty black dragon in the high heavens. Some say he was once everything, and divided himself to create all that exists. I don\'t believe the legends, but it was a good read.'],
      kalora: ["Kalora's Map", 'Hidden between the middle pages of The Book of Aetheryon: a map leading into the Dark Forest, where travellers rarely venture, signed "Kalora". Who was Kalora? I traced a copy against the glass of my lantern, and put the original back in the book.'],
      necklace: ['The Blue Stone Necklace', "I never see the need to buy jewellery unless it has a purpose. The only one I wear is a blue stone necklace, a keepsake from Mother."],
      fortune: ['Madame Beatrice', 'Past: a relative who passed away, who was very close to me. Present: very positive, eager and busy. Future: "You will meet a man, and he will lead you through a dangerous place. Make sure you are prepared for wherever he takes you." Oddly specific. I remain sceptical.'],
      songAeth: ['The Song of Aetheryon', 'As sung by the musicians of Lesterfield:<br><i>Before the hills, before the sea, before the first leaf on the first tree, there was Aetheryon, and all was he…<br>He split himself, the old tales say, to light the night and wake the day; the ancient spirits found their way…<br>High in the heavens, black of wing, the mighty dragon, spirit king. So sing, Lesterfield, sing!</i>'],
      agateBook: ['The Locked Book', 'A small leather-bound book with a cross, a soft sky-blue agate stone at its centre, surrounded by a green wreath. It came from a merchant travelling south from Vosmos. My key changed shape once more and unlocked it. The bookkeeper says it was meant for me.'],
      deer: ['The Upright Deer', 'A mournful cry, "Awooooo…", from the north-west, and the faint silhouette of a deer standing on its hind legs, walking upright. It could not have made that sound. What was it?'],
    },
    creatures: s => [
      ...(s.flags.wispSeen ? ['<b>Lumina</b> — a little living light. Nobody has ever caught one.'] : []),
      ...(s.flags.owlsWatched ? ['<b>Owls</b> — a rare kind, always in pairs.'] : []),
      ...(s.flags.deerSeen ? ['<b>???</b> — a deer that walks upright. Not from around here.'] : []),
    ],
    mainBeats: [
      ['The Dark Forest', "Ronald's loose wheel, the lantern lit with flint and steel, a glimpse of the lumina, and a trail found through the mist."],
      ['Delivery to Lesterfield', "The last barrels went into the tavern cellar. Jorren's strongbox was a test, and Luminara passed it: the key changed shape, and now she carries a letter, and a quest awaits."],
      ['A Night at the Inn', "A warm hug from {friend}, an evening of books, the legend of Aetheryon, and a map signed by Kalora, copied by lantern light."],
      ['Market Morning', 'Helena, the musicians, and a bookshop missed on the first pass, where the key changed shape once more and opened a little book meant for Luminara.'],
    ],
    sideStories: [
      { title: 'The Lumina', done: s => s.flags.wispTries >= 3, yes: 'Luminara tried to catch the lumina, as she always had. It slipped away, as it always did.', no: 'The lumina drifted away before Luminara could try to catch it.', miss: 'a journal memory and 20 experience' },
      { title: 'A Good Read', done: s => s.flags.readDragons && s.flags.readNeedle && s.flags.guideRead, yes: 'She read every book on the shelf, and found a pattern of leaves just like the one Mother stitched on her cloak.', no: s => s.flags.guideRead ? 'She read the Survival Guide, but left the other books on the shelf unopened.' : 'The books on the shelf stayed unread.', miss: 'two journal memories and 20 experience' },
      { title: 'Madame Beatrice', done: s => s.flags.beatriceDone, yes: 'The cards spoke of a man who would lead her through a dangerous place. Luminara remained sceptical.', no: "Madame Beatrice's cards stayed in their deck, and her crow watched Luminara walk by.", miss: 'a reading of her future and 15 experience' },
      { title: 'Plum Jam', done: s => s.flags.jamBought, yes: 'The blackberry was sold out, so she bought plum, her second favourite.', no: 'The jars of jam glowed in the morning sun, and stayed on the stall.', miss: 'a jar of plum jam and 10 experience' },
      { title: 'The Song of Aetheryon', done: s => s.flags.verse1 && s.flags.verse2 && s.flags.verse3, yes: 'She heard all three verses of the old song about Aetheryon, the spirit king.', no: s => s.flags.verse1 || s.flags.verse2 || s.flags.verse3 ? 'She caught a verse or two of the old song, but not the whole of it.' : 'The musicians played on, and the song of Aetheryon went unheard.', miss: 'the whole song and 20 experience' },
      { title: 'The Owls', done: s => s.flags.owlsWatched, yes: 'She watched the rare owls, and for a moment imagined flying like a bird.', no: 'The rare owls watched the caravan pass by, unnoticed.', miss: 'a journal memory and 15 experience' },
    ],
  });
})();
