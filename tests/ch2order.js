// Chapter Two, Lesterfield played out of order, the way players wander:
// the inn and the stables before the delivery, Jorren before the cellar, Madame Beatrice before Helena finds you,
// the bookshop before the market, the key on the book before the bookkeeper speaks, saving and reloading in the
// middle of the night and on market morning. Also the cellar puzzle solved by clicking, as a player would.
const { chromium } = require('playwright');
const path = require('path'), { pathToFileURL } = require('url'), fs = require('fs');
const GAME = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const OUTDIR = path.join(__dirname, 'out') + path.sep; fs.mkdirSync(OUTDIR, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const E = (fn, a) => p.evaluate(fn, a);
  const ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) errs.push('FAIL ' + what); };
  const idle = () => E(() => G.dbg.idle());
  const said = async () => (await E(() => (window.__t || []).splice(0))).join(' | ');
  const hook = () => E(() => { window.__t = []; for (const k of ['say', 'think', 'narrate']) { const f = G[k]; if (f.__h) continue; const w = function (...a) { window.__t.push(String(k === 'say' ? a[1] : a[0])); return f.apply(this, a); }; w.__h = 1; G[k] = w; } });
  const near = id => E(id => {
    const D = G.dbg, it = D.target(id); if (!it) return 'missing';
    const T = 16, [px, py] = D.tileAt(D.player.x, D.player.y - 2);
    const fx0 = Math.floor(it.x / T), fy0 = Math.floor(it.y / T), fx1 = Math.floor((it.x + it.w - 1) / T), fy1 = Math.floor((it.y + it.h - 1) / T);
    const c = [];
    for (let x = fx0; x <= fx1; x++) { c.push([x, fy1 + 1, 'up']); c.push([x, fy0 - 1, 'down']); }
    for (let y = fy0; y <= fy1; y++) { c.push([fx0 - 1, y, 'right']); c.push([fx1 + 1, y, 'left']); }
    if (it.type === 'obj' && !it.o.solid) c.push([fx0, fy0, 'up']);
    for (const [x, y, d] of c) { if (!D.walkable(x, y, D.player)) continue; if ((x === px && y === py) || D.findPath(px, py, x, y, D.player, 20000)) { D.place(x, y, d); return true; } }
    return false;
  }, id);
  const act = async (id, item, ch) => { if (await near(id) !== true) errs.push('cannot reach ' + id); await E(([id, item, ch]) => { G.dbg.choices = ch || []; return G.dbg.act(id, item); }, [id, item, ch]); };
  const exit = async to => { await E(t => G.dbg.exit(t), to); await idle(); };
  const flags = () => E(() => G.S.flags);
  const start = async (extra, map, spawn) => {
    await E(([extra, map, spawn]) => {
      Object.assign(G.S.flags, { ch1Done: 1, ch2Started: 1, ch2Intro: 1, wheelStopped: 1, barrelsOff: 1, rockPlaced: 1, barrelsBack: 1, wheelFixed: 1, clouds: 1, lanternLit: 1, wispSeen: 1, wispFaded: 1, bogIntro: 1, trailFound: 1, deerSeen: 1, sunShower: 1, reachedLesterfield: 1, lArrived: 1 }, extra);
      G.S.chapter = 2; G.S.inv = ['compass', 'flint', 'strongbox', 'guildKey', 'lanternLit', 'comb']; G.S.coins = 10;
      G.S.q = { darkforest: 'done', wheel: 'done', delivery: 'active' };
      G.loadMap(map, spawn); G.setParty([]); G.refresh();
    }, [extra, map, spawn]);
    await hook();
  };
  try {
    await p.goto(GAME + '?preview'); await p.waitForTimeout(900);
    await E(() => { localStorage.clear(); localStorage.setItem('luminara_preview', '1'); G.dbg.auto = true; }); await p.click('#tNew'); await p.click('.modal .primary'); await idle();
    for (const k of ['move', 'goal', 'quests', 'menu', 'satchel', 'xp', 'coins', 'silver', 'journal', 'light', 'hint', 'combine', 'use', 'heave', 'compass']) await E(k => { G.S.flags['tip_' + k] = 1; }, k);

    // ---- the inn before anything: Gwen is glad to see her, but the room waits for the horses
    await start({}, 'linn', 'door');
    await act('gwen');
    let t = await said();
    ok(/How are you, Gwen/.test(t) && /see to the horses first/.test(t), 'inn first: the hug and the gateway talk, then "I\'ll see to the horses first"');
    ok(!(await flags()).innBooked, '...and no room is booked yet');
    await exit('lroom').catch(() => {}); ok(await E(() => G.M.id) === 'linn', '...and the stairs stay closed until a room is booked');
    // ---- the stables before the delivery
    await exit('lesterfield'); await act('gus'); t = await said();
    ok(/Well, hello there, Luminara/.test(t) && /delivery to finish/.test(t) && !(await flags()).gusPaid, 'stables first: Gus says hello; the horses wait until the delivery is done');
    // ---- Jorren before the cellar
    await act('ltav_door'); await exit('jroom'); await act('jorren'); t = await said();
    ok(/passed the test/.test(t) && await E(() => G.has('squareKey') && G.has('letter') && !G.has('strongbox')), 'Jorren before the cellar: the test, the changed key and the letter');
    await exit('ltavern'); await act('lorden'); t = await said();
    ok(/barrels first/i.test(t), '...and Lorden still wants the barrels in the cellar');
    // ---- the cellar puzzle, solved by clicking like a player
    await exit('lcellar'); await near('cbarrel55');
    await E(() => { G.dbg.auto = false; window.__done = false; G.dbg.act('cbarrel55').then(() => { window.__done = true; }); });
    await p.waitForSelector('.modal.cellar');
    await p.screenshot({ path: OUTDIR + 'c2_cellar_puzzle.png' });
    const cell = async (x, y) => (await p.$$('.cp-grid > *'))[y * 6 + x];
    const heave = async d => { await p.click(`.cp-arrows [data-d=${d}]`); await p.waitForTimeout(80); };
    await (await cell(1, 4)).click(); await heave('right');
    await (await cell(3, 2)).click(); await heave('right'); await heave('down');
    await (await cell(0, 1)).click(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight');
    ok(/All three/.test(await E(() => document.querySelector('.modal.cellar .cg-msg').textContent)), 'cellar puzzle: solved with clicks and the arrow keys');
    await p.click('.modal.cellar .primary'); await E(() => { G.dbg.auto = true; });
    for (let i = 0; i < 40 && !await E(() => window.__done); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(150); }
    const f1 = await flags();
    ok(f1.cellarDone && f1.wagePaid && await E(() => G.S.coins) >= 60, '...the barrels are in, and Lorden pays the guild wage (6 silver)');
    // ---- now the stables, then the inn
    await exit('ltavern'); await exit('lesterfield'); await act('gus'); await hook();
    ok((await flags()).gusPaid && await E(() => G.S.q.inn === 'active'), 'with the delivery done, Gus takes the horses (3 silver) and the evening begins');
    await act('linnH_door'); await act('gwen'); t = await said();
    ok(!/How are you, Gwen/.test(t) && /book a night/.test(t) && await E(() => G.M.id) === 'lroom', 'back at the inn: no second hello, just the booking, and up to the room');
    // ---- the night, saved and reloaded in the middle
    await E(() => Object.assign(G.S.flags, { guideRead: 1, dinnerEaten: 1, aethRead: 1 }));
    await act('ibed'); await act('aethBook');
    await E(() => G.save()); await p.reload(); await p.waitForTimeout(1000); await E(() => { G.dbg.auto = true; }); await p.click('#tCont'); await p.waitForTimeout(500); await idle(); await hook();
    ok(await E(() => G.M.id === 'lroom' && G.S.flags.slept && !G.S.flags.morning && G.has('kaloraMap')), 'reload in the middle of the night: still the night, still holding the hidden map');
    await act('ibed'); t = await said(); ok(/isn't mine to take/.test(t), 'trying to sleep with the original map: "That map isn\'t mine to take"');
    await act('roomLantern', 'kaloraMap'); t = await said(); ok(/fresh sheet/.test(t) && !(await flags()).mapCopied, 'holding the map to the lantern without paper: needs a fresh sheet');
    await act('roomTable'); await E(() => G.dbg.combine('kaloraMap', 'paper')); await idle(); await act('roomLantern', 'mapPaper');
    ok((await flags()).mapCopied && await E(() => G.has('mapCopy') && G.has('kaloraMap')), 'paper over the map, held to the lantern: a copy, and the original still to put back');
    await act('aethBook'); await act('aethBook'); await act('ibed');
    ok((await flags()).morning, 'map back in the book, book on the shelf, and on to the morning');
    // ---- market morning out of order
    await E(() => G.dbg.useSelf('comb')); await idle(); await act('roomLantern'); await exit('linn'); await act('gwen'); await exit('lesterfield'); await hook();
    await act('llib_door'); t = await said(); ok(/dusty shop window/.test(t) && await E(() => G.M.id) === 'lesterfield', 'the bookshop before the stalls: just a dusty shop window (missed on the first pass)');
    await act('gus'); t = await said(); ok(/rested and ready|Off to the market first/.test(t) && !(await flags()).ch2Done, 'the stables before the bookshop: Gus is ready, but the chapter does not end yet');
    await act('beatrice', null, [0]); t = await said();
    ok((await flags()).beatriceDone && !/This is my friend Luminara/.test(t), 'Madame Beatrice before Helena: the reading, without Helena\'s introduction');
    const coinsAfterReading = await E(() => G.S.coins);
    await act('trinket', null, [0]); t = await said();
    ok(/already had my cards read/.test(t) && await E(() => G.S.coins) === coinsAfterReading, '...then Helena finds her: no second reading, and no second silver');
    await E(() => G.save()); await p.reload(); await p.waitForTimeout(1000); await E(() => { G.dbg.auto = true; }); await p.click('#tCont'); await p.waitForTimeout(500); await idle(); await hook();
    ok(await E(() => !!G.followers.find(f => f.id === 'helena')), 'reload on market morning: Helena is still with her');
    await act('llib_door'); await act('lockedBook', 'squareKey'); t = await said();
    ok((await flags()).bookOpened && /changed shape once more/.test(t) && await E(() => G.has('leafKey')), 'the key on the locked book before the bookkeeper speaks: it changes shape and opens it');
    await act('bookkeeper', null, [0]); ok((await flags()).bookBought, '...and the book can be bought');
    await exit('lesterfield'); await act('ronaldY');
    ok(await E(() => G.S.flags.ch2Done && G.dbg.mode === 'credits'), 'talking to Ronald at the stables ends the chapter');
  } catch (e) { errs.push('THREW ' + e.stack); }
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
