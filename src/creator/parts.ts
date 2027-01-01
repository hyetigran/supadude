import type { Level } from "../game/Level";
import { automaticFinishX, levelFromFile, partWidth, type LevelFile, type Part } from "../game/LevelFile";
import { FLIGHT_CEILING, RUNNER_TUNING } from "../game/Runner";

export type PartKind = Part["kind"];

export const PART_NAMES: Record<PartKind, string> = {
  bush: "Bush", trashCan: "Trash Can", fireHydrant: "Fire Hydrant", fallenTree: "Fallen Tree", constructionPit: "Construction Pit",
  tree: "Tree branch", basketballHoop: "Basketball Hoop", car: "Car", van: "Van", coin: "Coin",
  flightPad: "Flight Trampoline", jumpOrb: "Jump Orb", robberBattle: "Robber Battle",
};

export const PALETTE: readonly (readonly [string, readonly PartKind[]])[] = [
  ["Ground", ["bush", "trashCan", "fireHydrant", "fallenTree", "constructionPit"]],
  ["Overhead", ["tree", "basketballHoop"]],
  ["Traffic", ["car", "van"]],
  ["Pickups", ["coin", "flightPad", "jumpOrb"]],
  ["Fights", ["robberBattle"]],
];

/** The highest point Supa Dude can touch. */
export const MAX_ALTITUDE = FLIGHT_CEILING + RUNNER_TUNING.playerHeight;

export const hasAltitude = (part: Part): part is Extract<Part, { altitude: number }> => part.kind === "coin" || part.kind === "jumpOrb";
export const hasUnits = (part: Part): part is Extract<Part, { units: number }> => "units" in part;
export const isVehicle = (part: Part): part is Extract<Part, { power: string }> => part.kind === "car" || part.kind === "van";

export function newPart(kind: PartKind, id: string, x: number, altitude: number): Part {
  switch (kind) {
    case "tree": case "basketballHoop": case "flightPad": return { id, kind, x };
    case "car": case "van": return { id, kind, x, power: "none" };
    case "coin": case "jumpOrb": return { id, kind, x, altitude };
    case "robberBattle": return { id, kind, x, robberCount: 2, difficulty: "medium" };
    default: return { id, kind, x, units: 1 };
  }
}

/** The course pieces one Part turns into, built by the same loader the game uses. */
export function partEvents(part: Part): Level {
  return levelFromFile({ formatVersion: 1, name: "part", order: 1, theme: "day", parts: [part] });
}

export interface Box { left: number; right: number; bottom: number; top: number }

/** Where a Part is on the street, for clicking and for spotting overlaps. */
export function partBox(part: Part): Box {
  const around = (half: number, bottom: number, top: number): Box => ({ left: part.x - half, right: part.x + half, bottom, top });
  switch (part.kind) {
    case "car": return around(partWidth(part) / 2, -24, 24);
    case "van": return around(partWidth(part) / 2, -24, 48);
    case "tree": case "basketballHoop": return around(partWidth(part) / 2, 44, 136);
    case "coin": return around(10, part.altitude - 10, part.altitude + 10);
    case "jumpOrb": return around(16, part.altitude - 16, part.altitude + 16);
    case "flightPad": return around(partWidth(part) / 2, 0, 24);
    case "robberBattle": return around(22, 0, 70);
    case "constructionPit": return around(partWidth(part) / 2, -14, 14);
    default: return around(partWidth(part) / 2, 0, 30);
  }
}

/** The smallest Part under the point wins, so a Coin above a car stays easy to grab. */
export function partAt(parts: readonly Part[], x: number, altitude: number, slop: number): Part | undefined {
  const area = (box: Box): number => (box.right - box.left) * (box.top - box.bottom);
  return parts.map((part) => ({ part, box: partBox(part) }))
    .filter(({ box }) => x >= box.left - slop && x <= box.right + slop && altitude >= box.bottom - slop && altitude <= box.top + slop)
    .sort((a, b) => area(a.box) - area(b.box))[0]?.part;
}

export const finishX = (file: LevelFile): number => file.finishX ?? automaticFinishX(file.parts);
