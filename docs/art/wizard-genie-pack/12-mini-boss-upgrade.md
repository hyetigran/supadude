# 12 Mini-boss upgrade

Paste one block per request. These prompts replace the `robber-boss-*` prompts in [07-robber.md](07-robber.md), which still describe a gray head, cap and hands that the owner later removed.

Order: prompt 1, owner approval of the still image, then prompt 2. Prompt 3 can run at any time because the ordinary robber's master is already approved.

What these prompts fix in the current art:

- Ordinary robbers use the approved walk and throw, but the game can only tilt a standing frame to show a hit or a recovery.
- The approved throw holds nearly the same pose for about ten of its 16 frames, so it gives little warning.
- The head faces the viewer while the body walks sideways.
- There is no hit, recovery or defeat animation in the approved style, and the game needs all three.

## 1. robber-boss-master

References: `approved-art-style.png`, `mc-run.png`, the approved robber master (or a frame of `robber-walk.png`)

```text
Create one still image: the Robber Boss, leader of the robbers in Supa Dude. Use the attached robber as the identity reference and approved-art-style.png as the style reference. He must look like the same species of character as the attached robber and hero, promoted to boss.

KEEP from the attached robber: oversized round white head, thick straight grey mask band across the eyes with two small black oval eyes drawn on it, angry brows, lopsided smirk, black stick torso and limbs with plain rounded ends. No hands, fingers, feet, shoes, hat or cape.

ADD, so he reads as the boss in silhouette alone:
- About 1.3 times the ordinary robber's height, with a slightly larger head and limbs about 1.5 times as thick.
- A short black-and-white striped scarf knotted at the neck, with two loose tails blowing behind him.
- One oversized burlap-tan money sack slung over his back shoulder, as large as his head, tied at the neck, with one bold dark "$" and one square stitched patch.
- One small notch missing from the edge of the mask band.

POSE: facing right in side view, head turned the same way as the body, with the face shifted toward the right side of the head. Weight on the back leg, chest forward, free arm bent and ready. Confident and mischievous, funny rather than frightening. Both arms and both legs clearly separated from the torso, with open space between them.

READABILITY: he appears only about 80 pixels tall in the game. Mask, scarf and sack must be recognizable at that size. Use a few big shapes and no small details beyond those listed.

STYLE: clean bold rounded black outlines, flat colors, one broad cel-shadow patch on the sack. No texture, hatching, gradients, 3D, photorealism, lettering or watermark. The "$" is the only symbol allowed.

OUTPUT: one character, full figure with generous padding, on a uniform green chroma background. No ground, cast shadow, scenery, effects or extra poses. Save as robber-boss-master.

Stop after this one image and show it to me. Do not register it with AutoSprite or animate it until I reply "approved".
```

## 2. robber-boss animations (only after approval)

References: `robber-boss-master` (approved), `approved-art-style.png`

Replace the last line with one row from the table, and run one motion per request.

```text
Register the approved robber-boss-master as an AutoSprite V3 character if it is not registered yet, then create one motion with it.

Keep the side camera locked and the boss facing right in every frame, with the head pointing the same way as the body. Keep the head size, limb thickness, mask, scarf and sack identical to the master in every frame. No hands, feet, hat or cape may appear. Use the same canvas, scale and ground line as his other motions. Animate in place: the game moves him across the screen.

Make the acting bold: each key pose must be clearly different from the one before it, even as a solid black silhouette at 80 pixels tall. Do not hold near-identical frames unless the motion says "hold". The scarf tails and sack follow about two frames behind the body. Keep arms and legs from merging into the torso.

Uniform green chroma background. No scenery, shadow, motion lines, dust, stars, text, blood or extra characters. Key the finished clip with Corridor Key, check that the white head and thin limbs survived, and export the transparent sheet at 15 fps with its real frame size, columns, rows and tag ranges. Show me the sheet before starting another motion.

MOTION: <name> — <description>
```

| Name | Description to paste | Length |
| --- | --- | --- |
| `robber-boss-run` | Looping heavy run. He leans forward, his knees lift high and the sack bounces on his back. | 10–12 frames |
| `robber-boss-windup` | Warning before a punch. He leans far back with the free arm pulled behind his head. End on a pose that can hold. | 6 frames |
| `robber-boss-punch` | From the windup, one fast lunge with the free arm fully extended, then a slight overbalance. | 5 frames |
| `robber-boss-throw-windup` | Warning before a throw. He swings the sack in one full circle overhead and ends leaning back with it high behind him. End on a pose that can hold. | 9 frames |
| `robber-boss-throw` | From the throw windup, he whips his arm forward and down. The sack vanishes on the release frame and he ends empty-armed. Do not draw the sack in flight. | 5 frames |
| `robber-boss-charge` | Looping shoulder charge. He is bent low with his head down, the sack held in front and the scarf streaming straight back. | 6–8 frames |
| `robber-boss-dizzy` | Looping stun. He sways on wobbly legs with his arms hanging, his mask crooked and his mouth wavy. This is the player's chance to attack, so it must look helpless. | 10–12 frames |
| `robber-boss-hit` | He squashes down as if stomped on the head, then springs back up angry. | 6 frames |
| `robber-boss-defeat` | He spins once, sits down hard and the sack flops over his head. End on a pose that can hold. | 12–15 frames |

`charge`, `throw` and `dizzy` are only useful if those moves are built. See [boss mechanics](../../design/boss-mechanics.md).

## 3. Ordinary robber animations

References: the approved robber master, `approved-art-style.png`, `money-bag.png`

Use the block from prompt 2 with these changes: the character is the existing robber (AutoSprite `a0e87c98`), he has no scarf, he appears about 60 pixels tall, and any bag matches `money-bag.png`. The order and reasons are in the [animation plan](../../design/robber-animation-plan.md).

| Name | Description to paste | Length |
| --- | --- | --- |
| `robber-hit` | No bag. He squashes down as if stomped on the head, then wobbles upright. | 9 frames |
| `robber-defeat` | No bag. He topples backward and lands flat with his legs in the air. End on a pose that can hold. | 10–12 frames |
| `robber-walk-bag` | Looping sneaky walk with a forward lean and high knees. His back arm holds a money bag slung over his shoulder. Head and body both face right. | 10–12 frames |
| `robber-throw` | He swings the bag from his shoulder in a big arc overhead, leaning far back, then whips his arm forward. The bag vanishes on the release frame. | 9 frames of warning, then 3 of follow-through |
| `robber-recover` | No bag. He stumbles after the throw, then reaches behind his back and pulls out a fresh bag on the last frames. | 11 frames |

Lengths match the game's Medium timings at 15 fps: 600 ms warning, 750 ms recovery and 600 ms stun.
