import { describe, expect, it } from "vitest";
import { ROBBER_DISPLAY_HEIGHT, ROBBER_SCALE, robberPose } from "./RobberFit";
import walkMeta from "../../assets/art/robber/robber-walk.json";

describe("robber art fit", () => {
  it("keeps every walk frame within the display height above the ground line", () => {
    for (const { bbox } of walkMeta.frames) {
      expect((walkMeta.anchors.groundY - bbox[1]) * ROBBER_SCALE).toBeLessThanOrEqual(ROBBER_DISPLAY_HEIGHT + 1e-9);
      expect(bbox[3]).toBeLessThanOrEqual(walkMeta.anchors.groundY);
    }
  });

  it("faces Supa Dude and plays the whole walk forwards in both directions", () => {
    for (const direction of [1, -1]) {
      const playerX = direction > 0 ? 1000 : -1000;
      const poses = Array.from({ length: 81 }, (_, i) => robberPose({ x: 400 + direction * i, attack: "chase" }, playerX));
      expect(poses.every(({ flipX }) => flipX === direction < 0)).toBe(true);
      expect(new Set(poses.map(({ frame }) => frame)).size).toBe(walkMeta.sheet.frameCount);
      for (let i = 1; i < poses.length; i++) {
        expect([0, 1]).toContain((poses[i].frame - poses[i - 1].frame + walkMeta.sheet.frameCount) % walkMeta.sheet.frameCount);
      }
    }
  });

  it("leans away from Supa Dude to warn and towards him while recovering", () => {
    expect(robberPose({ x: 400, attack: "windup" }, 300).angle).toBeGreaterThan(0);
    expect(robberPose({ x: 400, attack: "windup" }, 500).angle).toBeLessThan(0);
    expect(robberPose({ x: 400, attack: "recover" }, 300).angle).toBeLessThan(0);
  });
});
