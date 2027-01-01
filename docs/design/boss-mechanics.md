# Boss mechanics: research and ideas

Status: proposal, 2026-12-31. None of these moves are in the game yet.

## Recommended first boss

One Robber Boss replaces the three robbers at 90%. The 50% fight stays as it is, so players learn to read the punch before they meet him. He takes six hits in two phases.

| Phase | Moves | How the player wins |
| --- | --- | --- |
| 1 (hits 1–3) | Money-bag throw, punch | Jump the bag, then stomp while he is empty-handed |
| 2 (hits 4–6) | Adds the shoulder charge and throws two bags in a row | Jump the charge, let him hit the arena edge, then stomp while he is dizzy |

That is three attacks, which the player can learn in a few tries. It needs no new controls, and the bag art already exists.

Losing any fight currently restarts the whole Level. A harder boss at 90% makes that much more punishing, so decide on a retry point at the boss before building phase 2.

## Move list

"Effort" is a rough guess at the code work in this project.

| # | Move | Warning | Counter | Seen in | Effort |
| --- | --- | --- | --- | --- | --- |
| 1 | **Bag throw.** A money bag arcs to where the player was standing. | Sack swings overhead | Move or jump, then attack while he reloads | Treasure Knight's patterned sickle toss | Medium |
| 2 | **Shoulder charge.** He runs the full arena and stuns himself at the edge. | Crouches, scarf streams back | Jump over him, then stomp while he is dizzy | Propeller Knight's dash, which leaves him open | Small |
| 3 | **Spin, then dizzy.** Spinning arms make his head unsafe to stomp. | Winds up like a top | Keep away until he gets dizzy | Boom Boom in Super Mario 3D Land | Small |
| 4 | **Sack shield.** He holds the sack over his head, so stomps bounce off. | Sack goes up | Wait, or use a Car Power shot to knock it away | Bowser Jr.'s spiked shell in Mario Wonder | Small |
| 5 | **Return to sender.** One bag in three is a different color and can be stomped back at him. | Bag color | Stomp the bag for double damage | Propeller Knight's bombs, Wario Land 4's first boss | Medium |
| 6 | **Ground pound.** He leaps and lands, sending a low shockwave both ways. | Shadow on the sidewalk | Jump the shockwave | Mole Knight's rock-dropping pound | Medium |
| 7 | **Rage phase.** At half health he speeds up and combines two attacks. | Short angry pose | Same counters, less time | Boom Boom, and Cuphead's layered patterns | Small |
| 8 | **Call for backup.** He whistles and one ordinary robber joins in. | Whistle pose | Beat the robber first, or ignore him | Propeller Knight calling in his airship | Small |
| 9 | **Coin spill.** Each hit knocks out Coins that vanish after a few seconds. | None needed | Grab them or play safe | Original idea | Medium |
| 10 | **Getaway chase.** He runs when beaten, and one last stomp on the moving course finishes him. | He turns and bolts | Keep running and jump on him | Original idea | Large |
| 11 | **Passing traffic.** A car crosses the arena, and its roof grants a Car Power. | Horn and headlights | Jump on the roof for the power | Original idea, using existing Traffic | Large |

After the first boss, I would add 5 and 9. Number 5 gives skilled players a faster win, and 9 adds a risk that feeds the existing Score. Number 8 should stay out of phase 2, where a robber and a charge could trap the player with no fair way out.

## Design rules from the research

- **Every attack gets a visible warning.** Cuphead is praised for this, and its easier attacks get shorter warnings.
- **Attacks should make the player move.** Standing still and shooting should never be the best plan.
- **Use three or four attacks per boss.** That is the limit Yacht Club set for Shovel Knight, based on the NES average.
- **Big attacks should leave an opening.** Boom Boom is dizzy after his spin, for example.
- **Add one new thing per phase,** after the player has learned the first set.
- **Small follow-through motion brings a simple character to life.** The boss's scarf is there for this.

## Sources

Read in full or in part:

- [Game Developer: how Yacht Club made the Baz, Mole Knight and King Knight bosses](https://www.gamedeveloper.com/design/how-yacht-club-games-created-shovel-knight-s-baz-mole-knight-and-king-knight-bosses)
- [Super Mario Wiki: Boom Boom](https://www.mariowiki.com/Boom_Boom)

Seen only as search summaries, so check the details before copying a move closely:

- [Game Maker's Toolkit: How Cuphead's Bosses Try to Kill You](https://amara.org/videos/TbmQ6Ac3Z6pb/en/3100937)
- [Epilogue Gaming: Cuphead and Expert Boss Design](https://epiloguegaming.com/cupheads-boss-design/)
- [GameRevolution: Shovel Knight Boss Guide](https://www.gamerevolution.com/?p=65291)
- [Shovel Knight Wiki: Propeller Knight](https://shovelknight.fandom.com/wiki/Propeller_Knight)
- [Gameranx: Bowser Jr. in Super Mario Wonder](https://gameranx.com/features/id/480102/article/super-mario-wonder-how-to-defeat-bowser-jr-pipe-rock-plateau-palace/)
- [How to Beat Each Wario Land 4 Boss](https://eathealthy365.com/how-to-beat-each-wario-land-4-boss/)

Geometry Dash is the closest match to this game, but I found no trustworthy description of its boss fights, so nothing here relies on it.
