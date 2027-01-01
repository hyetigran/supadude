export type BossDifficulty = "easy" | "medium";

export interface BattleInput {
  moveX?: number;
  jumpHeld: boolean;
  jumpPressed?: boolean;
  shootPressed?: boolean;
}
export interface RobberState {
  id: string;
  x: number;
  y: number;
  health: number;
  /** `windup` warns, then the bag is thrown; `recover` follows a throw and `stunned` follows a stomp. */
  attack: "chase" | "windup" | "recover" | "stunned";
  timer: number;
  /** Seconds before another throw may start. */
  throwCooldown: number;
  hasBag: boolean;
}
/** A thrown money bag. `height` is its centre above the sidewalk. */
export interface BagState {
  id: number;
  x: number;
  height: number;
  velocityX: number;
  velocityY: number;
  /** Seconds since release, for spin. */
  age: number;
  /** Harmless once down; counts up until the bag disappears. */
  landedSeconds: number | null;
}
export interface BattleFrame {
  difficulty: BossDifficulty;
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  playerMoving: boolean;
  jumpHeight: number;
  jumpReady: boolean;
  health: number;
  invulnerable: boolean;
  robbers: readonly RobberState[];
  bags: readonly BagState[];
  outcome: "fighting" | "won" | "lost";
  shot: { x: number; y: number } | null;
}

export const BATTLE_MAX_HEALTH = 3;
export const ROBBER_HEALTH = 2;
export const MAX_ROBBERS = 50;

/** Robber aggression per Boss Difficulty: speed in px/s, the rest in seconds. */
export const ROBBER_TUNING: Record<BossDifficulty, {
  chaseSpeed: number; windupSeconds: number; recoverSeconds: number; stunSeconds: number;
  /** Walking time between a recovery and the next throw. */
  throwCooldownSeconds: number;
  /** Breather after any throw, shared by every robber in the fight. */
  throwGapSeconds: number;
}> = {
  easy: { chaseSpeed: 85, windupSeconds: 0.75, recoverSeconds: 0.9, stunSeconds: 0.7, throwCooldownSeconds: 1.2, throwGapSeconds: 1.8 },
  medium: { chaseSpeed: 100, windupSeconds: 0.6, recoverSeconds: 0.75, stunSeconds: 0.6, throwCooldownSeconds: 0.8, throwGapSeconds: 1.5 },
};

/** Robbers start a throw once Supa Dude is this close. */
export const THROW_RANGE = 240;
/** The painted bag's position at release: above and behind the head. */
export const BAG_RELEASE_HEIGHT = 64;
export const BAG_RELEASE_BEHIND = 15;
export const BAG_RADIUS = 12;
export const BAG_LANDED_SECONDS = 0.35;
/** Low, so the throw is flat enough to jump over rather than dropping from above. */
const BAG_GRAVITY = 300;
/**
 * Shortest throw. Robbers back away to get this much room, and a bag thrown at someone closer sails
 * overhead: a point-blank lob would drop straight down and could not be jumped.
 */
export const MIN_THROW_DISTANCE = 120;
const RETREAT_SPEED_FACTOR = 0.6;

/** Arena coordinates use the 800px game width and y relative to the course ground. */
export class RobberBattle {
  private x = 180;
  private readonly y = 0;
  private jumpWasHeld = false;
  private landingRecovery = 0;
  private stompAvailable = false;
  private z = 0;
  private velocityZ = 0;
  private health = BATTLE_MAX_HEALTH;
  private invulnerability = 0;
  private shotCooldown = 0;
  private shotQueued = false;
  private shotVisibleSeconds = 0;
  private shot: BattleFrame["shot"] = null;
  private facing: 1 | -1 = 1;
  private moving = false;
  private bags: BagState[] = [];
  private nextBagId = 0;
  private throwGap = 0;
  private outcome: BattleFrame["outcome"] = "fighting";
  private readonly robbers: RobberState[];

  constructor(count = 2, private readonly difficulty: BossDifficulty = "medium") {
    const total = Math.max(1, Math.min(MAX_ROBBERS, Math.round(count)));
    this.robbers = Array.from({ length: total }, (_, index) => ({
      id: `robber-${index}`,
      x: total <= 2 ? 520 + index * 110 : 400 + index * 340 / (total - 1),
      y: 0,
      health: ROBBER_HEALTH, attack: "chase", timer: 0, hasBag: true, throwCooldown: 0,
    }));
  }

