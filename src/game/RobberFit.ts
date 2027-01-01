import type { RobberState } from "./RobberBattle";
import walkMeta from "../../assets/art/robber/robber-walk.json";

/** Head top to ground line, matched to Supa Dude's on-screen height. */
export const ROBBER_DISPLAY_HEIGHT = 63;
/** World pixels walked per animation frame: one stride loop per 80 px. */
const PIXELS_PER_FRAME = 80 / walkMeta.sheet.frameCount;
/** Both feet planted; held while the robber is not walking. */
const STANDING_FRAME = 0;
const WINDUP_LEAN = 14;
const RECOVER_LEAN = 9;

const HEAD_TOP = Math.min(...walkMeta.frames.map(({ bbox }) => bbox[1]));
export const ROBBER_SCALE = ROBBER_DISPLAY_HEIGHT / (walkMeta.anchors.groundY - HEAD_TOP);

export interface RobberPose { frame: number; flipX: boolean; angle: number; }

/**
 * The walk is driven by position, not time, so it stops with Pause and matches any chase speed.
 * Until punch and hit art exists, the robber leans back to warn and forward while off balance.
 */
export function robberPose(robber: Pick<RobberState, "x" | "attack">, playerX: number): RobberPose {
  const facing = playerX < robber.x ? -1 : 1;
  const flipX = facing < 0; // The sheet faces right.
  if (robber.attack === "windup") return { frame: STANDING_FRAME, flipX, angle: -facing * WINDUP_LEAN };
  if (robber.attack === "recover") return { frame: STANDING_FRAME, flipX, angle: facing * RECOVER_LEAN };
  const count = walkMeta.sheet.frameCount;
  const step = Math.floor(facing * robber.x / PIXELS_PER_FRAME);
  return { frame: ((step % count) + count) % count, flipX, angle: 0 };
}
