# Level Creator and multiple authored Levels

Status: Accepted, not yet built — 2026-12-31

## Context

The game has one Level, written as a list of tokens in `src/game/Level.ts`. Changing it means editing code and replaying from 0% to see the result. We want to make Levels by hand, visually, and ship more than one.

## Decision

Add a local-only Level Creator, opened from QA, and let the game ship several Levels. Each Level is still finite, hand-authored, and deterministic, so ADR-0003 holds except that there is no longer only one.

### Levels are files

- Each Level is a JSON file in the repo. It holds a name, position in the Level Select, Theme, Parts, and an optional finish position.
- Every Part has a stable id and an explicit position and settings. Nothing is derived from its order in the file. Car Powers, which today depend on a car's index, are stored on each car.
- The current course is converted once, with identical positions, and becomes Level 1. The token script is then removed.
- Without a stored finish position, the finish line follows the last Part at today's clearance. It can be moved further out, never closer.

### Drafts and Published Levels

- The Creator autosaves work in the browser. Save writes a Draft file through the local dev server. Publish writes the separate Published file that players get.
- Publishing requires a Qualifying Run on both Normal and Hard: a completed Attempt from 0%, battles included, with default QA Settings, on exactly the gameplay content being published.
- Changing any Part or the finish position discards earlier Qualifying Runs. Changing only the name, order, or Theme does not.
- Editing a Published Level changes its Draft. Players keep the last Published version until the new one is published.
- Level 1 starts as Published without recorded Qualifying Runs, because it is already the shipped course. Its next gameplay edit follows the normal rule.

### Access

The Creator and the endpoint that writes files exist only under the local dev server. Production builds contain neither, nor any Draft. There is therefore no import or export.

### Editing

- Parts are placed and moved on the real street, with grid snapping that can be turned off. Mouse and keyboard only.
- Parts keep today's sizes: ground Hazards 1–3 units wide, one car size, one van size, one overhead size. Collision and art already agree at these sizes; free resizing would break that.
- Traffic moves as Supa Dude approaches, so the Creator draws each car where it will be when he reaches it. That is its stored position.
- Play From Here and the jump arc use `Runner`, never a second copy of the physics.

### Robber Battles

Battles are Parts: any position, any number, each with its own robber count and Boss Difficulty. This revises ADR-0011's fixed 50% and 90% positions; its combat rules are unchanged. QA lists the selected Level's battles in place of its two fixed shortcuts and counts.

### Level Select and Themes

- Every Published Level is open from the start, and no progress is saved.
- Each Level picks a Theme: Day (today's look), Sunset, or Night. Themes rearrange and recolor existing scenery art and never affect collision.

## Consequences

- The automated completion test is tuned to individual Parts of today's course and runs with battles disabled. It must run on a frozen copy of that course, or the first edit to Level 1 would break it. It keeps guarding the physics; Qualifying Runs guard the Levels.
- A change to physics, speed, or battle tuning can make a Published Level harder or impossible without changing its file. Qualifying Runs do not detect this; such changes need the Levels replayed.
- Score, Completion Time, and the planned Leaderboard become per Level.

## Not included

Player-made Levels, touch editing, hand-placed scenery, reusable saved chunks, new backdrop art, and unlocking Levels in order.
