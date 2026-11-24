// =====================================================================
//  MAPS — every location, built from code.
// =====================================================================
const MAPS = (() => {
  const T = GFX.T, S = GFX.SPR;
  const SOLID_TILES = new Set(['wallTop', 'wallPlaster', 'wallStone', 'wallWood', 'dark', 'water']);
  const LOW_TILES = new Set(['water']); // can be jumped over (but not landed in)

  function B(id, w, h, base = 'grass', seed = 1) {
    const m = { id, w, h, seed, ground: [...Array(h)].map(() => Array(w).fill(base)), objects: [], npcs: [], exits: [], spawns: {}, zones: [], clear: [], occ: [...Array(h)].map(() => Array(w).fill(false)) };
    const inb = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    m.set = (x, y, t) => { if (inb(x, y)) m.ground[y][x] = t; };
    m.get = (x, y) => inb(x, y) ? m.ground[y][x] : null;
    m.fill = (x, y, ww, hh, t) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) m.set(i, j, t); };
    m.path = (pts, t, wd = 2) => {
      for (let k = 0; k + 1 < pts.length; k++) {
        let [x0, y0] = pts[k]; const [x1, y1] = pts[k + 1];
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let s = 0; s <= steps; s++) {
          const x = Math.round(x0 + (x1 - x0) * s / (steps || 1)), y = Math.round(y0 + (y1 - y0) * s / (steps || 1));
          m.fill(x, y, wd, wd, t);
        }
      }
    };
    m.occupy = (x, y, ww, hh) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (inb(i, j)) m.occ[j][i] = true; };
    m.obj = (o) => {
      o.fw = o.fw || 1; o.fh = o.fh || 1; if (o.solid === undefined) o.solid = true;
      if (o.solid && !o.decal) m.occupy(o.x, o.y, o.fw, o.fh);
      if (o.reserve) m.occupy(o.x, o.y, o.fw, o.fh);
      m.objects.push(o); return o;
    };
    m.spr = (img, x, y, o = {}) => m.obj(Object.assign({ img, x, y }, o));
    m.tree = (x, y, col = 'orange', o = {}) => m.obj(Object.assign({ img: GFX.treeSprite(col, x * 7 + y * 13), x, y, dx: -11, dy: 2, kind: 'tree' }, o));
    m.pine = (x, y, o = {}) => m.obj(Object.assign({ img: (m.darkPines ? GFX.pineDark : GFX.pineSprite)(x * 5 + y * 3), x, y, dx: -8, dy: 2, kind: 'tree' }, o));
    m.dead = (x, y) => m.obj({ img: GFX.deadSprite(x + y), x, y, dx: -7, dy: 2, kind: 'tree' });
    m.house = (key, x, y, o) => {
      const fh = (o.roofH ?? 2) + (o.wallH ?? 2);
      const img = GFX.houseSprite(key, o);
      const h = m.obj({ img, x, y, fw: o.w, fh, dx: 0, dy: 0, id: key, name: o.name, look: o.look, kind: 'house' });
      if (o.chimney != null) h.smoke = [x * T + o.chimney * T + 8, (y + fh) * T - img.height + 2];
      if (o.door != null) {
        const d = m.obj({ x: x + o.door, y: y + fh - 1, fw: o.doorW || 1, fh: 1, solid: false, door: true, id: key + '_door', name: o.doorName || o.name, act: o.act, look: o.look, invisible: true, enter: o.enter });
        h.doorObj = d;
      }
      return h;
    };
    m.npc = (o) => { m.npcs.push(o); return o; };
    m.zone = (x, y, ww, hh, id, cond) => m.zones.push({ x, y, w: ww, h: hh, id, if: cond });
    m.exit = (x, y, ww, hh, to, spawn, o = {}) => m.exits.push(Object.assign({ x, y, w: ww, h: hh, to, spawn }, o));
    m.spawn = (name, x, y, dir = 'down') => { m.spawns[name] = [x, y, dir]; };
    m.keep = (x, y, ww, hh) => m.clear.push([x, y, ww, hh]);
    // keep trees off a road (and far enough away that their canopies don't hide the walker)
    m.keepRoad = (tile = 'path') => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m.ground[y][x] === tile) m.keep(x - 2, y - 1, 5, 4); };
    m.isClear = (x, y) => m.clear.some(([cx, cy, cw, ch]) => x >= cx && y >= cy && x < cx + cw && y < cy + ch);
    m.scatter = (fn, n, region, okTiles, seed = 5, spacing = 2) => {
      const rnd = GFX.RNG(seed); const [rx, ry, rw, rh] = region || [0, 0, w, h];
      let tries = 0, placed = 0;
      while (placed < n && tries < n * 30) {
        tries++;
        const x = rx + Math.floor(rnd() * rw), y = ry + Math.floor(rnd() * rh);
        if (!inb(x, y) || !okTiles.has(m.ground[y][x]) || m.isClear(x, y)) continue;
        let bad = false;
        for (let j = -spacing + 1; j < spacing && !bad; j++) for (let i = -spacing + 1; i < spacing; i++) if (inb(x + i, y + j) && m.occ[y + j][x + i]) { bad = true; break; }
        if (bad) continue;
        fn(x, y, rnd); placed++;
      }
    };
    return m;
  }
  const GRASS = new Set(['grass', 'leafy', 'flowers']);
  const FOREST = new Set(['forest']);
  const icon = n => GFX.ICONS[n];
  const leafPickup = (m, id, x, y) => m.obj({ img: icon('goldLeaf'), x, y, solid: false, id: 'leaf_' + id, name: 'Golden Leaf', pickup: 'leaf', leafId: id, sparkle: true, if: s => !s.leaves.includes(id) });
  const TREES = ['orange', 'yellow', 'red', 'orange', 'yellow', 'green'];

  const build = {};

  // =============================================================== COTTAGE
  build.cottage = () => {
    const m = B('cottage', 12, 10, 'wood', 3);
    m.name = "Luminara's Cottage"; m.music = 'dawn'; m.interior = true;
    m.fill(0, 0, 12, 1, 'wallTop'); m.fill(1, 1, 10, 2, 'wallWood'); m.fill(0, 0, 1, 10, 'wallTop'); m.fill(11, 0, 1, 10, 'wallTop'); m.fill(0, 9, 12, 1, 'wallTop'); m.set(6, 9, 'wood');
    m.spr(S.window, 5, 1, { solid: false, dy: -2, wallDecor: true });
    m.spr(S.window, 9, 1, { solid: false, dy: -2, wallDecor: true });
    m.spr(S.rugBlue, 4, 5, { fw: 2, fh: 2, solid: false, decal: true, dy: 4 });
    m.spr(S.bed, 1, 3, { fh: 2, dx: -2, id: 'bed', name: 'Bed', act: 'bed' });
    m.spr(S.chest, 2, 4, { id: 'box', name: 'Safekeeping Box', act: 'box', dy: -2 });
    m.spr(S.wardrobe, 3, 3, { id: 'wardrobe', name: 'Wardrobe', act: 'wardrobe', dy: 0 });
    m.spr(S.shelf, 6, 3, { fw: 2, id: 'shelf', name: 'Shelf', act: 'shelf', dy: 0 });
    m.spr(S.stove, 8, 3, { fw: 2, id: 'stove', name: 'Stove', act: 'stove', light: { r: 46, c: '255,150,70' } });
    m.spr(S.kettle, 9, 3, { solid: false, dy: -22, dx: -2, id: 'kettle_vis', sortOff: 2, invisible: false, noInteract: true });
    m.spr(S.cupboard, 10, 3, { id: 'cupboard', name: 'Cupboard', act: 'cupboard', dx: -4 });
    m.spr(S.tableSmall, 5, 6, { dx: 6, id: 'table', name: 'Table', act: 'table' });
    m.spr(S.chairFront, 4, 6, { solid: true, dx: 6, dy: -2, noInteract: true });
    m.spr(icon('lanternDim'), 5, 6, { solid: false, dx: 9, dy: -14, sortOff: 1, id: 'lantern_pick', name: 'Lantern', act: 'lanternPick', if: s => !s.flags.hasLantern });
    m.spr(icon('satchel'), 8, 7, { solid: false, id: 'satchel_pick', name: 'Satchel', act: 'satchelPick', if: s => !s.flags.hasSatchel, sparkle: true });
    m.spr(S.plant, 10, 8, { dx: 1 });
    m.spr(S.barrel, 1, 8, { dx: 1, id: 'pantry', name: 'Pantry Barrel', act: 'pantry' });
    m.exit(6, 9, 1, 1, 'hillside', 'door', { gate: 'cottageDoor' });
    m.spawn('start', 2, 6, 'down'); m.spawn('door', 6, 8, 'up');
    return m;
  };

  // =============================================================== HILLSIDE
  build.hillside = () => {
    const m = B('hillside', 30, 34, 'grass', 11);
    m.name = 'The Leafy Lane'; m.music = 'dawn'; m.particles = 'leaves';
    // lane
    m.path([[14, 7], [14, 11], [9, 11], [9, 18], [18, 18], [18, 25], [14, 25], [14, 33]], 'path', 2);
    m.fill(11, 7, 8, 2, 'path');
    // garden flowers
    m.fill(10, 3, 2, 4, 'flowers'); m.fill(19, 3, 2, 4, 'flowers');
    for (let y = 0; y < 34; y++) for (let x = 0; x < 30; x++) if (m.get(x, y) === 'grass' && GFX.hash(x, y, 4) < 0.18) m.set(x, y, 'leafy');
    m.house('cottage', 12, 3, { w: 6, roofH: 2, wallH: 2, wall: 'wood', door: 2, windows: [0, 4, 5], chimney: 4, flowers: true, name: "Luminara's Cottage", look: 'Home. A tiny wooden cottage with a crooked chimney.', enter: ['cottage', 'door'] });
    m.spr(S.chair, 17, 7, { id: 'chair', name: 'Chair', act: 'chair', dy: -1 });
    m.spr(S.barrel, 11, 6, { dy: 0 });
    // little fence round the garden
    for (let x = 9; x <= 20; x++) if (x < 13 || x > 16) m.spr(S.fenceH, x, 9, { dy: 0 });
    m.spr(S.fenceV, 9, 2, { dy: 0 }); m.spr(S.fenceV, 9, 3); m.spr(S.fenceV, 9, 4); m.spr(S.fenceV, 9, 5); m.spr(S.fenceV, 9, 6); m.spr(S.fenceV, 9, 7); m.spr(S.fenceV, 9, 8);
    m.spr(S.fenceV, 20, 2); m.spr(S.fenceV, 20, 3); m.spr(S.fenceV, 20, 4); m.spr(S.fenceV, 20, 5); m.spr(S.fenceV, 20, 6); m.spr(S.fenceV, 20, 7); m.spr(S.fenceV, 20, 8);
    // rocks where butterflies rest
    m.spr(S.bigRock, 5, 14, { fw: 2, id: 'rock1', name: 'Mossy Rock', act: 'butterflyRock', butterflies: 2 });
    m.spr(S.bigRock, 21, 21, { fw: 2, id: 'rock2', name: 'Big Rock', act: 'butterflyRock', butterflies: 3 });
    m.spr(S.bigRock, 10, 28, { fw: 2, id: 'rock3', name: 'Sunny Rock', act: 'butterflyRock', butterflies: 2 });
    m.spr(S.bush, 7, 15, { dy: 0 }); m.spr(S.bush, 23, 22); m.spr(S.bush, 12, 29);
    m.spr(S.sign, 16, 31, { id: 'sign_kv', name: 'Signpost', look: 'The signpost reads: "KRAXENVILLE — just down the lane."' });
    leafPickup(m, 'hill1', 25, 6); leafPickup(m, 'hill2', 3, 27);
    m.keep(10, 2, 11, 8); m.keep(24, 5, 3, 3); m.keep(2, 26, 3, 3);
    m.scatter((x, y, r) => m.tree(x, y, TREES[Math.floor(r() * TREES.length)]), 140, [0, 0, 30, 34], GRASS, 21, 2);
    m.exit(13, 33, 4, 1, 'town', 'north', { gate: 'laneSouth' });
    m.spawn('door', 14, 8, 'down'); m.spawn('south', 14, 31, 'up'); m.spawn('chair', 17, 8, 'down');
    return m;
  };

  // =============================================================== KRAXENVILLE
  build.town = () => {
    const m = B('town', 52, 42, 'grass', 23);
    m.name = 'Kraxenville'; m.music = 'town'; m.particles = 'leaves';
    for (let y = 0; y < 42; y++) for (let x = 0; x < 52; x++) if (GFX.hash(x, y, 8) < 0.16) m.set(x, y, 'leafy');
    // roads
    m.path([[19, 0], [19, 16]], 'path', 2); m.fill(19, 15, 6, 2, 'path');
    m.fill(18, 17, 16, 11, 'cobble');                    // market square
    m.fill(23, 14, 4, 3, 'cobble');                      // guild steps
    m.path([[34, 21], [44, 21], [44, 18]], 'cobble', 2);  // to coach house
    m.path([[38, 17], [41, 17]], 'cobble', 2);
    m.path([[17, 21], [3, 21]], 'cobble', 2);            // west road
    m.fill(0, 20, 4, 4, 'path');
    m.path([[9, 21], [9, 18]], 'cobble', 2);             // tavern
    m.path([[18, 26], [10, 26], [10, 31]], 'cobble', 2); // iron cauldron
    m.path([[34, 27], [34, 32], [40, 32]], 'cobble', 2); // merchant's hall
    m.fill(24, 28, 3, 10, 'cobble');                     // alley to cookshop
    m.fill(20, 37, 14, 2, 'cobble');
    m.path([[32, 16], [32, 12], [41, 12], [41, 11]], 'path', 2); // to manor gate
    // fields & river
    m.fill(1, 8, 8, 5, 'wheat');
    for (let x = 0; x < 52; x++) { const yc = Math.round(39.5 - Math.max(0, x - 30) * 0.32); m.fill(x, yc, 1, 3, 'water'); m.fill(x, yc + 3, 1, 42, 'grass'); }
    for (let y = 37; y < 42; y++) for (let x = 12; x < 14; x++) if (m.get(x, y) === 'water') m.set(x, y, 'bridge');
    m.path([[12, 33], [12, 38]], 'path', 2);
    m.path([[12, 33], [20, 33], [20, 37]], 'path', 2);
    // ---- manor garden
    m.fill(36, 1, 13, 9, 'grass'); m.fill(37, 7, 10, 2, 'flowers'); m.fill(41, 7, 1, 3, 'path');
    for (let x = 35; x <= 49; x++) { if (x === 41) continue; m.spr(S.wallH, x, 10); }
    for (let y = 1; y < 10; y++) { m.spr(S.wallV, 35, y); m.spr(S.wallV, 49, y); }
    for (let x = 35; x <= 49; x++) m.spr(S.wallH, x, 0, { dy: 0 });
    m.house('manor', 38, 2, { w: 9, roofH: 2, wallH: 3, wall: 'stone', door: 4, doorW: 1, windows: [0, 1, 2, 6, 7, 8], chimney: 7, roof: 'slate', sign: 'manor', signAt: 5, name: "Lord Aldermere's Manor", look: "Lord Aldermere's grand manor. Polished windows, prim hedges.", act: 'manorDoor' });
    m.tree(37, 8, 'green'); m.tree(47, 8, 'green');
    m.spr(S.flowerpot, 39, 9, { solid: false }); m.spr(S.flowerpot, 44, 9, { solid: false });
    leafPickup(m, 'manor', 47, 3);
    // ---- buildings
    m.house('guild', 21, 10, { w: 7, roofH: 2, wallH: 2, door: 3, windows: [0, 1, 5, 6], chimney: 5, sign: 'guild', signAt: 4, name: 'Kraxenville Guild', look: "The Merchants' Guild — a green shield with crossed axes and a compass star hangs above the door.", enter: ['guild', 'door'] });
    m.spr(S.noticeBoard, 28, 15, { fw: 2, id: 'board', name: 'Notice Board', act: 'noticeBoard' });
    m.house('tavern', 6, 14, { w: 6, roofH: 2, wallH: 2, door: 3, windows: [0, 1, 4, 5], chimney: 1, sign: 'tavern', signAt: 2, roof: 'red', name: 'Kraxenville Tavern', look: 'Laughter and the clink of mugs spill out of the tavern.', act: 'tavernDoor' });
    m.house('coach', 36, 13, { w: 7, roofH: 2, wallH: 2, wall: 'wood', door: 2, doorW: 2, windows: [0, 5, 6], sign: 'coach', signAt: 4, roof: 'slate', name: 'Kraxenville Coach House', look: 'The Coach House. It smells of hay and horses.', act: 'coachDoor' });
    m.house('cauldron', 7, 27, { w: 7, roofH: 2, wallH: 2, door: 3, windows: [0, 1, 5, 6], chimney: 5, sign: 'cauldron', signAt: 4, flowers: true, name: 'The Iron Cauldron', look: 'The Iron Cauldron — the best stew in Kraxenville.', enter: ['cauldron', 'door'] });
    m.house('hall', 36, 27, { w: 7, roofH: 2, wallH: 2, wall: 'stone', door: 3, windows: [0, 1, 5, 6], sign: 'scales', signAt: 4, roof: 'slate', name: "Merchant's Hall", look: "The Merchant's Hall, where coin is counted and deals are struck.", act: 'hallDoor' });
    m.house('cookshop', 27, 33, { w: 7, roofH: 2, wallH: 2, door: 1, windows: [3, 4, 5], chimney: 5, sign: 'cook', signAt: 2, name: 'The Cookshop', look: 'The Cookshop bakery. The smell of pastry makes your tummy rumble.', act: 'cookDoor' });
    m.house('houseA', 15, 29, { w: 5, roofH: 2, wallH: 2, door: 2, windows: [0, 4], chimney: 3, flowers: true, name: 'A cottage', look: 'Somebody\'s home. Better not barge in.' });
    m.house('houseB', 29, 28, { w: 5, roofH: 2, wallH: 2, wall: 'wood', door: 2, windows: [0, 4], chimney: 1, name: 'A cottage', look: 'A neat little house with a herb box in the window.' });
    m.house('houseC', 13, 11, { w: 5, roofH: 2, wallH: 2, door: 2, windows: [0, 4], chimney: 0, roof: 'red', name: 'A cottage', look: 'The weaver\'s house. A loom clacks inside.' });
    m.house('houseD', 44, 23, { w: 5, roofH: 2, wallH: 2, wall: 'wood', door: 2, windows: [0, 4], chimney: 4, name: 'A cottage', look: 'The cooper\'s house. Barrels are stacked all around.' });
    // ---- market square
    m.spr(S.fountain, 24, 20, { fw: 3, fh: 2, id: 'fountain', name: 'Fountain', act: 'fountain', light: null });
    m.spr(S.stallFruit, 19, 17, { fw: 3, id: 'stallFruit', name: 'Fruit Stall', act: 'marigold', dx: -1 });
    m.spr(S.stallSpice, 30, 17, { fw: 3, id: 'stallSpice', name: 'Lesterfield Goods', act: 'osric', dx: -1 });
    m.spr(S.stallCloth, 19, 25, { fw: 3, id: 'stallCloth', name: 'Cloth Stall', look: 'Bolts of bright cloth from distant Wockville.', dx: -1 });
    m.spr(S.stallBread, 30, 25, { fw: 3, id: 'stallBread', name: 'Bread Stall', look: 'The bread stall is sold out today. Only crumbs remain.', dx: -1 });
    m.spr(S.bench, 21, 22, { fw: 2, solid: true, id: 'bench', name: 'Bench', act: 'benchSquare' });
    [[18, 17], [33, 17], [18, 27], [33, 27], [23, 14], [27, 14]].forEach(([x, y]) => m.spr(S.lamp, x, y, { light: { r: 40, c: '255,220,140' }, dy: 1 }));
    m.spr(S.barrel, 34, 19); m.spr(S.crate, 35, 19); m.spr(S.sack, 18, 19, { solid: false });
    // ---- coach yard
    m.spr(S.trough, 41, 18, { fw: 2, id: 'trough', name: 'Water Trough', look: 'A long trough of cool water for the horses.' });
    m.spr(S.hay, 43, 17, { dy: 0 }); m.spr(S.hay, 35, 16, { dy: 0 });
    m.spr(icon('bentNail'), 45, 19, { solid: false, id: 'nail_pick', name: 'Bent Nail', act: 'nailPick', if: s => !s.flags.gotNail, sparkle: true });
    m.spr(S.cart, 46, 15, { fw: 2, dy: 0 });
    m.spr(S.anvil, 34, 17, { solid: true });
    // ---- the green by the north entrance
    m.tree(13, 4, 'orange', { id: 'ballTree', name: 'Big Oak', act: 'ballTree', jumpAct: 'ballTreeJump' });
    m.spr(icon('ball'), 13, 4, { solid: false, dx: -2, dy: -30, sortOff: 30, id: 'stuckBall', noInteract: true, if: s => !s.flags.ballDown });
    m.spr(S.sign, 22, 6, { id: 'sign_n', name: 'Signpost', look: '"Welcome to KRAXENVILLE. Please mind the geese."' });
    // ---- west gate
    m.spr(S.wallV, 2, 18, { dy: 0 }); m.spr(S.wallV, 2, 19); m.spr(S.wallV, 2, 24); m.spr(S.wallV, 2, 25);
    m.spr(S.sign, 4, 19, { id: 'sign_w', name: 'Signpost', look: '"WEST ROAD — The Dark Forest. Travel with a guide!"' });
    // ---- the caravan yard outside the Merchants' Guild
    m.spr(S.wagon, 29, 11, { fw: 3, id: 'wagonY1', name: 'Caravan Wagon', act: 'cargo' });
    m.spr(S.wagon, 29, 13, { fw: 3, id: 'wagonY2', name: 'Caravan Wagon', act: 'cargo' });
    m.spr(S.barrel, 34, 14); m.spr(S.crate, 34, 15); m.spr(S.barrel, 27, 11, { solid: true });
    m.keep(27, 10, 6, 6);
    m.zone(26, 10, 9, 7, 'guildYard');
    // ---- a bench outside the pie shop
    m.spr(S.bench, 24, 38, { fw: 2, solid: true, id: 'benchPie', name: 'Bench', act: 'bench' });
    // south bridge sign
    m.spr(S.sign, 14, 35, { id: 'sign_s', name: 'Signpost', look: '"SOUTH — Brushwood, Wockville and Lesterfield."' });
    leafPickup(m, 'town1', 3, 36); leafPickup(m, 'town2', 50, 6);
    // ---- trees
    m.keep(18, 0, 10, 9); m.keep(10, 3, 9, 7); m.keep(34, 17, 13, 5); m.keep(30, 11, 6, 4); m.keep(36, 1, 13, 9); m.keep(19, 33, 15, 6); m.keep(2, 34, 4, 4); m.keep(48, 4, 3, 3); m.keep(0, 19, 5, 6); m.keep(33, 10, 3, 4);
    m.scatter((x, y, r) => m.tree(x, y, TREES[Math.floor(r() * TREES.length)]), 160, [0, 0, 52, 42], GRASS, 77, 2);
    // ---- exits & spawns
    m.exit(19, 0, 2, 1, 'hillside', 'south');
    m.exit(0, 20, 1, 4, null, null, { gate: 'westGate' });
    m.exit(12, 41, 2, 1, 'road', 'north', { gate: 'southRoad' });
    m.spawn('south', 12, 38, 'up');
    m.spawn('north', 19, 2, 'down'); m.spawn('guild', 24, 15, 'down'); m.spawn('cauldron', 10, 32, 'down'); m.spawn('west', 2, 21, 'right');
    m.spawn('bench', 22, 23, 'down');
    // ---- people
    m.npc({ id: 'fredrick', char: 'fredrick', x: 27, y: 23, dir: 'down', name: 'Fredrick', act: 'fredrick', color: '#2a7a4a', voice: 0.8 });
    m.npc({ id: 'marigold', char: 'marigold', x: 22, y: 18, dir: 'down', name: 'Marigold', act: 'marigold', color: '#c8603a', voice: 1.3 });
    m.npc({ id: 'osric', char: 'osric', x: 29, y: 18, dir: 'down', name: 'Osric', act: 'osric', color: '#6a3a8a', voice: 0.7 });
    m.npc({ id: 'baker', char: 'baker', x: 30, y: 37, dir: 'down', name: 'Mistress Pell', act: 'baker', color: '#a87440', voice: 1.1 });
    m.npc({ id: 'bertram', char: 'bertram', x: 40, y: 20, dir: 'down', name: 'Bertram', act: 'bertram', color: '#8a6a3a', voice: 0.65 });
    m.npc({ id: 'clover', char: 'horse', x: 38, y: 19, dir: 'left', name: 'Clover', act: 'clover', horse: true, voice: 0.5, fw: 2 });
    m.npc({ id: 'pemberton', char: 'pemberton', x: 43, y: 11, dir: 'left', name: 'Pemberton', act: 'pemberton', color: '#3a3a4a', voice: 0.9 });
    m.npc({ id: 'kid1', char: 'kid1', x: 12, y: 7, dir: 'right', name: 'Pip', act: 'kids', color: '#c84a3a', voice: 1.7 });
    m.npc({ id: 'kid2', char: 'kid2', x: 15, y: 7, dir: 'left', name: 'Nell', act: 'kids', color: '#3e7a32', voice: 1.8 });
    m.npc({ id: 'vA', char: 'villagerA', x: 29, y: 24, dir: 'left', name: 'Farmer Joss', act: 'villagerA', color: '#4a4a7a', wander: 3, voice: 0.85 });
    m.npc({ id: 'vB', char: 'villagerB', x: 12, y: 22, dir: 'down', name: 'Old Maud', act: 'villagerB', color: '#a04a6a', wander: 2, voice: 1.2 });
    m.npc({ id: 'vC', char: 'villagerC', x: 15, y: 23, dir: 'down', name: 'Hamish', act: 'villagerC', color: '#345a5a', wander: 2, voice: 0.75 });
    m.npc({ id: 'tilda', char: 'tilda', x: 22, y: 25, dir: 'left', name: 'Tilda', act: 'tilda', color: '#7a4aa0', voice: 1.2 });
    m.npc({ id: 'gerald', char: 'gerald', x: 31, y: 15, dir: 'left', name: 'Gerald', act: 'crew', color: '#a83a2a', voice: 0.8, if: s => !s.flags.departed });
    m.npc({ id: 'aldric', char: 'aldric', x: 28, y: 11, dir: 'right', name: 'Aldric', act: 'crew', color: '#3a6a9a', voice: 1.05, if: s => !s.flags.departed });
    m.npc({ id: 'ronald', char: 'ronald', x: 28, y: 13, dir: 'right', name: 'Ronald', act: 'crew', color: '#7a5a3a', voice: 0.7, if: s => !s.flags.departed });
    return m;
  };

  // =============================================================== GUILD (interior)
  build.guild = () => {
    const m = B('guild', 16, 11, 'stone', 5);
    m.name = 'Kraxenville Guild'; m.music = 'town'; m.interior = true;
    m.fill(0, 0, 16, 1, 'wallTop'); m.fill(1, 1, 14, 2, 'wallStone'); m.fill(0, 0, 1, 11, 'wallTop'); m.fill(15, 0, 1, 11, 'wallTop'); m.fill(0, 10, 16, 1, 'wallTop'); m.set(7, 10, 'stone'); m.set(8, 10, 'stone');
    m.spr(S.banner, 3, 1, { solid: false, dy: 4, wallDecor: true }); m.spr(S.banner, 12, 1, { solid: false, dy: 4, wallDecor: true });
    m.spr(S.window, 6, 1, { solid: false, dy: -2, wallDecor: true }); m.spr(S.window, 9, 1, { solid: false, dy: -2, wallDecor: true });
    m.spr(S.rug, 5, 5, { fw: 3, fh: 2, solid: false, decal: true });
    m.spr(S.counter, 5, 4, { fw: 4, id: 'gcounter', name: 'Guild Counter', look: 'Ledgers, inkpots and a brass bell.' });
    m.spr(S.shelf, 1, 3, { fw: 2 }); m.spr(S.shelf, 13, 3, { fw: 2 });
    m.spr(S.crate, 1, 8); m.spr(S.crate, 2, 8); m.spr(S.barrel, 1, 7); m.spr(S.barrel, 14, 8); m.spr(S.sack, 13, 8);
    m.spr(S.table, 11, 6, { fw: 2, id: 'mapTable', name: 'Map Table', act: 'mapTable' });
    m.spr(S.noticeBoard, 2, 5, { fw: 2, id: 'gboard', name: 'Job Board', act: 'noticeBoard' });
    m.exit(7, 10, 2, 1, 'town', 'guild');
    m.spawn('door', 7, 9, 'up');
    m.npc({ id: 'henry', char: 'henry', x: 7, y: 3, dir: 'down', name: 'Guild Master Henry', act: 'henry', color: '#2c6a3a', voice: 0.75 });
    return m;
  };

  // =============================================================== IRON CAULDRON (interior)
  build.cauldron = () => {
    const m = B('cauldron', 16, 11, 'wood', 9);
    m.name = 'The Iron Cauldron'; m.music = 'dawn'; m.interior = true;
    m.fill(0, 0, 16, 1, 'wallTop'); m.fill(1, 1, 14, 2, 'wallPlaster'); m.fill(0, 0, 1, 11, 'wallTop'); m.fill(15, 0, 1, 11, 'wallTop'); m.fill(0, 10, 16, 1, 'wallTop'); m.set(7, 10, 'wood'); m.set(8, 10, 'wood');
    m.spr(S.fireplace, 2, 2, { fw: 2, dy: 6, id: 'fire', name: 'Fireplace', look: 'A crackling fire. Warm as a hug.', light: { r: 50, c: '255,170,80' } });
    m.spr(S.window, 6, 1, { solid: false, dy: -2, wallDecor: true }); m.spr(S.window, 13, 1, { solid: false, dy: -2, wallDecor: true });
    m.spr(S.counter, 9, 3, { fw: 4, id: 'bar', name: 'Counter', look: 'A great iron cauldron of stew bubbles behind the counter.' });
    m.spr(S.cauldron, 13, 3, { id: 'bigpot', name: 'The Iron Cauldron', look: 'The famous iron cauldron. Beef, carrots, potatoes and a secret herb.' });
    m.spr(S.table, 3, 6, { fw: 2, id: 'ftable', name: 'Table', look: 'A sturdy table, worn smooth by many elbows.' });
    m.spr(S.stewBowl, 3, 6, { solid: false, dx: 6, dy: -12, sortOff: 1 }); m.spr(S.stewBowl, 4, 6, { solid: false, dx: 6, dy: -12, sortOff: 1 });
    m.spr(S.candle, 4, 6, { solid: false, dx: 2, dy: -14, sortOff: 1, light: { r: 26, c: '255,200,120' } });
    m.spr(S.table, 10, 7, { fw: 2 }); m.spr(S.mug, 10, 7, { solid: false, dx: 8, dy: -13, sortOff: 1 });
    m.spr(S.chairFront, 2, 6, { dx: 2 }); m.spr(S.chairFront, 9, 7, { dx: 2 });
    m.spr(S.barrel, 1, 9); m.spr(S.plant, 14, 9);
    m.exit(7, 10, 2, 1, 'town', 'cauldron');
    m.spawn('door', 7, 9, 'up');
    m.npc({ id: 'innkeeper', char: 'innkeeper', x: 13, y: 4, dir: 'left', name: 'Brenna', act: 'innkeeper', color: '#7a3a2a', voice: 1.05 });
    m.npc({ id: 'patron', char: 'tobias', x: 5, y: 6, dir: 'left', name: 'Old Tom', act: 'patron', color: '#7a5a3a', voice: 0.7 });
    return m;
  };

  // =============================================================== THE BRUSHWOOD ROAD
  build.road = () => {
    const m = B('road', 30, 46, 'grass', 71);
    m.name = 'The Brushwood Road'; m.music = 'town'; m.particles = 'leaves';
    for (let y = 0; y < 46; y++) for (let x = 0; x < 30; x++) if (GFX.hash(x, y, 12) < 0.2) m.set(x, y, 'leafy');
    m.path([[14, 0], [14, 8], [10, 14], [10, 20], [16, 26], [18, 32], [14, 38], [14, 45]], 'path', 2);
    m.fill(20, 5, 8, 6, 'wheat'); m.fill(2, 30, 7, 6, 'wheat'); m.fill(22, 36, 6, 5, 'flowers');
    m.spr(S.bigRock, 4, 10, { fw: 2, id: 'rockR1', name: 'Large Rock', look: 'A large rock surrounded by overgrown shrubbery.' });
    m.spr(S.bigRock, 22, 17, { fw: 2, id: 'rockR2', name: 'Large Rock', look: 'Moss grows on the shady side of the rock.' });
    m.spr(S.bigRock, 6, 39, { fw: 2, id: 'rockR3', name: 'Large Rock', look: 'A smooth, sun-warmed rock.' });
    m.spr(S.bush, 7, 11); m.spr(S.bush, 24, 18); m.spr(S.rock, 19, 28); m.spr(S.rock, 11, 33);
    m.spr(S.sign, 17, 3, { id: 'signR', name: 'Signpost', look: '"KRAXENVILLE — north. BRUSHWOOD — south."' });
    m.spr(S.fenceH, 20, 11); m.spr(S.fenceH, 21, 11); m.spr(S.fenceH, 22, 11); m.spr(S.fenceH, 23, 11);
    m.keep(6, 18, 18, 5); m.keep(12, 0, 6, 4); m.keep(12, 42, 6, 4); m.keepRoad();
    m.scatter((x, y, r) => m.tree(x, y, TREES[Math.floor(r() * TREES.length)]), 130, [0, 0, 30, 46], GRASS, 31, 2);
    m.zone(7, 18, 11, 3, 'foxCrossing');
    m.exit(13, 0, 4, 1, 'town', 'south', { gate: 'roadNorth' });
    m.exit(13, 45, 4, 1, 'brushwood', 'north');
    m.spawn('north', 14, 2, 'down'); m.spawn('south', 14, 43, 'up');
    return m;
  };

  // =============================================================== BRUSHWOOD
  build.brushwood = () => {
    const m = B('brushwood', 34, 26, 'grass', 81);
    m.name = 'Brushwood'; m.music = 'dawn'; m.particles = 'leaves';
    for (let y = 0; y < 26; y++) for (let x = 0; x < 34; x++) if (GFX.hash(x, y, 14) < 0.18) m.set(x, y, 'leafy');
    m.path([[16, 0], [16, 7]], 'path', 2);
    m.fill(6, 7, 21, 8, 'path');
    m.path([[8, 14], [4, 20], [4, 25]], 'path', 2);
    m.fill(22, 17, 10, 7, 'wheat'); m.fill(10, 17, 8, 3, 'flowers');
    m.house('brushTavern', 12, 3, { w: 8, roofH: 2, wallH: 2, door: 3, windows: [0, 1, 5, 6, 7], chimney: 6, sign: 'tavern', signAt: 4, roof: 'red', flowers: true, name: 'Brushwood Tavern', look: 'The Brushwood Tavern. It smells of fresh bread and woodsmoke.', act: 'brushTavern' });
    m.house('bwA', 2, 2, { w: 5, roofH: 2, wallH: 2, wall: 'wood', door: 2, windows: [0, 4], chimney: 3, name: 'A cottage', look: "A farmer's cottage with muddy boots by the door." });
    m.house('bwB', 25, 2, { w: 6, roofH: 2, wallH: 2, door: 2, windows: [0, 4, 5], chimney: 1, roof: 'slate', name: 'A cottage', look: 'Herbs hang drying in the window.' });
    m.spr(S.wagon, 7, 9, { fw: 3, id: 'wagonB1', name: 'Wagon', act: 'lastBarrel' });
    m.spr(S.wagon, 12, 9, { fw: 3, id: 'wagonB2', name: 'Wagon', act: 'lastBarrel' });
    m.spr(S.wagon, 18, 9, { fw: 3, id: 'wagonB3', name: 'Wagon', act: 'lastBarrel' });
    m.spr(S.well, 24, 12, { fw: 2, id: 'well', name: 'Well', act: 'well' });
    m.spr(S.barrel, 20, 6); m.spr(S.barrel, 21, 6); m.spr(S.hay, 4, 8); m.spr(S.trough, 1, 12, { fw: 2 });
    m.spr(S.sign, 18, 1, { id: 'signB', name: 'Signpost', look: '"BRUSHWOOD. Lesterfield — south-west, by way of the Dark Forest."' });
    m.keep(5, 6, 23, 10); m.keep(14, 0, 5, 3); m.keep(2, 15, 5, 11); m.keepRoad();
    m.scatter((x, y, r) => m.tree(x, y, TREES[Math.floor(r() * TREES.length)]), 70, [0, 0, 34, 26], GRASS, 41, 2);
    m.exit(15, 0, 3, 1, 'road', 'south', { gate: 'roadNorth' });
    m.exit(3, 25, 3, 1, null, null, { gate: 'brushSouth' });
    m.spawn('north', 16, 2, 'down');
    m.npc({ id: 'horseL', char: 'horse', x: 7, y: 11, dir: 'left', name: 'Clover', act: 'horseB', horse: true, fw: 2, voice: 0.5, if: s => s.flags.shod });
    m.npc({ id: 'horseL', char: 'horseCream', x: 7, y: 11, dir: 'left', name: 'Biscuit', act: 'horseB', horse: true, fw: 2, voice: 0.5, if: s => !s.flags.shod });
    m.npc({ id: 'juniper', char: 'horseDark', x: 12, y: 11, dir: 'left', name: 'Juniper', act: 'horseB', horse: true, fw: 2, voice: 0.5 });
    m.npc({ id: 'bramble', char: 'horseGrey', x: 18, y: 11, dir: 'left', name: 'Bramble', act: 'horseB', horse: true, fw: 2, voice: 0.5 });
    m.npc({ id: 'kalen', char: 'kalen', x: 16, y: 8, dir: 'down', name: 'Kalen', act: 'kalen', color: '#5a8a3a', voice: 1.0 });
    m.npc({ id: 'winston', char: 'winston', x: 19, y: 13, dir: 'left', name: 'Winston', act: 'winston', color: '#8a6a3a', voice: 0.8 });
    m.npc({ id: 'aldric', char: 'aldric', x: 15, y: 13, dir: 'down', name: 'Aldric', act: 'aldricB', color: '#3a6a9a', voice: 1.05 });
    m.npc({ id: 'ronald', char: 'ronald', x: 22, y: 10, dir: 'left', name: 'Ronald', act: 'ronaldB', color: '#7a5a3a', voice: 0.7 });
    return m;
  };

  // =============================================================== CHAPTER TWO: THE DARK FOREST
  build.forest_path = () => {
    const m = B('forest_path', 28, 48, 'forest', 201);
    m.name = 'The Dark Forest'; m.music = 'forest'; m.darkPines = true;
    for (let y = 0; y < 48; y++) for (let x = 0; x < 28; x++) if (GFX.hash(x, y, 21) < 0.12) m.set(x, y, 'mud');
    m.path([[14, 0], [14, 9], [12, 13], [11, 20], [13, 26], [16, 31], [16, 38], [14, 47]], 'fpath', 2);
    m.fill(15, 40, 4, 3, 'mud'); m.fill(8, 22, 3, 3, 'mud');
    // decorations: moss, white mushrooms, fallen logs
    for (const [x, y] of [[9, 4], [20, 14], [6, 18], [19, 24], [8, 30], [21, 36], [10, 42], [18, 44]]) m.spr(S.mushroomsWhite, x, y, { solid: false, decal: true });
    m.spr(S.log, 4, 13, { fw: 2, id: 'logF1', name: 'Fallen Log', look: 'A fallen spruce, soft with moss.' });
    m.spr(S.log, 20, 28, { fw: 2, id: 'logF2', name: 'Fallen Log', look: 'White mushrooms grow along the rotting bark.' });
    m.spr(S.stump, 22, 19, { id: 'stumpF', name: 'Old Stump', look: 'An old stump, damp and dark.' });
    // a flat rock (it can prop up a wagon), half hidden behind a pine like the round ones that can't
    m.spr(S.flatRock, 19, 5, { dx: 10, solid: false, id: 'flatRock', name: 'Flat Rock', act: 'flatRock', if: s => !s.flags.gotFlatRock });
    m.spr(S.rock, 7, 9, { id: 'roundRock1', name: 'Round Rock', look: 'A round, mossy rock. It would roll right out from under anything.' });
    m.spr(S.rock, 22, 8, { id: 'roundRock2', name: 'Round Rock', look: 'Smooth and round. Not much use for propping anything up.' });
    // While Ronald's wheel is mended, the three wagons stand in a line on the path facing south, horses still hitched:
    // Luminara's at the front, Aldric's behind it, and Ronald's at the back (the barrels beside it once unloaded).
    const stopped = s => s.flags.wheelStopped && !s.flags.wheelFixed;
    const parked = (horse, gy, o) => { const r = GFX.rig(horse, null, 'down'); // gy: the ground line below the bench, in pixels
      return m.spr(r.c, 14, gy / T - 2, Object.assign({ fw: 2, fh: 2, dx: 232 - r.ax - 14 * T, dy: r.c.height - r.ay }, o)); };
    parked('horse', 176, { id: 'myWagonC', name: 'Your Wagon', act: 'myWagon', if: s => stopped(s) && s.flags.shod });
    parked('horseCream', 176, { id: 'myWagonB', name: 'Your Wagon', act: 'myWagon', if: s => stopped(s) && !s.flags.shod });
    parked('horseDark', 112, { id: 'aldWagon', name: "Aldric's Wagon", act: 'aldWagon', if: stopped });
    parked('horseGrey', 64, { id: 'ronWagon', name: "Ronald's Wagon", act: 'ronWagon', if: stopped });
    m.spr(S.flatRock, 13, 3, { solid: false, noShadow: true, dx: 6, dy: 3, sortOff: 1, id: 'rockUnder', if: s => stopped(s) && s.flags.rockPlaced });
    for (const [x, y] of [[17, 2], [18, 2], [17, 3]]) m.spr(S.barrel, x, y, { if: s => stopped(s) && s.flags.barrelsOff && !s.flags.barrelsBack });
    m.npc({ id: 'ronaldF', char: 'ronald', x: 12, y: 4, dir: 'right', name: 'Ronald', act: 'ronaldF', color: '#7a5a3a', voice: 0.7, if: stopped });
    m.npc({ id: 'aldricF', char: 'aldric', x: 17, y: 6, dir: 'left', name: 'Aldric', act: 'aldricF', color: '#3a6a9a', voice: 1.05, if: stopped });
    m.keep(9, 0, 10, 14); m.keepRoad('fpath');
    m.scatter((x, y) => m.pine(x, y), 150, [0, 0, 28, 48], new Set(['forest', 'mud']), 211, 2);
    m.zone(0, 7, 28, 2, 'wheelStop', s => !s.flags.wheelStopped);
    m.zone(0, 30, 28, 2, 'luminaWisp', s => s.flags.lanternLit && !s.flags.wispSeen);
    m.exit(13, 47, 4, 1, 'forest_bog', 'north', { gate: 'toBog' });
    m.spawn('north', 14, 2, 'down'); m.spawn('south', 14, 45, 'up');
    m.spawn('wheel', 12, 9, 'up'); m.spawn('drive', 14, 10, 'down');   // climbing down from her wagon, and back up
    return m;
  };

  build.forest_bog = () => {
    const m = B('forest_bog', 30, 44, 'forest', 233);
    m.name = 'The Misty Bog'; m.music = 'forest'; m.darkPines = true;
    for (let y = 0; y < 44; y++) for (let x = 0; x < 30; x++) if (GFX.hash(x, y, 23) < 0.3) m.set(x, y, 'mud');
    m.fill(6, 17, 18, 8, 'mud');
    m.path([[14, 0], [14, 8], [10, 13], [12, 16]], 'fpath', 2);
    m.path([[17, 25], [19, 30], [20, 35], [16, 40], [15, 43]], 'fpath', 2);
    for (const [x, y] of [[8, 6], [21, 12], [4, 30], [24, 33], [9, 38]]) m.spr(S.mushroomsWhite, x, y, { solid: false, decal: true });
    // the owls, perched on a dead tree on the left
    m.dead(5, 11);
    m.npc({ id: 'owl1', char: 'owl', x: 4, y: 10, dir: 'down', name: 'Owl', act: 'owls', static: true, perch: -24, voice: 1.4 });
    m.npc({ id: 'owl2', char: 'owl', x: 6, y: 10, dir: 'down', name: 'Owl', act: 'owls', static: true, perch: -20, voice: 1.6 });
    // the old waymarker at the edge of the mist; the mist itself; the glowing trail it hides
    m.spr(S.waystone[0], 12, 17, { id: 'marker', name: 'Old Waymarker', act: 'marker' });
    const misty = s => !s.flags.trailFound;
    m.fog = [{ x: 0, y: 19, w: 30, h: 7, if: misty }];
    m.obj({ x: 0, y: 21, fw: 30, fh: 1, invisible: true, if: misty });
    for (const [x, y] of [[13, 19], [14, 21], [15, 22], [16, 24]]) m.spr(S.trailStone, x, y, { solid: false, decal: true, noShadow: true, light: { r: 16, c: '170,255,190' }, if: s => s.flags.trailFound });
    m.keep(9, 0, 10, 10); m.keep(10, 16, 10, 10); m.keepRoad('fpath');
    m.scatter((x, y) => m.pine(x, y), 120, [0, 0, 30, 44], new Set(['forest', 'mud']), 241, 2);
    m.zone(0, 19, 30, 2, 'mistEdge', s => !s.flags.trailFound);
    m.zone(0, 27, 30, 2, 'awoo', s => s.flags.trailFound && !s.flags.deerSeen);
    m.zone(0, 35, 30, 2, 'sunShower', s => s.flags.deerSeen && !s.flags.sunShower);
    m.exit(14, 43, 4, 1, 'lesterfield', 'arrive', { gate: 'toLesterfield' });
    m.spawn('north', 14, 2, 'down'); m.spawn('south', 15, 41, 'up');
    return m;
  };

  // =============================================================== CHAPTER TWO: LESTERFIELD
  // Time of day matters here: afternoon on arrival, evening once the horses are at the stables, the next morning for the
  // market. People and stalls appear with `if:` on the story flags.
  const afternoon = s => !s.flags.gusPaid, evening = s => s.flags.gusPaid && !s.flags.morning, morning = s => !!s.flags.morning;
  build.lesterfield = () => {
    const m = B('lesterfield', 48, 36, 'grass', 301);
    m.name = 'Lesterfield'; m.music = 'town'; m.particles = 'leaves';
    for (let y = 0; y < 36; y++) for (let x = 0; x < 48; x++) if (GFX.hash(x, y, 31) < 0.14) m.set(x, y, 'leafy');
    // streets of smooth, light-grey cobblestone
    m.path([[22, 0], [22, 5]], 'path', 2);
    m.fill(22, 5, 2, 24, 'cobble');                      // the main street
    m.fill(24, 9, 12, 5, 'cobble');                      // in front of the tavern
    m.fill(14, 15, 18, 9, 'cobble');                     // the market square
    m.fill(32, 19, 16, 2, 'cobble');                     // east street: the bookshop, the inn and the stables
    m.fill(3, 19, 11, 2, 'cobble'); m.fill(0, 19, 3, 2, 'path');   // west road
    m.fill(38, 17, 4, 2, 'cobble');                      // inn steps
    m.fill(38, 21, 2, 4, 'path'); m.fill(38, 25, 10, 8, 'path');   // the stable yard
    // ---- buildings (overhanging, close together)
    m.house('lsmithy', 14, 5, { w: 6, roofH: 2, wallH: 2, wall: 'stone', door: 3, windows: [0, 5], chimney: 1, roof: 'slate', sign: 'sword', signAt: 2, name: 'Weaponsmith', look: 'The weaponsmith. Blades and armour hang in the window.', act: 'smithyDoor' });
    m.house('ltav', 25, 5, { w: 8, roofH: 2, wallH: 2, door: 2, windows: [0, 1, 4, 6, 7], chimney: 6, sign: 'tavern', signAt: 4, roof: 'red', flowers: true, name: 'Lesterfield Tavern', look: 'The Lesterfield Tavern. Loud conversation and the smell of fresh bread drift out.', enter: ['ltavern', 'door'] });
    m.house('lh1', 35, 4, { w: 6, roofH: 2, wallH: 2, wall: 'wood', door: 2, windows: [0, 4, 5], chimney: 4, name: 'A house', look: 'A tall, narrow house leaning over the street.' });
    m.house('lh2', 6, 9, { w: 6, roofH: 2, wallH: 2, door: 3, windows: [0, 1, 5], chimney: 1, roof: 'slate', name: 'A house', look: 'Window boxes full of late marigolds.' });
    m.house('lh3', 7, 22, { w: 6, roofH: 2, wallH: 2, wall: 'wood', door: 2, windows: [0, 4, 5], chimney: 4, roof: 'red', name: 'A house', look: 'Somebody is baking. It smells of cinnamon.' });
    m.house('lh4', 15, 26, { w: 5, roofH: 2, wallH: 2, door: 2, windows: [0, 4], chimney: 3, name: 'A house', look: 'A cat sleeps on the windowsill.' });
    m.house('lh5', 25, 26, { w: 6, roofH: 2, wallH: 2, wall: 'stone', door: 3, windows: [0, 1, 5], roof: 'slate', name: 'A house', look: 'Grey stone, and a brass knocker shaped like a fish.' });
    m.house('lh6', 31, 23, { w: 5, roofH: 2, wallH: 2, door: 2, windows: [0, 4], chimney: 1, roof: 'red', name: 'A house', look: 'Lace curtains, neatly drawn.' });
    // the Enchanted Library: a narrow old shop between the market square and the inn, easy to walk straight past
    m.house('llib', 32, 15, { w: 4, roofH: 2, wallH: 2, wall: 'wood', door: 1, windows: [2, 3], roof: 'slate', name: 'A dusty shop', look: 'A dusty shop window, piled high with old books.', act: 'libDoor' });
    m.spr(GFX.signIcon('books'), 35, 17, { solid: false, dx: 2, dy: -6, id: 'libSign', name: 'The Enchanted Library', act: 'libDoor', if: s => s.flags.libNoticed });
    m.house('linnH', 37, 13, { w: 8, roofH: 2, wallH: 2, door: 3, windows: [0, 1, 5, 6, 7], chimney: 6, sign: 'inn', signAt: 5, flowers: true, name: 'Lesterfield Inn', look: 'The Lesterfield Inn, warm and welcoming.', enter: ['linn', 'door'] });
    m.house('lstab', 40, 21, { w: 7, roofH: 2, wallH: 2, wall: 'wood', door: 2, doorW: 2, windows: [0, 6], roof: 'thatch', sign: 'stables', signAt: 5, name: 'Lesterfield Inn Stables', look: 'The Lesterfield Inn Stables. It smells of hay and horses.', act: 'stableDoor' });
    // ---- the weaponsmith at his anvil, straightening a long broadsword
    m.spr(S.anvilSword, 18, 10, { fw: 2, id: 'anvilL', name: 'Anvil', look: 'A long broadsword, being straightened on the anvil.' });
    // ---- the caravan, parked outside the tavern on arrival (horses still hitched)
    const parked = (horse, gx, gy, o) => { const r = GFX.rig(horse, null, 'down'), tx = Math.round(gx / T) - 1;
      return m.spr(r.c, tx, gy / T - 2, Object.assign({ fw: 2, fh: 2, dx: gx - r.ax - tx * T, dy: r.c.height - r.ay }, o)); };
    const atTavern = s => s.flags.lArrived && !s.flags.gusPaid;
    parked('horse', 27 * T, 12 * T, { id: 'lwagonMineC', name: 'Your Wagon', act: 'myWagonL', if: s => atTavern(s) && s.flags.shod });
    parked('horseCream', 27 * T, 12 * T, { id: 'lwagonMineB', name: 'Your Wagon', act: 'myWagonL', if: s => atTavern(s) && !s.flags.shod });
    parked('horseDark', 30 * T, 12 * T, { id: 'lwagonAld', name: "Aldric's Wagon", act: 'otherWagonL', if: atTavern });
    parked('horseGrey', 33 * T, 12 * T, { id: 'lwagonRon', name: "Ronald's Wagon", act: 'otherWagonL', if: atTavern });
    // ---- the stable yard: hay, a trough, and (once Gus has them) the wagons and horses
    for (let x = 38; x <= 47; x++) if (x > 39) m.spr(S.fenceH, x, 33, { dy: 0 });
    for (let y = 25; y < 33; y++) m.spr(S.fenceV, 47, y, { dy: 0 });
    m.spr(S.hay, 45, 25, { dy: 0 }); m.spr(S.hay, 46, 26, { dy: 0 }); m.spr(S.trough, 38, 29, { fw: 2, id: 'troughL', name: 'Water Trough', look: 'Cool, clear water for the horses.' });
    for (const [x, id] of [[39, 'ywagon1'], [42, 'ywagon2'], [45, 'ywagon3']]) m.spr(S.wagon, x, 31, { fw: 3, id, name: 'Wagon', look: 'One of the guild wagons, waiting in the stable yard.', if: s => s.flags.gusPaid && !s.flags.ch2Done });
    m.npc({ id: 'yhorse1', char: 'horse', x: 41, y: 27, dir: 'left', name: 'Clover', act: 'yardHorse', horse: true, fw: 2, voice: 0.5, if: s => s.flags.gusPaid && s.flags.shod });
    m.npc({ id: 'yhorse1b', char: 'horseCream', x: 41, y: 27, dir: 'left', name: 'Biscuit', act: 'yardHorse', horse: true, fw: 2, voice: 0.5, if: s => s.flags.gusPaid && !s.flags.shod });
    m.npc({ id: 'yhorse2', char: 'horseDark', x: 44, y: 28, dir: 'right', name: 'Juniper', act: 'yardHorse', horse: true, fw: 2, voice: 0.5, if: s => s.flags.gusPaid });
    m.npc({ id: 'yhorse3', char: 'horseGrey', x: 45, y: 30, dir: 'left', name: 'Bramble', act: 'yardHorse', horse: true, fw: 2, voice: 0.5, if: s => s.flags.gusPaid });
    // ---- the market square: stalls and musicians come out in the morning
    m.spr(S.stallTrinket, 15, 16, { fw: 3, id: 'stallTrinket', name: 'Trinket Stall', act: 'trinketStall', dx: -1, if: morning });
    m.spr(S.stallJam, 20, 16, { fw: 3, id: 'stallJam', name: 'Jams & Conserves', act: 'jamStall', dx: -1, if: morning });
    m.spr(S.stallFortune, 27, 16, { fw: 3, id: 'stallFortune', name: 'Fortunes Told', act: 'beatrice', dx: -1, if: morning });
    m.spr(S.well, 22, 21, { fw: 2, id: 'wellL', name: 'Well', look: 'The town well. Somebody has dropped a ribbon down it.' });
    [[14, 15], [31, 15], [14, 23], [31, 23], [24, 9], [35, 9], [38, 18]].forEach(([x, y]) => m.spr(S.lamp, x, y, { light: { r: 40, c: '255,220,140' }, dy: 1 }));
    m.spr(S.barrel, 34, 10); m.spr(S.crate, 35, 11); m.spr(S.sack, 24, 13, { solid: false }); m.spr(S.flowerpot, 36, 18, { solid: false }); m.spr(S.flowerpot, 43, 18, { solid: false });
    m.spr(S.sign, 24, 3, { id: 'signL', name: 'Signpost', look: '"Welcome to LESTERFIELD." Below it, in smaller letters: "Kraxenville — north, through the Dark Forest."' });
    m.spr(S.sign, 2, 18, { id: 'signLW', name: 'Signpost', look: '"WOCKVILLE — west."' });
    // ---- trees round the edges
    m.keep(13, 4, 24, 26); m.keep(36, 3, 12, 31); m.keep(0, 17, 14, 6); m.keep(20, 0, 6, 6); m.keep(5, 8, 9, 6); m.keep(6, 21, 8, 6);
    m.scatter((x, y, r) => m.tree(x, y, TREES[Math.floor(r() * TREES.length)]), 70, [0, 0, 48, 36], GRASS, 311, 2);
    // ---- exits & spawns
    m.zone(14, 18, 5, 2, 'trinketHug', s => s.flags.morning && !s.flags.helenaMet);
    m.zone(32, 19, 5, 2, 'libNotice', s => s.flags.helenaMet && !s.flags.libNoticed);
    m.zone(38, 24, 10, 2, 'stableEnd', s => s.flags.bookBought && !s.flags.ch2Done);
    m.exit(22, 0, 2, 1, 'forest_bog', 'south', { gate: 'lesterNorth' });
    m.exit(0, 19, 1, 2, null, null, { gate: 'lesterWest' });
    m.spawn('north', 22, 2, 'down'); m.spawn('arrive', 23, 10, 'right'); m.spawn('tavern', 27, 9, 'down'); m.spawn('inn', 40, 18, 'down');
    m.spawn('library', 33, 19, 'down'); m.spawn('yard', 42, 26, 'down');
    // ---- people
    m.npc({ id: 'smith', char: 'smith', x: 20, y: 10, dir: 'left', name: 'Weaponsmith', act: 'smith', color: '#5a5a6a', voice: 0.7 });
    m.npc({ id: 'gus', char: 'gus', x: 43, y: 27, dir: 'down', name: 'Gus', act: 'gus', color: '#8a6a3a', voice: 0.85 });
    m.npc({ id: 'aldricL', char: 'aldric', x: 29, y: 9, dir: 'down', name: 'Aldric', act: 'crewL', color: '#3a6a9a', voice: 1.05, if: s => s.flags.lArrived && !s.flags.tavIntro });
    m.npc({ id: 'ronaldL', char: 'ronald', x: 31, y: 9, dir: 'down', name: 'Ronald', act: 'crewL', color: '#7a5a3a', voice: 0.7, if: s => s.flags.lArrived && !s.flags.tavIntro });
    m.npc({ id: 'aldricY', char: 'aldric', x: 40, y: 26, dir: 'down', name: 'Aldric', act: 'crewL', color: '#3a6a9a', voice: 1.05, if: s => s.flags.morning && !s.flags.ch2Done });
    m.npc({ id: 'ronaldY', char: 'ronald', x: 46, y: 28, dir: 'left', name: 'Ronald', act: 'crewL', color: '#7a5a3a', voice: 0.7, if: s => s.flags.morning && !s.flags.ch2Done });
    m.npc({ id: 'trinket', char: 'trinketSeller', x: 16, y: 18, dir: 'down', name: 'Trinket Seller', act: 'trinketStall', color: '#2a6a7a', voice: 0.9, if: morning });
    m.npc({ id: 'jamseller', char: 'jamSeller', x: 21, y: 18, dir: 'down', name: 'Jam Seller', act: 'jamStall', color: '#8a3a6a', voice: 1.2, if: morning });
    m.npc({ id: 'beatrice', char: 'beatrice', x: 28, y: 18, dir: 'down', name: 'Madame Beatrice', act: 'beatrice', color: '#6a4a7a', voice: 0.6, if: morning });
    m.npc({ id: 'musicA', char: 'musicA', x: 15, y: 21, dir: 'right', name: 'Lute Player', act: 'musician', color: '#a87a24', voice: 1.0, if: morning });
    m.npc({ id: 'musicB', char: 'musicB', x: 26, y: 22, dir: 'down', name: 'Drummer', act: 'musician', color: '#2a6a6a', voice: 0.8, if: morning });
    m.npc({ id: 'musicC', char: 'musicC', x: 30, y: 21, dir: 'left', name: 'Flute Player', act: 'musician', color: '#a83a3a', voice: 1.3, if: morning });
    m.npc({ id: 'kid3', char: 'kid3', x: 19, y: 20, dir: 'right', name: 'Wren', act: 'lkids', color: '#c86a2a', wander: 3, voice: 1.7, if: morning });
    m.npc({ id: 'kid4', char: 'kid4', x: 24, y: 19, dir: 'left', name: 'Bea', act: 'lkids', color: '#b8902a', wander: 3, voice: 1.8, if: morning });
    m.npc({ id: 'townA', char: 'townA', x: 18, y: 13, dir: 'down', name: 'Townsman', act: 'townsfolk', color: '#6a4e34', wander: 2, voice: 0.85, if: s => !evening(s) });
    m.npc({ id: 'townB', char: 'townB', x: 28, y: 20, dir: 'left', name: 'Townswoman', act: 'townsfolk', color: '#4a5a9a', wander: 2, voice: 1.15, if: s => !evening(s) });
    return m;
  };

  // =============================================================== LESTERFIELD TAVERN (interior)
  build.ltavern = () => {
    const m = B('ltavern', 18, 12, 'wood', 303);
    m.name = 'Lesterfield Tavern'; m.music = 'dawn'; m.interior = true;
    m.fill(0, 0, 18, 1, 'wallTop'); m.fill(1, 1, 16, 2, 'wallPlaster'); m.fill(0, 0, 1, 12, 'wallTop'); m.fill(17, 0, 1, 12, 'wallTop'); m.fill(0, 11, 18, 1, 'wallTop'); m.set(8, 11, 'wood'); m.set(9, 11, 'wood');
    m.set(14, 2, 'wood'); m.set(15, 2, 'wood');
    m.spr(S.fireplace, 2, 2, { fw: 2, dy: 6, id: 'tfire', name: 'Fireplace', look: 'A roaring fire. Luminara loved a warm fire, especially during the colder months.', light: { r: 54, c: '255,170,80' } });
    m.spr(S.window, 5, 1, { solid: false, dy: -2, wallDecor: true }); m.spr(S.window, 11, 1, { solid: false, dy: -2, wallDecor: true });
    m.spr(S.stairsUp, 14, 1, { fw: 2, fh: 2, solid: false, dy: 0, id: 'tstairs', name: 'Stairs up', look: 'Narrow wooden stairs, up to the guest rooms.', noShadow: true, decal: true });
    m.spr(S.stairsDown, 14, 8, { fw: 2, solid: false, decal: true, id: 'tcellar', name: 'Cellar steps', look: 'Steps down to the cellar.', noShadow: true, dy: 6 });
    m.spr(S.counter, 7, 4, { fw: 4, id: 'tcounter', name: 'Front Bench', act: 'lorden' });
    m.spr(S.mug, 8, 4, { solid: false, dx: 4, dy: -12, sortOff: 1 }); m.spr(S.mug, 10, 4, { solid: false, dx: 8, dy: -12, sortOff: 1 });
    m.spr(S.table, 3, 6, { fw: 2, id: 'fireTable', name: 'Table by the Fire', act: 'fireTable' });
    m.spr(S.stewBowl, 3, 6, { solid: false, dx: 10, dy: -12, sortOff: 1, if: s => s.flags.stewEaten });
    m.spr(S.chairFront, 2, 6, { dx: 2 }); m.spr(S.chairFront, 5, 6, { dx: 2 });
    m.spr(S.table, 10, 8, { fw: 2 }); m.spr(S.mug, 10, 8, { solid: false, dx: 6, dy: -13, sortOff: 1 }); m.spr(S.mug, 11, 8, { solid: false, dx: 6, dy: -13, sortOff: 1 });
    m.spr(S.table, 4, 9, { fw: 2 }); m.spr(S.candle, 4, 9, { solid: false, dx: 12, dy: -14, sortOff: 1, light: { r: 24, c: '255,200,120' } });
    m.spr(S.barrel, 1, 9); m.spr(S.barrel, 16, 5); m.spr(S.plant, 16, 9);
    m.exit(8, 11, 2, 1, 'lesterfield', 'tavern');
    m.exit(14, 2, 2, 1, 'jroom', 'stairs');
    m.exit(14, 9, 2, 1, 'lcellar', 'stairs');
    m.spawn('door', 8, 10, 'up'); m.spawn('stairs', 14, 3, 'down'); m.spawn('cellar', 13, 9, 'left');
    m.npc({ id: 'lorden', char: 'lorden', x: 9, y: 3, dir: 'down', name: 'Lorden', act: 'lorden', color: '#7a3a3a', voice: 0.8 });
    m.npc({ id: 'maid', char: 'maid', x: 13, y: 5, dir: 'left', name: 'Kitchen Maid', act: 'maid', color: '#3e5a7a', voice: 1.25 });
    m.npc({ id: 'patron1', char: 'townA', x: 9, y: 9, dir: 'right', name: 'Patron', act: 'patrons', color: '#6a4e34', voice: 0.8 });
    m.npc({ id: 'patron2', char: 'townB', x: 12, y: 9, dir: 'left', name: 'Patron', act: 'patrons', color: '#4a5a9a', voice: 1.1 });
    m.npc({ id: 'aldricT', char: 'aldric', x: 3, y: 9, dir: 'right', name: 'Aldric', act: 'crewL', color: '#3a6a9a', voice: 1.05, if: s => s.flags.cellarDone && !s.flags.gusPaid });
    m.npc({ id: 'ronaldT', char: 'ronald', x: 6, y: 9, dir: 'left', name: 'Ronald', act: 'crewL', color: '#7a5a3a', voice: 0.7, if: s => s.flags.cellarDone && !s.flags.gusPaid });
    return m;
  };

  // =============================================================== THE TAVERN CELLAR
  build.lcellar = () => {
    const m = B('lcellar', 14, 10, 'stone', 305);
    m.name = 'Tavern Cellar'; m.music = 'forest'; m.interior = true;
    m.fill(0, 0, 14, 1, 'wallTop'); m.fill(1, 1, 12, 2, 'wallStone'); m.fill(0, 0, 1, 10, 'wallTop'); m.fill(13, 0, 1, 10, 'wallTop'); m.fill(0, 9, 14, 1, 'wallTop');
    m.set(1, 2, 'stone'); m.set(2, 2, 'stone');
    m.spr(S.stairsUp, 1, 1, { fw: 2, fh: 2, solid: false, decal: true, noShadow: true, id: 'cstairs', name: 'Steps up', look: 'Steps back up to the tavern.' });
    m.spr(S.wineRack, 5, 1, { fw: 4, solid: false, wallDecor: true, dy: 2, id: 'wineRack', name: 'Wine Rack', look: 'Expensive wines lined the shelves of a wine rack that covered an entire wall of the room.' });
    m.spr(S.crate, 1, 6); m.spr(S.crate, 2, 7); m.spr(S.crate, 1, 8); m.spr(S.barrel, 3, 8);
    // the ale corner, bottom right; the three new barrels end up here
    for (const [x, y] of [[12, 6], [12, 7], [12, 8], [11, 8]]) m.spr(S.barrel, x, y, { id: 'ale' + x + y, name: 'Ale', look: 'Barrels of ale, stacked in the corner.' });
    for (const [x, y] of [[10, 8], [11, 7], [10, 7]]) m.spr(S.barrel, x, y, { if: s => s.flags.cellarDone, id: 'newAle' + x + y, name: 'Ale', look: 'The barrels from Kraxenville, snug in the ale corner.' });
    for (const [x, y] of [[5, 5], [6, 6], [4, 7]]) m.spr(S.barrel, x, y, { if: s => !s.flags.cellarDone, id: 'cbarrel' + x + y, name: 'Barrels from Kraxenville', act: 'cellarBarrels' });
    m.spr(S.candle, 9, 3, { solid: false, light: { r: 40, c: '255,190,110' } });
    m.exit(1, 2, 2, 1, 'ltavern', 'cellar');
    m.spawn('stairs', 2, 3, 'down');
    m.npc({ id: 'aldricC', char: 'aldric', x: 7, y: 5, dir: 'left', name: 'Aldric', act: 'crewL', color: '#3a6a9a', voice: 1.05, if: s => !s.flags.cellarDone });
    m.npc({ id: 'ronaldC', char: 'ronald', x: 3, y: 5, dir: 'right', name: 'Ronald', act: 'crewL', color: '#7a5a3a', voice: 0.7, if: s => !s.flags.cellarDone });
    return m;
  };

  // =============================================================== JORREN'S ROOM (top of the tavern stairs)
  build.jroom = () => {
    const m = B('jroom', 12, 9, 'wood', 307);
    m.name = 'Upstairs at the Tavern'; m.music = 'dawn'; m.interior = true;
    m.fill(0, 0, 12, 1, 'wallTop'); m.fill(1, 1, 10, 2, 'wallPlaster'); m.fill(0, 0, 1, 9, 'wallTop'); m.fill(11, 0, 1, 9, 'wallTop'); m.fill(0, 8, 12, 1, 'wallTop'); m.set(5, 8, 'wood'); m.set(6, 8, 'wood');
    m.spr(S.window, 3, 1, { solid: false, dy: -2, wallDecor: true });
    m.spr(S.doorIn, 8, 2, { solid: false, wallDecor: true, dy: -12, id: 'guestDoor', name: 'Guest Room', act: 'guestDoor' });
    m.spr(S.tableSmall, 5, 4, { dx: 6, id: 'jtable', name: 'Small Table', look: 'Papers, neatly organised, and a pipe.' });
    m.spr(S.papers, 5, 4, { solid: false, dx: 6, dy: -12, sortOff: 1 });
    m.obj({ img: S.pipe, x: 6, y: 4, solid: false, dx: 4, dy: -12, sortOff: 2, smoke: [6 * 16 + 9, 4 * 16 + 2] });
    m.spr(S.chairFront, 4, 4, { dx: 6, dy: -2 });
    m.spr(S.bookPile, 1, 3); m.spr(S.chest, 10, 6);
    m.exit(5, 8, 2, 1, 'ltavern', 'stairs');
    m.spawn('stairs', 5, 7, 'up');
    m.npc({ id: 'jorren', char: 'jorren', x: 4, y: 3, dir: 'down', name: 'Jorren', act: 'jorren', color: '#4a5a4a', voice: 0.75 });
    return m;
  };

  // =============================================================== LESTERFIELD INN (ground floor)
  build.linn = () => {
    const m = B('linn', 18, 12, 'wood', 309);
    m.name = 'Lesterfield Inn'; m.music = 'dawn'; m.interior = true;
    m.fill(0, 0, 18, 1, 'wallTop'); m.fill(1, 1, 16, 2, 'wallPlaster'); m.fill(0, 0, 1, 12, 'wallTop'); m.fill(17, 0, 1, 12, 'wallTop'); m.fill(0, 11, 18, 1, 'wallTop'); m.set(8, 11, 'wood'); m.set(9, 11, 'wood');
    m.set(1, 2, 'wood'); m.set(2, 2, 'wood');
    m.spr(S.stairsUp, 1, 1, { fw: 2, fh: 2, solid: false, decal: true, noShadow: true, id: 'istairs', name: 'Stairs up', look: 'Stairs up to the guest rooms.' });
    m.spr(S.fireplace, 14, 2, { fw: 2, dy: 6, id: 'ifire', name: 'Fireplace', look: 'A cosy fire crackles in the hearth.', light: { r: 50, c: '255,170,80' } });
    m.spr(S.window, 5, 1, { solid: false, dy: -2, wallDecor: true }); m.spr(S.window, 11, 1, { solid: false, dy: -2, wallDecor: true });
    m.spr(S.counter, 7, 4, { fw: 4, id: 'icounter', name: 'Front Bench', act: 'gwen' });
    m.spr(S.candle, 7, 4, { solid: false, dx: 4, dy: -14, sortOff: 1, light: { r: 26, c: '255,200,120' } });
    m.spr(S.rug, 7, 7, { fw: 3, fh: 2, solid: false, decal: true });
    m.spr(S.table, 3, 7, { fw: 2, id: 'itable1', name: 'Table', look: 'A table by the window, set for supper.' });
    m.spr(S.table, 12, 8, { fw: 2, id: 'itable2', name: 'Table', look: 'A long table, worn smooth.' });
    m.spr(S.chairFront, 2, 7, { dx: 2 }); m.spr(S.chairFront, 5, 7, { dx: 2 }); m.spr(S.chairFront, 11, 8, { dx: 2 });
    m.spr(S.plant, 16, 9); m.spr(S.barrel, 1, 9);
    m.exit(8, 11, 2, 1, 'lesterfield', 'inn', { gate: 'innDoor' });
    m.exit(1, 2, 2, 1, 'lroom', 'door', { gate: 'innStairs' });
    m.spawn('door', 8, 10, 'up'); m.spawn('stairs', 2, 3, 'down');
    m.npc({ id: 'gwen', char: 'friend', x: 9, y: 3, dir: 'down', name: 'Gwendolyn', nameFn: true, act: 'gwen', color: '#3a7ad8', voice: 1.3 });
    m.npc({ id: 'aldricI', char: 'aldric', x: 12, y: 9, dir: 'up', name: 'Aldric', act: 'crewL', color: '#3a6a9a', voice: 1.05, if: s => s.flags.gusPaid && !s.flags.morning });
    m.npc({ id: 'ronaldI', char: 'ronald', x: 14, y: 9, dir: 'up', name: 'Ronald', act: 'crewL', color: '#7a5a3a', voice: 0.7, if: s => s.flags.gusPaid && !s.flags.morning });
    m.npc({ id: 'guest1', char: 'townB', x: 4, y: 9, dir: 'up', name: 'Guest', act: 'innGuest', color: '#4a5a9a', voice: 1.1 });
    return m;
  };

  // =============================================================== LUMINARA'S GUEST ROOM AT THE INN
  build.lroom = () => {
    const m = B('lroom', 12, 9, 'wood', 311);
    m.name = 'Your Room at the Inn'; m.music = 'dawn'; m.interior = true;
    m.fill(0, 0, 12, 1, 'wallTop'); m.fill(1, 1, 10, 2, 'wallPlaster'); m.fill(0, 0, 1, 9, 'wallTop'); m.fill(11, 0, 1, 9, 'wallTop'); m.fill(0, 8, 12, 1, 'wallTop'); m.set(5, 8, 'wood'); m.set(6, 8, 'wood');
    m.spr(S.window, 3, 1, { solid: false, dy: -2, wallDecor: true });
    m.spr(S.rugBlue, 4, 5, { fw: 2, fh: 2, solid: false, decal: true, dy: 4 });
    m.spr(S.bed, 1, 3, { fh: 2, dx: -2, id: 'ibed', name: 'Bed', act: 'innBed' });
    m.spr(S.bookshelf, 5, 2, { fw: 2, id: 'bookshelf', name: 'Bookshelf', act: 'bookshelf', dy: 0 });
    m.spr(S.tableSmall, 9, 4, { dx: 4, id: 'roomTable', name: 'Small Table', act: 'roomTable' });
    m.spr(S.quill, 9, 4, { solid: false, dx: 4, dy: -14, sortOff: 1 });
    m.spr(GFX.ICONS.paper, 9, 4, { solid: false, dx: 10, dy: -15, sortOff: 1, if: s => !s.flags.mapCopied && !s.inv.includes('paper') && !s.inv.includes('mapPaper') });
    m.spr(GFX.ICONS.lanternLit, 9, 4, { solid: false, dx: 12, dy: -20, sortOff: 2, id: 'roomLantern', name: 'Your Lantern', act: 'roomLantern', light: { r: 46, c: '255,210,120' }, if: s => s.flags.lanternOnTable });
    m.spr(S.aethBook, 9, 4, { solid: false, dx: 1, dy: -12, sortOff: 3, id: 'aethBook', name: 'The Book of Aetheryon', act: 'aethBook', if: s => s.flags.aethRead && !s.flags.bookShelved });
    m.spr(S.chairFront, 8, 4, { dx: 6, dy: -2 });
    m.spr(S.chest, 10, 7); m.spr(S.plant, 1, 7);
    m.exit(5, 8, 2, 1, 'linn', 'stairs', { gate: 'roomDoor' });
    m.spawn('door', 5, 7, 'up'); m.spawn('bed', 2, 6, 'up');
    return m;
  };

  // =============================================================== THE ENCHANTED LIBRARY (bookshop)
  build.library = () => {
    const m = B('library', 14, 10, 'wood', 313);
    m.name = 'The Enchanted Library'; m.music = 'wonder'; m.interior = true;
    m.fill(0, 0, 14, 1, 'wallTop'); m.fill(1, 1, 12, 2, 'wallWood'); m.fill(0, 0, 1, 10, 'wallTop'); m.fill(13, 0, 1, 10, 'wallTop'); m.fill(0, 9, 14, 1, 'wallTop'); m.set(6, 9, 'wood'); m.set(7, 9, 'wood');
    m.spr(S.bookshelf, 1, 2, { fw: 2, dy: 0, id: 'lshelf1', name: 'Bookshelf', act: 'libShelf' });
    m.spr(S.bookshelf, 9, 2, { fw: 2, dy: 0, id: 'lshelf2', name: 'Bookshelf', act: 'libShelf' });
    m.spr(S.window, 5, 1, { solid: false, dy: -2, wallDecor: true }); m.spr(S.window, 12, 1, { solid: false, dy: -2, wallDecor: true });
    for (const [x, y] of [[1, 6], [2, 7], [11, 6], [12, 7], [10, 8], [3, 8]]) m.spr(S.bookPile, x, y, { id: 'pile' + x + y, name: 'A pile of books', act: 'libShelf' });
    m.spr(S.counter, 5, 4, { fw: 4, id: 'lcounter', name: 'Counter', look: 'A counter heaped with second-hand books.' });
    m.spr(S.lockedBook, 7, 4, { solid: false, dx: 2, dy: -12, sortOff: 1, id: 'lockedBook', name: 'A Locked Book', act: 'lockedBook', if: s => !s.flags.bookBought });
    m.spr(S.candle, 5, 4, { solid: false, dx: 4, dy: -14, sortOff: 1, light: { r: 30, c: '255,200,120' } });
    m.exit(6, 9, 2, 1, 'lesterfield', 'library');
    m.spawn('door', 6, 8, 'up');
    m.npc({ id: 'bookkeeper', char: 'bookkeeper', x: 7, y: 3, dir: 'down', name: 'The Bookkeeper', act: 'bookkeeper', color: '#6a5a3a', voice: 0.8 });
    m.npc({ id: 'helenaL', char: 'helena', x: 11, y: 5, dir: 'up', name: 'Helena', act: 'helena', color: '#2a6a4e', voice: 1.25, if: s => s.flags.helenaMet && !s.flags.bookOpened });
    return m;
  };

  const cache = {};
  function get(id) { return cache[id] || (cache[id] = build[id]()); }
  function reset() { for (const k in cache) delete cache[k]; }
  return { get, reset, SOLID_TILES, LOW_TILES, ids: Object.keys(build) };
})();
