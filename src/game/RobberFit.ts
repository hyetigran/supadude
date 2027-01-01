import { ROBBER_TUNING, type BossDifficulty, type RobberState } from "./RobberBattle";
import walkMeta from "../../assets/art/robber/robber-walk.json";
import attackMeta from "../../assets/art/robber/robber-attack.json";

/** Head top to ground line, matched to Supa Dude's on-screen height. */
export const ROBBER_DISPLAY_HEIGHT = 63;
/** World pixels walked per animation frame: one stride loop per 80 px. */
const PIXELS_PER_FRAME = 80 / walkMeta.sheet.frameCount;
/** Both feet planted; held while the robber is not walking. */
const STANDING_FRAME = 0;
/** The first half of the attack sheet barely moves, so the warning starts where the swing does. */
const SWING_START_FRAME = 7;
const RECOVER_LEAN = 9;
const STUNNED_LEAN = 16;
const STUNNED_SQUASH = 0.8;

const HEAD_TOP = Math.min(...walkMeta.frames.map(({ bbox }) => bbox[1]));
export const ROBBER_SCALE = ROBBER_DISPLAY_HEIGHT / (walkMeta.anchors.groundY - HEAD_TOP);
/** money-bag.png at the size the bag is painted in the robber's hand. */
export const BAG_SCALE = ROBBER_SCALE * attackMeta.release.bagScaleVsMoneyBagPng;
/** Bag centre while walking: slung behind the back, in world px from the feet. */
export const CARRIED_BAG = { behind: 13, height: 30 };

export interface RobberPose {
  sheet: "walk" | "attack";
  frame: number;
  flipX: boolean;
  angle: number;
  scaleY: number;
  /** The attack sheet has the bag painted in; on the walk sheet it is a separate image. */
  showCarriedBag: boolean;
}

/**
 * The walk is driven by position and the throw by its timer, so both stop with Pause and match any tuning.
 * Recovering and stunned robbers tilt a standing frame until their own art exists.
 */
export function robberPose(robber: Pick<RobberState, "x" | "attack" | "timer" | "hasBag">, playerX: number, difficulty: BossDifficulty): RobberPose {
  const facing = playerX < robber.x ? -1 : 1;
  const pose: RobberPose = { sheet: "walk", frame: STANDING_FRAME, flipX: facing < 0, angle: 0, scaleY: 1, showCarriedBag: robber.hasBag }; // Sheets face right.
  if (robber.attack === "windup") {
    const last = attackMeta.sheet.frameCount - 1;
    const progress = 1 - robber.timer / ROBBER_TUNING[difficulty].windupSeconds;
    const swing = Math.floor(progress * (last - SWING_START_FRAME + 1));
    return { ...pose, sheet: "attack", frame: Math.max(SWING_START_FRAME, Math.min(last, SWING_START_FRAME + swing)), showCarriedBag: false };
  }
  if (robber.attack === "recover") return { ...pose, angle: facing * RECOVER_LEAN };
  if (robber.attack === "stunned") return { ...pose, angle: -facing * STUNNED_LEAN, scaleY: STUNNED_SQUASH };
  const count = walkMeta.sheet.frameCount;
  const step = Math.floor(facing * robber.x / PIXELS_PER_FRAME);
  return { ...pose, frame: ((step % count) + count) % count };
}
