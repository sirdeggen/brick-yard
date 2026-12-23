# Brick Yard: design

Binding inputs: `sparkle-studio/docs/BIBLE.md` and the `brick-yard` section of `sparkle-studio/docs/BRIEFS.md`. This file turns them into one build. It chooses; it does not list options. Where it says "must", a test or the gate checks it.

Player: Audrey, a very bright 5-year-old, early reader, iPad Safari home-screen PWA, often with a grown-up beside her.

**What the game is.** Audrey is the apprentice at the Brick Yard on Orchard Row. Neighbours ask for things (a perch, a bus-stop roof, a ramp, a treehouse). She listens to the note, plans on cyanotype blueprint paper with real bricks she drags and nudges, takes the scaffold away, and sees whether it holds. When it holds, the chalk drawing of the neighbour and the place blooms into bold solid colour, and the finished thing joins her street. The virtue is **service**: she builds for what the neighbour needs, comes back to mend, and in the end builds one thing nobody asked for.

**How it differs from the other 19 games.** Cyanotype blue paper, white chalk linework, dimension marks, and only three bloom colours (safety orange, sunflower, white). One toy of physics (statics with a plumb line you can see), one toy of space (isometric cubes and three views). No peg people, no cream rounded buttons, no wood.

## Build order for the engineer (read this first)

1. Copy `docs/proto/statics.mjs`, `rules.mjs`, `cubes.mjs` into `src/games/brick-yard/engine/` (section 9). They are the reference rules and are tested by `docs/proto/verify.mjs`, which parses the puzzle JSON in section 4 of this file. Run `node docs/proto/verify.mjs` before and after you move them.
2. Paste the section 4 JSON into `src/games/brick-yard/data/puzzles.js` unchanged.
3. Build the sheet renderer and the drag interaction (section 3) with the recipes validated in `docs/proto/art-proto.html` (open it in Chrome and in WebKit; section 6 says what it proves).
4. Everything else in the order of section 9.

## Build status and corrections found while building

Everything in this file is built in `src/games/brick-yard/` (see the file plan in 9.1; the few differences are listed here). `npm test`, `npm run build` and the acceptance gate pass. The corrections below changed the design where the build showed a flaw or a slip; the text of the sections they touch is still right in spirit.

- **Round 2 (two critics, then a senior pass).** Fixes that change this document, in one place:
  - *Plans chest.* `thumb()` used a bare `S` instead of the imported `S30`, so SAVE then PLANS threw. Fixed; `test/brick-yard-street.test.js` draws one elevation and one cube thumbnail. The chest shows each plan in bloom colours, a brass tab and a "PLAN n" label on every drawer, and a faint dashed house for an empty one.
  - *Rivet's house.* `app.showEnding(o)` passes the options on; `EndingScene` plays END4 to END6 whenever the house exists (after Continue and THE LAST SHEET too) and shows Rivet asleep; the street draws the saved house on Rivet's lot. The ending uses the dawn sky, so END1 ("The wind dropped...") matches the picture.
  - *Leaving a job.* Every job and bench screen has a STREET button in the top bar (next to HOME; in the same flow on a tall screen). It saves the draft (not for an unchanged served build and not from the result card) and the job is restored when she opens it again. `lay.ctl.street` exists in every layout.
  - *Gestures.* A swipe that starts on the empty sheet no longer throws (`tapplace` returns before the drop code). `pointercancel` runs `onCancel`: it puts a lifted brick back and places nothing. A resize or rotate during a fall, a release, a hint or a result marks the screen `stale`; the `phase` setter lays it out again as soon as the phase is `build` (or redraws the result card).
  - *Phone layouts.* Below 560 px the four piece buttons (64 wide) and a slim lever (a 70 px orange handle on a plate, "LET GO" under it) share one row, with the drawers beneath; the title block is dropped below 480 px, so the sheet keeps at least a third of the height. Labels that name a goal ("bluebird sits here") are clamped to the sheet and flip to the other side of their box. The street's bottom bar becomes two rows (FREE PLAY and PLANS above the five sheet tabs, tabs 65 px wide), and the slab is fitted to the inner width. The title kicker has a `textLength`, BEGIN is 300 px wide above the credit line, GROWN-UPS and NEW GAME share the bottom row.
  - *The bloom reaches the bricks.* On success a coloured copy of the build shows through the growing bloom circle (`mask="url(#bm)"`): roofs, boards and wedges safety orange, posts and beams sunflower, blocks orange and sunflower in turn; heavy gold and light orange bricks keep their own colour. Cube builds bloom with left faces sunflower, right faces orange, and a small house with a roof planks on the tallest column. The street models, the plans chest and the rest scene use the same tones (`bloomTone` in `iso.js`).
  - *The street.* Models are about 1.25 times bigger, plinths are cream so colour stands out, the creek banks are low, trees are clustered canopies with a solid fill (no ghost lines through the leaves), a pavement and three lamp posts frame the slab. Each neighbour stands in front of their plinth, in full colour once built (the chalk fill is no longer drawn over built neighbours), and the name sits on a small solid plate at the plinth's front edge, drawn above every lot so nothing covers it. The two lots of Daddy on sheet 5 are named "Daddy, bridge" and "Daddy, lantern". Rivet's empty lot has a chalk kennel and his bowl.
  - *Sheets.* The dusk palette is cyan and deep blue with one warm sun spot (no violet or magenta). The title block has a solid dark fill. The cube sheet's three drawings share the available height (up to 190 px each). The opening's second panel shows Audrey in colour, and the skyline masks the houses behind the trees. Unserved neighbours on a sheet show their real colours at half strength under the chalk, and Audrey has her chalk face.
  - *Rack names.* A drawer says what the brick is: "heavy block" (gold, weight 2), "light block" (orange, weight half), "wedge right" and "wedge left", "bucket". Bench drawers are 70 px high so the piece buttons are no longer covered by the lever.
  - *First run.* On the first job ever, the drawer glows and a chalk brick slides on a finger from the drawer to where the first brick goes (every 3.8 s) until a first brick lands. LET GO on an empty sheet tilts Rivet's head and glows the drawer. A set-down brick squashes for 240 ms and puffs chalk dust.
  - *Smaller things.* NEW GAME keeps the sound and voice settings. CONTINUE names the job, bench or lot she was in. The bench and Rivet's house use their own sheet number and title. Ramp and symmetry teaching lines are accurate ("a gentler slope is easier to climb", "both halves match, so the middle is halfway").
- **Solid ids in statics.** A fixed solid was numbered `s0, s1, ...` inside `contacts()`, the same names a piece could carry, and a piece called `s0` lost its contact with the ground. Solids are now `#s0, #s1, ...` (in `docs/proto/statics.mjs` and in the game). The verdict is also order independent (a test shuffles every stored solution and trap).
- **Plumb for a roof over two walls (3.4).** The closed-form line of one brick is wrong for a roof that rests on two walls: it showed an orange "outside" line on a build that stands. `groupPlumb()` joins every brick that shares load into one structure and judges its balance point against the outer edges of all its feet. The auto plumb of sheet 1 and the tap plumb of later sheets both use it. The verdict is still the solver.
- **The fall is pushed by the wind (3.5).** matter-js gets the same `gust x area` push as the statics, so a tower that statics says tips really tips (a perfectly straight column does not topple from gravity alone).
- **PLUMB on sheet 1.** The line is drawn by itself there (`plumb: "auto"`), so the PLUMB button is not shown; the bar closes up.
- **CLEAR** is its own 72 px button in the top bar (hold 600 ms, a chalk ring fills), not hidden behind RACK.
- **Wind is drawn (3.8).** A puzzle with a gust shows a windsock (the cloth stands out more in a bigger gust) and chalk wind streaks, so the control of error exists before the press.
- **Unit marks.** Long bricks carry a dotted mark at every cell so that "this one is three blocks wide" can be counted.
- **Strip size (3.2).** In portrait the rack strip is as tall as its drawers need (one row for up to six kinds), so every puzzle keeps a cell of at least 64 px even with a status bar. A cube sheet in portrait puts the cube, TAKE and THAT'S IT on one row.
- **Street.** Sheet 5 has two rows of lots (four behind, three in front, Rivet's lot last) so that no two plinths touch; the plinths take the colour of their job (orange, sunflower), plinths and trees go to colour as soon as something on the block is built, and plinth sizes follow the width of the layout she built. Hit areas are small and centred on the plinth.
- **9.4 slip.** `verify.mjs` reads a DESIGN.md path, not `puzzles.js`. The test `brick-yard-puzzles.test.js` instead asserts that `src/games/brick-yard/data/puzzles.js` is exactly the JSON block in section 4, and runs every solution and trap through the shipped engine.
- **Gate behaviour.** The play script waits on `state().ready` (false while a sheet is being drawn or a result is animating) instead of fixed sleeps.

**Look-and-improve rounds (6.3 and the visual bar).** Each round was a screenshot of every scene in Chrome and WebKit at 1024x768 and 768x1024, a hard look, and a redraw.

1. *First light.* Title and lookout sheet. Found: trees drawn as circles inside circles, a mist band that looked like a stripe, a title block that collided with the ruler, tiny backdrop under a huge empty sky. Changed: one scalloped outline per canopy, a soft blurred mist, the title block moved to the top right of the sheet, the dawn backdrop redrawn two sizes bigger with hills, birds and clouds.
2. *Depth and meaning.* All five backdrops and the cube sheet. Found: the weather CSS never matched (rain and wind streaks were solid black), the neighbour and Audrey stood on the same spot in the crane sheet, the long-brick scaffold crossed the whole build, the seesaw rider was a numbered box. Changed: a real child on the board, a short scaffold at the ends, hidden lines fade with distance (far hills 30 percent, houses 55), a windsock and wind streaks whenever there is a gust.
3. *Colour.* Served sheets and the street. Found: the chalk fill washed the bloom colours milky, the street lots were thin strips, figures overlapped lots. Changed: the chalk fill is masked away where colour has bloomed, plinths take orange and sunflower, models are sized to their layout, trees go green when something on the block is built, figures shrink to 90 px, every lot has its own plinth.
4. *People and the first minute.* Title, opening, grown-ups note, new-game question. Found: chalk figures showed the skyline through them, the ear in panel three was eaten by the chalk filter, button captions fell out of their buttons, the portrait BEGIN was a full-width bar. Changed: a dark knock-out under every chalk figure, the ear is a filled shape with a chalk edge, captions live inside the button, the opening scenes are raised into the frame with clouds and birds.

Play-tested by real pointer input (not by calling the game): all 18 jobs in landscape and portrait through the hint order, a gust fall with rewind, a needs-outcome, the hint ladder, a mid-puzzle reload, the free bench with save and the plans chest, the rest stamps, the sheet 2 and sheet 5 choices, the ending and Rivet's house, reduced motion, a 390 x 844 phone.

Decisions that were made once and must not be reopened:

- The verdict of "does it stand" is decided by exact statics (a small linear program, section 3.6), never by a physics engine. `matter-js` only animates the fall of the pieces that statics says give way.
- Grid, units and snapping are in cells; a cell is the width of the 1x1 block. Snap is 1, 1/2 or 1/4 cell per puzzle.
- No locks, no pins, no scores. Nothing is "later". Every sheet and every job is open from the first minute; the game only suggests the next one.

---

### Round 2 review (after the second pair of critics)
- Fall: the tumble now runs until the bodies rest (calm only counts after real movement; the gust stops after 3 s; hard stop 6.4 s). It used to freeze at 34 degrees.
- HOME is at the top-left corner on every layout, STREET beside it; on a phone the rest flows in two rows (hint, sound, then undo, clear, plumb). A layout test checks it.
- Phone: title kicker no longer overprints (font size follows the block), credit wraps in two lines, rack drawers 84 px in one row so the sheet is bigger.
- People: neighbours 212 px (168 portrait), Audrey 176 px; the face is drawn once, ears and head only outline their visible half, the waiting (chalk) state keeps a skin-coloured face at 78 percent and no extra chalk eyes. Cube sheets use the same.
- Sound icons: speaker with waves (all on), speaker with a cross (voice off), speaker struck out (all off); the title SOUND button is a music note. No bell anywhere.
- Goal words sit on a dark plate with a stem, chosen from above/right/left/below so they never touch the sun or moon (`focalOf` in backdrops.js), the title block or a neighbour, and fade when the job is served.
- Opening panel 3 is Audrey and three neighbours at a plan sheet taped with a bird, a roof, a ramp and a tree house.
- Street: unbuilt lots are filled dashed slabs with an orange ghost of the finished job; name plates avoid each other; lot hit areas shrink so they never overlap (every lot centre opens its own job); the rest stamp sits at lower left; the ending hides the sheet tabs; tall screens get a far skyline.
- Hints: rung 2 follows the real problem (HINT_MOVE when the tower is not under the goal, HINT_LIFT for a brick in the way). Rivet's house has a HINT button, a stored solution (block 2,0; block 5,0; plank 2,1) and `nextStep()`. The NEEDS reason stays on the note until the next brick change; the neighbour's request shows before the "I waited" line.
- Not changed, because it was wrong: the hint rung is already restored by Continue (draft.rung; checked by reload at rung 2).
- Lever handle travel is clamped to its plate (`--tr`). Rivet keeps 26 px clear of the rack buttons and is hidden when there is no room.
- Luke on the seesaw is a seated child with arms, legs, face and a separate weight tag; the standing Luke is not drawn behind the board.
- Creek: depth gradient, lit surface, ripples, weed, a fish, reeds, pebbles in the banks; brightens when served.
- Question and grown-ups cards are taped blueprint notes (navy, chalk double border, pushpin); grown-ups copy is 22 px in two columns on a wide screen. Plan chest drawers have handles, numbered tabs and a paper corner. Bench toggles show the brick colour, snap ruler and windsock, and the bench title block says THE FREE BENCH.
- Fixed on the way: the first-run drag demo threw on a cube sheet; Audrey was drawn twice on Rivet's bench.
- Gate note: qa/gate.mjs waits only 15 s for `vite preview` (60 x 250 ms). On a busy Mac the first run can fail with ERR_CONNECTION_REFUSED; wait up to 60 s. Not edited here.

## 1. What stays, what goes, and why

Audit of the build that exists (`831bf71`), played in Chrome at 1024x768 and 768x1024 with a save that has all nine jobs done.

| Thing in the current build | Verdict | Why (Montessori and calm rules) |
|---|---|---|
| Cream/oak/sage wooden-toy look, Fredoka, rounded cream buttons, peg people (`src/kit/wood.js`) | **Go** | The bible says that look is what we leave. The brief gives this game cyanotype blueprint paper instead. |
| The title scene: one small yard on a beige page with a tiny line at the bottom | **Go** | Big empty areas, a floating card, no lettered title. |
| The yard: 8x5 integer grid, empty grey-blue sky, a green ellipse, a window | **Go** | A screen must look like a framed illustration. Integer cells also hide the idea of balance: with whole cells nothing ever balances "in between". |
| Placing bricks, then one button "Try it" that runs a rigid-body simulation and says holds or not | **Go (the rigid-body part), Keep (the idea of letting go)** | Control of error appears only after the press, and the result depends on a physics engine that cannot be proved by a test. New: a scaffold you take away, a plumb line you can look at before you let go, deterministic statics. |
| `matter-js` | **Keep, demoted** | Dependency stays (no new dependency, none removed). Used lazily only to animate the fall after statics decides. `src/games/brick-yard/rigid.js` (687 lines) and `physics.js` go. `src/kit/physics.js` goes with its test. |
| Jobs: perch, lookout, house, bridge, garden, long-bridge, crane | **Keep as story beats, rebuilt** | They become Olivia's perch, Hugh's lookout, Bella's house, Daddy's footbridge (the long bridge is now its pier solution), Mommy's crane. `garden` (an arch gate) is dropped: arches are not in the brief and the arch piece needs a different contact model. |
| Jobs: marble ramp, wheeled cart | **Go** | Marble and wheels are not in the brief's LEARN list (balance, centre of mass, stable bases, symmetry, reading a plan, front/side/top views, volume) and each needed its own 150-line simulation. |
| Sequential locking (`jobOpen`), the line "This one comes later." | **Go** | Calm rules forbid locked-thing teasing; Montessori work is self-chosen. |
| Pins (Steady Hands, Strong Base, Bridge Builder) | **Go** | Collectible badges are rewards to chase. The effect is its own reward: the neighbour uses the thing. |
| The parts tray with count badges | **Keep the idea, redraw** | A rack of real parts with counts is concrete material. Badges become printed tags on the rack drawer, and parts show their weight. |
| Stored `sample` per job | **Keep, enlarge** | Becomes `solutions[]` (at least one, usually three) used by tests and by the third rung of the hint ladder. |
| `speech.js` (createVoice with narrator `brick-yard`) | **Keep** | Same file. Add cast voices through the `who` argument. `Rivet` never speaks. |
| `src/cast.js`, `SKIN`, hair colours | **Keep** | People come from it, redrawn in this game's style. |
| `save.js` sanitiser pattern, key `sparkle-brick-yard` | **Keep the pattern and the key, new payload v2** | Section 8. |
| `sound.js` wooden knocks | **Go** | New voice for the game: pencil, chalk, paper, a quiet music-box bloom (section 7). `withMix` stays the door. |
| Free build (24 pieces, 8x5) | **Keep, rebuild as two benches** | Elevation bench and cube bench, saved to a plans chest. |
| Home button | **Keep the contract** | Same corner, 72 px, always visible, `onHome`. |
| Tests that assert oak colours, pins, peg portraits, kit-wood, kit-physics | **Go** | Dead with the code they test. Section 9 lists what replaces them. |

What the audit says about calm and Montessori in one line each: no buzzer, no red X, no lost progress exists today and none is added; the missing parts were a story, a world that grows, graded help, discovery (many solutions) and the material showing its own error before the press. Those are what this design adds.

---

## 2. Story bible

Format of every spoken line below: `- KEY (speaker): text`. Speakers are `narrator` or a cast id from `src/cast.js` (`audrey`, `mommy`, `daddy`, `mia`, `olivia`, `bella`, `hugh`, `luke`, `tristan`) and map to `createVoice(...).speak(text, { who })`. Rivet the yard dog never speaks (a quiet synthesized yip only). Every line is also shown as text, at most 12 words (checked by `verify.mjs`, which lints this section). Tap the note or the speaker icon to hear it again. Silent play must work: nothing waits for voice, and `.onnx`/`.wasm` requests may fail (the gate aborts them).

### 2.1 Cast and places

- **Audrey**, the player's part: the new apprentice. Orange hard hat, golden ponytail out of the back, white shirt, sunflower dungarees, a tape measure on her belt. She speaks only the line "Here goes."
- **Rivet**, the yard dog (invented, not in `cast.js`): white with sunflower ears and tail, a tiny orange hard hat. He is the helper: the HINT button is his head. He points with his nose, tilts his head to think, wags when something holds, yawns when it is time to rest.
- **Neighbours** (all from `cast.js`; they ask, we never give them invented traits): Olivia (bluebird, perch), Hugh (kite, lookout), Bella (hedgehog, house), Mia and Luke (the bus stop), Mommy and Daddy (grown-up neighbours), Tristan (wheelbarrow). Mommy asks for the ramp on behalf of "a neighbour"; we never say who uses the ramp.
- **Places**, one per sheet, each with its own hour and weather: 1 Orchard Row at dawn, clear; 2 the bus stop in rain; 3 Willow Creek at noon; 4 Oak Hill at dusk; 5 Orchard Row at night in a big wind.

### 2.2 How the virtue (service) shows in play

1. **Listening first.** A job opens on the neighbour's note, read aloud. The note stays on the sheet; the need is drawn on the sheet in chalk (a dotted bird perch, the hedgehog's room, two people to cover). Building is answering that drawing.
2. **Success is the neighbour's use, not a score.** When it holds, the need is tested by the world: the bird lands, the cart rolls, the chair rolls up. Only then does the chalk figure of the neighbour bloom into colour. A build that stands but does not serve says so plainly ("It holds, but the cart cannot cross yet") and leaves the need drawn in dotted chalk.
3. **Waiting is gentle and visible.** In the rain sheet, whoever waits stands in the rain with a leaf over their head; when she arrives they say they waited, and thank her for coming. Nothing is taken away.
4. **Mending is good work.** Sheet 5 starts with her own earlier builds blown down. She chooses the order. Each fix is a real puzzle that starts from the wreck.
5. **Noticing.** After the last bridge there is one empty lot nobody asked for. Rivet looks at it. She builds him a house. This is the only build with no note.

