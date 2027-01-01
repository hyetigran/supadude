# Supa Dude

A 2D browser-based, single-plane auto-runner. Supa Dude moves forward at a constant speed through one finite, hand-authored Level. The player jumps and can Shoot while a Car Power is active, and must learn the course's timing, clear suburban obstacles, collect optional Coins, and reach 100%.

The mechanical reference is classic Geometry Dash cube-mode: fixed side camera, precision jumping, powered shooting, fatal contact, fast full-Level retries, and visible completion progress. Supa Dude keeps its own character, neighborhood-inspired presentation, colors, sounds, and authored course; it does not copy Geometry Dash branding or assets.

## Language

**Supa Dude**:
The player-controlled stick-figure superhero: oversized white round head, black stick limbs with plain rounded tips (no feet), red cape. Supa Dude auto-runs continuously using the `mc-run` sprite loop and holds a stride pose while airborne (leaning slightly in flight). The collision box stays a fixed square; the sprite is drawn larger for forgiving play.

**Level**:
A finite, hand-authored course from 0% to 100%. Its course definitions are fixed; Traffic moves deterministically toward Supa Dude as it approaches. There is no runtime random generation. Each is a JSON file in `src/levels/`, and the game can ship several (ADR-0012).
_Avoid_: Run, stage, endless mode

**Attempt**:
One continuous traversal beginning at 0%. Touching an uncleared Hazard or the side/underside of Traffic ends the Attempt. After a short death beat, the next Attempt restarts automatically from 0%.

**Attempt Count**:
The number of Attempts made in the current play session. It begins at 1 and increments on every automatic restart.

**Jump**:
The primary gameplay action. Jump applies a fixed upward impulse while Supa Dude is grounded. Holding Jump automatically jumps again on the first simulation tick after landing; an ordinary Jump never creates a midair double-jump. While flying, hold to rise and release to descend.

**Ground**:
The continuous baseline beneath the Level. Supa Dude may run and jump from it.

**Traffic**:
Approaching cars and vans replacing the old Solid Blocks. Cars sit 24 world pixels below the sidewalk on the road. Their roofs remain reachable from the sidewalk; roof landing and side/underside collisions use the same lowered position as the artwork. The same deterministic world position is used for drawing and collision. Traffic freezes on Pause or Crash and resets on retry. Low Traffic is drawn as the compact car and tall Traffic as the van; body colour shows its Car Power (unpowered Traffic is silver) and the wheels roll with the car's own movement.

**Hazard**:
Fatal suburban obstacles: Bushes, Trash Cans, Fire Hydrants, Fallen Trees, Construction Pits, low Tree branches, and Basketball Hoops. Hydrants and fallen trunks are jumped over; construction pits are ground-level hazards that must be cleared in a jump. Low overhead obstacles are marked “STAY LOW”; the current one-button version passes beneath them by staying grounded.

**Flight Trampoline**:
A blue mat that grants four seconds of Flight when Supa Dude lands on it from above. Running through it does not activate it. Each mat can activate once per Attempt.

**Flight**:
Temporary airborne control: hold Jump to climb, release to descend. A visible countdown measures active play time. Flight is bounded within the viewport, does not grant invulnerability, and expires back into ordinary gravity.

**Jump Orb**:
A gold orb that automatically applies a second upward impulse on airborne contact. It triggers once per Attempt, requires no second button press, and does not activate while flying. This is a localized double jump, not an unrestricted midair action.

**Car Power**:
Landing on a red Traffic roof grants Fire; a blue roof grants Water; a yellow roof grants Electricity. Each powered car activates once per Attempt. The latest landing replaces the active element and grants six seconds of active play time. Press F, X, or the on-screen Shoot button to fire once. Fire burns nearby Bushes; Water clears nearby Trash Cans; Electricity destroys nearby Fire Hydrants. Holding the button does not repeat. One shot can queue during cooldown, and taps up to 150 ms before power acquisition are buffered. All three powers auto-aim at the nearest compatible target within 180 world pixels in any direction, measured from the player center. Attacks and fire at most once every 400 ms. Cleared Hazards stay gone for the Attempt. Other obstacles remain fatal. Powers and cleared obstacles reset on retry; Flight can coexist with a Car Power.

