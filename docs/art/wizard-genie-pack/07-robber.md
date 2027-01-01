# 07 Robber

Copy one complete block per request. Attach the listed references through Wizard Genie; local filenames are not public image URLs.

## Installed assets (status, 2026-12-31)

The owner approved master v3: white face, thick straight grey mask with no eye holes, smirk, angry brows, no cap, no hands, no feet, no shadow. It is registered as AutoSprite character `a0e87c98`. All three are drawn in Robber Battles (`src/game/BattleField.ts`, `src/game/RobberFit.ts`). The warning plays attack cells 7–15, and the bag is then thrown as `money-bag.png`. Until hit and recovery art exists, the game tilts a standing frame. See the [animation plan](../../design/robber-animation-plan.md).

| File | Content | Notes |
| --- | --- | --- |
| `assets/art/robber/robber-walk.png/.json` | 12-frame in-place walk loop, 15 fps | 4×3 grid of 422×464 cells |
| `assets/art/robber/robber-attack.png/.json` | 16-frame overhand money-bag throw, 15 fps | Tags: `windup` 0–13, `throw` 14–15, `attack` 0–15. The bag is in hand in every frame. |
| `assets/art/robber/money-bag.png/.json` | Thrown projectile (tan sack, single `$`) | The game spawns it and rotates it in flight |

- Both robber sheets use the same crop of the AutoSprite canvas. Shared origin: torsoX 283, groundY ≈ 450 (cell px). Mirror the sprite for pursuit.
- Release happens when cell 15 finishes. Switch the robber back to walk and spawn `money-bag.png` at cell (191.3, 64.2), scaled ×0.227 to match the bag in hand. Mirror X when the robber faces left.
- Known limits: the walk has a front-facing face, and the arms tuck into the torso on some frames. The throw's follow-through was cut because the source drew finger hands and a bag in flight.

## robber-master

References: `approved-art-style.png`

```text
Create one friendly cartoon robber antagonist in the approved cleaner-cartoon style. Use the same round-head/stick-limb construction and outline weight as Supa Dude, but a light-gray head, simple dark eye mask, small dark cap and no cape. Compact recognizable silhouette, no weapon, no text. Side-facing neutral pose, arms and legs visibly separated, full figure with padding on a uniform green chroma background. Save as robber-master and register as a separate AutoSprite V3 character. Face right so the game can mirror the sprite for pursuit. Keep the same canvas scale and ground anchor across all robber animations.
```

## robber-idle

References: `approved-art-style.png`, `robber-master`

```text
Using the existing robber AutoSprite character, create this motion:
Save as robber-idle. Loop a restrained ready stance.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight and gray head, dark eye mask and cap; no cape. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts. For airborne actions, use a compatible airborne start pose rather than starting from standing.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark.
```

## robber-run

References: `approved-art-style.png`, `robber-master`

```text
Using the existing robber AutoSprite character, create this motion:
Save as robber-run. Loop a light run in place with alternating arms and legs, no horizontal travel.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight and gray head, dark eye mask and cap; no cape. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts. For airborne actions, use a compatible airborne start pose rather than starting from standing.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark.
```

## robber-windup

References: `approved-art-style.png`, `robber-master`

```text
Using the existing robber AutoSprite character, create this motion:
Save as robber-windup. Pull one arm back and lean slightly in preparation for a punch; finish in a holdable warning pose.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight and gray head, dark eye mask and cap; no cape. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts. For airborne actions, use a compatible airborne start pose rather than starting from standing.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark.
```

## robber-punch

References: `approved-art-style.png`, `robber-master`

```text
Using the existing robber AutoSprite character, create this motion:
Save as robber-punch. Starting from the approved windup pose, perform one short unarmed forward punch. No projectile, opponent or impact effect.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight and gray head, dark eye mask and cap; no cape. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts. For airborne actions, use a compatible airborne start pose rather than starting from standing.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark.
```

## robber-recover

References: `approved-art-style.png`, `robber-master`

```text
Using the existing robber AutoSprite character, create this motion:
Save as robber-recover. Starting from the approved punch end pose, return to the ready stance.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight and gray head, dark eye mask and cap; no cape. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts. For airborne actions, use a compatible airborne start pose rather than starting from standing.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark.
```

## robber-hit

References: `approved-art-style.png`, `robber-master`

```text
Using the existing robber AutoSprite character, create this motion:
Save as robber-hit. One brief surprised recoil and recovery. No blood, stars or particles baked into the sprite.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight and gray head, dark eye mask and cap; no cape. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts. For airborne actions, use a compatible airborne start pose rather than starting from standing.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark.
```

## robber-defeat

References: `approved-art-style.png`, `robber-master`

```text
Using the existing robber AutoSprite character, create this motion:
Save as robber-defeat. A playful short topple ending in a holdable defeated pose, no gore, weapon or explosion.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight and gray head, dark eye mask and cap; no cape. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts. For airborne actions, use a compatible airborne start pose rather than starting from standing.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark.
```

## Robber boss (mini boss)

> Superseded by [12-mini-boss-upgrade.md](12-mini-boss-upgrade.md): the prompts below predate the approved robber look (white face, grey mask, no cap or hands).

