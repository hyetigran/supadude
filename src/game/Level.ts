import type { BossDifficulty } from "./RobberBattle";

export type HazardKind = "spike" | "doubleSpike" | "tripleSpike" | "bush" | "trashCan" | "tree" | "basketballHoop" | "fireHydrant" | "constructionPit" | "fallenTree";

export interface HazardEvent {
  id: string;
  /** World-space center x. */
  x: number;
  /** Height above the implicit ground where the hazard begins. */
  bottom: number;
  width: number;
  height: number;
  kind: HazardKind;
}

export type CarPower = "fire" | "water" | "electricity";

export interface SolidEvent {
  power?: CarPower;
  kind?: "car";
  id: string;
  /** World-space center x. */
  x: number;
  width: number;
  height: number;
}

export interface CoinEvent {
  id: string;
  x: number;
  /** World-space center height above the implicit ground. */
  altitude: number;
}

export interface PowerEvent {
  id: string;
  x: number;
  altitude: number;
  kind: "flightPad" | "jumpOrb";
}

/** Road surface sits below the sidewalk; roofs remain part of the same jump path. */
export const ROAD_DROP = 24;
export function solidBottom(solid: SolidEvent): number {
  return solid.kind === "car" ? -ROAD_DROP : 0;
}
export function solidTop(solid: SolidEvent): number {
  return solidBottom(solid) + solid.height;
}

/** Cars approach as the player enters their neighborhood; shared by physics and rendering. */
export function solidWorldX(solid: SolidEvent, distance: number): number {
  return solid.x + (solid.kind === "car" ? Math.max(-120, Math.min(120, (solid.x - distance) * 0.22)) : 0);
}

export interface Level {
  battles?: readonly { id: string; x: number; robberCount: number; difficulty?: BossDifficulty }[];
  powers?: readonly PowerEvent[];
  hazards: readonly HazardEvent[];
  solids: readonly SolidEvent[];
  coins: readonly CoinEvent[];
  /** Finish-line x in world pixels. */
  length: number;
  totalCoins: number;
}