**Crash**:
Fatal contact with a Hazard or a non-top face of Traffic. A Crash briefly freezes the Level, then begins a new Attempt from 0%.
_Avoid_: Lose a Life, Checkpoint respawn

**Coin**:
An optional collectible placed on a jump path. Coins reset on Crash and count only within the current Attempt.

**Progress**:
Supa Dude's distance divided by Level length, displayed as an integer percentage and a bottom-screen progress bar. Reaching 100% completes the Level.

**Completion Time**:
Active play time for the successful Attempt. Pause time and earlier failed Attempts are excluded.

**Score**:
Coins collected in the completed Attempt. Higher is better; Completion Time can break ties. Attempt Count is shown as mastery feedback but is not currently part of Score.

**Leaderboard**:
The planned global ranking of completed Attempts by Score and Completion Time, kept separately for each Level and backed by Supabase. Only Accounts can submit; Guests can always play.

**Account**:
An optional email/password identity backed by Supabase Auth. It is only required for future Leaderboard submission.
_Avoid_: User, login

**Username**:
The public name attached to an Account. Email is never displayed publicly.

**Guest**:
A player without an Account. Guests can play unlimited Attempts.

**Difficulty**:
Normal uses the original forward speed. Optional Hard mode increases forward speed by 23%, keeping jump physics and the four-second Flight timer unchanged. Choose at the start; automatic retries preserve the chosen mode.

**QA Settings**:
The QA button opens a paused settings panel from the main menu, active play, or Pause. Adjust speed (0.25–2× the chosen difficulty), jump height (0.5–2×), gravity (0.5–2×), and obstacle frequency (0.5–2×, implemented by scaling all authored course positions). Toggle each Hazard type, Traffic, Flight Trampolines, and Jump Orbs. Apply restarts the Level; Cancel restores the previous screen; Reset Defaults edits the form before applying. Settings persist across retries and menu returns until page reload. Extreme combinations need not be completable. The default authored course remains unchanged by QA settings.

**Pause**:
Freezes simulation and offers Resume or Main Menu. Main Menu ends the current Attempt and returns to the difficulty selection screen.

**Robber Battle**:
Arena fights trigger at authored positions; a Level can have any number, including none. Level 1 has two robbers at 50% and three at 90%. Auto-scroll, Traffic, Hazards, Coins, Flight, and Car Power expiration freeze during combat; course objects are hidden. A/D or Left/Right move along the sidewalk; Space or tap jumps. There is no up/down movement and no separate arena floor. Descending onto a robber deals one damage, knocks the robber back, and bounces Supa Dude. Each jump can stomp once. Jump requires a fresh press, and landing has 350 ms of recovery before another jump; holding Jump never repeats during combat. F/X or Shoot uses an active Car Power to auto-aim at the nearest robber within 260 pixels, with the usual 400 ms cooldown and one queued shot. Each robber has two health and carries a money bag. Robbers approach to throwing distance, warn with a raised bag and a “!” (600 ms on Medium, 750 ms on Easy), throw the bag at where Supa Dude is standing, then recover and pull out another. Jump the bag or run under it. Only one bag is in play at a time, and robbers back away when Supa Dude gets close. Supa Dude faces the way he last moved and stands still when not moving. QA can set each fight’s robber count from 1–50 or disable battles.

Supa Dude begins each fight with three health: two extra hits before the third hit ends the Attempt. A hit grants one second of protection. Battle health does not grant protection on the course and refills for the next fight. Defeating all robbers shows a brief victory beat, then resumes the exact saved course position and jump state. Losing restarts the whole Attempt and restores both fights. Pause freezes combat too.

