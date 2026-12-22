# Brick Yard

Audrey is the new apprentice at the Brick Yard on Orchard Row. Neighbours ask for things: a perch for a bluebird, a roof for the bus stop, a ramp, a bridge, a crane. She listens to the note, plans on blueprint paper with real bricks she drags and nudges, takes the scaffold away, and sees whether it holds. When it does, the chalk drawing of the neighbour blooms into colour and the finished thing joins her street.

It is an iPad web game (a home-screen PWA, works offline) for a five-year-old who reads, played beside a grown-up. It teaches balance and the centre of mass (with a plumb line you can look at before you let go), symmetry, stable bases, levers, spans and slopes, reading a plan (front, side and top views) and counting volume. The virtue is service: listening before building, coming back to mend, and building one thing nobody asked for. Whether a build stands is decided by exact statics, not by a physics engine, so the answer is the same on every iPad and every job has a proven solution.

Launched from the [Sparkle Games launcher](https://sparkle-games.vercel.app); the Home button returns there.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173, add ?puzzle=lookout or ?screen=street&sheet=3 to jump in (dev only)
npm test           # statics, the 18 jobs (solutions, traps, mends), saves and migration, drop rule, hints, layout, hook, assets
npm run build
npm run icons      # redraw the app icons (scripts/make-icons.mjs, no image library needed)
```

`docs/DESIGN.md` is the specification (story, puzzles, art, sound, save format). `node docs/proto/verify.mjs` re-checks every stored solution and trap in it; the same data lives in `src/games/brick-yard/data/puzzles.js` and a test keeps the two identical. `scripts/play.mjs` plays the game through real pointer input for the acceptance gate.
