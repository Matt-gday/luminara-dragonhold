# Where things stand (handover, 23 Nov 2026)

## Finished and live (what Lisa can play)
- **Chapter One, "The Light-Bearer"** (book chapters 1–2), rebuilt from Lisa's book. Main story, six side stories,
  hints for every step, chapter summary (including missed side stories), credits. Tested end to end, out of order,
  with saves and reloads, on desktop and phone sizes.
- **Engine and UI:**
  - Click-to-continue notice cards, sticky hint toasts, and the optional Hint system.
  - Name tags for people you've met; NPCs face you until you walk away; side-on spacing.
  - One-time tips with phone wording.
  - Three save slots, autosave, offline home-screen app, pause menu, D-pad toggle, mute when the tab is hidden.
- **Title screen** (agreed design):
  - Lisa's Dragonhold centred under the glowing title (option B, light rays).
  - Luminara with her lantern on the left, dragons overhead, lumina wisps and leaves; tap the sky for a wisp.
  - Menu on the right; the chapter line above it; Continue shows name · place · level.
- **Xbox controller support (21 Nov):** play, menus, satchel, tabs, tips, dialogue and both puzzles work with a
  controller. Text names the device used last (controller buttons, keys or taps) and switches on the fly. Control
  words in hints now use placeholders (`{act:…}` etc.), which also fixed hints that said "click" on phones.
- **Ronald's wheel (21 Nov, from Matt's play-test):** the flat rock was completely hidden behind a pine; it now just
  pokes out. The invisible walls around the stopped wagons are gone: the screen's edges are the edges, and Luminara says
  why at each (`boundsFor` in js/ch2.js).
- **The caravan (21 Nov, from Lisa's and Matt's notes):** Luminara now drives her own covered wagon on the road, at the
  reins with her horse in front (Clover, or old Biscuit if Clover's shoe wasn't found). Aldric (Juniper) and Ronald
  (Bramble) drive their wagons behind her. She climbs down at stops: Brushwood, and Ronald's wheel, where the three wagons
  wait in a line with their horses hitched. Drawn in `GFX.rig` (front, back and side views); a party entry with
  `kind: 'drive'` makes her drive, `kind: 'rig'` entries follow. Jumping while driving gets a line. Saves from before
  swap in the new caravan when loaded. The book's wording already fits (she holds the reins), so no text changed.
- **Start at Chapter Two (21 Nov):** with `?preview`, the title has **Start at Chapter Two**: a new save in the first
  empty slot with Chapter One played along its main story, starting in the Dark Forest. Lisa never sees it.
- **Compass:** with no particular place to go, the needle turns slowly round and round (it used to wag around north).
- **Recent fixes:** black bars after the credits, the dark strip on the title, the hook-and-line hints (Fredrick's
  string now snaps on camera), the guild door colour in hints, empty-purse lines.

## Built, waiting for Matt's play-test: Chapter Two, "The Dark Forest" (hidden preview)
Design: `docs/chapter-2-plan.md` (four stages, decisions agreed with Matt, book typo list).
**Hidden from Lisa** with `preview: true` in `js/ch2.js`. To see it, open the game once with `?preview`, then choose
**Start at Chapter Two** on the title (or carry on from a save that finished Chapter One).
- **Stage 1, the Dark Forest (book ch3): built and tested.** Two places: `forest_path` and `forest_bog`.
  - Ronald's wheel (barrels off, flat rock to prop the wagon, barrels back).
  - The flint-and-steel mini-game: the first strike always fails, "CLICK, CLACK!"
  - The lantern is lit; Raise Light and its tip now matter.
  - The lumina wisp (side story: try to catch it).
  - The misty bog, with rain, the owls (side story with a flying daydream), and mist burned back by raising the
    lantern at the waymarker (further with the sunstone).
  - "Awooooo…" and the upright deer; a sun shower.
  - A finished Chapter One save carries on into Chapter Two when preview is on.