### 2.3 Title, new game, opening

- TITLE (narrator): Brick Yard. Audrey builds.
- NEWGAME (narrator): Start a new game? The old street will be erased.
  Buttons: KEEP MY STREET (left, gold) and ERASE, START NEW (right, outlined); a picture of a torn sheet. Equal size.
- OPEN1 (narrator): Orchard Row had empty lots and busy neighbours.
- OPEN2 (narrator): Rivet the yard dog found a hard hat. It fit Audrey.
- OPEN3 (narrator): Every good plan starts with listening.

Opening is three full-bleed panels (section 5.1); any tap advances, SKIP (84 px) jumps to the street. It shows once per game; the grown-ups note can replay it.

### 2.4 Lines that are not tied to one puzzle

- TIP_DRAG (narrator): Drag a brick onto the sheet.
- TIP_TAP (narrator): Or tap a brick, then tap the sheet.
- TIP_SCAFFOLD (narrator): A scaffold holds a build up while you build.
- TIP_LEVER (narrator): Pull the lever to take the scaffold away.
- TIP_NUDGE (narrator): Tap a brick on the sheet to nudge it.
- LETGO (audrey): Here goes.
- HOLDS_A (narrator): It holds.
- HOLDS_B (narrator): It stands.
- HOLDS_C (narrator): Steady as a rock.
- FALL_A (narrator): It gave way. The chalk ring shows where.
- FALL_B (narrator): It tipped. Look at the plumb line.
- FALL_C (narrator): It slid. Mending is part of building.
- REWIND (narrator): Rivet rewinds the tape.
- REWOUND (narrator): Back on the sheet. Try again when you like.
- NEEDS_REACH (narrator): It holds, but it is not tall enough yet.
- NEEDS_ROOM (narrator): It holds, but the room is not clear and covered yet.
- NEEDS_ROOF (narrator): It holds, but the roof must cover everyone.
- NEEDS_PLACE (narrator): It holds. Now put it where it belongs.
- NEEDS_WALK (narrator): It holds, but the wheels cannot cross yet.
- NEEDS_OVERHANG (narrator): It holds, but it must reach farther.
- NEEDS_CUBES (narrator): The drawings do not match yet. Look at the glowing columns.
- HINT3 (narrator): Here is one way. Rivet places a brick.
- CLEAR (narrator): Put every brick back in the rack?
- PLUMB_ON (narrator): The plumb line hangs from the balance point.
- PLUMB_RULE (narrator): It should land inside the base.
- TIP_EMPTY (narrator): That is every brick. Take one off to move it.
- PAUSE (narrator): Rivet yawns. This is a good place to rest.
- CHOICE2 (narrator): Two neighbours are waiting. Who will you help first?
- CHOICE5 (narrator): Three neighbours came with lanterns. Who first?
- SHEET_WAIT (narrator): Take your time. They can wait.
- FREE_INTRO (narrator): The bench is yours. Build anything you like.
- SAVED (narrator): Saved in the plans chest.
- HOUSE_FREE (narrator): Rivet's house needs a room and a roof.

