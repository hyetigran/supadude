import type { LevelTheme } from "./LevelFile";
import type { SceneryName } from "./SceneryFit";

export interface Theme {
  label: string;
  /** Flat bands from the top of the sky to the grass. */
  sky: readonly number[];
  stars: boolean;
  grass: number;
  sidewalk: number;
  slabLines: number;
  curb: number;
  road: number;
  roadDashes: number;
  /** Tint over the scenery art, so the bold-outlined backdrop stays quieter than Hazards and Traffic. */
  wash: { color: string; alpha: number };
  /** Left-to-right street order with the gap (world px) left before each item. */
  street: readonly (readonly [SceneryName, number])[];
  /** Cloud left edge (world px) and opaque top relative to the ground line. */
  clouds: readonly (readonly [number, number])[];
}

/** Backdrops remixed from one set of art. They never affect collision. */
export const THEMES: Record<LevelTheme, Theme> = {
  day: {
    label: "Day",
    sky: [0xd7eaf0], stars: false,
    grass: 0xa8c58b, sidewalk: 0xc8c2af, slabLines: 0x9d998c, curb: 0xf2e2b8, road: 0x58636c, roadDashes: 0xecc46a,
    wash: { color: "#d7eaf0", alpha: 0.22 },
    street: [
      ["house-cream", 24], ["mailbox", 10], ["tree", 14], ["house-peach", 18], ["fence", 14],
      ["house-blue", 18], ["tree", 22],
    ],
    clouds: [[60, -300], [470, -270], [880, -310]],
  },
  sunset: {
    label: "Sunset",
    sky: [0xeab09b, 0xf2c3a0, 0xf8d5a9, 0xfce4b8], stars: false,
    grass: 0xa9b06f, sidewalk: 0xd6bfa4, slabLines: 0xa88f79, curb: 0xf7dcae, road: 0x655c66, roadDashes: 0xf0c377,
    wash: { color: "#f7b98d", alpha: 0.34 },
    street: [
      ["tree", 20], ["fence", 10], ["fence", 2], ["tree", 16], ["house-peach", 26], ["mailbox", 12],
      ["house-cream", 30], ["fence", 12], ["tree", 18], ["tree", 34],
    ],
    clouds: [[140, -255], [330, -285], [760, -245], [1010, -275]],
  },
  night: {
    label: "Night",
    sky: [0x5c6fa3, 0x6a7eb0, 0x7a8ebc, 0x8b9dc6], stars: true,
    grass: 0x6c9485, sidewalk: 0xa9b0c6, slabLines: 0x7f88a3, curb: 0xd3d8ec, road: 0x4a5270, roadDashes: 0xd9c07c,
    wash: { color: "#5a6ca0", alpha: 0.42 },
    street: [
      ["house-blue", 26], ["tree", 16], ["house-cream", 22], ["mailbox", 10], ["fence", 20], ["house-blue", 16],
      ["house-peach", 34], ["tree", 20],
    ],
    clouds: [[260, -300], [820, -285]],
  },
};
