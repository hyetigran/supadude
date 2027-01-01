import type { CarPower, CoinEvent, HazardEvent, HazardKind, Level, PowerEvent, SolidEvent } from "./Level";
import { MAX_ROBBERS, type BossDifficulty } from "./RobberBattle";

export const LEVEL_FORMAT_VERSION = 1;
export const LEVEL_THEMES = ["day", "sunset", "night"] as const;
export type LevelTheme = (typeof LEVEL_THEMES)[number];

/** Clear road after the last Part. A stored finish position can be further out, never closer. */
export const FINISH_CLEARANCE = 360;

type GroundHazard = Extract<HazardKind, "bush" | "trashCan" | "fireHydrant" | "constructionPit" | "fallenTree">;
type OverheadHazard = Extract<HazardKind, "tree" | "basketballHoop">;
export const CAR_POWERS = ["none", "fire", "water", "electricity"] as const satisfies readonly ("none" | CarPower)[];
export const BOSS_DIFFICULTIES = ["easy", "medium"] as const satisfies readonly BossDifficulty[];
export const UNITS = [1, 2, 3] as const;

const GROUND_UNIT_WIDTH = 30;
const GROUND_HEIGHT = 30;
const PIT_HEIGHT = 8;
const OVERHEAD_SIZE = { bottom: 44, width: 110, height: 92 } as const;
/** Every car and van is one standard size, matching its art's natural proportions. */
const VEHICLE_SIZE = { car: { width: 96, height: 48 }, van: { width: 128, height: 72 } } as const;
const POWER_WIDTH = 64;
export const FLIGHT_PAD_ALTITUDE = 12;

interface PartBase {
  id: string;
  /** World-space center x. */
  x: number;
}

/** Anything placed on a Level. Sizes come from the kind, so a file cannot ask for one the art does not fit. */
export type Part = PartBase & (
  | { kind: GroundHazard; units: (typeof UNITS)[number] }
  | { kind: OverheadHazard }
  | { kind: "car" | "van"; power: (typeof CAR_POWERS)[number] }
  | { kind: "coin" | "jumpOrb"; altitude: number }
  | { kind: "flightPad" }
  | { kind: "robberBattle"; robberCount: number; difficulty: BossDifficulty }
);

export interface LevelFile {
  formatVersion: typeof LEVEL_FORMAT_VERSION;
  name: string;
  /** Position in the Level Select. */
  order: number;
  theme: LevelTheme;
  /** Finish-line x. Left out, the finish follows the last Part. */
  finishX?: number;
  /** Drafts only: fingerprints of the gameplay beaten on each Difficulty. */
  qualifyingRuns?: { readonly normal?: string; readonly hard?: string };
  parts: readonly Part[];
}

type Fields = Record<string, unknown>;
type Check = { valid: (value: unknown) => boolean; expected: string };

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const isObject = (value: unknown): value is Fields => typeof value === "object" && value !== null && !Array.isArray(value);
const hasOwn = (value: object, key: string): boolean => Object.prototype.hasOwnProperty.call(value, key);
const oneOf = (options: readonly unknown[]): Check => ({ valid: (value) => options.includes(value), expected: `one of ${options.join(", ")}` });
const wholeNumber = (min: number, max = Number.MAX_SAFE_INTEGER): Check => ({
  valid: (value) => Number.isInteger(value) && (value as number) >= min && (value as number) <= max,
  expected: max === Number.MAX_SAFE_INTEGER ? `a whole number of at least ${min}` : `a whole number from ${min} to ${max}`,
});
const TEXT: Check = { valid: isText, expected: "non-empty text" };
const POSITION: Check = { valid: (value) => isNumber(value) && value > 0, expected: "a number above 0" };
const ALTITUDE: Check = { valid: (value) => isNumber(value) && value >= 0, expected: "a number of at least 0" };

const RUNS: Check = {
  valid: (value) => isObject(value) && Object.entries(value).every(([key, field]) => ["normal", "hard"].includes(key) && isText(field)),
  expected: "an object with text for normal and hard",
};

/** Settings each Part kind takes besides id, kind and x. */
const PART_SETTINGS: Record<Part["kind"], Record<string, Check>> = {
  bush: { units: oneOf(UNITS) },
  trashCan: { units: oneOf(UNITS) },
  fireHydrant: { units: oneOf(UNITS) },
  constructionPit: { units: oneOf(UNITS) },
  fallenTree: { units: oneOf(UNITS) },
  tree: {},
  basketballHoop: {},
  car: { power: oneOf(CAR_POWERS) },
  van: { power: oneOf(CAR_POWERS) },
  coin: { altitude: ALTITUDE },
  jumpOrb: { altitude: ALTITUDE },
  flightPad: {},
  robberBattle: { robberCount: wholeNumber(1, MAX_ROBBERS), difficulty: oneOf(BOSS_DIFFICULTIES) },
};

const FILE_FIELDS: Record<string, Check> = {
  formatVersion: oneOf([LEVEL_FORMAT_VERSION]),
  name: TEXT,
  order: wholeNumber(1),
  theme: oneOf(LEVEL_THEMES),
  parts: { valid: Array.isArray, expected: "a list" },
};

