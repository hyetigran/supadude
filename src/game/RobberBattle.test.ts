import { describe, expect, it } from "vitest";
import { ROBBER_TUNING, RobberBattle, type BagState, type BattleFrame, type BattleInput, type BossDifficulty } from "./RobberBattle";
import { Runner, type RunnerFrame } from "./Runner";
import type { Level } from "./Level";
const DT = 1 / 120;

function winBattle(battle: RobberBattle, powered = false) {
  let frame = battle.frame();
  for (let i = 0; i < 120 * 40 && frame.outcome === "fighting"; i++) {
    const target = frame.robbers.find(({ health }) => health > 0)!;
    const dx = target.x - frame.playerX;
    frame = battle.step(DT, { moveX: Math.abs(dx) > 4 ? Math.sign(dx) : 0,
      jumpHeld: frame.jumpReady, shootPressed: powered && i % 50 === 0 }, powered);
  }
  return frame;
}

describe("robber arenas", () => {
  it("spawns 50 distinct robbers inside the arena and caps larger counts", () => {
    const frame = new RobberBattle(50).frame();
    expect(frame.robbers).toHaveLength(50);
    expect(new Set(frame.robbers.map(({ x, y }) => `${x},${y}`)).size).toBe(50);
    for (const robber of frame.robbers) {
      expect(robber.x).toBeGreaterThanOrEqual(32);
      expect(robber.x).toBeLessThanOrEqual(768);
      expect(robber.y).toBe(0);
    }
    expect(new RobberBattle(51).frame().robbers).toHaveLength(50);
  });
  it("keeps movement on the sidewalk with bounded left and right controls", () => {
    const battle = new RobberBattle(1);
    const start = battle.frame();
    const left = battle.step(DT, { moveX: -1, jumpHeld: false }, false);
    expect(left.playerX).toBeLessThan(start.playerX);
    expect(left.playerY).toBe(0);
    const right = battle.step(DT, { moveX: 1, jumpHeld: false }, false);
    expect(right.playerX).toBeCloseTo(start.playerX);
    expect(right.playerY).toBeCloseTo(start.playerY);
    for (let i = 0; i < 200; i++) battle.step(DT, { moveX: -1, jumpHeld: true }, false);
    expect(battle.frame().playerX).toBeGreaterThanOrEqual(32);
    expect(battle.frame().playerY).toBe(0);
  });

  it.each([1, 2])("can defeat %i robbers by jumping without a power-up", (count) => {
    expect(winBattle(new RobberBattle(count)).outcome).toBe("won");
  });

  it("Easy repeats held jumps and chains multiple stomps without landing", () => {
    const battle = new RobberBattle(1, "easy");
    let frame = battle.frame();
    let takeoffs = 0;
    let landedAfterHit = false;
    let firstHit = false;
    for (let i = 0; i < 120 * 12 && frame.outcome === "fighting"; i++) {
      const previous = frame;
      const dx = frame.robbers[0].x - frame.playerX;
      frame = battle.step(DT, { moveX: Math.abs(dx) > 4 ? Math.sign(dx) : 0, jumpHeld: true }, false);
      if (previous.jumpHeight === 0 && frame.jumpHeight > 0) takeoffs++;
      if (firstHit && frame.jumpHeight === 0) landedAfterHit = true;
      if (frame.robbers[0].health === 1) firstHit = true;
    }
    expect(takeoffs).toBeGreaterThan(1);
    expect(firstHit).toBe(true);
    expect(landedAfterHit).toBe(false);
    expect(frame.outcome).toBe("won");
    expect(frame.difficulty).toBe("easy");
    expect(new RobberBattle().frame().difficulty).toBe("medium");
  });

  it("requires a fresh jump press after landing recovery", () => {
    const battle = new RobberBattle(1);
    let frame = battle.step(DT, { jumpHeld: true }, false);
    expect(frame.jumpHeight).toBeGreaterThan(0);
    for (let i = 0; i < 70; i++) frame = battle.step(DT, { jumpHeld: true }, false);
    expect(frame.jumpHeight).toBe(0);
    expect(frame.jumpReady).toBe(false);
    battle.step(DT, { jumpHeld: false }, false);
    expect(battle.step(DT, { jumpHeld: true }, false).jumpHeight).toBe(0);
    for (let i = 0; i < 50; i++) frame = battle.step(DT, { jumpHeld: true }, false);
    expect(frame.jumpReady).toBe(true);
    expect(frame.jumpHeight).toBe(0);
    battle.step(DT, { jumpHeld: false }, false);
    expect(battle.step(DT, { jumpHeld: true }, false).jumpHeight).toBeGreaterThan(0);
  });

  it("chases, warns before throwing, and only loses on the third hit", () => {
    const battle = new RobberBattle();
    let frame = battle.frame();
    const healthChanges: number[] = [];
    let warned = false;
    for (let i = 0; i < 120 * 20 && frame.outcome === "fighting"; i++) {
      const previousHealth = frame.health;
      frame = battle.step(DT, { jumpHeld: false }, false);
      warned ||= frame.robbers.some(({ attack }) => attack === "windup");
      if (frame.health !== previousHealth) healthChanges.push(frame.health);
      if (frame.health > 0) expect(frame.outcome).toBe("fighting");
    }
    expect(warned).toBe(true);
    expect(healthChanges).toEqual([2, 1, 0]);
    expect(frame.outcome).toBe("lost");
  });

  /** Plays one robber, letting `move` answer the bag in flight, until the first bag is gone. */
  const firstThrow = (move: (bag: BagState, frame: BattleFrame) => BattleInput, difficulty: BossDifficulty = "medium") => {
    const battle = new RobberBattle(1, difficulty);
    let frame = battle.frame(), warnedSeconds = 0, thrown = false;
    for (let i = 0; i < 120 * 10; i++) {
      const bag = frame.bags.find(({ landedSeconds }) => landedSeconds === null);
      if (thrown && !bag) break;
      if (bag && !thrown) expect(frame.robbers[0].hasBag).toBe(false);
      thrown ||= !!bag;
      if (frame.robbers[0].attack === "windup") warnedSeconds += DT;
      frame = battle.step(DT, bag ? move(bag, frame) : { jumpHeld: false }, false);
    }
    return { health: frame.health, warnedSeconds };
  };

  it("throws a bag after a warning, and it hurts anyone who stands still", () => {
    const medium = firstThrow(() => ({ jumpHeld: false }));
    expect(medium).toMatchObject({ health: 2 });
    expect(medium.warnedSeconds).toBeCloseTo(ROBBER_TUNING.medium.windupSeconds, 1);
    expect(firstThrow(() => ({ jumpHeld: false }), "easy").warnedSeconds).toBeGreaterThan(medium.warnedSeconds);
  });

  it("lets a jump or a run towards the robber avoid the bag", () => {
    const secondsAway = (bag: BagState, frame: BattleFrame) => Math.abs(bag.x - frame.playerX) / Math.abs(bag.velocityX);
    for (const lead of [0.3, 0.25, 0.2, 0.15]) {
      expect(firstThrow((bag, frame) => ({ jumpHeld: secondsAway(bag, frame) < lead })).health).toBe(3);
    }
    expect(firstThrow(() => ({ jumpHeld: false, moveX: 1 })).health).toBe(3);
  });

  it("never has two bags in flight or two robbers winding up, however many there are", () => {
    for (const count of [3, 10]) {
      const battle = new RobberBattle(count);
      for (let i = 0; i < 120 * 20; i++) {
        const frame = battle.step(DT, { jumpHeld: false, moveX: Math.sin(i / 90) }, false);
        const flying = frame.bags.filter(({ landedSeconds }) => landedSeconds === null).length;
        expect(flying + frame.robbers.filter(({ attack }) => attack === "windup").length).toBeLessThanOrEqual(1);
      }
    }
  });

  it("faces the way Supa Dude last moved and reports standing still", () => {
    const battle = new RobberBattle(1);
    expect(battle.frame()).toMatchObject({ playerFacing: 1, playerMoving: false });
    expect(battle.step(DT, { moveX: -1, jumpHeld: false }, false)).toMatchObject({ playerFacing: -1, playerMoving: true });
    expect(battle.step(DT, { jumpHeld: false }, false)).toMatchObject({ playerFacing: -1, playerMoving: false });
  });

  it("shoots only with a power-up and honors cooldown", () => {
    const battle = new RobberBattle(1);
    for (let i = 0; i < 80; i++) battle.step(DT, { moveX: 1, jumpHeld: false }, false);
    expect(battle.step(DT, { jumpHeld: false, shootPressed: true }, false).robbers[0].health).toBe(2);
    expect(battle.step(DT, { jumpHeld: false, shootPressed: true }, true).robbers[0].health).toBe(1);
    expect(battle.step(DT, { jumpHeld: false, shootPressed: true }, true).robbers[0].health).toBe(1);
    for (let i = 0; i < 50; i++) battle.step(DT, { jumpHeld: false }, true);
    expect(battle.frame().outcome).toBe("won");
  });
});

