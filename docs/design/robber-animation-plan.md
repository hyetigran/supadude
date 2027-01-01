# Robber animation plan

Status: proposal, 2026-12-31. Stage 0 is built. Later stages need new art from Wizard Genie.

## What each moment uses today

| Moment | Art now | Gap |
| --- | --- | --- |
| Walking with a bag | Approved walk, with the bag image slung behind | The arm does not hold the bag |
| Throw warning | Approved attack sheet, frames 7–15, plus a "!" | The swing is small |
| Release | The bag leaves as a separate image | No arm follow-through |
| Empty-handed after a throw | Standing frame, tilted forward | Needs `robber-recover` |
| Stomped | Standing frame, squashed and tilted | Needs `robber-hit` |
| Defeated | Robber vanishes with a "KO!" | Needs `robber-defeat` |
| Bag lands | Bag fades out | Needs `money-bag-burst` |
| Supa Dude standing still | One held run frame | Needs `mc-idle` |
| Supa Dude hurt or stomping | Flash, shake and text | Needs `mc-hit` and `mc-stomp` |

## Stages

Each stage can ship alone. The owner approves each sheet before it goes into the game.

| Stage | Art to generate | Game work | Why this order |
| --- | --- | --- | --- |
| 0. Done | None | Carry, throw, warning, hit feedback, hero direction | Uses art that was already approved |
| 1. Robber reactions | `robber-hit`, `robber-defeat` | Play on a stomp; keep a defeated robber on screen until the clip ends | Players look at these on every stomp |
| 2. Better throw | `robber-walk-bag`, `robber-throw`, `robber-recover` | Replace the walk overlay and the tilted frame | Makes the attack look deliberate |
| 3. Supa Dude in fights | `mc-idle`, `mc-hit`, `mc-stomp` | Replace the held run frame; add hit and stomp poses | He currently reacts only through effects |
| 4. Bag landing | `money-bag-burst` | Play where the bag lands | Polish |
| 5. Robber Boss | [Boss prompts](../art/wizard-genie-pack/12-mini-boss-upgrade.md) | New fight | Reuses the lessons from stages 1 and 2 |

## Prompts

- Stages 1 and 2: [prompt 3 in the mini-boss pack](../art/wizard-genie-pack/12-mini-boss-upgrade.md#3-ordinary-robber-animations).
- Stage 3: [02-hero.md](../art/wizard-genie-pack/02-hero.md).
- Stage 4: [07-robber.md](../art/wizard-genie-pack/07-robber.md#money-bag-burst).

## Rules for every new robber sheet

- Use the same crop, scale and ground line as `robber-walk`, so sheets can be swapped without the robber jumping.
- Face right. The game mirrors him.
- No hands, feet, cap or cape, and a white face with the grey mask.
- Never draw the bag in flight. The game throws a separate image.
- Match the Medium timings at 15 fps: 600 ms warning (9 frames), 750 ms recovery (11 frames), 600 ms stun (9 frames).
