# Level Creator: issues as posted

**Posted to GitHub on 2026-12-31; the GitHub issues are now the source of truth.** The parent is hyetigran/supadude#21, and A–J are hyetigran/supadude#22–#31 in order. Decisions are in [ADR-0012](../adr/0012-level-creator-and-multiple-levels.md); terms are in [CONTEXT.md](../../CONTEXT.md).

| | Issue | Blocked by |
|---|---|---|
| A | Load Level 1 from a level file | – |
| B | Robber Battles at any position | A |
| C | Level Select | A |
| D | Level Creator: view and edit a Level | A |
| E | Save, create, and manage Drafts | D |
| F | Level Themes | A, E |
| G | Play From Here and jump arc | B, D |
| H | Publish with Qualifying Runs | C, E, G |
| I | Multi-select, copy/paste, and space tools | D |
| J | Problem warnings | D |

---

## Parent: Level Creator and multiple Levels

Build Levels visually from QA when running locally, and ship several of them with a Level Select.

Done when a new Level can be created, tested, beaten on Normal and Hard, published, and then picked by a player in a production build, with no code edits.

Decisions: ADR-0012. Not included: player-made Levels, touch editing, hand-placed scenery, reusable saved chunks, new backdrop art, and unlocking Levels in order.

---

## A. Load Level 1 from a level file

### What to build

Move the course out of the token script in `src/game/Level.ts` and into a JSON level file. The game must play exactly as before.

- The file holds a format version, name, order, Theme, Parts, and an optional finish position.
- Each Part has a stable id, explicit position, and explicit settings. Store each car's Car Power; it is currently derived from the car's index.
- Loading validates the file and reports which Part or field is wrong.

### Acceptance criteria

- [ ] The loaded Level 1 deep-equals the output of the old `buildLevel()`, checked before the script is removed
- [ ] The token script is removed, and the game and QA Settings use the loaded Level
- [ ] Without a finish position, the finish line follows the last Part at today's 360 px clearance; a stored position closer than that is rejected
- [ ] Unknown Part kinds, duplicate ids, and unsupported sizes are rejected with a clear message
- [ ] The automated completion test runs on a frozen copy of today's course, so later edits to Level 1 cannot break it
- [ ] Tests that assert today's specific layout use the frozen copy; every level file is tested for validity

### Blocked by

None

---

## B. Robber Battles at any position

### What to build

Remove the assumption that battles sit at 50% and 90%. A Level can have any number of battles, including none, each with its own position, robber count, and Boss Difficulty.

- `Runner` starts Boss Practice by battle id instead of `0.5 | 0.9`.
- QA lists the current Level's battles, each with its progress percentage, a robber count, and a "Go to fight" button.
- QA's Boss Difficulty gains "As authored", which becomes the default.

### Acceptance criteria

- [ ] Levels with zero, one, and three battles play through correctly
- [ ] Boss Practice works for every listed battle: earlier fights are skipped, Retry returns to that fight, and winning resumes the course
- [ ] QA robber counts change only their own battle; Reset Defaults restores the authored counts and difficulty
- [ ] QA obstacle frequency still scales battle positions
- [ ] Level 1 still has two robbers at 50% and three at 90%, both Medium

### Blocked by

A

---

## C. Level Select

### What to build

Let players pick any Published Level before choosing Normal or Hard.

### Acceptance criteria

- [ ] Every Published Level is listed by name in its set order, and all are open
- [ ] Works with mouse, touch, and keyboard
- [ ] Automatic retries stay on the chosen Level; Main Menu returns to Level Select
- [ ] The Level Complete screen shows the Level's name
- [ ] Changing Level resets QA battle counts to that Level's own; other QA Settings persist as they do now
- [ ] With only one Published Level, the start menu works as it does today
- [ ] `PRD.md` is updated to describe several Levels

### Blocked by

A

---

## D. Level Creator: view and edit a Level

### What to build

Open a Level from QA in a visual editor, edit its Parts on the real street, and keep the work in the browser.

- Palette: every ground and overhead Hazard, car, van, Coin, Flight Trampoline, Jump Orb, and Robber Battle.
- Part settings: ground Hazard width (1–3 units), Car Power or none, Coin and Jump Orb height, and a battle's robber count and Boss Difficulty.
- Parts are drawn with the game's own art. Each car appears at its stored position, where it will be when Supa Dude reaches it.

### Acceptance criteria

- [ ] QA shows "Level Creator" under the local dev server; a production build contains no Creator code
- [ ] Scroll and zoom across the whole Level, with progress percentages shown
- [ ] Click to place, drag to move, and delete with a button or key
- [ ] Parts snap to a grid, and snapping can be turned off
- [ ] Undo and redo cover placing, moving, deleting, and changing settings
- [ ] The finish line can be dragged further out or returned to automatic
- [ ] Work autosaves and survives a page reload
- [ ] Keys typed in the Creator never reach the game's controls
- [ ] Opening Level 1 and changing nothing leaves its contents identical

