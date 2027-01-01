import { describe, expect, it } from "vitest";
import { ROBBER_DISPLAY_HEIGHT, ROBBER_SCALE, robberPose } from "./RobberFit";
import { ROBBER_TUNING } from "./RobberBattle";
import walkMeta from "../../assets/art/robber/robber-walk.json";
import attackMeta from "../../assets/art/robber/robber-attack.json";

const robber = { x: 400, attack: "chase", timer: 0, hasBag: true } as const;

describe("robber art fit", () => {
  it("keeps every walk frame within the display height above the ground line", () => {
    for (const { bbox } of walkMeta.frames) {
      expect((walkMeta.anchors.groundY - bbox[1]) * ROBBER_SCALE).toBeLessThanOrEqual(ROBBER_DISPLAY_HEIGHT + 1e-9);
      expect(bbox[3]).toBeLessThanOrEqual(walkMeta.anchors.groundY);
    }
  });

  it("faces Supa Dude and plays the whole walk forwards in both directions", () => {
    for (const direction of [1, -1]) {
      const poses = Array.from({ length: 81 }, (_, i) => robberPose({ ...robber, x: 400 + direction * i }, direction * 1000, "medium"));
      expect(poses.every(({ flipX }) => flipX === direction < 0)).toBe(true);
      expect(new Set(poses.map(({ frame }) => frame)).size).toBe(walkMeta.sheet.frameCount);
      for (let i = 1; i < poses.length; i++) {
        expect([0, 1]).toContain((poses[i].frame - poses[i - 1].frame + walkMeta.sheet.frameCount) % walkMeta.sheet.frameCount);
      }
    }
  });

  it("swings the painted bag during the warning and ends on the release frame", () => {
    for (const difficulty of ["easy", "medium"] as const) {
      const total = ROBBER_TUNING[difficulty].windupSeconds;
      const frames = [1, 0.75, 0.5, 0.25, 0.01].map((left) => robberPose({ ...robber, attack: "windup", timer: total * left }, 300, difficulty));
      expect(frames.every(({ sheet, showCarriedBag }) => sheet === "attack" && !showCarriedBag)).toBe(true);
      expect(frames.map(({ frame }) => frame)).toEqual(frames.map(({ frame }) => frame).sort((a, b) => a - b));
      expect(frames[frames.length - 1].frame).toBe(attackMeta.sheet.frameCount - 1);
    }
  });

  it("carries a bag while walking but not after throwing it", () => {
    expect(robberPose(robber, 300, "medium").showCarriedBag).toBe(true);
    expect(robberPose({ ...robber, attack: "recover", hasBag: false }, 300, "medium").showCarriedBag).toBe(false);
  });
});
