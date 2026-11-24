// Chapter Two screenshots, desktop and phone, into tests/out/.
const { chromium, devices } = require('playwright');
const path = require('path'), { pathToFileURL } = require('url'), fs = require('fs');
const GAME = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const OUTDIR = path.join(__dirname, 'out') + path.sep; fs.mkdirSync(OUTDIR, { recursive: true });
(async () => {
  const b = await chromium.launch();
  for (const [tag, o] of [['desk', { viewport: { width: 1280, height: 720 } }], ['phone', devices['iPhone 13 landscape']]]) {
    const ctx = await b.newContext(o); const p = await ctx.newPage();
    // phones get taps, as a real finger would (a pretend mouse click switches the game to mouse wording)
    const tap = sel => o.hasTouch ? p.tap(sel) : p.click(sel);
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(GAME + '?preview'); await p.waitForTimeout(900);
    const E = (fn, a) => p.evaluate(fn, a);
    await E(() => { localStorage.clear(); localStorage.setItem('luminara_preview', '1'); G.dbg.auto = true; }); await tap('#tNew'); await tap('.modal .primary'); await E(() => G.dbg.idle());
    await E(() => { Object.assign(G.S.flags, { hasSatchel: 1, cloak: 1, hasLantern: 1, teaDrunk: 1, ch1Done: 1, shod: 1, ch2Started: 1, ch2Intro: 1 }); for (const k of ['move', 'goal', 'quests', 'menu', 'satchel', 'xp', 'coins', 'journal', 'light', 'hint', 'combine', 'use']) G.S.flags['tip_' + k] = 1; G.S.chapter = 2; G.S.inv = ['compass', 'flint', 'strongbox', 'guildKey', 'lanternReady']; });
    const shot = async name => { await p.waitForTimeout(700); await p.screenshot({ path: OUTDIR + `c2_${tag}_${name}.png` }); };
    // the wheel
    await E(() => { G.loadMap('forest_path', 'north'); G.setParty([]); Object.assign(G.S.flags, { wheelStopped: 1, barrelsOff: 1 }); G.refresh(); G.dbg.place(12, 9, 'up'); });
    await shot('wheel');
    // flint mini-game
    await E(() => { Object.assign(G.S.flags, { rockPlaced: 1, barrelsBack: 1, wheelFixed: 1, clouds: 1 }); G.refresh(); G.dbg.auto = false; window.__fl = G.flintGame(); });
    await p.waitForTimeout(500); await tap('.fl-btn'); await p.waitForTimeout(300); await shot('flint');
    await E(() => { document.querySelector('.modal.flint').parentElement.remove(); G.dbg.auto = true; });
    // lantern lit, the lumina
    await E(() => { G.S.flags.lanternLit = 1; G.S.inv = G.S.inv.filter(i => i !== 'lanternReady').concat('lanternLit'); G.hud(); G.setParty(STORY.caravan()); G.dbg.place(15, 31, 'down'); const n = G.addNPC({ id: 'lumina', char: 'wisp', x: 19, y: 33, name: 'Lumina', act: 'lumina' }); n.glow = 34; n.glowC = '160,255,170'; });
    await shot('lumina');
    // the misty bog
    await E(() => { G.removeNPC('lumina'); G.loadMap('forest_bog', 'north'); G.S.flags.bogIntro = 1; G.dbg.place(11, 16, 'down'); });
    await shot('mist');
    await E(() => { G.S.flags.trailFound = 1; G.refresh(); G.dbg.place(13, 19, 'down'); });
    await shot('trail');
    await E(() => { G.dbg.place(6, 13, 'up'); });
    await shot('owls');
    await E(() => { G.dbg.place(9, 26, 'left'); const d = G.addNPC({ id: 'deer', char: 'deerUpright', x: 3, y: 25, dir: 'left', name: '?' }); });
    await shot('deer');
    // ---- Lesterfield (stages 2-4)
    await E(() => { G.removeNPC('deer'); G.setParty([]); Object.assign(G.S.flags, { sunShower: 1, reachedLesterfield: 1, lArrived: 1, tavIntro: 1, cellarIntro: 1 }); G.S.q = { morning: 'done', totown: 'done', journey: 'done', brushwood: 'done', lantern: 'done', darkforest: 'done', wheel: 'done', lumina: 'done', delivery: 'active' }; G.loadMap('ltavern', 'door'); G.dbg.place(8, 8, 'up'); });
    await shot('tavern');
    await E(() => { G.loadMap('lcellar', 'stairs'); G.dbg.place(6, 4, 'down'); G.dbg.auto = false; window.__cp = G.cellarPuzzle(); });
    await p.waitForTimeout(400); await tap('.cp-barrel'); await shot('cellar');
    await E(() => { document.querySelector('.modal.cellar').parentElement.remove(); G.dbg.auto = true; Object.assign(G.S.flags, { cellarDone: 1 }); G.refresh(); });
    await E(() => { G.loadMap('jroom', 'stairs'); G.dbg.place(5, 6, 'up'); });
    await shot('jorren');
    await E(() => { Object.assign(G.S.flags, { jorrenDone: 1, stewEaten: 1, gusMet: 1, gusPaid: 1, innIntro: 1, gwenMet: 1 }); G.S.q.delivery = 'done'; G.S.q.inn = 'active'; G.loadMap('linn', 'door'); G.dbg.place(9, 6, 'up'); });
    await shot('inn');
    await E(() => { Object.assign(G.S.flags, { innBooked: 1, settled: 1, lanternOnTable: 1 }); G.S.inv = G.S.inv.filter(i => i !== 'lanternLit'); G.loadMap('lroom', 'door'); G.dbg.place(6, 5, 'up'); });
    await shot('room');
    await E(() => { G.openPanel('quest'); });
    await shot('quests');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await E(() => { Object.assign(G.S.flags, { guideRead: 1, dinnerEaten: 1, aethRead: 1, slept: 1, mapFound: 1, mapCopied: 1, mapReturned: 1, bookShelved: 1, morning: 1, hairBraided: 1, gwenBye: 1, marketIntro: 1, helenaMet: 1, libNoticed: 1, libVisited: 1, lanternOnTable: 0, playerSprite: 'luminaraHood' }); G.S.inv.push('lanternLit', 'squareKey'); G.loadMap('library', 'door'); G.dbg.place(7, 6, 'up'); });
    await shot('library');
    await E(() => { G.loadMap('lesterfield', 'library'); G.setParty([{ id: 'helena', char: 'helena', kind: 'human', name: 'Helena', gap: 22 }]); G.dbg.place(22, 19, 'down'); });
    await shot('market');
    console.log(tag, errs.join(' ') || 'no errors'); await ctx.close();
  }
  await b.close();
})();
