// Chapter Two, the night in the inn room played with real mouse clicks and the keyboard, as a player would.
// (Lisa got stuck here: the book on the table couldn't be clicked, because the table under it always won.)
// Clicking the book, or just the table, or pressing the button at the table, must each do the next step.
const { chromium } = require('playwright');
const path = require('path'), { pathToFileURL } = require('url'), fs = require('fs');
const GAME = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const OUT = path.join(__dirname, 'out') + path.sep; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const E = (fn, a) => p.evaluate(fn, a);
  const ok = (c, w) => { console.log((c ? 'ok   ' : 'FAIL ') + w); if (!c) errs.push('FAIL ' + w); };
  await p.goto(GAME + '?preview'); await p.waitForTimeout(900);
  await E(() => { localStorage.clear(); localStorage.setItem('luminara_preview', '1'); G.dbg.auto = true; }); await p.click('#tNew'); await p.click('.modal .primary'); await E(() => G.dbg.idle());
  const setup = () => E(() => {
    for (const k of ['move', 'goal', 'quests', 'menu', 'satchel', 'xp', 'coins', 'silver', 'journal', 'light', 'hint', 'combine', 'use', 'heave', 'compass']) G.S.flags['tip_' + k] = 1;
    for (const k of Object.keys(G.S.flags)) if (!k.startsWith('tip_')) delete G.S.flags[k];
    Object.assign(G.S.flags, { ch1Done: 1, ch2Started: 1, ch2Intro: 1, wheelFixed: 1, lanternLit: 1, reachedLesterfield: 1, lArrived: 1, tavIntro: 1, cellarDone: 1, wagePaid: 1, jorrenDone: 1, gusPaid: 1, innBooked: 1, guideRead: 1, dinnerEaten: 1, aethRead: 1, slept: 1, lanternOnTable: 1 });
    G.S.chapter = 2; G.S.inv = ['compass', 'flint', 'squareKey', 'letter', 'comb']; G.S.coins = 30;
    G.loadMap('lroom', 'bed'); G.setParty([]); G.refresh();
  });
  const clickWorld = async (wx, wy) => {
    const pt = await E(([wx, wy]) => { const c = document.getElementById('game').getBoundingClientRect(), cam = G.dbg.cam(); return { x: c.left + (wx - cam.x) * c.width / 320, y: c.top + (wy - cam.y) * c.height / 180 }; }, [wx, wy]);
    await p.mouse.click(pt.x, pt.y);
  };
  const settle = async () => { await p.waitForTimeout(2500); await E(() => G.dbg.idle()); await p.waitForTimeout(200); };
  // the drawn rectangles of the book, the lantern and the table
  const rects = async () => E(() => Object.fromEntries(G.M.objects.filter(o => ['aethBook', 'roomLantern', 'roomTable'].includes(o.id)).map(o => {
    const x = o.x * 16 + (o.dx != null ? o.dx : Math.round((o.fw * 16 - o.img.width) / 2)), y = (o.y + o.fh) * 16 - o.img.height + (o.dy || 0);
    return [o.id, { x, y, w: o.img.width, h: o.img.height }];
  })));

  // 1. click right on the book
  await setup(); await p.waitForTimeout(300); let r = await rects();
  await clickWorld(r.aethBook.x + r.aethBook.w / 2, r.aethBook.y + r.aethBook.h / 2); await settle();
  await p.screenshot({ path: OUT + 'c2_click_book.png' });
  ok(await E(() => G.S.flags.mapFound && G.has('kaloraMap')), 'clicking the book on the table finds the hidden map');
  // 2. click the table (not the book): it should still do the next thing
  await setup(); await p.waitForTimeout(300); r = await rects();
  await clickWorld(r.roomTable.x + 3, r.roomTable.y + r.roomTable.h - 3); await settle();
  ok(await E(() => G.S.flags.mapFound), 'clicking the table finds the map too');
  await clickWorld(r.roomTable.x + 3, r.roomTable.y + r.roomTable.h - 3); await settle();
  ok(await E(() => G.has('paper')), '...clicking the table again takes a sheet of paper');
  await E(() => G.dbg.combine('kaloraMap', 'paper')); await E(() => G.dbg.idle());
  await clickWorld(r.roomTable.x + 3, r.roomTable.y + r.roomTable.h - 3); await settle();
  ok(await E(() => G.S.flags.mapCopied), '...and with the paper over the map, clicking the table copies it by the lantern');
  await clickWorld(r.roomTable.x + 3, r.roomTable.y + r.roomTable.h - 3); await settle();
  ok(await E(() => G.S.flags.mapReturned), '...then puts the map back in the book');
  await clickWorld(r.roomTable.x + 3, r.roomTable.y + r.roomTable.h - 3); await settle();
  ok(await E(() => G.S.flags.bookShelved), '...then the book goes back on the shelf');
  // 3. keyboard: walk up to the table and press E
  await setup(); await p.waitForTimeout(300);
  const spot = await E(() => { const D = G.dbg, it = D.target('roomTable'); const tx = Math.floor(it.x / 16), ty = Math.floor(it.y / 16); for (const [x, y, d] of [[tx, ty + 1, 'up'], [tx - 1, ty, 'right'], [tx, ty - 1, 'down']]) if (D.walkable(x, y, D.player)) { D.place(x, y, d); return [x, y, d]; } return null; });
  await p.keyboard.press('KeyE'); await settle();
  ok(await E(() => G.S.flags.mapFound), 'keyboard: standing at the table ' + JSON.stringify(spot) + ' and pressing E finds the map');
  // 4. morning: clicking the lantern itself takes it
  await setup(); await E(() => { Object.assign(G.S.flags, { mapFound: 1, mapCopied: 1, mapReturned: 1, bookShelved: 1, morning: 1 }); G.S.inv.push('mapCopy'); G.loadMap('lroom', 'bed'); G.refresh(); });
  await p.waitForTimeout(400); r = await rects();
  await p.screenshot({ path: OUT + 'c2_click_lantern_before.png' });
  await clickWorld(r.roomLantern.x + r.roomLantern.w / 2, r.roomLantern.y + r.roomLantern.h / 2);
  await settle();
  ok(await E(() => !G.S.flags.lanternOnTable && G.has('lanternLit')), 'morning: clicking the lantern on the table takes it'); await p.screenshot({ path: OUT + 'c2_click_lantern_after.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