const empty: Level = { length: 2000, hazards: [], solids: [], coins: [], totalCoins: 0,
  battles: [{ id: "half", x: 1000, robberCount: 2 }, { id: "late", x: 1800, robberCount: 2 }] };
function tick(runner: Runner, frame: RunnerFrame): RunnerFrame {
  const target = frame.battle?.robbers.find(({ health }) => health > 0);
  const dx = target ? target.x - frame.battle!.playerX : 0;
  return runner.step(1000 * DT, { jumpHeld: !!target && frame.battle!.jumpReady,
    moveX: Math.abs(dx) > 4 ? Math.sign(dx) : 0 });
}

describe("arena integration", () => {
  it.each([["half", 0.5], ["late", 0.9]] as const)("starts practice in the %s fight and retries that fight", (id, progress) => {
    const runner = new Runner(empty, undefined, { battle: id });
    let frame = runner.step(0, { jumpHeld: false });
    expect(frame.progress).toBe(progress);
    expect(frame.distance).toBe(empty.length * progress);
    expect(frame.battle?.robbers).toHaveLength(2);
    for (let i = 0; i < 3000 && frame.attempt === 1; i++) frame = runner.step(10, { jumpHeld: false });
    expect(frame.attempt).toBe(2);
    expect(frame.progress).toBe(progress);
    expect(frame.battle?.health).toBe(3);
  });

  it("resumes after 90% practice without starting the skipped 50% fight", () => {
    const runner = new Runner(empty, undefined, { battle: "late" });
    let frame = runner.step(0, { jumpHeld: false });
    let wins = 0;
    for (let i = 0; i < 120 * 40 && frame.phase !== "complete"; i++) {
      frame = tick(runner, frame);
      wins += frame.events.filter(({ type }) => type === "battleWon").length;
    }
    expect(frame.phase).toBe("complete");
    expect(wins).toBe(1);
  });

  it.each([0, 1, 3])("completes a Level with %i battles at uneven positions", (count) => {
    const battles = [{ id: "a", x: 120, robberCount: 1 }, { id: "b", x: 700, robberCount: 2 }, { id: "c", x: 1530, robberCount: 1 }].slice(0, count);
    const runner = new Runner({ ...empty, battles });
    let frame = runner.step(0, { jumpHeld: false });
    const entries: number[] = [];
    for (let i = 0; i < 120 * 90 && frame.phase !== "complete"; i++) {
      frame = tick(runner, frame);
      if (frame.events.some(({ type }) => type === "battleStarted")) entries.push(frame.progress * empty.length);
    }
    expect(frame.phase).toBe("complete");
    expect(frame.attempt).toBe(1);
    expect(entries.map(Math.round)).toEqual(battles.map(({ x }) => x));
  });

  it("runs two fights, freezes course distance, replenishes health and resumes to completion", () => {
    const runner = new Runner(empty);
    let frame = runner.step(0, { jumpHeld: false });
    const entries: number[] = [];
    let wins = 0;
    let damagedFirst = false;
    for (let i = 0; i < 120 * 100 && frame.phase !== "complete"; i++) {
      const previous = frame;
      if (frame.battle && entries.length === 1 && !damagedFirst) {
        frame = runner.step(1000 * DT, { jumpHeld: false });
        damagedFirst = frame.battle!.health < 3;
      } else frame = tick(runner, frame);
      if (frame.events.some(({ type }) => type === "battleStarted")) {
        entries.push(frame.progress);
        expect(frame.battle?.health).toBe(3);
      }
      if (previous.battle && frame.battle) expect(frame.distance).toBe(previous.distance);
      wins += frame.events.filter(({ type }) => type === "battleWon").length;
      expect(frame.phase).not.toBe("dead");
    }
    expect(damagedFirst).toBe(true);
    expect(entries).toHaveLength(2);
    expect(entries[0]).toBeCloseTo(0.5, 2);
    expect(entries[1]).toBeCloseTo(0.9, 2);
    expect(wins).toBe(2);
    expect(frame.phase).toBe("complete");
  });

  it("ignores overlapping course obstacles and cars during a fight, and pause advances nothing", () => {
    const runner = new Runner({ ...empty, battles: [{ id: "start", x: 0, robberCount: 2 }],
      solids: [{ id: "car", kind: "car", x: 0, width: 100, height: 72 }],
      hazards: [{ id: "bush", kind: "bush", x: 0, width: 100, bottom: 0, height: 40 }] });
    let frame = runner.step(10, { jumpHeld: false });
    for (let i = 0; i < 100; i++) frame = runner.step(10, { jumpHeld: false });
    expect(frame.phase).toBe("running");
    expect(frame.distance).toBe(0);
    expect(runner.step(0, { jumpHeld: false }).battle).toEqual(frame.battle);
  });

  it("preserves an active power and saved jump state throughout combat", () => {
    const runner = new Runner({ ...empty,
      solids: [{ id: "yellow", kind: "car", power: "electricity", x: 160, width: 96, height: 48 }],
      battles: [{ id: "first", x: 240, robberCount: 2 }] });
    runner.step(1000 * DT, { jumpHeld: true });
    let frame = runner.step(0, { jumpHeld: false });
    for (let i = 0; i < 200 && !frame.battle; i++) frame = runner.step(1000 * DT, { jumpHeld: false });
    expect(frame.battle).not.toBeNull();
    expect(frame.carPower).toBe("electricity");
    const saved = frame;
    for (let i = 0; i < 200; i++) frame = runner.step(1000 * DT, { jumpHeld: true, moveX: -1 });
    expect(frame.battle).not.toBeNull();
    expect(frame.carPowerRemainingMs).toBe(saved.carPowerRemainingMs);
    frame = runner.step(1000 * DT, { jumpHeld: false });
    for (let i = 0; i < 120 * 40 && frame.battle; i++) frame = tick(runner, frame);
    expect(frame.events).toContainEqual({ type: "battleWon" });
    expect(frame.altitude).toBe(saved.altitude);
    expect(frame.velocityY).toBe(saved.velocityY);
    expect(frame.distance).toBe(saved.distance);
  });

  it("resets fights and battle health after losing an attempt", () => {
    const runner = new Runner({ ...empty, battles: [{ id: "start", x: 0, robberCount: 2 }] });
    let frame = runner.step(10, { jumpHeld: false });
    for (let i = 0; i < 3000 && frame.attempt === 1; i++) frame = runner.step(10, { jumpHeld: false });
    expect(frame.attempt).toBe(2);
    frame = runner.step(10, { jumpHeld: false });
    expect(frame.battle?.health).toBe(3);
    expect(frame.battle?.robbers.every(({ health }) => health === 2)).toBe(true);
  });
});