  step(dt: number, input: BattleInput, powered: boolean): BattleFrame {
    this.shotVisibleSeconds = Math.max(0, this.shotVisibleSeconds - dt);
    if (this.shotVisibleSeconds === 0) this.shot = null;
    if (this.outcome !== "fighting") return this.frame();
    this.invulnerability = Math.max(0, this.invulnerability - dt);
    this.shotCooldown = Math.max(0, this.shotCooldown - dt);
    const jumpPressed = input.jumpPressed || (input.jumpHeld && !this.jumpWasHeld);
    this.jumpWasHeld = input.jumpHeld;
    this.landingRecovery = Math.max(0, this.landingRecovery - dt);
    const mx = Math.max(-1, Math.min(1, input.moveX ?? 0));
    this.moving = mx !== 0;
    if (mx !== 0) this.facing = mx < 0 ? -1 : 1;
    this.x = Math.max(32, Math.min(768, this.x + mx * 235 * dt));
    const previousZ = this.z;
    if (this.z === 0 && this.landingRecovery === 0 && (jumpPressed || (this.difficulty === "easy" && input.jumpHeld))) {
      this.velocityZ = 470;
      this.stompAvailable = true;
    }
    this.z = Math.max(0, this.z + this.velocityZ * dt - 900 * dt * dt);
    this.velocityZ = this.z === 0 ? 0 : this.velocityZ - 1800 * dt;
    if (previousZ > 0 && this.z === 0) this.landingRecovery = this.difficulty === "easy" ? 0 : 0.35;
    if (powered && input.shootPressed) this.shotQueued = true;
    if (!powered) this.shotQueued = false;
    if (this.shotQueued && this.shotCooldown === 0) {
      this.shotQueued = false;
      this.shotCooldown = 0.4;
      const target = this.robbers.filter(({ health }) => health > 0)
        .map((robber) => ({ robber, distance: Math.hypot(robber.x - this.x, robber.y - this.y) }))
        .filter(({ distance }) => distance <= 260).sort((a, b) => a.distance - b.distance)[0]?.robber;
      if (target) { this.shotVisibleSeconds = 0.12; target.health--; this.shot = { x: target.x, y: target.y - 18 }; }
    }
    this.throwGap = Math.max(0, this.throwGap - dt);
    const tuning = ROBBER_TUNING[this.difficulty];
    for (const robber of this.robbers) {
      if (robber.health <= 0) continue;
      const dx = this.x - robber.x;
      const distance = Math.abs(dx);
      if (this.stompAvailable && this.velocityZ < 0 && previousZ >= 28 && this.z <= 28 && distance < 38) {
        robber.health--;
        this.stompAvailable = this.difficulty === "easy";
        this.z = 29;
        this.velocityZ = 340;
        robber.attack = "stunned";
        robber.timer = tuning.stunSeconds;
        if (this.difficulty === "medium") robber.x = Math.max(32, Math.min(768, robber.x + (dx <= 0 ? 1 : -1) * 65));
        continue;
      }
      if (robber.attack === "chase") {
        robber.throwCooldown = Math.max(0, robber.throwCooldown - dt);
        if (distance < THROW_RANGE && distance >= MIN_THROW_DISTANCE && robber.throwCooldown === 0 && !this.throwBlocked()) {
          robber.attack = "windup";
          robber.timer = tuning.windupSeconds;
        } else if (distance > MIN_THROW_DISTANCE + 10) {
          robber.x += Math.sign(dx) * tuning.chaseSpeed * dt;
        } else if (distance < MIN_THROW_DISTANCE) {
          const away = dx > 0 ? -1 : 1;
          robber.x = Math.max(32, Math.min(768, robber.x + away * tuning.chaseSpeed * RETREAT_SPEED_FACTOR * dt));
        }
        continue;
      }
      robber.timer -= dt;
      if (robber.timer > 0) continue;
      if (robber.attack === "windup") {
        this.throwBag(robber);
        robber.attack = "recover";
        robber.timer = tuning.recoverSeconds;
      } else {
        robber.attack = "chase";
        robber.hasBag = true;
        robber.throwCooldown = tuning.throwCooldownSeconds;
      }
    }
    this.stepBags(dt);
    if (this.health <= 0) this.outcome = "lost";
    else if (this.robbers.every(({ health }) => health === 0)) this.outcome = "won";
    return this.frame();
  }

  /** Robbers take turns, so there is only ever one bag to read and dodge. */
  private throwBlocked(): boolean {
    return this.throwGap > 0 || this.robbers.some(({ health, attack }) => health > 0 && attack === "windup")
      || this.bags.some(({ landedSeconds }) => landedSeconds === null);
  }

  /** Lobs the bag at where Supa Dude is standing now, so moving on or jumping it is the answer. */
  private throwBag(robber: RobberState): void {
    const facing = this.x < robber.x ? -1 : 1;
    const x = robber.x - facing * BAG_RELEASE_BEHIND;
    const reach = Math.max(MIN_THROW_DISTANCE, Math.abs(this.x - robber.x)) + BAG_RELEASE_BEHIND;
    const flightSeconds = 0.45 + reach / 600;
    robber.hasBag = false;
    this.throwGap = ROBBER_TUNING[this.difficulty].throwGapSeconds;
    this.bags.push({ id: this.nextBagId++, x, height: BAG_RELEASE_HEIGHT, age: 0, landedSeconds: null,
      velocityX: facing * reach / flightSeconds,
      velocityY: BAG_GRAVITY * flightSeconds / 2 - (BAG_RELEASE_HEIGHT - BAG_RADIUS) / flightSeconds });
  }

  private stepBags(dt: number): void {
    for (const bag of this.bags) {
      if (bag.landedSeconds !== null) { bag.landedSeconds += dt; continue; }
      bag.age += dt;
      bag.x += bag.velocityX * dt;
      bag.velocityY -= BAG_GRAVITY * dt;
      bag.height += bag.velocityY * dt;
      // Narrower than the drawing, so a near miss counts as a miss.
      const touching = Math.abs(bag.x - this.x) < 18 && bag.height > this.z && bag.height < this.z + 36;
      if (touching && this.invulnerability === 0) {
        this.health--;
        this.invulnerability = 1;
        bag.landedSeconds = BAG_LANDED_SECONDS;
      } else if (bag.height <= BAG_RADIUS) {
        bag.height = BAG_RADIUS;
        bag.landedSeconds = 0;
      }
    }
    this.bags = this.bags.filter(({ landedSeconds }) => landedSeconds === null || landedSeconds < BAG_LANDED_SECONDS);
  }

  frame(): BattleFrame {
    return { difficulty: this.difficulty, playerX: this.x, playerY: this.y, playerFacing: this.facing, playerMoving: this.moving, jumpHeight: this.z, jumpReady: this.z === 0 && this.landingRecovery === 0, health: this.health,
      invulnerable: this.invulnerability > 0, robbers: this.robbers.map((robber) => ({ ...robber })), bags: this.bags.map((bag) => ({ ...bag })),
      outcome: this.outcome, shot: this.shot && { ...this.shot } };
  }
}