The robber boss is a proposed mini boss: a larger robber that holds a money bag and throws it at Supa Dude, then reaches for a new one. It also keeps a short punch. Generate the master after the ordinary robber so you can attach `robber-master` for consistency. The thrown bag is a separate projectile so the game controls its arc and hit timing.

## robber-boss-master

References: `approved-art-style.png`, `mc-run.png`, `robber-master`

```text
Create one robber boss: a mini-boss antagonist for Supa Dude in the approved cleaner-cartoon style. Use exactly the same stick-figure construction as Supa Dude: oversized circular head, thin black stick limbs, two small black oval eyes and the same outline weight. Give the boss a light-gray head, a bold dark eye mask, a small dark cap and a short black-and-white striped scarf at the neck so it reads as the leader of the ordinary robbers, and draw it about 1.25 times their height with the same proportions. In the back hand it holds one round cartoon burlap-tan money bag by its tied neck: the bag is about two-thirds the size of the head, has a dark outline, one cel-shadow patch and a single bold dark "$" on its front. No other weapon, no cape, no text. Side-facing neutral pose, facing right, arms and legs visibly separated, full figure with padding on a uniform green chroma background. Save as robber-boss-master and register as a separate AutoSprite V3 character. Keep the same canvas scale and ground anchor across all robber-boss animations so the game can mirror the sprite for pursuit.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-idle

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-idle. Loop a confident ready stance, gently bouncing the money bag in the back hand.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-run

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-run. Loop a run in place with alternating legs; the free arm swings and the money bag hand stays close to the body. No horizontal travel.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-throw-windup

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-throw-windup. Swing the money bag back and up behind the head with the throwing arm and lean back; finish in a holdable warning pose with the bag fully visible.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-throw

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-throw. Starting from the approved throw-windup pose, whip the throwing arm forward overhand and release the bag. The bag leaves the hand at the release frame and is no longer drawn; end with an empty open hand extended forward. Do not draw the bag in flight, a trail or a target; the game spawns the separate money-bag projectile at the hand.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-reload

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-reload. Starting with empty hands, reach behind the back and pull out a fresh identical money bag, returning to the ready stance holding it.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-windup

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-windup. Holding the money bag in the back hand, pull the free arm back and lean slightly for a punch; finish in a holdable warning pose.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-punch

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-punch. Starting from the approved windup pose, one short unarmed forward punch with the free hand while the bag stays in the back hand. No projectile, opponent or impact effect.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-hit

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-hit. One brief surprised recoil and recovery, keeping hold of the money bag. No blood, stars or particles baked into the sprite.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## robber-boss-defeat

References: `approved-art-style.png`, `robber-boss-master`

```text
Using the existing robber-boss AutoSprite character, create this motion:
Save as robber-boss-defeat. A playful short topple ending in a holdable defeated pose; the money bag drops and lands beside the boss. No gore, coins, weapon or explosion.

Keep the side camera locked, facing right, identical head size, thin stick limbs, facial features, outline weight, light-gray head, dark eye mask, dark cap and black-and-white striped neck scarf; no cape. Keep the money bag the same size, shape and color whenever it is in hand. Preserve the chroma background. No zoom, camera movement, scenery, extra characters, text, powers or particles. Keep the character inside the frame with padding. Movement through the Level will be controlled by the game: do not animate the character travelling across the screen or a full jump trajectory.

Use a short source clip within the tool's supported duration. After generation, run AutoSprite Corridor Key and wait until the transparent sheet is complete. Inspect the frames and tag the usable motion. Use actual sheet metadata, not guessed frame counts.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.
```

## money-bag

References: `approved-art-style.png`, `robber-boss-master`

```text
Create money-bag: the robber boss's thrown money bag as a single loose projectile, identical in shape, color and "$" to the bag in robber-boss-master. Round burlap-tan sack with a tied neck, a dark outline, one cel-shadow patch and a single bold dark "$" on the front. Shown upright, slightly tilted, with no hand, motion lines or trail; the game rotates it in flight.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.

Use genuine transparent RGBA PNG output. If native alpha is unavailable, generate on a uniform green chroma background and use Wizard Genie Corridor Key to export real alpha. No checkerboard, scenery, ground or cast shadow. One object only, fully visible with padding. Record actual dimensions and the bag's centre. Save as money-bag.png.
```

## money-bag-burst

References: `approved-art-style.png`, `money-bag`

```text
Create money-bag-burst: a short 3-frame landing effect for when a thrown money bag hits the ground or Supa Dude. The sack slumps open with a small puff of tan dust and two or three flat cartoon paper bills popping out. No coins, sparks, text or numbers besides the "$" on the sack. Keep the same bag design as money-bag.png.

Match the attached approved-art-style.png: clean bold rounded black outer outlines, sparse interior lines, rounded shapes, flat sunny colors and one broad cel-shadow patch. Keep the cleaner cartoon detail level. No textures, hatching, halftone, photorealism, 3D, lettering, logos or watermark; the single "$" on the money bag is the only allowed symbol.

Use genuine transparent RGBA PNG output on a uniform green chroma background keyed with Wizard Genie Corridor Key. One effect per frame, fully visible with padding, frames on one shared canvas with a shared ground anchor. Save as money-bag-burst.png with frame metadata.
```