**Boss Practice**:
QA lists the current Level's battles, and each has a “Go to fight” button. It applies the current form settings, enables battles, and starts the chosen fight immediately. Retry returns to that fight with full health. Earlier fights are marked skipped; winning resumes the course at the chosen battle, initially airborne to clear geometry at the skipped approach. Normal play retains its saved position and jump state when entering and leaving combat.

## Level creation (planned, ADR-0012)

Parts of this section are still being built.

**Level Creator**:
The visual tool for making Levels, opened from QA. It exists only when the game runs locally; players never see it.
_Avoid_: Level editor, map editor, builder

**Part**:
Anything placed on a Level in the Level Creator: a Hazard, Traffic, Coin, Flight Trampoline, Jump Orb, or Robber Battle. Scenery is not a Part.
_Avoid_: Object, entity, piece

**Draft**:
The working version of a Level. Editing always changes the Draft, and players never see it.

**Published Level**:
The version of a Level that players get. It stays unchanged while its Draft is edited and is replaced only by publishing again.
_Avoid_: Live level, shipped level

**Qualifying Run**:
A completed Attempt on a Draft from 0%, battles included, with default QA Settings. Publishing needs one on Normal and one on Hard. Changing a Part or the finish position discards them; changing the name, order, or Theme does not.
_Avoid_: Verification, proof

**Play From Here**:
Starting play at a chosen point of a Draft, and returning to that point after a Crash. It never counts as a Qualifying Run.
_Avoid_: Checkpoint

**Theme**:
A Level's backdrop: Day, Sunset, or Night. It changes scenery arrangement and colors, never collision.

**Level Select**:
The menu where a player picks any Published Level before choosing a Difficulty. All are open from the start. It appears only when there is more than one.

## Mobile display and controls

Mobile and tablet layouts provide a floating horizontal joystick in the left half of the playfield during Robber Battles only and a Power button in the bottom-right. Tap or hold the unobstructed playfield to Jump or control Flight. Touching the left playfield during a battle anchors the joystick at that finger position; drag horizontally to move and release to return it to its visible bottom-left resting position. The resting joystick is visible throughout active battles to make the control discoverable. The initial touch is neutral. The right playfield remains available for Jump. The movement touch zone disappears entirely on the auto-running course. Touch controls appear at viewport widths up to 1366 CSS pixels, including desktop browser tablet previews with a mouse. Wider desktop layouts use keyboard controls. To test locally, use a tablet-sized viewport, open QA and choose “Go to 50% fight”, then press and drag the left playfield to reposition and use the floating joystick. Power enables only while a Car Power is active and fires once per press. Controls do not trigger Jump and support simultaneous movement, screen taps, and shooting. Cancelled touches and focus loss release input. The complete 800×450 logical playfield fits the available screen without cropping or changing physics. Canvas rendering uses device pixel density up to 2×; overlay controls use CSS pixels and follow the fitted canvas on resize, with safe-area padding and dynamic viewport height for mobile browser chrome.

**Boss Difficulty**:
Each battle stores its own difficulty, and QA keeps it by default or can set one for every fight. Medium has fresh jump presses, 350 ms landing recovery, one stomp per jump, and robber knockback. Medium robbers are also more aggressive: 100 px/s chase, 600 ms throw warning, 750 ms recovery after a throw and 600 ms stun after a stomp, against 85 px/s, 750, 900 and 700 ms on Easy (`ROBBER_TUNING`). Easy restores held-jump repetition, immediate jumping after landing, chained bounce stomps, and no stomp knockback. Both difficulties retain sidewalk-only horizontal movement, three player health, and two health per robber. A QA selection applies to normal encounters and Boss Practice, persists on retry, and returns to the authored difficulties with Reset Defaults.

QA provides a separate 1–50 robber count for each fight; changing one does not change the others. Reset Defaults restores the authored counts and difficulty.