- **Stages 2–4 built (23 Nov), the whole chapter, about 30–40 minutes:**
  - **Lesterfield (book ch4):** the weaponsmith and his broadsword; the tavern, Lorden, the cellar barrel puzzle
    (heavy barrels roll until stopped; one-time tip), Lorden pays the guild wage (6 silver; silver coins are new: 10
    copper = 1 silver); Jorren upstairs (the test, the key changes shape, the letter for the guild master); rabbit stew
    by the fire; Gus at the stables (3 silver), and evening falls.
  - **The Inn (book ch5):** Gwendolyn (1 silver), the guest room, three books (the Survival Guide is the main one),
    dinner, The Book of Aetheryon, sleep; in the night the hidden map signed Kalora, copied against the lit lantern
    (paper from the table), the map back in the book and the book on the shelf; morning: tangled hair (use the comb),
    take the lantern, a goodbye hug for Gwen.
  - **Market Morning (book ch6):** hood up in the brisk air; musicians (three verses of the Song of Aetheryon); the
    trinket stall and the blue stone necklace; Helena's hug from behind; Madame Beatrice and her crow (1 silver);
    plum jam (blackberry sold out); the bookshop missed on the first pass (only a dusty shop window until after the
    stalls); the bookkeeper, the key changes shape again and opens the little agate book (1 silver); Helena carries
    it to the stables; end of chapter, summary, credits, "Next: Chapter Three — The Quest (coming soon)".
  - Side stories: The Lumina, The Owls, A Good Read, Madame Beatrice, Plum Jam, The Song of Aetheryon.
  - The quest log puts this chapter's quests first and folds earlier chapters' finished quests under one button.
    The pause menu's Chapter Summary asks which chapter once more than one is finished.
  - Tested: the whole chapter in order (`tests/ch2play.js`), out of order with reloads and the cellar puzzle played
    by clicking (`tests/ch2order.js`), reachability of every new place at each time of day, screenshots.

## Known bugs and rough edges
1. **Lisa's play-test of Chapter Two (emails of 30 Nov 2026):**
   - *(fixed, 6 Dec)* The Book of Aetheryon on the table couldn't be clicked (the table under it always won), and the
     lantern there had the same problem in the morning. Now a click on a small thing's own pixels picks it, and the table
     itself does the next step with the things on it (book, paper, lantern). Checked by `tests/ch2clicks.js`.
   - *(fixed)* "aldricC" and "ronaldC" as names in the cellar: they were taken out of the scene before their last
     lines. Stand-ins like these now always speak under the person's real name.
   - *(fixed)* A white speech bubble covered the goal line at the top in Jorren's small room. Bubbles now go below
     the speaker when they would cover the goal line or the place name.
   - **Not reproduced:** in Chapter One, a black screen with dots after reaching Kraxenville and going into a house,
     with an empty satchel. A full Chapter One run with preview on, walking into town and clicking every door, shows
     nothing wrong. Needs more detail (device, new game or continued save, which house).
   - **Idea from Lisa, not started:** the forest stretch of Chapter Two felt a bit slow; she'd like things to collect
     in the shadows for points. Ask Matt before designing anything.
2. Lesterfield's horses and wagons are simple: the wagons sit in the stable yard overnight without horses (the
   horses stand in the yard). Hitching up happens off screen, in Chapter Three's opening line.
3. *(fixed)* Quest log grouping by chapter, and a Chapter Summary for each finished chapter.
4. **Letterbox bars:** on screens that aren't a matching 16:9 size, there are thin black bars (pixel-perfect scaling).
   This is by design. Possible improvements: colour the bars, or show more of the world on wider screens.
5. **Only emulated phones have been tested** (Playwright's iPhone 13 landscape), not a real phone or iPad.
6. **Saves are kept per address:** the website, `localhost` and a double-clicked `index.html` each have separate saves.
7. **The controller has only been tested with a pretend one** (tests/controller.js). Try a real Xbox controller.
   Browsers only start sound after a click or key press; a controller button may not count, so the title shows a
   small note until sound is on.
8. **Old code from the first draft is still in the files**, unused. It's harmless, but worth tidying:
   - Goblinites in the forest (`goblins`, `scareGoblin`, `drawGoblin`). Keep the goblinite art for Chapter Four
     (the book's two-headed goblinite).
   - Waystones (`wsId`).
   - `setFollowers` and the "aurelina" glow. These are **Three Dragons remnants: remove them.**
   - Sprites: thornheart, vines, portalFrame, stoneCircle, gateArch.
   - Characters: friend, tobias (still used for Old Tom), guildmaster, aldermere, monster.
   - The `deep_forest` check in `loadMap`.

## Next steps, in priority order
1. **Matt play-tests the whole of Chapter Two** with `?preview` → **Start at Chapter Two**, and gives feedback.
2. **Release Chapter Two** (only when Matt says so):
   - Remove `preview: true` in `js/ch2.js`.
   - Run every check, and test that a save that finished Chapter One moves on to Chapter Two (`tests/ending.js`).
   - Update the README's chapter table.
6. **Plan Chapter Three** (book 7–8: the road blocked, bandits, Savaric, the hatchlings, Henry's quest, the cottage and
   "Hackoola Baloo") in `docs/chapter-3-plan.md`, in the same style.
7. **Tidy the old first-draft code** listed above.
8. Optional polish: fill the letterbox bars; test on a real phone.
