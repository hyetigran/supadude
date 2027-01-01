# Supa Dude

An original, single-plane precision auto-runner built with Phaser 3, TypeScript, and Vite. Jump through a suburban neighborhood, land on flight trampolines, and chain gold jump orbs to reach 100%.

## Development

```sh
npm install
npm run dev
```

Quality checks:

```sh
npm test
npm run build
```

## Making Levels

Run the dev server, open the game, and choose QA, then "Open Level Creator". It exists only under `npm run dev`.

- Work is kept in the browser as you edit. Save writes a Draft to `src/levels/drafts/`.
- Play From Here tests any point. "Play all" runs the whole Level from 0%.
- Beat the Level on Normal and Hard to publish it. Publish writes `src/levels/<id>.json`, which players get in the next build.
- Commit the Level files like any other change. Renaming or reordering also needs Publish before players see it.

## Architecture

- `src/game/Runner.ts` is the authoritative fixed-step gameplay module.
- `src/levels/` holds the hand-authored Levels as JSON; `src/game/LevelFile.ts` checks and loads them.
- `src/game/Level.ts` defines the loaded course and the shared Traffic movement function.
- `src/scenes/GameScene.ts` adapts input and renders `RunnerFrame` snapshots.
- `CONTEXT.md` defines the domain language.
- `docs/adr/` records architectural decisions; ADR-0006 documents the single-plane pivot; ADR-0007 adds neighborhood Traffic, Flight Trampolines, and Jump Orbs.

The gameplay reference is classic Geometry Dash cube-mode, but all branding, visuals, sounds, and course content are original to Supa Dude.