function checkFields(where: string, value: Fields, checks: Record<string, Check>, optional: readonly string[] = []): string[] {
  const problems: string[] = [];
  for (const [field, { valid, expected }] of Object.entries(checks)) {
    if (!hasOwn(value, field) && optional.includes(field)) continue;
    if (!valid(value[field])) problems.push(`${where}${field} must be ${expected}, got ${JSON.stringify(value[field]) ?? "nothing"}`);
  }
  for (const field of Object.keys(value)) {
    if (!hasOwn(checks, field)) problems.push(`${where}${field} is not a known field`);
  }
  return problems;
}

/** Width the Part's collision or trigger takes up on the street. */
export function partWidth(part: Part): number {
  switch (part.kind) {
    case "car": case "van": return VEHICLE_SIZE[part.kind].width;
    case "tree": case "basketballHoop": return OVERHEAD_SIZE.width;
    case "flightPad": case "jumpOrb": return POWER_WIDTH;
    case "coin": case "robberBattle": return 0;
    default: return part.units * GROUND_UNIT_WIDTH;
  }
}

/** The finish position used when a Level does not store one, and the closest one it may store. */
export function automaticFinishX(parts: readonly Part[]): number {
  return parts.reduce((end, part) => Math.max(end, part.x + partWidth(part) / 2), 0) + FINISH_CLEARANCE;
}

/** Checks untrusted JSON, reporting every problem at once with the Part and field it is in. */
export function parseLevelFile(data: unknown, source: string): LevelFile {
  const fail = (problems: readonly string[]): never => {
    throw new Error(`${source} is not a valid level file:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
  };
  if (!isObject(data)) return fail(["it must contain one object"]);

  const problems = checkFields("", data, { ...FILE_FIELDS, finishX: POSITION, qualifyingRuns: RUNS }, ["finishX", "qualifyingRuns"]);
  const ids = new Set<string>();
  for (const [index, part] of (Array.isArray(data.parts) ? data.parts : []).entries()) {
    if (!isObject(part)) { problems.push(`parts[${index}] must be an object`); continue; }
    const where = `parts[${index}]${isText(part.id) ? ` "${part.id}"` : ""}: `;
    if (isText(part.id)) {
      if (ids.has(part.id)) problems.push(`${where}id is already used by another Part`);
      ids.add(part.id);
    }
    const settings = typeof part.kind === "string" && hasOwn(PART_SETTINGS, part.kind) ? PART_SETTINGS[part.kind as Part["kind"]] : undefined;
    if (!settings) { problems.push(`${where}kind ${JSON.stringify(part.kind) ?? "is missing and"} is not a known Part kind`); continue; }
    problems.push(...checkFields(where, part, { id: TEXT, kind: { valid: isText, expected: "text" }, x: POSITION, ...settings }));
  }
  if (problems.length > 0) return fail(problems);

  const file = data as unknown as LevelFile;
  const closest = automaticFinishX(file.parts);
  if (file.finishX !== undefined && file.finishX < closest) {
    return fail([`finishX must be at least ${closest}, which is ${FINISH_CLEARANCE} px after the last Part, got ${file.finishX}`]);
  }
  return file;
}

/** Turns a checked level file into the course shared by simulation and rendering. */
export function levelFromFile(file: LevelFile): Level {
  const hazards: HazardEvent[] = [];
  const solids: SolidEvent[] = [];
  const coins: CoinEvent[] = [];
  const powers: PowerEvent[] = [];
  const battles: NonNullable<Level["battles"]>[number][] = [];

  for (const part of file.parts) {
    const { id, x } = part;
    switch (part.kind) {
      case "car": case "van":
        solids.push({ id, x, ...VEHICLE_SIZE[part.kind], kind: "car", power: part.power === "none" ? undefined : part.power });
        break;
      case "tree": case "basketballHoop":
        hazards.push({ id, x, ...OVERHEAD_SIZE, kind: part.kind });
        break;
      case "coin":
        coins.push({ id, x, altitude: part.altitude });
        break;
      case "jumpOrb":
        powers.push({ id, x, altitude: part.altitude, kind: part.kind });
        break;
      case "flightPad":
        powers.push({ id, x, altitude: FLIGHT_PAD_ALTITUDE, kind: part.kind });
        break;
      case "robberBattle":
        battles.push({ id, x, robberCount: part.robberCount, difficulty: part.difficulty });
        break;
      default:
        hazards.push({ id, x, bottom: 0, width: partWidth(part), height: part.kind === "constructionPit" ? PIT_HEIGHT : GROUND_HEIGHT, kind: part.kind });
    }
  }

  return { hazards, solids, coins, powers, battles, length: file.finishX ?? automaticFinishX(file.parts), totalCoins: coins.length };
}

export function loadLevel(data: unknown, source: string): Level {
  return levelFromFile(parseLevelFile(data, source));
}

/** One Part per line, in street order, so a saved Level reads well in a git diff. */
export function serializeLevelFile(file: LevelFile): string {
  const { formatVersion, name, order, theme, finishX, qualifyingRuns, parts } = file;
  const line = (value: object): string => `{ ${Object.entries(value).map(([key, field]) => `${JSON.stringify(key)}: ${JSON.stringify(field)}`).join(", ")} }`;
  const head = Object.entries({ formatVersion, name, order, theme, finishX, qualifyingRuns }).filter(([, field]) => field !== undefined)
    .map(([key, field]) => `  ${JSON.stringify(key)}: ${JSON.stringify(field)},\n`).join("");
  const rows = [...parts].sort((a, b) => a.x - b.x).map((part) => `    ${line(part)}`).join(",\n");
  return `{\n${head}  "parts": [${rows ? `\n${rows}\n  ` : ""}]\n}\n`;
}