Fall-line choice: if `explain().first` is the lowest piece and the plumb line was outside its bracket, use FALL_B; if the failing assembly carries a load and the gust was on, FALL_C is not used (gust ⇒ the puzzle's own `fall` line, below); otherwise rotate A, B, C by attempt number. HOLDS_* rotate by attempt number.

### 2.5 Chapters and puzzles (final wording)

Each puzzle lists: the note (what the neighbour says), hints 1 and 2, the line on success, the thanks, one true fact (TEACH, one short sentence), and `FALL` when the generic fall line is replaced. Hint 3 is always HINT3 and Rivet places a brick. Ids match the JSON in section 4.

#### Sheet 1: Orchard Row, dawn, clear. One idea: bricks stack, and the scaffold comes away.

- CARD1 (narrator): Sheet one. Orchard Row, early morning.

**perch** (difficulty 1)
- NOTE (olivia): A bluebird visits my fence. Could it have a perch?
- HINT1 (narrator): Look at the dotted square. The bird sits there.
- HINT2 (narrator): Stack blocks up to the dotted square.
- DONE (narrator): It holds. The bluebird hops up and sings.
- THANKS (olivia): Thank you! She likes it.
- TEACH (narrator): Bricks stack when each one sits on the one below.

**lookout** (2)
- NOTE (hugh): I want to see over the fence. Something tall?
- HINT1 (narrator): Watch the plumb line when you build tall.
- HINT2 (narrator): A wider foot keeps a tall tower standing.
- FALL (narrator): The gust pushed it over. Tall things need a wide foot.
- DONE (narrator): It holds in the gust. Hugh sees the whole orchard.
- THANKS (hugh): I can see the hill!
- TEACH (narrator): A wide base lets a tall build stand in the wind.

**house** (3)
- NOTE (bella): My hedgehog needs a little house with a roof.
- HINT1 (narrator): The dotted box is the hedgehog's room. Keep it clear.
- HINT2 (narrator): Two walls, then a roof that rests on both.
- DONE (narrator): Snug and dry. The hedgehog moves in.
- THANKS (bella): He likes it. Thank you!
- TEACH (narrator): A beam over an opening is called a lintel.
- REST1 (narrator): Three neighbours are happy. Rivet naps in the sun.

#### Sheet 2: The bus stop, rain. One idea: balance (the plumb line and the middle).

- CARD2 (narrator): Sheet two. The bus stop, on a rainy day.

**shelter** (3)
- NOTE (mia): We are getting wet! Could the bus stop have a roof?
- TIP (narrator): A plumb line is a weight on a string.
- HINT1 (narrator): The roof must cover both of us. Find its middle.
- HINT2 (narrator): Put the post right under the middle of the roof.
- DONE (narrator): Dry at last. Mia and Luke share the roof.
- THANKS (luke): Thanks, Audrey!
- TEACH (narrator): Something balances when its middle sits over its support.
- TEACH2 (narrator): The middle is where both halves match. That is symmetry.

Choice after `shelter`: CHOICE2, two equal cards with the neighbour's face: Mommy (sign) and Luke (seesaw). The one not chosen first stands in the rain until visited (art: leaf over head, small shiver).
- WAITED_MOMMY (mommy): I stood in the rain. It is all right.
- WAITED_LUKE (luke): I waited. The seesaw was lonely.
- CAME_MOMMY (mommy): Thank you for coming. The rain is nothing now.
- CAME_LUKE (luke): Thank you for coming!
(WAITED_* is spoken before the note when she arrives second; CAME_* replaces THANKS.)

**sign** (4)
- NOTE (mommy): The new bus sign is heavy. It goes at the road end.
- HINT1 (narrator): The sign is heavy. See how the plumb line moved.
- HINT2 (narrator): Move the post toward the heavy end, or add a weight.
- DONE (narrator): Balanced, sign and all. The bus stops here.
- THANKS (mommy): That sign is not going anywhere.
- TEACH (narrator): A heavy end pulls the balance point toward it.

**seesaw** (5)
- NOTE (luke): Make my seesaw level. I weigh four bricks.
- HINT1 (narrator): Every brick has its weight printed on it.
- HINT2 (narrator): Weight times distance from the middle must match.
- DONE (narrator): Level! The seesaw sits still with Luke on it.
- THANKS (luke): Your turn next, Audrey!
- TEACH (narrator): A lever turns on one point. Weight times distance must match.
- REST2 (narrator): The rain stops. The puddles hold the sky.

#### Sheet 3: Willow Creek, noon, sun. One idea: spans, slopes and reach.

- CARD3 (narrator): Sheet three. Willow Creek at noon.

**footbridge** (3)
- NOTE (daddy): My cart must cross the creek. Can you bridge it?
- TIP (narrator): A bridge must rest firmly on both banks.
- HINT1 (narrator): The plank is longer than the creek. Where should it rest?
- HINT2 (narrator): Rest each end on a bank, or build a pier.
- DONE (narrator): The cart rolls across. The creek sings underneath.
- THANKS (daddy): Smooth as a ribbon. Thank you!
- TEACH (narrator): A pier is a post in the water. It holds the middle.

**ramp** (4)
- NOTE (mommy): A neighbour's chair cannot climb the library step.
- NOTE2 (mommy): Can you build a ramp?
- HINT1 (narrator): A ramp must be long and low, with no steps.
- HINT2 (narrator): Wedges slope up. Match each end to the next piece.
- DONE (narrator): Smooth all the way up. The door is open to everyone.
- THANKS (mommy): That is exactly what was needed.
- TEACH (narrator): A slope is how steeply something climbs.

**gully** (6)
- NOTE (tristan): My wheelbarrow must cross the gully.
- TIP (narrator): The gully is too deep for a pier.
- HINT1 (narrator): No plank reaches across. Let each bank reach out.
- HINT2 (narrator): A reaching plank needs weight behind it, or a plank on top.
- DONE (narrator): Two planks reach out and a beam joins them.
- THANKS (tristan): Whee! Thank you, Audrey!
- TEACH (narrator): A cantilever reaches out, held down by weight behind it.
- REST3 (narrator): Willow Creek is easy to cross now.

#### Sheet 4: Oak Hill, dusk. One idea: reading a plan (front, side, top) and counting volume.

- CARD4 (narrator): Sheet four. Oak Hill at dusk.
- PLANS1 (narrator): Tonight the plans arrive as drawings.
- PLANS2 (narrator): Each drawing shows a build from one side.

**treehouse** (5)
- NOTE (tristan): We want a treehouse. Here are the plans.
- TIP1 (narrator): The front view is what you see standing in front.
- TIP2 (narrator): The side view is what you see from the right.
- HINT1 (narrator): Match the front drawing first, column by column.
- HINT2 (narrator): Glowing columns show where a drawing does not match yet.
- DONE (narrator): Both drawings match. A different build could match too.
- THANKS (tristan): Cool. Let us climb up!
- TEACH (narrator): Two views can fit many builds. A third view helps.

**den** (6)
- NOTE (hugh): I only have twelve bricks. Will they be enough?
- TIP (narrator): The top view shows which squares have bricks.
- HINT1 (narrator): Count the bricks as you go. Twelve is all there is.
- HINT2 (narrator): Put tall columns where both drawings need them.
- DONE (narrator): Twelve bricks, and all three drawings match.
- THANKS (hugh): Just enough. Thank you!
- TEACH (narrator): Volume is how much space a build fills.
- TEACH2 (narrator): A mirror makes a second build that fits. That is symmetry.

**plan** (7)
- NOTE (bella): We have eighteen bricks. Can you make the plans fit?
- HINT1 (narrator): Some squares must be tall. Find where the drawings force it.
- HINT2 (narrator): Fill a column only as high as the drawings need.
- DONE (narrator): Eighteen bricks, and not one too many.
- THANKS (bella): Perfect fit! Thank you!
- TEACH (narrator): The fewest bricks happens when one tall column serves two drawings.
- REST4 (narrator): Lights come on in the treehouse windows.

#### Sheet 5: Orchard Row at night, the big wind. One idea: mending, and reaching out with balance.

- CARD5 (narrator): Sheet five. The big wind, at night.
- WIND1 (narrator): A big wind blew through Orchard Row tonight.
- WIND2 (narrator): Neighbours came to the yard with lanterns.
- WIND3 (narrator): Mending is building too.
Three mends open together (CHOICE5, equal cards). The ones not chosen yet: the neighbour stands with a lantern and a small shiver. SHEET_WAIT is spoken when she opens the chooser a second time.
- WAITED_MEND (narrator): They waited with their lanterns. Nobody minded.
- CAME_MEND (narrator): Thank you for coming back.
- CAME_MEND_NEW (narrator): Thank you for coming.

Every sheet is open, so she may start on sheet 5. The mends then read the same, with three swaps when the original job has not been built: CAME_MEND becomes CAME_MEND_NEW, mend-perch's THANKS becomes (olivia) "Thank you for coming!", and mend-perch's HINT1 becomes (narrator) "A single column falls in a gust. Look at the plumb line." The ending lines END1 becomes (narrator) "Morning came. The street was waking up." when any lot is still a chalk outline; END2 and the rest are unchanged.

**mend-perch** (2)
- NOTE (olivia): The wind knocked my perch over. The bluebird is waiting.
- HINT1 (narrator): Last time there was no wind. Look at the plumb line.
- HINT2 (narrator): Give the tower a wider foot.
- DONE (narrator): Stronger than before. The bluebird is back.
- THANKS (olivia): Thank you for coming back!
- TEACH (narrator): A mend can be stronger than the first build.

**mend-shelter** (3)
- NOTE (mia): A branch fell on the roof. Everything leans.
- HINT1 (narrator): The branch is heavy. See where the plumb line went.
- HINT2 (narrator): A second post, or a weight on the other end.
- DONE (narrator): The roof sits level again.
- THANKS (mia): You came in the dark. Thank you.
- TEACH (narrator): Extra weight on one side moves the balance point.

**mend-bridge** (4)
- NOTE (daddy): The bank crumbled. My bridge fell in the creek.
- HINT1 (narrator): The creek is wider now. The old plank cannot rest.
- HINT2 (narrator): Build a pier, then use the beam and the long beam.
- DONE (narrator): A new bridge, and a stronger one.
- THANKS (daddy): I knew you would come.
- TEACH (narrator): Mending starts with finding what gave way.

**crane** (6)
- NOTE (mommy): The bucket must hang over the pond. Can you build a crane?
- HINT1 (narrator): The bucket pulls one way. Put weights the other way.
- HINT2 (narrator): Use the plumb line. It must land on the mast.
- DONE (narrator): The bucket hangs steady over the pond.
- THANKS (mommy): Lift and balance. Lovely work.
- TEACH (narrator): A crane balances a heavy load with weights behind it.

**harmonic** (8)
- NOTE (hugh): Can the lantern hang a whole plank past the edge?
- TIP (narrator): One plank alone can only reach half its length.
- HINT1 (narrator): Build from the top down. The top plank steps out most.
- HINT2 (narrator): Each plank below steps out less than the one above.
- DONE (narrator): The lantern hangs a whole plank past the edge.
- THANKS (hugh): How is that still up?
- TEACH (narrator): With enough planks you can reach as far as you like.

**lantern** (8)
- NOTE (daddy): The whole street waits on the far bank.
- TIP (narrator): The creek is wide and deep. Think about every piece.
- HINT1 (narrator): Reach out from both banks, and build upward.
- HINT2 (narrator): Weights go behind the planks, never at the tips.
- DONE (narrator): The whole street crosses together, lanterns glowing.
- THANKS (mia): Everyone is here. Thank you, Audrey.
- TEACH (narrator): Stacked planks reach farther, and weight behind them holds them down.
- REST5 (narrator): The wind drops. Stars come back over the street.

### 2.6 Ending

Plays after `lantern` is built and each time she taps "The last sheet" on the street.

- END1 (narrator): Morning came. Every lot on the sheet was coloured in.
- END2 (narrator): One lot is still empty. Nobody asked for it.
- END3 (narrator): Rivet is looking at it.
Button: BUILD IT (Rivet's house, free bench with a room-and-roof goal, section 5.3). Equal button: LOOK AROUND.
- END4 (narrator): Nobody asked for this one. Audrey noticed anyway.
- END5 (narrator): Rivet curls up inside. The street is quiet and warm.
- END6 (narrator): The end. The street is yours to visit.

### 2.7 Street lines (tap a neighbour on the street)

- perch (olivia): She sings every morning now.
- lookout (hugh): I can see the whole orchard.
- house (bella): He snores a little. It is sweet.
- shelter (mia): Dry feet. Best bus stop ever.
- sign (mommy): The bus finds us every time.
- seesaw (luke): Level again. Care to try it?
- footbridge (daddy): The cart has never been happier.
- ramp (mommy): Wheels glide up like water.
- gully (tristan): I do laps. Do not tell.
- treehouse (tristan): Our secret place. Climb up.
- den (hugh): Twelve bricks. Counted twice.
- plan (bella): Eighteen. Not one spare.
- mend-perch (olivia): Stronger than before.
- mend-shelter (mia): The roof never leans now.
- mend-bridge (daddy): The new pier holds firm.
- crane (mommy): Over the pond and steady.
- harmonic (hugh): I still do not understand it.
- lantern (daddy): The whole street crossed in one go.

### 2.8 Pronunciation and fact check

`createVoice(...).speak(text, { who, respell })`: pass `respell` with `{ plumb: 'plum', lintel: 'lin-tul', cantilever: 'can-tih-lee-ver', gully: 'gull-ee', Rivet: 'riv-it', Tristan: 'tris-tun' }` for every line, (extend the wrapper in `speech.js` to `speak(text, who = 'narrator')` passing this `respell` map to `voice.speak`), and call `voice.prepare(allLinesForThisScene)` on entering a scene (the narrator only; cast lines are prepared with their `who`).

Every fact taught, checked:

- Bricks stack when each sits on the one below: trivial and true.
- A wide base lets a tall build stand in wind: a build tips when the line of its weight, leaned by the wind, leaves the base; a wider base moves that limit out. The solver proves it for these exact builds.
- A lintel is a horizontal beam across an opening: correct definition.
- Something balances when its middle sits over its support: for a rigid body on a flat support, the centre of mass must be above the support; "middle" is the child's word for centre of mass, and the plumb line is its picture.
- A plumb line is a weight on a string and hangs straight down: correct.
- A heavy end pulls the balance point toward it: the centre of mass of two bodies lies between them, nearer the heavier.
- A lever turns on one point; weight times distance must match: the law of the lever (moments about the fulcrum).
- A pier is a post in the water that holds the middle of a bridge up: correct.
- A slope is how steeply something climbs: correct. The toy ramp is much steeper than a real one (real accessible ramps are about 1 in 12); the lines say only "long and low, with no steps".
- A cantilever reaches out, held down by weight behind it: a beam supported at one end; the weight behind (a counterweight) resists the tipping moment.
- A front, side and top view are what you see looking at a build from that side (orthographic views); two views can fit many builds; volume is how much space a build fills: correct.
- Stacked planks can reach as far as you like, each higher plank stepping out less (1/2, 1/4, 1/6 ... of a plank length): the harmonic stacking result; the sum grows without bound.

### 2.9 Grown-ups note (long-press the title block 600 ms, or the small GROWN-UPS tab at the title's lower corner)

Typeset as a drawn "specification sheet", Architects Daughter 22 px, one screen, no scrolling:

- WHAT THIS TEACHES: balance and the centre of mass, symmetry (the middle of a roof, a build and its mirror image), stable bases, levers and counterweights, spans and slopes, reading a plan (front, side and top views), counting volume, and service: listening to a need before building.
- TALK ABOUT IT: "Where did you put the post so the roof did not tip, and how could you tell?"
- TRY AWAY FROM THE SCREEN: "Balance a ruler on a pencil. Put a coin on one end. Where must the pencil move?"
- CREDITS: "Brick Yard is part of Sparkle Games. Fonts: Architects Daughter and Barlow Condensed (SIL Open Font Licence). All drawings, rules and sounds are made in code." Then the `VOICE_CREDIT` string from `src/sound.js` on its own line.
- Buttons: REPLAY THE OPENING, CLOSE.

---

## 3. Core interaction

There are two benches and both use the same chrome: the **elevation sheet** (a front view of a build, physics by statics) and the **cube sheet** (isometric cubes, three drawings). Sheets 1, 2, 3 and 5 use the elevation sheet; sheet 4 uses the cube sheet.

### 3.1 The elevation sheet

- The sheet is a front elevation on cyanotype paper. `x` runs right, `y` up, ground top is `y = 0`. A puzzle declares `grid = { w, h, y0 }`: `w` cells wide (at most 10), `h` cells tall counting from `y0` (the lowest visible level, a negative number when there is a creek or gully), at most 8 tall.
- One **cell** is the width of a 1x1 block. `cell = min(sheetW / w, sheetH / h)` with 12 px margins. It is at least 64 px at 768 wide for every puzzle in section 4.
- `snap` is 1, 1/2 or 1/4 cell. The paper shows what it means: a minor tick on the ruler along the ground for every snap step, a major tick per cell with the numbers 0 to `w` in Architects Daughter. Chapter 1 shows whole cells, chapters 2 and 3 halves, the harmonic puzzle quarters. This is the Montessori ruler: whole, half, quarter.
- Chalk **ground hatching** under the ground line; creek, gully and pits drawn as depth (section 6).
- A puzzle may have **fixed solids** (banks, porch, fulcrum), **given pieces** (a seesaw board and its rider; locked, drawn with a small bolt) and a **keepout** (the water, the space under the seesaw). Keepout is drawn as hatched water or a dotted chalk outline, never as an invisible wall.

### 3.2 The parts rack

Bricks are real objects with labelled drawers. Each rack drawer shows the brick, its name in Architects Daughter under it ("beam"), its count in a small stamped tag, and (chapters 2 to 5) the weight printed on the brick itself: `1`, `2`, `½`. Gold bricks are heavy (printed weight 2 per cell), orange bricks are hollow and light (½ per cell), white are plain (1 per cell). Colour is never the only cue: gold has diagonal hatching and the number, orange has dots and the number.

| kind | size (cells) | white mass | notes |
|---|---|---|---|
| block | 1x1 | 1 | gold ingot 2, orange crate ½ |
| beam | 2x1 | 2 | |
| long | 3x1 | 3 | |
| plank | 4x1 | 4 | |
| board | 6x1 | 6 | the seesaw and the crane arm |
| post | 1x2 | 2 | |
| wedge | 2x1 triangle, high on the right | 1 | `flip` makes the left-high wedge (kind `wedgeL`); nothing rests on a slope |
| sign | 1x1 | 3 | a bus sign on a short pole; only in two puzzles |
| bucket | 1x1 | 3 | roof tiles |
| lamp | 1x1 | 1 | free play only |
| rider | 1x1.5 | given | a child on the seesaw; nothing rests on a rider |
| cart | point | given | the rolling load in walk-and-carry goals |

Rack placement: landscape, a column on the right, 236 px wide, drawers 104x96 in two columns (three in a 9-kind bench); portrait, a strip along the bottom, 212 px tall, drawers 104x96 wrapping to two rows. Drawers are buttons with an accessible name ("beam, 2 left") and at least 84x84.

### 3.3 Placing, moving, nudging, undoing

All of this works by finger drag and by two taps. Pointer events only, one active pointer.

**Drag from the rack or from the sheet.**
- `pointerdown` on a drawer arms the drag after 6 px of movement (less than 6 px is a tap, which selects the drawer for tap-tap). `pointerdown` on a brick on the sheet does the same, except that only a brick with nothing on it can be lifted; trying to lift a covered brick makes the bricks on top wiggle (3 px, 260 ms) and says nothing.
- The held brick is drawn **0.9 cell above the finger** so the finger never hides it, with a soft drop shadow and a 3 degree lag swing (secondary motion).
- **Drop rule.** Let `p` be the pointer. The ghost centre is `c = (p.x, p.y - 0.9 cell)`. `x = clamp(round(((c.x - X0)/cell - w/2) / snap) * snap, 0, grid.w - w)`. The brick falls from where you hold it: candidate rest heights are the tops of flat surfaces under its footprint (solids and flat-topped bricks; wedge slopes, riders and Luke are not surfaces) where the brick would overlap nothing and not stand in a keepout. Take the highest candidate not above `ghost bottom + 0.5`; if every candidate is above, take the lowest. If there is none at this `x`, search outward in snap steps up to 1.5 cells, left first, for the nearest `x` that has one; if there is still none the drop is invalid.
- A **preview** is drawn all the way: a dotted chalk outline where it will land and a short dimension arrow to the ground line (so she sees "height 3"). With the plumb tool on, the plumb line and bracket (3.4) are drawn for the build **as it would be with this brick in it**.
- Release over the rack or outside the sheet: the brick returns to the rack (flies back in 220 ms). Release on an invalid spot: it glides back to where it came from, with the soft "bwup" sound (section 7). Never a buzzer, never red.

**Tap, tap.** Tap a drawer: it lifts 8 px, gets an orange keyline and `aria-pressed="true"`, and **stays armed** while the count is above zero so she can stamp several bricks. Tap the sheet: the brick is placed with the same drop rule using `c = p` (the tap point is the brick's centre) and the new brick becomes the **selection**. Tap the armed drawer again to disarm.

**Selection and nudge.** The selected brick on the sheet gets a chalk selection box. A fixed **piece bar** (always in the rack panel, in the same place) shows four 72 px buttons: LEFT and RIGHT move by one snap step (and re-drop, so a brick that moves off its support falls to the next surface, with the same rule), FLIP (wedges only), RACK (lift it back). Holding LEFT/RIGHT repeats every 180 ms. This is how the quarter-cell puzzles are done with a finger.

**Undo and clear.** UNDO (72 px, the history is 40 steps) reverses place, move, nudge and lift. CLEAR is a long-press (600 ms, a chalk ring fills around it) that returns every brick to the rack after the CLEAR question; there is no other way to lose a build, and UNDO also reverses it.

**Autosave** after every placement, move, nudge and lift (section 8). A reload in the middle of a puzzle restores the puzzle and every piece, the plumb setting and the hint rung.

### 3.4 The plumb line (control of error, before the press)

A **plumb line** is a weight on a string; it hangs straight down. In the game it hangs from the balance point (the centre of mass) of the brick the player selected and **everything resting on it** (the "carried assembly"), and a **bracket** is drawn on the base level under it: the span between the outermost contact points, shrunk by the grip (3.6). If the line meets the base inside the bracket, the assembly will balance. If there is wind the line **leans** like a flag, by `gust x carried area / carried mass` per cell of height, and the bracket test uses where it meets the base level.

- Inside: solid sunflower line, filled bob, a tick on the bracket. Outside: dashed orange line, the bob swings gently (1.5 s), the bracket is dashed. Never colour alone.
- `plumb: "auto"` puzzles (sheet 1) show it for every bottom brick automatically, as chalk. `"tap"` puzzles show it for the selected brick when the PLUMB button (72 px, a plumb-bob icon) is on; the button state is saved. Rivet's first hint tip switches it on.
- **Centre line (symmetry).** Under any brick that spans a support (a roof, a plank, a seesaw board) an architect's centre line is drawn through its middle: long-short chalk dashes, chalk dim. The plumb line landing on the centre line is symmetry made visible, and the shelter and den lines name it (TEACH2).
- It is computed in closed form (see `plumb()` in `statics.mjs`), not by the solver, so it moves live while dragging. It is exact for a brick resting on one support patch and a conservative guide for several; the verdict is always the solver.

### 3.5 Taking the scaffold away (the verdict)

While she builds, every brick stands on drawn **scaffold**: thin chalk props under each brick. The big LET GO control is a **lever**: a chalk-drawn handle 84 px high in the bottom-right of the sheet. Dragging it down 56 px or tapping it pulls it. Nothing else starts a test; there is no timer.

Timeline of a pull (ms; every duration is multiplied by 0.4 under `prefers-reduced-motion` and motion is replaced by cross-fades):

1. `0`: ratchet clicks; props slide out and fade (600). The statics verdict is already computed.
2. `600`: a 500 ms **held breath**: pieces tremble 0.6 px, Rivet's ears go up.
3. Outcomes (section 3.8):
   - **STANDS and the need is met.** Pieces settle 2 px (180 ms), the bloom chord, the neighbour's use animation (bird hops up, cart rolls across, chair rolls up, people step under the roof), then the sheet **blooms** into colour (section 6.6), the neighbour glad, THANKS spoken, a BUILT stamp for that neighbour. The result card appears: STREET (primary), the suggested next job (face of the neighbour), STAY.
   - **STANDS but the need is not met.** Settles; NEEDS_* line; the unmet need pulses once; props slide back after 1.2 s. Nothing is lost.
   - **FALLS.** The pieces in `moving` tremble (400 ms) then **collapse slowly** (matter-js at 0.7x, at most 2.4 s); chalk dust puffs; a chalk ring is drawn around the corner of the lowest piece that gave way (`explain().first`); Rivet's ears droop; the FALL line is spoken; after a 1.4 s pause **Rivet rewinds the tape**: every piece glides back to where she put it along a chalk trail (700 ms) and the props return. She can edit and try again. Nothing is counted.
4. Pull the lever again at any time.

### 3.6 The rules of "does it stand" (reference: `docs/proto/statics.mjs`, `rules.mjs`)

Units are cells. A **body** is a piece (`kind`, `mat`, `x`, `y` for its lower left corner), a given piece, a rider, or a cart load. A **solid** is a fixed rectangle (`w = 0` means a point support such as a fulcrum). Mass of a piece: `area x density` (white 1, gold 2, orange 1/2; a wedge has half the area), or an explicit mass (`sign` 3, `bucket` 3, `rider` as given, `cart` as given). Centre of mass: the centre of a rectangle; for a wedge high on the right at `x + 2w/3` and `y + h/3` (left-high: `x + w/3`).

**Contacts.** Body `B` rests on surface `S` when `S`'s flat top equals `B`'s bottom and their x-ranges overlap by more than zero (a point support or a point load counts when it lies inside the range). The patch is the overlap. **Grip:** each patch is shrunk by 1/16 cell on each side (bricks have rounded edges); a patch narrower than 1/8 collapses to its midpoint. Side contacts carry nothing. Sloping tops carry nothing.

**Forces.** At each end of each patch the lower body pushes up with a normal force `n >= 0` and sideways with friction `t`, `|t| <= 0.6 n`. Gravity acts at the centre of mass. **Wind** (`gust`, 0 for most puzzles) pushes each body sideways with `gust x area` at its centre of mass.

**Verdict.** The build stands if and only if there are forces that give every body zero net force and zero net moment. This is a linear feasibility problem with at most a few hundred unknowns; `statics.mjs` solves it with a phase-one simplex using Bland's rule (pivots above `1e-9`, feasible when the leftover is below `1e-7`). **A tie stands**: exact balance within `1e-9` counts as balanced (the seesaw needs this; the grip margin keeps ordinary builds away from knife edges). On a tie the pieces do not wobble.

**What fell.** `explain()` removes bodies by the following rule: for each body from the lowest up, take it and everything that rests on it transitively as one assembly, treat all other bodies as fixed, and test the assembly. The lowest body whose assembly fails is `first`, and its assembly is `moving`. Only `moving` is animated.

**Walkers and carts.** A goal of type `walk` asks whether a walker can get from `from` to `to`: build a graph of walkable surface segments (flat tops, minus the stretch under any brick at least half a brick tall that stands on them; wedge slopes), join two segments that touch or lie within `gap` of each other with a height difference at most `maxStep`, ignore segments steeper than `maxSlope` or lower than `minY`, then search. A cart (`carry`) rolls along the path in steps of 1/4 cell as a point load of the given mass; **every** position must stand. The cart on a kerb is the walker's wheel: kerbs of up to 1 brick are climbed by the cart and the wheelbarrow (`maxStep` 1), never by the chair (`maxStep` 0).

**Why not a physics engine.** A solver with these rules is deterministic, proves the stored solutions, and gives the same answer on every iPad. `matter-js` only plays the fall afterwards.

### 3.7 Goal types

| type | meaning |
|---|---|
| `reach {x:[a,b], y}` | some flat-topped brick spans `[a,b]` and its top is at height at least `y` (the bird or the viewer has somewhere to be) |
| `room {x:[a,b], y:[y0,y1]}` | that box holds no brick and a flat brick at least `y1` high spans it (a roof) |
| `roof {x:[a,b], minY}` | a flat brick with its underside at least `minY` spans `[a,b]` |
| `place {kind, x:[a,b], minY}` | a brick of that kind sits within `[a,b]` at least `minY` up |
| `walk {from,to,maxStep,gap,maxSlope,minY}` | see 3.6; `minY` is the water line, a walker never goes below it (so a plank lying on a creek bed is a ford, not a bridge) |
| `overhang {x, minY}` | some brick's far end reaches at least `x` at height `minY` or more |
| `use {min}` | at least `min` of her bricks are placed (the seesaw: the verdict itself is the goal) |
| cubes: front, side, top, count | see 3.10 |

### 3.8 Feedback and control of error (the material shows it)

| what happened | what the world shows | what is said |
|---|---|---|
| a brick is lifted | it lifts 6 px, shadow grows | nothing |
| it lands | settle (140 ms), chalk dust (5 specks, 500 ms), one pitched "tak" | nothing |
| the plumb line is outside the bracket | dashed orange line, swinging bob (tool on) | nothing |
| invalid drop | brick glides back, soft "bwup" | nothing |
| stands, need met | bloom, use animation, neighbour glad | HOLDS_*, DONE, THANKS |
| stands, need not met | the need is dotted and pulses once; Rivet tilts his head | NEEDS_* |
| falls | slow collapse, chalk ring at the first gave-way corner, Rivet's ears droop, rewind | FALL_* |
| hint | see 3.9 | the hint line |

There is no sad sound, no red, no X, no count of tries. Every outcome except success returns to a state where she can continue immediately.

### 3.9 The hint ladder

The HINT button (84x72) is Rivet's head. Each tap goes one rung; the rung returns to 1 the next time she places or moves a brick. Nothing is stored or counted against her; using rung 3 only sets `helped` (never shown).

1. **Look here.** The HINT1 line, and a chalk ring (two soft pulses) around the need drawing (perch square, hedgehog room, two people, creek, chair) or, for cube sheets, around the first drawing that does not match.
2. **A partial step.** The HINT2 line, the drawer of the next brick in the nearest stored solution glows, and a dotted band the width of that brick appears where it goes (not the exact cell: the band is that brick's width plus one cell each side).
3. **Show me.** HINT3 line; Rivet walks across the sheet, lifts off any brick that is in the way (one tap) or places the **next brick of the stored solution closest to her current layout** (a second tap), exactly like a player, with the same sounds. **Bricks are always placed bottom-up** (ascending `y`, then ascending `x`), because a brick must rest on something that is already there; `nextStep()` in the test hook uses the same order. The order of a stored solution list itself does not matter to the rules. Each further tap places the next one. When it is complete the lever pulses once softly.

**Idle wiggle:** after 25 s without input on a puzzle, Rivet does one small thing (ears flick, head turns toward the rack) and the HINT button gives one soft shimmer. At most twice per visit; never speaks; never repeats until she has touched the screen and then been idle again.

### 3.10 The cube sheet (sheet 4)

- A base of `n x n` squares (3 or 4) drawn in true isometric projection (axes 30 degrees: `ex = (cos30, sin30) u`, `ez = (cos30, -sin30) u`, `ey = (0, -u)`; screen = origin + `x ex + z ez + y ey`; a cube at `(x, z)` has depth key `x - z` and is drawn in ascending order so near cubes cover far ones). `u` is at most 72 px and at least 48 px; at 768 wide with `n = 4` and 3 high, the build needs about 6.9u wide and 7u tall.
- A build is a **height map** `h[z][x]`, `z = 0` the front row, `x = 0` the left column. There are no floating cubes by construction (a cube rests on the ground or a cube). A cube is a 1x1x1 white brick.
- **Add:** tap any visible face of a column (hit test by inverse projection; the ground tile of an empty column counts) or drag a cube from the rack onto a column. The cube goes on top of that column. **Take:** tap TAKE (84 px, an eraser icon, toggle) then a column, or long-press a column 450 ms, or drag the top cube off the platform; each removes the top cube of that column and returns it to the rack. Undo and clear as before.
- The rack holds `stock` cubes (shown stacked with the count). With none left: TIP_EMPTY.
- **Three drawings** are pinned on the sheet: FRONT, SIDE (from the right), TOP, each a small elevation of target columns in dotted chalk with the height numbers along it. Front lists, left to right, the maximum height in each column `x`; side lists, left to right, the maximum height in each row `z` from front to back (as seen from the right, the front is on the left); top shows the front row at the bottom. A drawing is **filled sunflower where her build's silhouette matches** and left as chalk where not. Tapping a drawing makes the columns that disagree glow for 2 s (control of error on demand). A drawing that fully matches gets a tick.
- When every shown drawing matches and the count is within `stock`, the stamp button THAT'S IT (84 px, orange) appears and pulses softly; tapping it blooms the scene. A puzzle may demand an exact count (`count`).
- Orientation of data (and of this hook): `views.front[x]`, `views.side[z]`, `views.top[z][x]` (1 = a cube column there), `h[z][x]`.

---

## 4. The puzzles

Eighteen puzzles in five sheets: fifteen elevation builds (statics) and three cube builds (views). Each has **one new idea**, a difficulty from 1 to 10, **at least one stored solution (usually three that really differ)**, and **traps**: plausible layouts that must fail, with the reason they fail, so the control of error is tested too. Everything below is verified by `node docs/proto/verify.mjs` (it parses the JSON in this file, checks every solution and trap with `statics.mjs` and `rules.mjs`, matches the cube builds, and lints section 2). Run `--search` to recompute the counts quoted here (`--slow` adds the long ones).

How to read a puzzle record: `grid {w,h,y0}` is the visible sheet in cells (`h` rows from `y0` up); `snap` the step; `gust` the wind (0 none, 0.3 a big wind); `plumb` `auto` (drawn without asking) or `tap`; `solids` fixed rectangles (`w: 0` is a point support); `keepout` where nothing may be placed (water, the pit under a seesaw); `given` locked bodies (seesaw board and rider, mass in `mass`); `start` a broken build she begins from (mends); `rack` what she may use `{kind, mat?, n}`; `goals` section 3.7; `carry` a rolling load that must survive every position; `solutions` layouts `{kind, mat?, x, y}` (`x, y` is the lower left corner after the drop rule, order does not matter); `minPieces` (no build with fewer bricks meets the goals; `verify.mjs` searches to prove it), `traps` `{name, layout, fails}` where `fails` is the start of the reason string returned by `check()` (`falls`, `carry`, `goal:<type>`, `illegal`, `views`, `stock`); `use` is the animation the world plays when the need is met; `at`/`also` where the neighbour stands in cells. Cube puzzles: `size` (base n), `maxH`, `views.front[x]`, `views.side[z]`, `views.top[z][x]`, `stock` (the bricks she has), solutions are height maps `h[z][x]` (section 3.10).

```json puzzles
[
  {
    "id": "perch",
    "title": "Olivia's perch",
    "chapter": 1,
    "n": 1,
    "difficulty": 1,
    "family": "build",
    "friend": "olivia",
    "idea": "bricks stack; the scaffold comes away",
    "minPieces": 3,
    "use": "bird",
    "at": {"who":"olivia","x":6.5},
    "grid": {"w":8,"h":6,"y0":-1},
    "snap": 1,
    "gust": 0,
    "plumb": "auto",
    "solids": [{"x":0,"y":-1,"w":8,"h":1}],
    "given": [],
    "rack": [{"kind":"block","n":4}],
    "goals": [{"type":"reach","x":[3,4],"y":3}],
    "solutions": [[{"kind":"block","x":3,"y":0},{"kind":"block","x":3,"y":1},{"kind":"block","x":3,"y":2}],[{"kind":"block","x":3,"y":0},{"kind":"block","x":3,"y":1},{"kind":"block","x":3,"y":2},{"kind":"block","x":3,"y":3}]],
    "traps": [{"name":"two blocks only","layout":[{"kind":"block","x":3,"y":0},{"kind":"block","x":3,"y":1}],"fails":"goal:reach"},{"name":"tower beside the bird","layout":[{"kind":"block","x":1,"y":0},{"kind":"block","x":1,"y":1},{"kind":"block","x":1,"y":2}],"fails":"goal:reach"}]
  },
  {
    "id": "lookout",
    "title": "Hugh's lookout",
    "chapter": 1,
    "n": 2,
    "difficulty": 2,
    "family": "build",
    "friend": "hugh",
    "idea": "a tall build needs a wide foot in the gust",
    "minPieces": 5,
    "use": "view",
    "at": {"who":"hugh","x":7},
    "scenery": [{"fence":[6,8,2]}],
    "grid": {"w":8,"h":7,"y0":-1},
    "snap": 1,
    "gust": 0.3,
    "plumb": "auto",
    "solids": [{"x":0,"y":-1,"w":8,"h":1}],
    "given": [],
    "rack": [{"kind":"block","n":6},{"kind":"beam","n":3},{"kind":"plank","n":1}],
    "goals": [{"type":"reach","x":[1,2],"y":5}],
    "solutions": [[{"kind":"plank","x":0,"y":0},{"kind":"beam","x":0,"y":1},{"kind":"beam","x":0,"y":2},{"kind":"block","x":0,"y":3},{"kind":"block","x":1,"y":3},{"kind":"block","x":0,"y":4},{"kind":"block","x":1,"y":4}],[{"kind":"plank","x":0,"y":0},{"kind":"beam","x":0,"y":1},{"kind":"beam","x":0,"y":2},{"kind":"beam","x":0,"y":3},{"kind":"block","x":0,"y":4},{"kind":"block","x":1,"y":4}],[{"kind":"beam","x":0,"y":0},{"kind":"beam","x":0,"y":1},{"kind":"beam","x":0,"y":2},{"kind":"block","x":0,"y":3},{"kind":"block","x":1,"y":3},{"kind":"block","x":0,"y":4},{"kind":"block","x":1,"y":4}]],
    "traps": [{"name":"five blocks in a column","layout":[{"kind":"block","x":1,"y":0},{"kind":"block","x":1,"y":1},{"kind":"block","x":1,"y":2},{"kind":"block","x":1,"y":3},{"kind":"block","x":1,"y":4}],"fails":"falls"},{"name":"narrow top on a wide base","layout":[{"kind":"plank","x":0,"y":0},{"kind":"block","x":1,"y":1},{"kind":"block","x":1,"y":2},{"kind":"block","x":1,"y":3},{"kind":"block","x":1,"y":4}],"fails":"falls"}]
  },
  {
    "id": "house",
    "title": "Bella's house",
    "chapter": 1,
    "n": 3,
    "difficulty": 3,
    "family": "build",
    "friend": "bella",
    "idea": "a roof rests on two walls",
    "minPieces": 3,
    "use": "hedgehog",
    "at": {"who":"bella","x":6.9},
    "grid": {"w":8,"h":6,"y0":-1},
    "snap": 1,
    "gust": 0,
    "plumb": "auto",
    "solids": [{"x":0,"y":-1,"w":8,"h":1}],
    "given": [],
    "rack": [{"kind":"block","n":4},{"kind":"beam","n":2},{"kind":"plank","n":1}],
    "goals": [{"type":"room","x":[3,5],"y":[0,1]}],
    "solutions": [[{"kind":"block","x":2,"y":0},{"kind":"block","x":5,"y":0},{"kind":"plank","x":2,"y":1}],[{"kind":"block","x":2,"y":0},{"kind":"block","x":2,"y":1},{"kind":"block","x":5,"y":0},{"kind":"block","x":5,"y":1},{"kind":"plank","x":2,"y":2}],[{"kind":"block","x":2,"y":0},{"kind":"plank","x":1,"y":1},{"kind":"block","x":1,"y":2}]],
    "traps": [{"name":"roof on one wall","layout":[{"kind":"block","x":2,"y":0},{"kind":"plank","x":2,"y":1}],"fails":"falls"},{"name":"wall inside the room","layout":[{"kind":"block","x":3,"y":0},{"kind":"block","x":5,"y":0},{"kind":"plank","x":2,"y":1}],"fails":"goal:room"}]
  },
  {
    "id": "shelter",
    "title": "The bus stop roof",
    "chapter": 2,
    "n": 4,
    "difficulty": 3,
    "family": "build",
    "friend": "mia",
    "idea": "a roof balances on a post under its middle",
    "minPieces": 2,
    "use": "people",
    "at": {"who":"mia","x":2.5},
    "also": {"who":"luke","x":5.5},
    "grid": {"w":8,"h":6,"y0":-1},
    "snap": 0.5,
    "gust": 0,
    "plumb": "auto",
    "solids": [{"x":0,"y":-1,"w":8,"h":1}],
    "given": [],
    "rack": [{"kind":"post","n":1},{"kind":"plank","n":1},{"kind":"block","n":2}],
    "goals": [{"type":"roof","x":[2,6],"minY":2}],
    "solutions": [[{"kind":"post","x":3.5,"y":0},{"kind":"plank","x":2,"y":2}],[{"kind":"post","x":2.5,"y":0},{"kind":"block","x":5,"y":0},{"kind":"block","x":5,"y":1},{"kind":"plank","x":2,"y":2}],[{"kind":"post","x":3,"y":0},{"kind":"block","x":5,"y":0},{"kind":"block","x":5,"y":1},{"kind":"plank","x":2,"y":2}]],
    "traps": [{"name":"post at the end","layout":[{"kind":"post","x":2,"y":0},{"kind":"plank","x":2,"y":2}],"fails":"falls"},{"name":"post a little off the middle","layout":[{"kind":"post","x":3,"y":0},{"kind":"plank","x":2,"y":2}],"fails":"falls"}]
  },
  {
    "id": "sign",
    "title": "The bus sign",
    "chapter": 2,
    "n": 5,
    "difficulty": 4,
    "family": "build",
    "friend": "mommy",
    "idea": "a heavy end moves the balance point",
    "minPieces": 3,
    "use": "bus",
    "at": {"who":"mommy","x":6.6},
    "grid": {"w":8,"h":6,"y0":-1},
    "snap": 0.5,
    "gust": 0,
    "plumb": "tap",
    "solids": [{"x":0,"y":-1,"w":8,"h":1}],
    "given": [],
    "rack": [{"kind":"post","n":1},{"kind":"plank","n":1},{"kind":"sign","n":1},{"kind":"block","mat":"gold","n":2},{"kind":"block","n":2}],
    "goals": [{"type":"roof","x":[1,5],"minY":2},{"type":"place","kind":"sign","x":[1,2],"minY":2}],
    "solutions": [[{"kind":"post","x":2,"y":0},{"kind":"plank","x":1,"y":2},{"kind":"sign","x":1,"y":3}],[{"kind":"post","x":1.5,"y":0},{"kind":"plank","x":1,"y":2},{"kind":"sign","x":1,"y":3}],[{"kind":"post","x":3,"y":0},{"kind":"plank","x":1,"y":2},{"kind":"sign","x":1,"y":3},{"kind":"block","mat":"gold","x":4,"y":3},{"kind":"block","mat":"gold","x":4,"y":4}]],
    "traps": [{"name":"post in the middle","layout":[{"kind":"post","x":3.5,"y":0},{"kind":"plank","x":1,"y":2},{"kind":"sign","x":1,"y":3}],"fails":"falls"},{"name":"post under the sign","layout":[{"kind":"post","x":1,"y":0},{"kind":"plank","x":1,"y":2},{"kind":"sign","x":1,"y":3}],"fails":"falls"}]
  },
  {
    "id": "seesaw",
    "title": "Luke's seesaw",
    "chapter": 2,
    "n": 6,
    "difficulty": 5,
    "family": "build",
    "friend": "luke",
    "idea": "weight times distance: a lever",
    "minPieces": 3,
    "use": "rock",
    "at": {"who":"luke","x":1.5},
    "grid": {"w":8,"h":7,"y0":-1},
    "snap": 0.5,
    "gust": 0,
    "plumb": "tap",
    "solids": [{"x":0,"y":-1,"w":8,"h":1},{"x":4,"y":0,"w":0,"h":1}],
    "keepout": [{"x":1,"y":0,"w":6,"h":1}],
    "given": [{"id":"board","kind":"board","x":1,"y":1},{"id":"luke","kind":"rider","mass":4,"x":1,"y":2}],
    "rack": [{"kind":"block","mat":"gold","n":1},{"kind":"block","n":3},{"kind":"block","mat":"orange","n":2}],
    "goals": [{"type":"use","min":1}],
    "solutions": [[{"kind":"block","mat":"gold","x":6,"y":2},{"kind":"block","x":6,"y":3},{"kind":"block","x":6,"y":4}],[{"kind":"block","x":5.5,"y":2},{"kind":"block","mat":"gold","x":6,"y":3},{"kind":"block","x":6.5,"y":2}],[{"kind":"block","x":6,"y":2},{"kind":"block","mat":"gold","x":6,"y":3},{"kind":"block","x":6,"y":4}]],
    "traps": [{"name":"nothing on the right","layout":[{"kind":"block","x":4,"y":2}],"fails":"falls"},{"name":"gold close to the middle","layout":[{"kind":"block","mat":"gold","x":4.5,"y":2}],"fails":"falls"}]
  },
  {
    "id": "footbridge",
    "title": "Daddy's footbridge",
    "chapter": 3,
    "n": 7,
    "difficulty": 3,
    "family": "build",
    "friend": "daddy",
    "idea": "a span rests on both ends; a pier shortens it",
    "minPieces": 1,
    "use": "cart",
    "at": {"who":"daddy","x":0.5},
    "grid": {"w":9,"h":6,"y0":-3},
    "snap": 0.5,
    "gust": 0,
    "plumb": "tap",
    "solids": [{"x":0,"y":-3,"w":3,"h":3},{"x":6,"y":-3,"w":3,"h":3},{"x":3,"y":-3,"w":3,"h":1}],
    "given": [],
    "rack": [{"kind":"plank","n":1},{"kind":"long","n":1},{"kind":"beam","n":2},{"kind":"block","n":2}],
    "goals": [{"type":"walk","from":[0.5,0],"to":[8.5,0],"maxStep":1,"gap":0.5,"maxSlope":0.5,"minY":0}],
    "carry": {"mass":2,"from":0.5,"to":7.5},
    "solutions": [[{"kind":"plank","x":2.5,"y":0}],[{"kind":"block","x":3.5,"y":-2},{"kind":"block","x":3.5,"y":-1},{"kind":"beam","x":2,"y":0},{"kind":"long","x":4,"y":0}]],
    "traps": [{"name":"plank rests on one bank","layout":[{"kind":"plank","x":1.5,"y":0}],"fails":"falls"},{"name":"plank only touches","layout":[{"kind":"plank","x":2,"y":0}],"fails":"falls"},{"name":"pier too short","layout":[{"kind":"block","x":3.5,"y":-2},{"kind":"beam","x":2,"y":0},{"kind":"long","x":4,"y":0}],"fails":"falls"}]
  },
  {
    "id": "ramp",
    "title": "The library ramp",
    "chapter": 3,
    "n": 8,
    "difficulty": 4,
    "family": "build",
    "friend": "mommy",
    "idea": "a ramp is long and low, with no steps",
    "minPieces": 3,
    "use": "chair",
    "at": {"who":"mommy","x":8.2},
    "grid": {"w":9,"h":5,"y0":-1},
    "snap": 1,
    "gust": 0,
    "plumb": "tap",
    "solids": [{"x":0,"y":-1,"w":7,"h":1},{"x":7,"y":-1,"w":2,"h":3}],
    "given": [],
    "rack": [{"kind":"wedge","n":2},{"kind":"block","n":4},{"kind":"beam","n":3},{"kind":"post","n":2}],
    "goals": [{"type":"walk","from":[0.5,0],"to":[7.5,2],"maxStep":0,"gap":0,"maxSlope":0.5}],
    "solutions": [[{"kind":"wedge","x":3,"y":0},{"kind":"beam","x":5,"y":0},{"kind":"wedge","x":5,"y":1}],[{"kind":"wedge","x":1,"y":0},{"kind":"beam","x":3,"y":0},{"kind":"beam","x":5,"y":0},{"kind":"wedge","x":5,"y":1}],[{"kind":"wedge","x":1,"y":0},{"kind":"beam","x":3,"y":0},{"kind":"wedge","x":3,"y":1},{"kind":"post","x":5,"y":0},{"kind":"post","x":6,"y":0}],[{"kind":"wedge","x":1,"y":0},{"kind":"block","x":3,"y":0},{"kind":"block","x":4,"y":0},{"kind":"beam","x":5,"y":0},{"kind":"wedge","x":5,"y":1}]],
    "traps": [{"name":"both wedges on the ground","layout":[{"kind":"wedge","x":1,"y":0},{"kind":"wedge","x":3,"y":0}],"fails":"goal:walk"},{"name":"a block left on the landing","layout":[{"kind":"wedge","x":1,"y":0},{"kind":"beam","x":3,"y":0},{"kind":"beam","x":5,"y":0},{"kind":"wedge","x":5,"y":1},{"kind":"block","x":3,"y":1}],"fails":"goal:walk"}]
  },
  {
    "id": "gully",
    "title": "Tristan's gully bridge",
    "chapter": 3,
    "n": 9,
    "difficulty": 6,
    "family": "build",
    "friend": "tristan",
    "idea": "reach out from both banks: a cantilever needs weight behind it, or a plank resting on its tip",
    "minPieces": 3,
    "use": "wheelbarrow",
    "at": {"who":"tristan","x":0.4},
    "grid": {"w":10,"h":6,"y0":-4},
    "snap": 0.5,
    "gust": 0,
    "plumb": "tap",
    "solids": [{"x":0,"y":-4,"w":3,"h":4},{"x":7,"y":-4,"w":3,"h":4},{"x":3,"y":-4,"w":4,"h":1}],
    "keepout": [{"x":3,"y":-4,"w":4,"h":4}],
    "given": [],
    "rack": [{"kind":"plank","n":2},{"kind":"beam","n":2},{"kind":"block","mat":"gold","n":2},{"kind":"block","n":2}],
    "goals": [{"type":"walk","from":[0.5,0],"to":[9.5,0],"maxStep":1,"gap":0.5,"maxSlope":0.5,"minY":0}],
    "carry": {"mass":3,"from":0.5,"to":9},
    "solutions": [[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":3,"y":1},{"kind":"beam","x":6,"y":0}],[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":5.5,"y":0},{"kind":"beam","x":4,"y":1},{"kind":"block","mat":"gold","x":1,"y":1},{"kind":"block","mat":"gold","x":8,"y":1}],[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":5.5,"y":0},{"kind":"beam","x":4,"y":1},{"kind":"block","mat":"gold","x":1,"y":1},{"kind":"block","x":2,"y":1},{"kind":"block","mat":"gold","x":8,"y":1}],[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":5.5,"y":0},{"kind":"beam","x":4,"y":1},{"kind":"block","mat":"gold","x":1,"y":1},{"kind":"block","x":6,"y":1},{"kind":"block","mat":"gold","x":7.5,"y":1}]],
    "traps": [{"name":"planks and beam, no weight and no plank on top","layout":[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":5.5,"y":0},{"kind":"beam","x":4,"y":1}],"fails":"carry"},{"name":"planks reach too little","layout":[{"kind":"plank","x":0,"y":0},{"kind":"plank","x":6,"y":0},{"kind":"block","mat":"gold","x":0.5,"y":1},{"kind":"block","mat":"gold","x":8.5,"y":1}],"fails":"goal:walk"},{"name":"weights too far out","layout":[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":5.5,"y":0},{"kind":"beam","x":4,"y":1},{"kind":"block","mat":"gold","x":3,"y":1},{"kind":"block","mat":"gold","x":6,"y":1}],"fails":"carry"}]
  },
  {
    "id": "treehouse",
    "title": "The treehouse",
    "chapter": 4,
    "n": 10,
    "difficulty": 5,
    "family": "cubes",
    "friend": "tristan",
    "idea": "a front view and a side view fit many houses",
    "use": "climb",
    "at": {"who":"tristan","x":0},
    "size": 3,
    "maxH": 3,
    "views": {"front":[3,1,2],"side":[2,3,1]},
    "stock": 14,
    "solutions": [[[0,0,2],[3,0,1],[1,1,1]],[[0,0,2],[3,0,2],[0,1,1]],[[2,1,2],[3,1,2],[1,1,1]]],
    "traps": [{"name":"side view too tall","layout":[[0,0,2],[3,0,1],[3,1,1]],"fails":"views"},{"name":"middle column too tall","layout":[[0,2,2],[3,0,1],[1,1,1]],"fails":"views"}]
  },
  {
    "id": "den",
    "title": "Hugh's den",
    "chapter": 4,
    "n": 11,
    "difficulty": 6,
    "family": "cubes",
    "friend": "hugh",
    "idea": "volume: count the bricks the three views allow",
    "use": "climb",
    "at": {"who":"hugh","x":0},
    "size": 3,
    "maxH": 3,
    "views": {"front":[3,3,2],"side":[3,2,3],"top":[[1,1,1],[0,0,1],[1,1,1]]},
    "stock": 12,
    "solutions": [[[1,3,1],[0,0,2],[3,1,1]],[[3,1,1],[0,0,2],[1,3,1]]],
    "traps": [{"name":"fits the views with 13 bricks","layout":[[1,3,1],[0,0,2],[3,1,2]],"fails":"stock"},{"name":"a hole in the top view","layout":[[1,3,1],[1,0,2],[3,1,1]],"fails":"views"}]
  },
  {
    "id": "plan",
    "title": "Bella's plan",
    "chapter": 4,
    "n": 12,
    "difficulty": 7,
    "family": "cubes",
    "friend": "bella",
    "idea": "the fewest bricks: one build fits all three plans",
    "use": "climb",
    "at": {"who":"bella","x":0},
    "size": 4,
    "maxH": 3,
    "views": {"front":[3,2,3,3],"side":[2,3,3,3],"top":[[1,1,1,0],[0,1,1,1],[1,1,0,1],[0,1,1,0]]},
    "stock": 18,
    "solutions": [[[1,2,1,0],[0,1,1,3],[3,1,0,1],[0,1,3,0]]],
    "traps": [{"name":"every cell as tall as it may be","layout":[[2,2,2,0],[0,2,3,3],[3,2,0,3],[0,3,3,0]],"fails":"stock"}]
  },
  {
    "id": "mend-perch",
    "title": "Mend the perch",
    "chapter": 5,
    "n": 13,
    "difficulty": 2,
    "family": "build",
    "friend": "olivia",
    "idea": "mending: find what gave way and build it stronger",
    "minPieces": 3,
    "use": "bird",
    "at": {"who":"olivia","x":6.5},
    "grid": {"w":8,"h":6,"y0":-1},
    "snap": 1,
    "gust": 0.3,
    "plumb": "tap",
    "solids": [{"x":0,"y":-1,"w":8,"h":1}],
    "given": [],
    "start": [{"kind":"block","x":3,"y":0},{"kind":"block","x":3,"y":1},{"kind":"block","x":3,"y":2}],
    "rack": [{"kind":"block","n":5},{"kind":"beam","n":2}],
    "goals": [{"type":"reach","x":[3,4],"y":3}],
    "solutions": [[{"kind":"beam","x":3,"y":0},{"kind":"block","x":3,"y":1},{"kind":"block","x":3,"y":2}],[{"kind":"beam","x":2,"y":0},{"kind":"block","x":3,"y":1},{"kind":"block","x":3,"y":2}],[{"kind":"beam","x":3,"y":0},{"kind":"beam","x":3,"y":1},{"kind":"block","x":3,"y":2}]],
    "traps": [{"name":"the old tower, again","layout":[{"kind":"block","x":3,"y":0},{"kind":"block","x":3,"y":1},{"kind":"block","x":3,"y":2}],"fails":"falls"}]
  },
  {
    "id": "mend-shelter",
    "title": "Mend the roof",
    "chapter": 5,
    "n": 14,
    "difficulty": 3,
    "family": "build",
    "friend": "mia",
    "idea": "mending: a fallen branch has moved the balance point",
    "minPieces": 3,
    "use": "people",
    "at": {"who":"mia","x":2.5},
    "grid": {"w":8,"h":6,"y0":-1},
    "snap": 0.5,
    "gust": 0.2,
    "plumb": "tap",
    "solids": [{"x":0,"y":-1,"w":8,"h":1}],
    "given": [],
    "start": [{"kind":"post","x":3.5,"y":0},{"kind":"plank","x":2,"y":2},{"kind":"sign","x":5,"y":3}],
    "rack": [{"kind":"post","n":2},{"kind":"plank","n":1},{"kind":"sign","n":1},{"kind":"block","mat":"gold","n":1},{"kind":"block","n":2}],
    "goals": [{"type":"roof","x":[2,6],"minY":2},{"type":"place","kind":"sign","x":[1,6],"minY":3}],
    "solutions": [[{"kind":"post","x":3.5,"y":0},{"kind":"post","x":5,"y":0},{"kind":"plank","x":2,"y":2},{"kind":"sign","x":5,"y":3}],[{"kind":"post","x":4,"y":0},{"kind":"plank","x":2,"y":2},{"kind":"sign","x":5,"y":3},{"kind":"block","mat":"gold","x":2,"y":3}],[{"kind":"post","x":3,"y":0},{"kind":"plank","x":2,"y":2},{"kind":"sign","x":2,"y":3}]],
    "traps": [{"name":"as the wind left it","layout":[{"kind":"post","x":3.5,"y":0},{"kind":"plank","x":2,"y":2},{"kind":"sign","x":5,"y":3}],"fails":"falls"}]
  },
  {
    "id": "mend-bridge",
    "title": "Mend the bridge",
    "chapter": 5,
    "n": 15,
    "difficulty": 4,
    "family": "build",
    "friend": "daddy",
    "idea": "mending: the bank has crumbled, so the span must change",
    "minPieces": 2,
    "use": "cart",
    "at": {"who":"daddy","x":0.5},
    "grid": {"w":9,"h":6,"y0":-3},
    "snap": 0.5,
    "gust": 0,
    "plumb": "tap",
    "solids": [{"x":0,"y":-3,"w":3,"h":3},{"x":6.5,"y":-3,"w":2.5,"h":3},{"x":3,"y":-3,"w":3.5,"h":1}],
    "given": [],
    "start": [{"kind":"plank","x":2.5,"y":0}],
    "rack": [{"kind":"plank","n":1},{"kind":"long","n":1},{"kind":"beam","n":2},{"kind":"block","n":3}],
    "goals": [{"type":"walk","from":[0.5,0],"to":[8.5,0],"maxStep":1,"gap":0.5,"maxSlope":0.5,"minY":0}],
    "carry": {"mass":2,"from":0.5,"to":7.5},
    "solutions": [[{"kind":"block","x":3.5,"y":-2},{"kind":"block","x":3.5,"y":-1},{"kind":"beam","x":2,"y":0},{"kind":"long","x":4,"y":0}],[{"kind":"block","x":5,"y":-2},{"kind":"block","x":5,"y":-1},{"kind":"plank","x":2.5,"y":0}]],
    "traps": [{"name":"the old plank","layout":[{"kind":"plank","x":2.5,"y":0}],"fails":"falls"}]
  },
  {
    "id": "crane",
    "title": "Mommy's crane",
    "chapter": 5,
    "n": 16,
    "difficulty": 6,
    "family": "build",
    "friend": "mommy",
    "idea": "a crane balances the load against weights behind the mast",
    "minPieces": 4,
    "use": "bucket",
    "at": {"who":"mommy","x":0.6},
    "grid": {"w":9,"h":8,"y0":-2},
    "snap": 0.5,
    "gust": 0,
    "plumb": "tap",
    "solids": [{"x":0,"y":-2,"w":5.5,"h":2},{"x":5.5,"y":-2,"w":3.5,"h":1}],
    "keepout": [{"x":5.5,"y":-2,"w":3.5,"h":4}],
    "given": [],
    "rack": [{"kind":"post","n":1},{"kind":"plank","n":1},{"kind":"long","n":1},{"kind":"bucket","n":1},{"kind":"block","mat":"gold","n":3},{"kind":"block","n":2}],
    "goals": [{"type":"place","kind":"bucket","x":[6,8],"minY":3}],
    "solutions": [[{"kind":"post","x":4.5,"y":0},{"kind":"plank","x":3,"y":2},{"kind":"bucket","x":6,"y":3},{"kind":"block","mat":"gold","x":3,"y":3}],[{"kind":"post","x":4.5,"y":0},{"kind":"long","x":4,"y":2},{"kind":"bucket","x":6,"y":3},{"kind":"block","mat":"gold","x":4,"y":3},{"kind":"block","mat":"gold","x":4,"y":4}],[{"kind":"post","x":4.5,"y":0},{"kind":"plank","x":3.5,"y":2},{"kind":"bucket","x":6.5,"y":3},{"kind":"block","mat":"gold","x":3.5,"y":3},{"kind":"block","mat":"gold","x":3.5,"y":4}]],
    "traps": [{"name":"no weight behind the mast","layout":[{"kind":"post","x":4.5,"y":0},{"kind":"plank","x":3,"y":2},{"kind":"bucket","x":6,"y":3}],"fails":"falls"},{"name":"a tower where the pond is","layout":[{"kind":"post","x":6,"y":-1},{"kind":"block","mat":"gold","x":6,"y":1},{"kind":"bucket","x":6,"y":2}],"fails":"illegal"}]
  },
  {
    "id": "harmonic",
    "title": "The long balcony",
    "chapter": 5,
    "n": 17,
    "difficulty": 8,
    "family": "build",
    "friend": "hugh",
    "idea": "stack reach: each plank higher steps out less than the one below",
    "minPieces": 4,
    "use": "lamp",
    "at": {"who":"hugh","x":0.6},
    "grid": {"w":10,"h":7,"y0":-1},
    "snap": 0.25,
    "gust": 0,
    "plumb": "tap",
    "solids": [{"x":0,"y":-1,"w":4,"h":1}],
    "given": [],
    "rack": [{"kind":"plank","n":5}],
    "goals": [{"type":"overhang","x":8,"minY":0}],
    "solutions": [[{"kind":"plank","x":0.25,"y":0},{"kind":"plank","x":0.75,"y":1},{"kind":"plank","x":1.25,"y":2},{"kind":"plank","x":2.25,"y":3},{"kind":"plank","x":4,"y":4}],[{"kind":"plank","x":0.25,"y":0},{"kind":"plank","x":0.75,"y":1},{"kind":"plank","x":1.5,"y":2},{"kind":"plank","x":2.25,"y":3},{"kind":"plank","x":4,"y":4}],[{"kind":"plank","x":0.25,"y":0},{"kind":"plank","x":1,"y":1},{"kind":"plank","x":1.25,"y":2},{"kind":"plank","x":2.25,"y":3},{"kind":"plank","x":4,"y":4}]],
    "traps": [{"name":"a plain stack of four planks, as far as it goes","layout":[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":1,"y":1},{"kind":"plank","x":2,"y":2},{"kind":"plank","x":3.75,"y":3}],"fails":"goal:overhang"},{"name":"one step each, the same every time","layout":[{"kind":"plank","x":1,"y":0},{"kind":"plank","x":2,"y":1},{"kind":"plank","x":3,"y":2},{"kind":"plank","x":4,"y":3},{"kind":"plank","x":5,"y":4}],"fails":"falls"},{"name":"half a plank each time","layout":[{"kind":"plank","x":1.75,"y":0},{"kind":"plank","x":3.75,"y":1},{"kind":"plank","x":5.75,"y":2},{"kind":"plank","x":6,"y":3},{"kind":"plank","x":6,"y":4}],"fails":"falls"}]
  },
  {
    "id": "lantern",
    "title": "The lantern bridge",
    "chapter": 5,
    "n": 18,
    "difficulty": 8,
    "family": "build",
    "friend": "daddy",
    "idea": "a bridge can climb: a plank rests on the tips of two cantilevers, and the wind decides where the weights go",
    "minPieces": 4,
    "use": "street",
    "at": {"who":"daddy","x":9.4},
    "grid": {"w":10,"h":8,"y0":-4},
    "snap": 0.5,
    "gust": 0.3,
    "plumb": "tap",
    "solids": [{"x":0,"y":-4,"w":2.5,"h":4},{"x":7.5,"y":-4,"w":2.5,"h":4},{"x":2.5,"y":-4,"w":5,"h":1}],
    "keepout": [{"x":2.5,"y":-4,"w":5,"h":4}],
    "given": [],
    "rack": [{"kind":"plank","n":3},{"kind":"long","n":1},{"kind":"beam","n":2},{"kind":"block","mat":"gold","n":3},{"kind":"block","n":2}],
    "goals": [{"type":"walk","from":[0.25,0],"to":[9.75,0],"maxStep":1,"gap":0.5,"maxSlope":0.5,"minY":0}],
    "carry": {"mass":3,"from":0.25,"to":9},
    "solutions": [[{"kind":"block","mat":"gold","x":1,"y":1},{"kind":"block","mat":"gold","x":8,"y":1},{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":3,"y":1},{"kind":"plank","x":5.5,"y":0}],[{"kind":"block","mat":"gold","x":1,"y":1},{"kind":"block","mat":"gold","x":5,"y":2},{"kind":"block","mat":"gold","x":7.5,"y":1},{"kind":"long","x":6.5,"y":0},{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":3,"y":1}],[{"kind":"beam","x":1.5,"y":2},{"kind":"block","mat":"gold","x":1,"y":1},{"kind":"block","mat":"gold","x":8,"y":1},{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":3,"y":1},{"kind":"plank","x":5.5,"y":0}]],
    "traps": [{"name":"one plank each side, nothing in the middle","layout":[{"kind":"plank","x":0,"y":0},{"kind":"plank","x":6,"y":0}],"fails":"goal:walk"},{"name":"the right pieces, no weights","layout":[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":3,"y":1},{"kind":"plank","x":5.5,"y":0}],"fails":"falls"},{"name":"a beam bridges the tips, weights where they cannot help","layout":[{"kind":"plank","x":0.5,"y":0},{"kind":"plank","x":5.5,"y":0},{"kind":"beam","x":4,"y":1},{"kind":"block","mat":"gold","x":1,"y":1},{"kind":"block","mat":"gold","x":8,"y":1}],"fails":"falls"}]
  }
]
```

### 4.1 Ladder and the one new idea in each

| # | id | sheet | D | the new idea | why it is not a repeat |
|---|---|---|---|---|---|
| 1 | perch | 1 | 1 | bricks stack; the scaffold comes away | first contact with the lever and the rack |
| 2 | lookout | 1 | 2 | a tall build needs a wide foot in the gust | the plumb line now leans |
| 3 | house | 1 | 3 | a roof rests on two walls (a lintel) | the first piece carried by two supports |
| 4 | shelter | 2 | 3 | a roof balances on a post under its middle | whole to half cells; the plumb line decides |
| 5 | sign | 2 | 4 | a heavy end moves the balance point | combined centre of mass; two ways out (move the post, or add a weight) |
| 6 | seesaw | 2 | 5 | weight times distance: a lever | exact balance on a point; Luke weighs four |
| 7 | footbridge | 3 | 3 | a span rests on both ends; a pier shortens it | the first moving load |
| 8 | ramp | 3 | 4 | a ramp is long and low, with no steps | wedges; surfaces must meet exactly |
| 9 | gully | 3 | 6 | reach out from both banks: a cantilever needs weight behind it, or a plank resting on its tip | water forbids piers; two different families of answers |
| 10 | treehouse | 4 | 5 | two views fit many builds | the cube sheet |
| 11 | den | 4 | 6 | volume: count the bricks the drawings allow | a budget equal to the fewest possible, two ways |
| 12 | plan | 4 | 7 | the fewest bricks: one tall column serves two drawings | 4x4, unique fewest build |
| 13 | mend-perch | 5 | 2 | mending: the old build now falls in the wind | she starts from the wreck |
| 14 | mend-shelter | 5 | 3 | mending: a fallen branch moved the balance point | three different fixes |
| 15 | mend-bridge | 5 | 4 | mending: the bank crumbled, so the span must change | the old plank no longer rests |
| 16 | crane | 5 | 6 | a crane balances a heavy load with weights behind the mast | the pond forbids a tower under the load; the plumb line must land on the mast top |
| 17 | harmonic | 5 | 8 | each plank higher steps out less than the one below | a plain stack needs five; four can do it only by holding each other down |
| 18 | lantern | 5 | 8 | a plank rests on the tips of two cantilevers; the wind decides where the weights go | everything at once, in a big wind |

Within a sheet difficulty rises (sheet 5 is deliberately a breather first: the three mends, then the three hard ones). Sheet 2's two choice jobs (`sign` D4, `seesaw` D5) are open together by design.

### 4.2 Verified facts (these are what the tests re-run)

- **Every stored solution passes, every trap fails, every mend starts broken** (`verify.mjs`).
- **perch:** exactly 9 layouts of up to four blocks reach height 3 on the bird's column: 1 with three blocks, 8 with four.
- **lookout:** the shortest build that reaches height 5 has five bricks; with six blocks, three beams and the plank there are 482 distinct five-brick builds that stand in the gust. A column of five blocks falls (the gust test), and so does a narrow column on a wide base (a tall narrow part tips off its own foot).
- **house:** 16 builds of three bricks, 207 of four. Surprise worth keeping: a roof can stand on **one** wall if a block holds the other end down (`block@2,0 plank@1,1 block@1,2`).
- **shelter:** one build with two bricks (post at 3.5 and the plank at 2); 28 with three; 482 with four. With the post anywhere else the plumb line leaves the bracket (the traps).
- **seesaw** (Luke weighs 4, rack one gold, three white, two orange): 4 builds with three bricks, 55 with four, at least 171 with five; the lever law is the only way in (nothing may be propped under the board: that space is keepout).
- **ramp:** the shortest ramp has three bricks (wedge, beam, wedge: a wedge starting at `x = 3`, a beam under the second wedge); two builds of three exist, none of two. Longer ramps with a landing, or a raised platform of posts, are the other families.
- **footbridge:** one brick is enough (a plank resting half a cell on each bank); a two-brick pier with a beam and the long beam also works, and so does a beam on the creek bed carrying the long beam flush with the banks. The plank anywhere else falls. A walker may not go below the water line, so a long beam laid on the creek bed is a ford and does not count.
- **gully:** three bricks are enough in the cleverest way (a plank on the left bank, a second plank resting on its tip and on the beam that sits on the right bank), and the family "two planks on the banks, a beam across their tips, up to two gold and two white weights" has exactly 40 members that carry the wheelbarrow. No build with fewer than three bricks works. Weights at the tips fail.
- **harmonic:** at quarter-cell snap, a plain stack of planks (each resting on the one below, nothing held down) reaches at most 3.75 cells past the edge with four planks and 4.0 with five; there are 29 stable five-plank stacks that reach a full plank length, and in every one the top plank hangs entirely past the edge (its left end is exactly at the edge, `x = 4`) and the bottom plank starts between a quarter and one and a quarter cells from the table's left end. One plank alone reaches half its length; with n planks the best stack reaches `L/2 (1 + 1/2 + 1/3 + ...)`, without limit. **Planks can also hold each other down**: at least 94 four-plank builds reach a full plank length (a plank across the back of the far plank, with another on top). Three planks never do.
- **lantern:** a structured search (cantilever planks or a long beam on each bank, a bridging plank or beam on top, up to three gold weights anywhere on the bricks), stopped by a time limit, finds **at least 137** builds that carry the cart in calm air, of which **at least 66** also survive the big wind, in four families (three planks and two weights; plus a beam on top; with the long beam on the right bank; both). No build with three bricks or fewer works. A random placement search with the drop rule (610,000 tries, calm air, a lighter cart) found a build only twice, so no greedy or accidental stacking finishes it.
- **cubes:** treehouse: 275 builds fit the two drawings (6 to 14 bricks). den: 68 builds fit the three drawings (12 to 18 bricks), two with exactly 12. plan: 583 builds fit (18 to 27 bricks), **one** with exactly 18.

### 4.3 Notes on the hard ones

- **harmonic (D8).** The tempting build is a staircase of equal steps or half a plank each time; both fall (traps). A plain stack of four planks cannot reach a full plank (3.75 at best); four planks can only do it by holding each other down, which is a second, cleverer family of answers. The way in is to build from the top: the top plank may step out half its length past the plank under it, the next a quarter of its length, then a sixth, an eighth, a tenth. At quarter snaps the total just reaches one full plank for five planks, and the grip margin makes the last quarter-cell matter; the piece bar's quarter steps are how a finger does it. It is the famous leaning-tower-of-planks result, honestly computed.
- **lantern (D8, harder than harmonic in wind and fiddliness, equal in rank: the last two are the adult pause).** Two cantilevers have to be held down by the right amount of weight at the right place, and a plank bridges their tips from above. Weights near the tips fail; weights on the very end block the way down for the cart (the walker cannot step 2 cells); in the wind the weights must also keep each cantilever from tipping away from the gust. Hint 2 gives the principle; the layout is hers to find.
- **crane (D6).** The pond is keepout up to the arm's height, so a tower under the bucket is illegal; the bucket has to hang from an arm that a mast on the bank holds up, and the weights behind the mast do the rest.
- **Where the floor is not.** Harmonic has no ground beyond the table (a plank dropped there has nothing to land on, so no pile of planks on a floor), and the gully, lantern and crane have keepout water, so no stored layout is a tower or a ford in disguise. The verifier checks this: every build puzzle declares `minPieces` and `verify.mjs` searches all builds with fewer bricks and fails if any meets the goals.
- **Plumb line and the hard puzzles.** The plumb tool is on tap for sheets 2 to 5. It reads one assembly at a time, which helps with each plank but never gives the whole answer.
- **Fairness.** No puzzle depends on pixel precision: quarter steps are on the piece bar, the drop rule forgives, and the verdict has a 1/16 grip margin so a brick that is visibly inside its support stands.

---

## 5. What she builds, how it is kept, how it is visited, free play

### 5.1 Screens and flow

```
title ──Begin──▶ opening (3 panels, SKIP) ──▶ street (sheet 1)
  │ Continue ──▶ the scene she left (street or her puzzle, restored)
  └ New game ──▶ confirm (KEEP MY STREET / ERASE, START NEW) ──▶ opening
street ──tap a lot──▶ job (elevation sheet or cube sheet) ──result card──▶ street
street ──roll rack──▶ another sheet (camera slides 700 ms)
street ──FREE──▶ bench chooser (ELEVATION / CUBES) ──▶ bench ──▶ street
street ──PLANS──▶ plans chest ──▶ a saved plan opens in its bench
last bridge built ──▶ ending ──▶ street (Rivet's lot) ──▶ Rivet's house bench
title ──long-press or GROWN-UPS tab──▶ grown-ups note
```

Home (72 px, top-left, always visible, calls `onHome`) leaves the game from every screen except while a modal (the new-game question) is open, where it closes the modal first.

**Chapter end.** When the last job of a sheet is built, the street slides to that sheet's resting scene, a framed "sheet complete" view: the whole block coloured in and lit for its hour with the three neighbours glad (the glad pose, in colour), the REST line spoken, a SHEET n COMPLETE stamp under the note, and two quiet choices along the bottom edge (80 px high, equal width): STAY AND LOOK and NEXT SHEET (THE END on sheet 5). The bottom bar (sheet tabs, FREE PLAY, PLANS) is not drawn while the rest scene is open, so FREE PLAY is never offered twice. Nothing starts by itself. STAY AND LOOK redraws the street with its bar. After three sheets finished in one sitting (a counter in memory, not saved) the street shows PAUSE once, Rivet lies down.

**Suggestion, not a lock.** Every sheet and job is open. The street marks the suggested job with Rivet sitting by its lot and a chalk arrow: the first unbuilt job on the first sheet that still has one. On sheet 2 after `shelter` there are two equal suggestions (CHOICE2); on sheet 5 three (CHOICE5); after the mends, `crane`, `harmonic`, `lantern` in that order.

**Rebuilding.** Any built job can be opened again from its lot ("BUILD AGAIN" in the neighbour's speech bubble). The previous solution stays on the street until she solves again. Nothing is reset.

### 5.2 The street (what she builds, kept, visited)

The street is an **isometric diorama** of Orchard Row drawn on the same blueprint paper. Built lots are in full colour (orange, sunflower, white, leaf green for plants), unbuilt lots are chalk outlines with the neighbour drawn in chalk, waiting.

- **One block per sheet.** Sheet 1: Olivia's perch, Hugh's lookout, Bella's house. Sheet 2: shelter, sign shelter, seesaw. Sheet 3: footbridge over a creek, ramp to the library, the gully bridge. Sheet 4: treehouse, den, plan house (cube builds). Sheet 5: six lots (three mended, crane, harmonic balcony, lantern bridge) plus **Rivet's lot**, the seventh, drawn as an empty plinth with his bowl.
- **Other blocks** recede into the distance behind and above the current one at 55% size: blocks she has built are in colour, blocks she has not built are chalk outlines. Every block is open and reachable from the roll rack at any time; nothing is hidden and nothing is locked, so there is nothing to tease.
- **Her actual builds.** Each lot holds a scale model of the layout she solved with: every brick extruded 1.6 cells deep in isometric projection, in its bloom colour (see Round 2 above), on a cream plinth with a small plate of the neighbour's name at its front edge. Cube builds are drawn as the cubes she placed. Mended builds carry a small sunflower-coloured brace on the model (a drawn bracket) so a mend is visible forever. Models are drawn at 0.4 street tile per cell and scaled down so the widest fits 3 tiles (`scale = min(1, 3 / (0.4 * grid.w))`).
- **Neighbours in the street** stand by their lot, glad-idle, wave when she arrives; tapping one speaks their street line (2.7) and offers BUILD AGAIN. Neighbours of unbuilt lots are chalk-only and tapping them opens the job.
- **Small life** (all optional, stopped when hidden): the bluebird flaps from the perch every 7 s, the cart crosses the footbridge every 9 s, Luke's seesaw rocks once when she taps it, windows glow at dusk and night, a light kite sways. Nothing loops faster than 0.4 Hz and nothing flashes.
- **Visit:** she can tap any lot at any time, any sheet from the roll rack, and the **plans chest** shows her free creations.

Iso slabs (the diamond the block stands on): landscape 9x5 tiles at `u = 64`, portrait 6x6 tiles at `u = 64` (see 6.8 for positions). Tile coordinates, camera slide, painter's order as in 3.10.

### 5.3 Free play (from the start, never locked)

The FREE button on the street (84 px) opens a chooser with two big picture buttons: ELEVATION BENCH and CUBE BENCH.

- **Elevation bench.** A 10x7 sheet (`y0 = -1`), all kinds unlimited, three materials (a 3-way MATERIAL stamp: white, gold, orange), snap chosen by a chalk ruler stamp (whole, half, quarter), wind chosen by a windsock stamp (calm 0, breeze 0.15, gale 0.3), at most 40 bricks, the lever, plumb tool, undo. No goal: LET GO only tells her whether it stands (HOLDS or FALL with the same animation and rewind). SAVE puts it in the plans chest with a thumbnail.
- **Cube bench.** A 4x4 base, up to 4 high, unlimited cubes. The three drawings are **live** (no target): they draw the silhouettes of whatever she builds, with the count in a tag. SAVE.
- **Plans chest.** A drawer of up to 6 plans (3x2 landscape, 2x3 portrait), each a framed coloured model (same renderer as street lots). Tap to open a copy in its bench; long-press (600 ms, ring) to throw away, after one picture-and-voice question. When the chest is full, SAVE asks which plan to replace.
- **Rivet's house** is the elevation bench with one goal: `room {x:[3,5], y:[0,1]}` and the ground only 10 wide; once it stands and the room is clear and roofed, a stamp PUT IT ON RIVET'S LOT appears; tapping it places the layout on the street, Rivet walks in, END4 to END6.

### 5.4 Night and weather are place, not clocks

Each sheet fixes its hour and weather forever (section 6.8). There is no real-time day/night, no daily anything.


---

## 6. Art spec

Style (from the brief, exactly): an architect's blueprint which comes alive. Cyan and royal blue cyanotype paper, white chalky technical line, dimension marks, and the finished parts blooming into bold solid colour (safety orange, sunflower, white) in clean isometric projection.

`docs/proto/art-proto.html` is a working prototype of the recipes below (paper, grain, chalk filter, brick with depth, misregistered colour fill, plumb line and bracket, dimension line, technical sun, title block, chamfered buttons, note card, a figure and Rivet's first sketch). It renders in Chrome and WebKit (checked at 1024x768 and 768x1024). Its characters are deliberately rough; the figure recipe in 6.5 is the target. Open it with `?w=768&h=1024` for portrait. Fonts for the prototype live in `docs/proto/fonts/` (the build uses `public/fonts`, below).

### 6.1 Palette

| name | hex | use |
|---|---|---|
| paper deep | `#0A3C8C` | sheet corners, panels |
| paper | `#1259B5` | main field |
| paper bright | `#1B6FCB` | top-left light |
| cyan | `#4FC3E8` | highlights, noon sky |
| ink | `#06265E` | text on gold and orange, shadows |
| chalk | `#F4F9FF` | all linework and text on blue |
| chalk dim | `#B8D8F0` | secondary line (55% alpha) |
| grid | `#CDEBFF` | grid, 20% alpha (major), 7% (minor) |
| safety orange | `#FF6A13` (light `#FF8A3D`, top `#FFB27A`, side `#C94A00`) | primary action, orange bricks, jackets |
| sunflower | `#FFC20E` (light `#FFD94D`, top `#FFE88F`, side `#C98F00`) | gold bricks, sun, plumb line, success |
| brick white | `#FBF8EE` to `#E4DDC8` (top `#FFFFFF`, side `#AEBBD3`) | white bricks, shirts |
| leaf | `#2FB36E` (dark `#1E8A52`) | plants only, a little |
| blush | `#FF9E80` | cheeks, dawn glow |
| dusk violet | `#5B3FC4` to `#B04FA8` | chapter 4 sky |
| skin | `SKIN` from `src/cast.js` | people |
| hair | `CAST[id].hair` | people |

Rules: blues carry the page, three bloom colours carry the objects, leaf and blush are accents under 5% of area. No beige, no brown, no wood grain.

### 6.2 Fonts (exact)

- `@fontsource/architects-daughter` 5.3.1 (SIL OFL 1.1), weight 400 only, latin subset: `architects-daughter-latin-400-normal.woff2`. For notes, lines, tags, dimension numbers, labels on bricks, the grown-ups note, hint text. Minimum text size 22 px; note card 26 px; dimension numbers 20 px.
- `@fontsource/barlow-condensed` 5.3.1 (SIL OFL 1.1), latin subset, weights 600 and 700: `barlow-condensed-latin-600-normal.woff2`, `-700-normal.woff2`. 700 for the title and button labels (uppercase, `letter-spacing: .08em`), 600 for stamps and the title block.
- Two families only; Andika and Fredoka are removed. Get the files with `npm pack @fontsource/architects-daughter @fontsource/barlow-condensed` in a temp folder, copy the three woff2 files to `public/fonts/` as `architects-daughter-400.woff2`, `barlow-condensed-600.woff2`, `barlow-condensed-700.woff2`, and the licences as `public/fonts/OFL-architects-daughter.txt` and `public/fonts/OFL-barlow-condensed.txt`. Delete `public/fonts/fredoka-700.woff2` and `public/fonts/OFL.txt` (the Fredoka licence). Replace the Fredoka `@font-face` in `src/style.css` with the three new ones (`font-display: swap`, absolute `/fonts/...` paths). **In `public/sw.js` replace `'/fonts/fredoka-700.woff2'` in `REQUIRED` with the three new paths**; every REQUIRED path must exist in `dist` or offline install fails silently (the gate checks the service worker activates).
- Architects Daughter is a one-weight handwriting face, so there is no bold: emphasis is size, a chalk underline, or the sunflower highlight.

### 6.3 Rendering technique: the sheet

Everything is **SVG in one `<svg>` per scene** plus a few DOM buttons, with these exact layers from the back to the front. One shared `<defs>` is created once (`paper.js`) and reused.

1. **Paper field.** `linearGradient` 135 degrees: `#1B6FCB` 0%, `#1259B5` 55%, `#0B3F94` 100% (per sheet the stops change, 6.8).
2. **Light.** A `radialGradient` at the light source (sun, moon, lamp), stop colour per sheet, 55% alpha at the centre falling to 0 at 70% of the width. This is "light source and atmosphere".
3. **Blueprint grid.** Two `pattern`s anchored at the ground line origin: minor `cell/4`, stroke `#BFE3FF` alpha 0.07, width 1; major `cell`, `#CDEBFF` alpha 0.20, width 1.2. Only on elevation sheets; the cube sheet draws an isometric grid on the base.
4. **Paper grain.** One 256x256 tile generated once on a canvas at boot (seeded LCG, per-pixel alpha `|n - .5| x 60`, plus 70 short light fibre strokes at alpha 0.10) and used as an `<image>` pattern with `mix-blend-mode: screen`, opacity 0.55. (`grainURL()` in the prototype, about 8 ms.)
5. **Folds.** One vertical and one horizontal crease through the centre: a 2 px line `#04184A` alpha 0.28 and a 1.5 px line `#9FD6FF` alpha 0.12 offset by 2 px (the sheet was folded).
6. **Vignette.** `radialGradient` from transparent at 55% to `#021A52` alpha 0.55 at the edge.
7. **Backdrop plate** (6.8): chalk drawing of the place (trees, houses, hills, weather), drawn once, **blooms to colour on success**.
8. **Ground, solids, water.** Ground line 2.6 px chalk, with 30 short hatch strokes below it at 60% alpha; solids filled with `#0A3C8C` 65% and hatched 45 degrees; water as horizontal hatching `#4FC3E8` alpha 0.5 with a slow dash offset.
9. **Scaffold props** (build phase only): chalk diagonal struts, 1.6 px, alpha 0.5, under each lowest brick.
10. **Bricks** (6.4), **plumb lines and brackets**, **dimension marks**.
11. **Need drawings** (dotted chalk): `stroke-dasharray: 7 9`, width 2.4.
12. **Characters** (6.5).
13. **Frame**: double rule (`stroke 3` and, 8 px in, `stroke 1.4` alpha 0.7), crop marks at the corners (12 px, alpha 0.7), ruler ticks along the top edge.
14. **UI**: note card, buttons, rack, title block (6.7).

**The chalk filter** (exact, used on linework groups; never on a group that moves every frame):

```
<filter id="chalk" x="-4%" y="-4%" width="108%" height="108%">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="w"/>
  <feDisplacementMap in="SourceGraphic" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.1 0 0 0 -0.78" result="c"/>
  <feComposite in="d" in2="c" operator="in"/>
</filter>
```

The displacement wobbles the line by up to 1.2 px (hand-drawn), the second noise chips the alpha so the stroke looks like dry chalk. Seeds differ per sheet (4, 9 are the default; sheets use 4+n). A second `chalk-fine` filter (scale 1.4, same chips) is used on character outlines.

**Performance rules.** At most 8 filtered groups per scene, each static (the filter result is cached while the group only changes by transform). A brick being dragged is not filtered; its outline is a plain 2.4 px stroke while held and is swapped for the filtered group when it lands. A frame-time probe runs on the first sheet (60 frames after layout): if the median frame time is above 24 ms, set `data-lite` on the scene root; lite mode replaces `filter: url(#chalk)` with plain strokes using `stroke-dasharray` micro-gaps (`1.5 0.7 4 0.9 3 1.1`) and removes the grain. Pause every loop (rain, mist, bird, tail) when `document.hidden` and when `prefers-reduced-motion` is set.

### 6.4 Bricks (the parts)

A brick is front face plus oblique depth. Depth offset `dx = 0.26 cell`, `dy = -0.20 cell` (up and to the right). Drawn bottom to top:

1. Right face (`M x+w y  l dx dy  v h  l -dx -dy z`) in the material's side colour.
2. Top face (`M x y  l dx dy  h w  l -dx -dy z`) in the top colour.
3. Front face rectangle with a vertical `linearGradient` (material light to dark), **offset +2 px, +2 px from the outline** (print misregistration; this is the signature of the game, used on bricks, people and buildings).
4. Hatch: gold has two diagonal strokes per cell (`#8A5E00` alpha .35, 2 px) and the printed weight; orange has a dot grid (2 px dots, `#7A2A00` alpha .3) and the weight; white is plain with the weight.
5. Outline: white chalk, 2.6 px, round joins, through `chalk`, around the front face and the top and right edges (alpha .85).
6. Weight tag: Architects Daughter, `0.34 cell`, ink at 80%, centred (chapter 2 on; whole numbers and `½`).
7. Wedges: same, with the triangle; the sloped face carries a chalk arrow showing the climb.
8. Pieces held in the hand use `drop-shadow(0 6px 0 rgba(2,26,82,.35))`.

Piece drawings for the rack drawers are the same drawings scaled to fit 80 px wide.

### 6.5 People: construction, poses, states, designs

**Style.** Flat colour shapes with a **white chalk outline** (`chalk-fine`, 2.8 px, round joins) and the colour fill misregistered by (2.5, 2.5) px; two-tone cel shading with a shadow shape in the side colour on the lower-right of the torso and the limbs; faces with eyes, brows, mouth, blush. Proportions: 3.2 heads tall, head radius `0.2 H` (about 24 px at a standing height of 150 px), large hands (radius `0.05 H`). **Heights on screen:** elevation sheet neighbours 150 px (landscape) and 120 px (portrait); street 115 px; title 300 px; opening panels 360 px.

**Rig.** One `<g>` with named sub-groups: `backHair, legL, legR, torso, armL, armR, head, frontHair, hat/prop`. A pose is a table of angles in degrees about each joint (shoulder, elbow, hip, head tilt) plus `bob` (px) and `lean` (degrees). Poses are interpolated with `ease.smooth` over 280 ms; idle uses a 3.2 s breathing sine on `bob` (2 px) and a 0.5 degree sway. Blink: eyes closed for 120 ms every 3.5 to 5.5 s (seeded jitter).

| pose | shoulderL / elbowL | shoulderR / elbowR | head | bob | use |
|---|---|---|---|---|---|
| idle | 12 / 6 | -12 / -6 | 0 | breath | waiting, street |
| listen | 18 / 20 | -10 / -6 | -4 toward sheet | breath | the note is read; mouth cycles at 5 Hz while speaking |
| think | 12 / 6 | -70 / -120 (hand at chin) | 10, eyes up-left | slow | Audrey, Rivet's thinking |
| work | 12 / 6 | -110 / -30 (holds a brick) | -4 | breath | Audrey on sheets |
| glad | 150 / 10 | -150 / -10 | 0 | hop 14 px x2 | success: arms up, eyes as `^ ^`, open mouth |
| wait-rain | 40 / 60 (leaf over head) | -20 / -20 | 6 | shiver +-1.5 px at 5 Hz | sheet 2 unvisited neighbour |
| wait-night | 25 / 10 (lantern held) | -12 / -6 | 0 | breath | sheet 5 unvisited neighbour |
| wave | 12 / 6 | -165 / waves +-20 | 0 | breath | street greeting |

**Unserved = chalk.** Until the neighbour's need is met the figure's fills are `#EAF4FF` at 10% (the figure is a chalk drawing); eyes and mouth are drawn in chalk. On success the fills fade to colour through the bloom mask (6.6) and the blush appears.

**Designs.** Hair colour and style (ponytail, long, bun, short, swept) from `CAST`; skin `SKIN`. Outfit colours use only the three bloom colours; outfit, prop and pose make the silhouettes differ. Everyone has the same build; the one difference is that the two grown-ups are drawn 10% taller than the children. No body shape or trait is invented for anyone.

| who | outfit | silhouette note | prop |
|---|---|---|---|
| Audrey | orange hard hat, white shirt, sunflower dungarees, blue shoes (`#0A3C8C`) | ponytail out the back of the hat | tape measure, rolled plan |
| Olivia | sunflower dress, white collar | bun | bluebird on her finger |
| Hugh | orange jacket, white shirt | short auburn hair | kite on a string |
| Bella | white raincoat, orange boots | long chestnut hair | hedgehog in her arms |
| Mia | sunflower raincoat with hood down | long black hair | big leaf over her head in rain |
| Luke | orange hoodie | swept dark hair | ball under one arm |
| Tristan | white tee, orange cap | short sandy hair | wheelbarrow handles |
| Mommy | sunflower cardigan, white blouse | long light-brown hair | tile bucket |
| Daddy | orange vest over white shirt | short blond hair | cart handle, lantern on sheet 5 |

**Rivet.** Body ellipse 1.3 x 0.8 H, head circle 0.5 H, floppy sunflower ears (two bezier lobes) that swing with 90 ms lag, tail as a 3-segment chain, orange hard hat with a chalk brim, white fur with sunflower patches. Height at the sheet 96 px, street 70 px. States: `sit` (idle, ear flick every 4.5 s), `point` (nose toward target, tail still), `think` (head tilt 15 degrees), `glad` (stands up, tail wags 3 Hz, two hops), `droop` (ears down, lies low; used on falls), `sleep` (curled, chest breathing 0.25 Hz), `walk` (4-frame cycle, 8 px stride) used for hint 3 and the ending. He has a tiny eye glint and an ink nose. He makes only the sound in section 7.

### 6.6 The bloom (the plan comes alive)

The backdrop plate and the neighbour are drawn twice: a **chalk layer** (white line, 10% fill) and a **colour layer** (the same shapes filled in colour, misregistered 2.5 px). The colour layer sits under a `<mask>` that is an expanding set of soft circles. On success the mask grows from the centre of her build outward over 1100 ms (`outCubic`) until it covers the sheet, in three waves: the build's own bricks stay coloured always; wave 1 the neighbour and their props, wave 2 the near backdrop (trees, houses), wave 3 the sky tint (the paper warms by 6% toward the sheet's glow colour). The paper itself stays blue. On the street, built lots are already full colour and unbuilt lots are chalk only.

### 6.7 Buttons, frames, icons, stamps

**No rounded cream buttons.** Every control is a **chamfered drafting cell**: a rectangle with a 14 px 45 degree cut on the top-left and bottom-right corners. CSS: `clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)` on a filled layer, with the same path as an SVG stroke for the chalk outline (3 px, filtered once, cached as a background image). Under it a solid offset shadow `translate(4px, 5px)` in `#04204F` at 50%.

| button | fill | label | size |
|---|---|---|---|
| secondary (HINT, PLUMB, UNDO, SOUND, HOME, RACK, FLIP, LEFT, RIGHT, TAKE) | `#0A3C8C` at 55% | chalk icon, Barlow Condensed 700 under it where room | 72 (HINT 84x72) |
| primary (BEGIN, CONTINUE, THAT'S IT, STREET) | safety orange `#FF6A13` | ink, Barlow Condensed 700 uppercase, 30 px | height 84, min width 220 |
| lever | chalk drawing of a handle on a slot, the handle sunflower | LET GO under it | 84 high |
| rest-trio stamps | outlined chalk, same size and weight | 28 px | 96 x 220 |

Pressed: fill inverts to sunflower with ink label, shadow collapses to 1 px (offset 3 px), 90 ms. Focus ring: 4 px chalk with an orange inner line. Disabled never uses grey: it uses dotted chalk outline and 45% opacity.

**Icons** (chalk line pictograms, 64 box, 3 px stroke, round caps): home (a house elevation), hint (Rivet's head), plumb (a bob on a string), undo (curved arrow), rack, lever, speaker, sound (a bell, waves), grown-ups (two figures), plans chest (a flat drawer), free (pencil and ruler), cube (isometric cube), eraser, flip (a triangle and its mirror), left and right arrows. Each button has a text label as well (bible: icon + word).

**Frames.** The sheet frame is the double rule with crop marks; the rack panel is a darker `#072B6E` inset with a chalk border and four bolt circles; notes are paper cards: `#FFF7D6` with a 2 px `#C9B77C` edge, 1.2 degrees rotation, a chalk tape strip, Architects Daughter 26 px in ink; stamps are orange rings with Barlow Condensed 600 (`BUILT FOR OLIVIA`), rotated -6 degrees, multiply blend, never a score.

**Title block.** A ruled rectangle in the bottom-right corner of every sheet: row 1 `ORCHARD ROW . SHEET 1/5` (Barlow 600, 22 px), row 2 the job name in Architects Daughter and the scale `1:20`. On the title screen it is the title itself (6.8).

### 6.8 Scene compositions

All positions are fractions of the scene width `W` and height `H` unless px are given. Safe-area insets are added to every edge. Every scene has foreground, middle ground, background, a light source, atmosphere, and no empty third.

**Title (landscape 1024x768).**
```
0.00-1.00  chalk skyline of Orchard Row (roofs, three apple trees, fence) blooming left to right once, 2.6 s
sun (technical sun symbol, r 0.07 W) at (0.80 W, 0.20 H), never covered
title block: x 0.07-0.60 W, y 0.30-0.55 H: "BRICK YARD" Barlow 700, 132 px, sunflower fill with chalk outline;
             under it, Architects Daughter 34 px "Audrey builds." and a drawn compass with dimension arrows
Audrey (300 px) at (0.72 W, ground 0.80 H) holding the rolled plan; Rivet (150 px) sitting at (0.60 W, 0.80 H)
buttons: y 0.70-0.70+84 px; CONTINUE (orange, caption "Sheet 3 . Willow Creek") x 0.07 W; NEW GAME (secondary) beside it;
         BEGIN alone, x 0.07 W, when there is no save
HOME 72 px top-left; SOUND 72 px top-right; GROWN-UPS tab 72x72 bottom-left corner of the frame
voice credit line, 18 px, bottom centre, chalk dim
```
Portrait 768x1024: the skyline fills `y 0.40-0.62`, the sun at (0.78 W, 0.14 H), the title block at `y 0.17-0.34`, Audrey 340 px at (0.30 W, ground 0.80 H), Rivet 170 px at (0.66 W, 0.80 H), buttons stacked at `y 0.84-0.96` (CONTINUE 100% minus margins, NEW GAME beneath).

**Opening, three panels (full bleed, one drawing each, a caption line in a note card).**
1. A wide chalk view of Orchard Row at dawn, empty lots as dotted plots with numbers 1 to 7, sun low right. Caption OPEN1.
2. Audrey (360 px) centre-left, Rivet at her feet holding the orange hard hat in his mouth, hat in colour (the only colour), caption OPEN2.
3. A plan sheet unrolling across the panel from the right, notes pinned on it; Audrey's ear drawn large listening; caption OPEN3.
SKIP is an 84 px button, top-right under SOUND. Portrait: the same three drawings with the figures larger (Audrey 420 px) and the caption card across the bottom; panel 1 shows the street as a tall view with the lots stacked up the page.

**Elevation sheet (puzzle).** Section 3.1 and 5.1 numbers. Landscape: top bar y 16-88 (HOME, note card, SOUND, UNDO, PLUMB, HINT), sheet 16-760 by 96-752, rack column 772-1008 by 96-752 (drawers, piece bar, lever). Portrait: top bar y 16-88, note card y 96-168 (full width), sheet y 176-716, strip y 724-1008 (piece bar and lever row 84, drawers below). Audrey (small, 120 px) stands at the left end of the ground line, `work` pose, `glad` on success; the neighbour (150 px) stands at the right end of the ground line or where the need is; Rivet sits at the foot of the rack column or strip (96 px) beside HINT; he never covers the sheet.

**Backdrop plates (per sheet; the chalk drawing behind the build).**

| sheet | paper stops (top-left, mid, bottom-right) | light | atmosphere | backdrop elements | bloom accents |
|---|---|---|---|---|---|
| 1 Orchard Row, dawn, clear | `#1B6FCB`, `#1259B5`, `#0B3F94`; glow `#FFB27A` at (0.80, 0.62), r 0.7 | low sun on the horizon (technical sun symbol, half set) | two mist bands (white 6% horizontal streaks) drifting 3 px/s | a row of five apple trees (round canopies with dots), a picket fence at the right, rooftops far left, a dotted path | leaf green canopies, sunflower apples, orange roofs |
| 2 bus stop, rain | `#0B3A86`, `#0A2E6A`, `#07225A`; glow `#9FD6FF` at (0.30, 0.10) alpha .3 | none; a street lamp bloom at the stop | 90 rain streaks (22 px, 8 degrees, alpha .28, falling 1.2 s loop), puddles with ripples every 1.6 s, grey-cyan cloud hatching at the top | bus stop pole and timetable, a road with a dashed centre line, a bus outline far right, a tree bent by the wind | sunflower lamp glow, orange bus |
| 3 Willow Creek, noon | `#2792E0`, `#1E88D8`, `#1566B8`; glow `#FFFFFF` at (0.68, 0.14) | high white sun, short hard shadows (chalk hatch under each solid) | dragonflies (two, 0.1 Hz path), water hatching shimmering | a willow tree with long drooping strokes at left, reeds, the library front with a step at right (ramp sheet), stones | leaf green willow, sunflower library door, orange roof |
| 4 Oak Hill, dusk | `#3B2A86`, `#1A2C7A`, `#0A1A55`; glow `#FF6A8A` at (0.50, 0.92) alpha .45 | the last sun on the hill line, one star by one | three fireflies (small sunflower dots drifting), first stars twinkling at 0.3 Hz | a great oak with a treehouse platform, the hill line, a fence, windows lit in the village below | sunflower windows, violet sky tint, orange leaves |
| 5 Orchard Row, night, big wind | `#04153C`, `#082A66`, `#06265E`; glow `#CDEBFF` at (0.18, 0.14) alpha .25 | a moon (chalk circle, crescent in white) through clouds | long wind streaks (chalk curves, 3 s dash sweep), leaves (orange, sunflower) crossing at 35 px/s, a faint lightning flicker at 6% once per 40 s (not in reduced motion) | the same row of trees bent, lanterns in sunflower | sunflower lanterns, orange leaves |

Ending (dawn after the wind): sheet 1's palette, washed, the street full colour, the moon fading.

**Cube sheet.** Landscape: a left column of three pinned drawings (each 220x150, x 16-236, y 100-250, 262-412, 424-574), the iso platform centred in x 248-760, the rack column as elevation (cubes stack, TAKE toggle, THAT'S IT). Portrait: the three drawings in a row under the note card (each 232x168, y 176-344), the iso platform y 352-716, the rack strip as elevation. Platform: a chalk iso grid with a thick edge, 12 px thick slab with side faces `#072B6E` and `#0A3C8C`.

**Result card** (modal docked in the rack: the rack is empty by then, so the finished build, the neighbour and the bloom stay in plain sight). Landscape: the card fills the rack column, stamp BUILT FOR <NAME> at the top (its font shrinks with the name), the THANKS text, then three stacked 72 px buttons: STREET (primary), the suggested job (neighbour name), STAY. Portrait: a strip at the bottom, at least the height of the rack strip and at most 40 percent of the screen (250 px at 1024), with the three buttons in one row. A top-bar STREET button also exists on every job screen; during the result the hook's `point('street')` returns the card's button.

**Street.** Slab, lots and previous blocks as in 5.2. Landscape: slab centre (0.50 W, 0.60 H), sun or moon at the sheet's light position (never behind the roll rack), previous blocks at 55% scale up-left, roll rack row `y = H - 16 - 84`. Portrait: slab centre (0.50 W, 0.55 H), previous blocks above it, roll rack row at `H - 16 - 84`. Lot centres in tile coordinates `(x, z)`: landscape 3-lot sheets `(1.8, 1.4) (4.5, 2.6) (7.2, 1.4)`; sheet 5 `(1.4,1.2) (3.4,2.8) (5.4,1.2) (1.4,3.8) (3.4,1.0) (5.4,2.8) (7.6,2.6)` with Rivet's lot last; portrait 3-lot `(1.5,1.5) (3.0,3.0) (4.5,1.5)`, sheet 5 as landscape scaled by 0.66.

**Free benches, plans chest, grown-ups, new-game question.** Benches reuse the sheet chrome with the chapter 1 palette. The chest is a drawer drawn in iso with six framed slots lit from the left. The grown-ups note and the new-game question are paper cards on the title scene dimmed 40%.

### 6.9 Motion list and transitions

All loops pause when `document.hidden`; all motion respects `prefers-reduced-motion` (durations x 0.4, loops removed, bloom as a 300 ms cross-fade, fall as a fade of the pieces to the rack).

| motion | spec |
|---|---|
| sheet unroll (entering a job) | the sheet slides in from the right while a curl at its leading edge flattens; 900 ms `inOutCubic` (reduced: 200 ms fade) |
| sheet fold (leaving to the street) | the sheet folds down on a hinge at the bottom (`rotateX` 0 to -80 degrees, perspective 900 px) 500 ms |
| pick up | lift 6 px, scale 1.03, shadow grows, 3 degree lag swing |
| set down | 140 ms settle, 5 chalk specks drift up and fade 500 ms |
| lever | handle follows the finger, ratchet; props slide out 600 ms |
| held breath | 500 ms tremble 0.6 px at 18 Hz |
| settle on success | pieces drop 2 px with `outBack` (180 ms) |
| bloom | 6.6, 1100 ms |
| collapse | matter-js, time scale 0.7, at most 2.4 s, chalk dust puffs at contacts |
| rewind | 700 ms glide along a faint chalk trail, `inOutCubic` |
| neighbour use | bird hop path 900 ms; cart roll at 1.6 cells/s; chair at 1 cell/s; people step under the roof 600 ms |
| street camera between sheets | slides along the iso diagonal 700 ms `inOutCubic` |
| title draw-in | chalk lines draw themselves with `stroke-dashoffset` over 2.4 s, then the bloom runs left to right 2.6 s |
| Rivet | idle ear flick, tail wag, walk; secondary motion on ears and tail with 90 ms lag |
| plumb bob | pendulum 1.5 s while outside the bracket |
| rain, mist, wind streaks, fireflies, leaves, water shimmer | CSS/SMIL transforms on a few groups, one rAF for the lot, paused when hidden |

### 6.10 Icon, favicon, manifest, hub tile, README

- **App icon** (`scripts/make-icons.mjs`, rewritten; it has no image library, it rasterizes polygons and circles into PNG itself, keep that): a royal-blue square (`#1259B5` to `#0B3F94`) with a faint white grid, and three isometric bricks stacked like a small tower, bottom to top **white, orange, sunflower**, each with a white chalk outline and its top/side shades, a thin plumb line (sunflower) hanging from the top brick to a small bracket under the base. 512 px design; `icon-maskable-512.png` keeps everything inside the central 80%. Delete every draw call that uses the old paper/oak/walnut colours.
- **`public/favicon.svg`**: the same three bricks on the blue square, 64 px viewBox, simplified to flat colours.
- **`public/manifest.webmanifest`**: `name` "Brick Yard", `short_name` "Brick Yard", `description` "An apprentice builds for her neighbours on blueprint paper.", `background_color` `#1259B5`, `theme_color` `#0A3C8C`.
- **`index.html`**: `theme-color` `#0A3C8C`, inline `html, body { background: #1259B5 }`, description "Brick Yard: blueprint puzzles about balance, bridges and plans, for an apprentice builder.", `apple-mobile-web-app-title` "Brick Yard". The `<link rel="preload">` for the two display fonts is allowed.
- **Hub tile** `src/games/brick-yard/meta.js`: `name` "Brick Yard" (was "Build"), `tone` `"blueprint"`; `icon` is a 160x150 SVG in the new style: blue rounded-square-free field (a plain blue rectangle with a chalk border), three isometric bricks (white, orange, sunflower) in a small tower, plumb line and bracket, chalk dimension line along the bottom; no palette from the old file (`#C9A77C`, `#5E4632`, `#C98A6A` must not appear).
- **README**: replace the body with one paragraph about the game, `npm run dev`, `npm test`, `npm run build`, `npm run icons`, and `node scripts/play.mjs --help` is not needed; mention `docs/DESIGN.md` and `docs/proto/verify.mjs`.

---

## 7. Sound spec

Character: a drafting room. Pencil and chalk on paper, wooden rulers, a quiet music-box bloom when something works. Nothing loud, nothing that punishes. All sound goes through `withMix(audio, (ctx, dest, time) => ...)` or `audio.tone({ freq, dur, type, gain, slideTo, delay })` from `src/sound.js`; never touch `src/audio.js`. The mixer keeps at most 24 voices and holds a queued sound for 800 ms until the context runs, so every event below uses at most 5 voices and nothing is scheduled more than 3 s ahead.

Master levels: effects peak at gain 0.03 per voice (0.02 for noise); the bloom chord peaks at 0.035; ambience sits at 0.008 to 0.012; **voice is never ducked by effects, ambience ducks by 6 dB (ramp 150 ms) while a line is spoken.** Sound and voice have separate switches (SOUND: effects and ambience; VOICE: speech), both saved. The title has both as two buttons. On every other scene one SOUND button (72 px) cycles ALL ON, VOICE OFF, ALL OFF, and its icon shows the state (bell and speaker, bell only, crossed bell); tapping the note card or the small speaker mark on it speaks the line again. Silent play is complete: every message is also text, every state is also visual.

| event | recipe |
|---|---|
| pick up a brick | chalk scratch: white noise (buffer 60 ms, linear decay) through a band-pass sweeping 1800 to 3200 Hz, Q 1.2, peak 0.02, plus a sine 660 to 760 Hz, 70 ms, gain 0.012 |
| set a brick down | "tak": triangle 520 Hz sliding to 300 Hz, 70 ms, gain 0.028, plus noise 25 ms high-passed at 2500 Hz, gain 0.016. **Pitch climbs a pentatonic ladder with the height of the brick's top**: base frequencies `[262, 294, 330, 392, 440, 523, 587, 659]` (C D E G A C D E) indexed by `round(top)`, so towers sing and the sound tells her how high it is. Skip a second tak inside 55 ms |
| invalid drop | "bwup": sine 180 to 140 Hz, 120 ms, gain 0.02, no noise |
| nudge | pencil tick: noise 18 ms band-passed at 2200 Hz, gain 0.014; pitch as set-down is not used |
| button press | the same pencil tick, 1 voice |
| plumb toggle | sine 1200 Hz, 80 ms, gain 0.02, then 1500 Hz 60 ms after 50 ms (a tiny "tink-tink") |
| plumb leaves the bracket (live while dragging) | nothing. The eye does it |
| lever | six ratchet clicks every 60 ms (noise 8 ms band-passed 2200 Hz, gain 0.02) then a soft whoosh (noise 350 ms low-passed 900 Hz falling to 300 Hz, gain 0.012) |
| held breath | silence |
| stands | the bloom: a warm music-box chord, triangle voices C4 262, E4 330, G4 392, B4 494 spaced 90 ms, each 700 ms, gain 0.03, then a sine E6 1319 Hz shimmer 900 ms gain 0.008 with a 5 Hz amplitude wobble. A second, higher inversion plays on the thanks line |
| stands but need unmet | two soft notes, G4 392 then E4 330, sine 220 ms each, gain 0.02 (a gentle "hm") |
| falls | a tumble of 5 low taps (triangle, 140 to 220 Hz sliding down, 60 ms, gain 0.02) at pseudo-random but fixed offsets `[0, 120, 210, 340, 520]` ms, then a soft descending "oh": sine 330 to 220 Hz, 600 ms, gain 0.016. Not scary, never a crash |
| rewind | tape: sawtooth 200 to 800 Hz over 400 ms, low-passed at 1200 Hz, gain 0.012, with 5 pencil ticks across it |
| rivet yip (hint, glad) | sine 700 to 900 Hz, 90 ms, gain 0.018; twice, 110 ms apart, for glad |
| hint rung 3 placing a brick | the set-down tak, the same as hers |
| cube set down | wooden tick: triangle 400 Hz sliding to 250 Hz, 50 ms, pitched up one semitone per height step starting at 262 Hz |
| street arrival on a sheet | a single sine 392 Hz, 300 ms, gain 0.015 |
| rest scene | the bloom chord, once, slower (step 160 ms) |
| ending | the bloom chord then a slow major scale up C4 to C5 (sine, 300 ms per note, gain 0.015) |

**Ambience** (optional, per sheet, off with SOUND, stops when `document.hidden`, started by the first tap on a sheet, never on the title): built in one `withMix` call that stores its nodes and a `stop()` that ramps to 0 in 400 ms.

- Sheet 1 dawn: a few soft bird phrases: sine sweeps 2600 to 3800 Hz, 70 ms, two or three in a row, one phrase every 6 to 12 s (seeded jitter), gain 0.008.
- Sheet 2 rain: pink-ish noise (noise buffer looped) through a band-pass at 1200 Hz Q 0.5, gain 0.010, with a rare droplet (sine 900 Hz, 30 ms) every 1.5 to 4 s.
- Sheet 3 noon: a warm hum (triangle 110 Hz, gain 0.003) and an insect shimmer (noise high-passed at 4500 Hz with a 9 Hz amplitude wobble, gain 0.003).
- Sheet 4 dusk: crickets: sine 4400 Hz in 40 ms pulses, three pulses in a burst, one burst per 1.8 s, gain 0.005.
- Sheet 5 night wind: noise low-passed at 400 Hz with the cutoff moving 250 to 600 Hz on a 12 s LFO, gain 0.010; a distant thunder (noise low-passed at 120 Hz, 2.2 s swell and fade, gain 0.010) once every 40 to 60 s, never during a fall.
- Street: the ambience of the sheet being viewed. Title: none.

No music other than the stands chord, the rest chord and the ending scale.

---

## 8. Save schema and migration

Key: `sparkle-brick-yard` (unchanged). One JSON string. `loadSession()` and `saveSession()` never throw: a missing `localStorage`, a throwing `getItem` or `setItem`, a full disk, private mode and junk all leave the game playable (progress lives in memory for the visit).

```json
{
  "v": 2,
  "scene": { "screen": "street", "sheet": 1, "puzzle": null, "bench": null },
  "built": { "perch": { "layout": [ { "kind": "block", "x": 3, "y": 0 } ], "helped": false, "migrated": false } },
  "draft": { "lookout": { "pieces": [ { "id": "b3", "kind": "beam", "mat": "white", "x": 0, "y": 1 } ], "plumb": true, "rung": 0 } },
  "choices": { "ch2": null, "ch5": [] },
  "seen": { "opening": false, "ending": false, "tips": [] },
  "plans": [ { "id": "q1", "kind": "elev", "pieces": [], "snap": 1, "gust": 0 } ],
  "rivet": null,
  "settings": { "sound": true, "voice": true }
}
```

- `scene.screen` is one of `street`, `puzzle`, `bench`, `ending`; `Continue` returns there. A puzzle in `scene` restores `draft[puzzle]` (every piece, plumb, hint rung). The title, opening and modals are never saved.
- `built[id].layout` is an array of `{kind, mat?, x, y}` for elevation jobs or `{ "h": [[...]] }` for cube jobs; `helped` is set when hint rung 3 placed a brick; `mended` is implied by the id.
- `draft` holds one entry per puzzle or bench (`"bench:elev"`, `"bench:cubes"`, `"rivet"`), at most 24 entries.
- `plans`: at most 6, `kind` `"elev"` (`pieces`, `snap`, `gust`) or `"cubes"` (`h`).
- `rivet`: the saved layout of Rivet's house or `null`.
- `seen.tips`: subset of `["drag","tap","scaffold","lever","plumb","nudge"]`.

**Sanitiser (`parseSave`).** Accepts a string or an object; anything that is not an object gives a fresh session. Per field: unknown keys are dropped; `scene.screen` outside the list becomes `street`; puzzle ids must exist in `PUZZLES`; every piece must have a `kind` in the placeable kinds (not `rider`, not `cart`), `mat` in `white|gold|orange` (default white), `x` a finite number in `[0, 10]` and `y` in `[-4, 7]`, both rounded to the nearest 1/4; at most 40 pieces per layout, 24 drafts, 6 plans; a cube map must be `n x n` with `n` 3 or 4 and integers 0 to 4 (otherwise dropped); strings are length-limited; arrays are length-limited; `v` greater than 2 or a missing/other `v` with the v2 shape unrecognisable gives a fresh session. **The gate writes `{"v":99,"x":[1,` and then `{"v":2,"chapter":"zz","done":7,"progress":null}` into every `'sparkle-...'` string literal found anywhere in `src/games/brick-yard/*.js`**: both must yield a fresh session and no error; so the only `'sparkle-...'` literal in that folder is `SAVE_KEY`.

**Migration v1 to v2.** A v1 payload is recognised by `v === 1` or by an array `done` with no `scene` (the v1 code also accepted the same fields nested under `progress`). v1 fields: `done` (job ids), `pins`, `seenPins`, `free` (pieces on an 8x5 integer grid), `drafts`.

| v1 | v2 |
|---|---|
| `done` includes `perch`, `lookout`, `house`, `crane` | `built.<same id>` = `{ layout: <first stored solution of that puzzle>, helped: false, migrated: true }`, so the street shows a real model; the neighbour tap lines work; she may build again |
| `done` includes `bridge` or `long-bridge` | `built.footbridge` as above |
| `done` includes `garden`, `marble`, `wheels` | dropped (those jobs no longer exist) |
| `pins`, `seenPins` | dropped (pins are gone) |
| `free` (kinds `block beam long plank post ramp`, integer `x` 0..7, `y` 0..4) | one plan: `{ id: "q1", kind: "elev", snap: 1, gust: 0, pieces }` with `ramp turn 0` becoming `wedge`, `ramp turn 1` becoming `wedgeL`; `arch` and `wheel` are dropped; the plan is kept only if at least one piece remains |
| `drafts` | dropped (the jobs are different) |

After migration: `scene = { screen: "street", sheet: <the highest sheet that has a migrated build, else 1>, puzzle: null, bench: null }`, `seen.opening = true`, `seen.tips = []`, `settings` defaults. Migration happens once, in memory, and the next `saveSession` writes v2. The v1 payload is not kept.

---

## 9. Modules, tests, hook, play script, gate

### 9.1 File plan (`src/games/brick-yard/`)

Delete: `art.js`, `jobs.js`, `kinds.js`, `layout.js`, `lines.js`, `logic.js`, `physics.js`, `rigid.js`, `sound.js`, `view.js`, `play.js`, `game.css` (replaced), and `src/kit/` (`wood.js`, `physics.js`; keep `motion.js` only if `motion/tween.js` imports it, otherwise delete it too). Delete the tests listed in 9.4. Keep `game.js` (mount, dev params `?yard=` becomes `?sheet=` and `?puzzle=` in dev only), `speech.js`, `meta.js` (new icon).

```
src/games/brick-yard/
  game.js                 mount(root, api) -> mountGame
  meta.js                 hub tile (6.10)
  speech.js               kept
  app.js                  the state machine of 5.1; owns session, scenes, tips; exposes the hook
  data/puzzles.js         section 4 JSON as an exported array, plus helpers byId, bySheet
  data/story.js           every line of section 2, keyed as in the doc, with speaker ids
  data/people.js          outfits, poses (6.5), street lines
  engine/statics.js       docs/proto/statics.mjs (the simplex, contacts, stands, explain, plumb)
  engine/rules.js         docs/proto/rules.mjs (drop rule, legality, goals, walk, carry, check)
  engine/cubes.js         docs/proto/cubes.mjs (frontOf, sideOf, topOf, matches)
  engine/hints.js         nearest stored solution, next step, lift-then-place (3.9)
  engine/collapse.js      lazily imports matter-js; animates `moving` for 2.4 s at 0.7x
  state/save.js           SAVE_KEY, parseSave, migrate, load/save (section 8)
  state/session.js        progress queries: built, suggestion, chapter finished, sitting counter
  view/paper.js           shared <defs>: gradients, patterns, chalk filters, grain canvas, lite mode probe
  view/sheet.js           elevation scene renderer (layers of 6.3) and its update functions
  view/bricks.js          brick, wedge, tags, hatch, scaffold, plumb, bracket, dimensions
  view/iso.js             isometric projection helpers, cube renderer, drawings panels, street models
  view/figures.js         the rig, poses, Rivet, Audrey, neighbours
  view/scenes.js          title, opening, street, result, chooser, plans chest, ending, grown-ups, question
  view/ui.js              chamfered buttons, icons, note card, rack, piece bar, lever, stamps
  view/backdrops.js       the five plates of 6.8 and the ending
  input/drag.js           pointer drag and tap-tap for the rack and the sheet; cube column tap
  motion/tween.js         ease, tween, loop (small; may reuse kit/motion.js)
  audio/fx.js             the table of section 7
  audio/ambience.js       the beds
  game.css                layout, fonts, chamfered cells, reduced-motion rules
scripts/play.mjs          9.3
docs/proto/*              reference and verification (keep until `npm test` covers them, then they may stay)
```

JS budget: under 900 kB uncompressed in total; matter-js (about 80 kB) is loaded only on the first fall via `import()`. First paint draws the title from static SVG strings in `scenes.js`; the voice worker is lazy as it is today.

### 9.2 `window.__sparkleTest`

Installed in every build (not only dev). It is **read-only**: it never moves a piece, never taps, never changes the game; calling any of it has no effect on play.

```js
window.__sparkleTest = {
  state() -> {
    version: 2,
    screen: 'title' | 'opening' | 'street' | 'puzzle' | 'cubes' | 'bench' | 'result' | 'chooser' | 'plans' | 'ending' | 'grownups' | 'confirm',
    sheet: 1..5, puzzleId: string | null, family: 'build' | 'cubes' | null,
    phase: 'build' | 'release' | 'result' | 'rewind',
    outcome: null | 'stands' | 'needs' | 'falls',
    placed: [{ id, kind, mat, x, y }],        // elevation, or cubes: h = [[...]]
    h: number[][] | null,
    rack: { 'beam/white': 2, ... },            // counts left
    built: string[],                           // ids built (including migrated)
    builtCount: number,
    solvedThisVisit: number,
    hasSave: boolean, hint: { rung: 0..3 }, plumb: boolean,
    sound: boolean, voice: boolean
  },
  solution() -> [{ kind, mat, x, y }] | number[][] | null,   // the stored solution closest to the current layout (a copy)
  nextStep() -> null | { type: 'place' | 'lift', kind, mat, x, y,
                         from: { x, y }, to: { x, y } },     // screen CSS px for a real pointer drag
  point(name) -> { x, y, w, h } | null,                      // centre and size of a control
  cell(x, y) -> { x, y },                                    // elevation cell corner to screen px
  sheet() -> { x0, y0, cell, grid }                          // the mapping currently in use
}
```

`point(name)` names: `begin`, `continue`, `new-game`, `erase`, `keep`, `skip`, `home`, `sound`, `voice`, `hint`, `plumb`, `undo`, `lever`, `finish` (THAT'S IT), `street` (every job screen has a STREET button in its top bar, which saves the draft and goes to the street; during a result the card's button), `stay`, `next-sheet`, `free`, `plans`, `roll:1`..`roll:5`, `lot:<puzzleId>`, `rack:<kind>/<mat>`, `take`. `nextStep()` computes the drag that places the next brick of the closest stored solution: `from` is the centre of its rack drawer; `to` is `(X(x + w/2), Y(y + 0.2 + h/2) + 0.9 * cell)` where `X(x) = x0 + x * cell`, `Y(y) = groundY - y * cell` (this is exactly what the drop rule of 3.3 turns back into `x, y`). For cubes `to` is the centre of the target column's top face and `from` the cube rack. A `lift` step (a wrong brick in the way) drags that brick from its screen centre to the rack drawer centre.

### 9.3 `scripts/play.mjs` (the gate contract)

`export async function play({ page, shot, reload, assert, tap, drag, viewport, browser })` returns `{ solved >= 2, continued: true, reset: true }`. The gate drives `page.mouse` on a touch context in four cells at once (Chrome and WebKit, landscape and portrait) inside six minutes, aborts `.onnx` and `.wasm`, fails on any page error, 4xx, external request, page scroll, or missing COEP header. So: the opening and the title must be skippable by one tap, nothing may wait for voice, every drag must work with `page.mouse` (12 interpolated moves, 40 ms before release), and the lever must work with a plain tap.

```js
export async function play({ page, shot, reload, assert, tap, drag }) {
  const state = () => page.evaluate(() => window.__sparkleTest.state());
  const point = (name) => page.evaluate((n) => window.__sparkleTest.point(n), name);
  const nextStep = () => page.evaluate(() => window.__sparkleTest.nextStep());
  const press = async (name) => { const p = await point(name); assert(p, `no control ${name}`); await tap(p.x, p.y); await page.waitForTimeout(150); };
  const screen = (name) => page.waitForFunction((n) => window.__sparkleTest.state().screen === n, name, { timeout: 20000 });

  async function solveCurrent(id) {
    for (let guard = 0; guard < 40; guard++) {
      const step = await nextStep();
      if (!step) break;
      const before = (await state()).placed.length;
      await drag(step.from.x, step.from.y, step.to.x, step.to.y);
      await page.waitForTimeout(140);
      if (step.type === 'place') assert((await state()).placed.length === before + 1, `${id}: brick did not land`);
    }
    await shot(`${id}-built`);
    await press('lever');
    await screen('result');                                   // the bloom has played and the card is up
    assert((await state()).outcome === 'stands', `${id}: it should stand`);
    await shot(`${id}-bloom`);
    await press('street');
    await screen('street');
  }

  let solved = 0;
  assert((await state()).screen === 'title', 'starts on the title');
  await press('begin'); await screen('opening'); await press('skip'); await screen('street');
  for (const id of ['perch', 'lookout']) { await press(`lot:${id}`); await screen('puzzle'); await solveCurrent(id); solved++; }
  assert((await state()).builtCount >= 2, 'progress is kept');
  await reload();
  await press('continue'); await screen('street');             // Continue is proven
  const continued = (await state()).builtCount >= 2;
  await reload();
  await press('new-game'); await press('erase'); await screen('opening');
  const reset = (await state()).builtCount === 0;             // New game is proven
  return { solved, continued, reset };
}
```

### 9.4 Tests (`node --test`)

Replace, do not keep, the tests for deleted code: delete `test/brick-yard.test.js`, `test/brick-yard-controls.test.js`, `test/kit-wood.test.js`, `test/kit-physics.test.js`, and `test/kit-motion.test.js` if `kit/motion.js` goes. Keep the voice and audio tests untouched. New:

- `brick-yard-statics.test.js`: columns tip under gust at the heights in 3.6, an exact seesaw balances and a hair off does not, overhang stacks (the 5-plank harmonic max in section 4), the grip margin makes an edge tie fail, wedge COM, `explain` returns the lowest failing assembly.
- `brick-yard-puzzles.test.js`: imports `data/puzzles.js`; **every stored solution passes `check`**; every trap fails with the stated reason; every `start` fails; each puzzle has at least one solution; `minPieces` is true (the same search as `verify.mjs`, capped); cube puzzles pass `matches`, their stock and counts match `histogram`; ids are unique and cover `story.js` keys; difficulty is in 1..10 and non-decreasing inside each sheet except the declared choice groups.
- `brick-yard-search.test.js`: re-runs the small searches whose counts section 4 quotes (perch, house k<=3, seesaw k<=3, harmonic max overhang) so the numbers cannot rot.
- `brick-yard-cubes.test.js`: projections, drawing orientation, `histogram` against brute force on a 3x3.
- `brick-yard-save.test.js`: round trip; every junk payload (truncated JSON, `null`, `[]`, numbers, `{"v":99,"x":[1,`, `{"v":2,"chapter":"zz","done":7,"progress":null}`, prototype keys, 10 MB arrays) gives a fresh session; v1 migration table row by row; `getItem` and `setItem` that throw; no `localStorage`.
- `brick-yard-drop.test.js`: the drop rule: ceiling choice, outward search, keepout, wedge slopes carrying nothing, tap placement, nudge falling to the next surface.
- `brick-yard-hints.test.js`: nearest solution selection, lift-then-place order, ladder reset on placement.
- `brick-yard-layout.test.js`: for eight iPad views (1024x768, 768x1024, 744x1133, 1133x744, 1366x1024, 1024x1366, each also with safe-area insets) every control rectangle is at least 64 px (84 for primary), nothing overflows, the cell is at least 64 px for every puzzle at 768 wide.
- `brick-yard-hook.test.js`: `__sparkleTest` exists, is read-only (state hash before and after calling all methods), `nextStep` replays every stored solution through the same drop rule and reproduces it exactly (a dry run without DOM).
- `brick-yard-assets.test.js`: every font in `REQUIRED` exists in `public/fonts`, `OFL-*.txt` present, no Fredoka/Andika reference anywhere, `meta.js` and `favicon.svg` and the icon script contain none of the old palette hexes, manifest colours are the new ones.
- `brick-yard-lines.test.js`: every spoken line in `story.js` is at most 12 words and its speaker is `narrator` or a cast id.

`npm test` and `npm run build` must pass. Then run `node docs/proto/verify.mjs` once more against the data in `src` (the script accepts a path) and the gate: `npm run build && node /Users/personal/git/sparkle-studio/qa/gate.mjs brick-yard`.

### 9.5 What the gate checks that this design must satisfy

1. A title screenshot at 1.2 s: the chalk draw-in must already show the title at 1.2 s (draw-in starts at 0, the title block is in the first 800 ms).
2. No page scroll in any of the four cells, at the title and at the end of `play`.
3. Buttons below 60 px or off screen are warnings; keep every `<button>` at least 64 px even when it is visually smaller (hit area padding) and inside the viewport.
4. No `pageerror`, no HTTP status 400 or above, no request outside the origin (fonts are local, the voice model requests are aborted by the gate and must not throw).
5. Broken storage and throwing storage still render `#app` (section 8).
6. The service worker activates and an offline reload still renders: every `REQUIRED` entry in `public/sw.js` exists in `dist`.
7. `Cross-Origin-Embedder-Policy: require-corp` header unchanged (`vercel.json`, `vite.config.js` untouched).

### 9.6 Definition of done

Section 4 verified; `npm test`, `npm run build`, gate pass on all four cells; screenshots reviewed at 1024x768, 768x1024, 1366x1024, 744x1133 and 390x844 for title, opening, street (sheets 1 and 5), an elevation puzzle in build and in bloom, a fall with its chalk ring, the cube sheet, the result card, a bench, the plans chest, the ending, the grown-ups note; at least four look-and-improve rounds on bricks, people, backdrops and the street; `prefers-reduced-motion` checked; no emoji, no clipped text, no label touching another.