### Blocked by

A

---

## E. Save, create, and manage Drafts

### What to build

Write Drafts to the repo through the local dev server, and manage the list of Levels.

- Save writes the Level's Draft file, separate from its Published file.
- The Creator lists Levels and can create a blank one, duplicate one, rename it, reorder it, or delete a Draft.

### Acceptance criteria

- [ ] Saving then reopening gives the same Level, and the saved file is readable in a git diff
- [ ] The Creator shows when browser work is newer than the saved file, and asks which to keep if the file changed on disk
- [ ] The write endpoint exists only in the dev server, accepts only same-origin requests, validates the Level, and cannot write outside the levels folder
- [ ] A failed save shows the reason and loses no work
- [ ] Deleting a Draft asks for confirmation and never touches the Published file
- [ ] Production builds contain no Drafts

### Blocked by

D

---

## F. Level Themes

### What to build

Give each Level one of three Themes made from existing scenery art: Day (today's look), Sunset, and Night.

### Acceptance criteria

- [ ] The Theme is chosen in the Creator's Level settings and previewed there
- [ ] Sunset and Night each have their own sky and ground colors and their own house and tree arrangement
- [ ] Day looks the same as today, and Level 1 uses it
- [ ] Parts, Supa Dude, and the HUD stay easy to see in every Theme, checked with screenshots
- [ ] Theme never affects collision, and no new art files are added

### Blocked by

A, E

---

## G. Play From Here and jump arc

### What to build

Test any section straight from the Creator.

- Play From Here starts a normal Attempt at the chosen point, on the ground with no active powers, on Normal or Hard. Earlier battles count as finished.
- The jump arc draws the path of a jump from a chosen takeoff point on the ground or a car roof, on Normal or Hard.

### Acceptance criteria

- [ ] After a Crash, play restarts at the chosen point, not 0%
- [ ] Leaving test play returns to the same place, zoom, and unsaved edits
- [ ] Traffic is in the same place at a given distance as in a full Attempt
- [ ] The jump arc matches a real `Runner` jump on both difficulties, covered by a test, with no second copy of the physics
- [ ] Battles can be tested from just before they start

### Blocked by

B, D

---

## H. Publish with Qualifying Runs

### What to build

Play a full Draft from the Creator, record Qualifying Runs, and publish.

### Acceptance criteria

- [ ] A Draft can be played from 0% on Normal and Hard from the Creator
- [ ] Only an Attempt that starts at 0%, includes all battles, uses default QA Settings, and reaches 100% counts
- [ ] The Creator shows which difficulties are beaten; Publish is off until both are, and says what is missing
- [ ] Changing any Part or the finish position discards both runs; changing the name, order, or Theme does not
- [ ] Undoing back to exactly the beaten content restores its runs
- [ ] Publishing replaces the Published file; until then, players keep the previous version
- [ ] Level 1 stays Published without recorded runs until its gameplay is next edited
- [ ] A Level published this way appears in Level Select in a production build

### Blocked by

C, E, G

---

## I. Multi-select, copy/paste, and space tools

### What to build

Edit whole sections at once.

### Acceptance criteria

- [ ] Box-select and shift-click select several Parts
- [ ] Selected Parts move, duplicate, and delete together, keeping their spacing
- [ ] Copy and paste works within a Level and between Levels, and pasted Parts get new ids
- [ ] Insert space pushes everything after a point to the right, including battles and a manually set finish line
- [ ] Remove space pulls everything after a point left, and refuses if Parts are inside the removed stretch
- [ ] Each action is one undo step

### Blocked by

D

---

## J. Problem warnings

### What to build

Flag likely mistakes while editing. Warnings never block saving or publishing; the Qualifying Runs are the real check.

### Acceptance criteria

- [ ] Warns about overlapping Parts, Parts within 520 px of the start, and battles less than 800 px (one screen) apart
- [ ] Each warning names the problem, and clicking it scrolls to the Part
- [ ] Warnings update while editing
- [ ] Parts that only touch do not warn, since Level 1 joins cars and vans on purpose
- [ ] The frozen copy of today's course gives no warnings

### Blocked by

D

---

## Comment to add to the Global leaderboard issue (hyetigran/supadude#10)

> ADR-0012 plans several Levels, so rankings need to be separate for each one: store the Level with each Score and show a Leaderboard per Level.
>
> This issue also still ranks by fewest deaths. ADR-0005 and `CONTEXT.md` now define Score as Coins collected, with Completion Time breaking ties, so the description and acceptance criteria need updating before work starts.
