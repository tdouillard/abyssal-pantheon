// The combat simulation: a fixed-tick, seeded loop. Step it live for rendering or run it headless.
import { TIDE_POWER } from '../../config/balance';
import { COMBAT } from '../../config/combat';
import { Rng } from '../../utils/rng';
import type { Content } from '../content';
import { DamageType, StatusKind, Trigger } from '../content/effects';
import { RuleKind } from '../content/world';
import { onBossDeath, setupBoss, tickBoss } from './boss';
import { dealDamage, heal } from './damage';
import { applyEffects, contextOf, firePassives } from './effects';
import { addHazard, tickHazards } from './hazards';
import { onDeathRule, onEnterHex, onFirstHit, setupRule, tickRule } from './rules';
import { addBuff, addStatus, expireTimed, hasStatus, living, recompute, spawn, unitById } from './state';
import { acquireTarget, canHitFrom, effectiveRange, nextStep, resolveTargets } from './targeting';
import { EventKind, Team, type CombatEvent, type CombatResult, type CombatSetup, type CombatUnit, type Sim } from './types';

export class CombatSim {
  readonly sim: Sim;
  private tideUsed = false;

  constructor(setup: CombatSetup, content: Content) {
    this.sim = {
      content,
      rng: new Rng(setup.seed),
      rule: setup.rule,
      tick: 0,
      units: [],
      events: [],
      features: new Map(),
      hazards: [],
      boss: null,
      bonusGold: 0,
      treasureGold: 0,
      nextId: 1,
      hooks: { onDeath: (unit, killer) => this.onDeath(unit, killer), onDamaged: (unit) => this.onDamaged(unit) },
      result: null,
    };
    setup.units.forEach((spec) => spawn(this.sim, spec));
    setupRule(this.sim);
    if (setup.rule.kind === RuleKind.GlobalMods) {
      for (const unit of this.sim.units) addBuff(this.sim, unit, setup.rule.mods, Infinity);
    }
    setup.extraHazards?.forEach((hazard) => addHazard(this.sim, hazard, false));
    if (setup.boss) setupBoss(this.sim, setup.boss, setup.bossHazardRate ?? 1);
    for (const unit of living(this.sim)) firePassives(this.sim, unit, Trigger.CombatStart);
  }

  get units(): readonly CombatUnit[] {
    return this.sim.units;
  }

  get result(): CombatResult | null {
    return this.sim.result;
  }

  /** Advances one tick and returns the events it produced. */
  step(): CombatEvent[] {
    const sim = this.sim;
    if (sim.result) return [];
    sim.events = [];
    sim.tick += 1;
    for (const unit of living(sim)) {
      expireTimed(sim, unit);
      this.tickDots(unit);
      this.tickPeriodic(unit);
    }
    tickHazards(sim);
    tickRule(sim);
    tickBoss(sim);
    if (sim.tick >= COMBAT.overtimeTick && sim.tick % COMBAT.ticksPerSecond === 0) this.overtime();
    for (const unit of [...sim.units]) if (unit.alive) this.act(unit);
    this.checkEnd();
    return sim.events;
  }

  /** Runs to completion without rendering. */
  run(): CombatResult {
    while (!this.sim.result) this.step();
    return this.sim.result;
  }

  /** The Tide Captain's one intervention: mend allies and stagger enemies. It never changes unit AI. */
  useTidePower(): boolean {
    if (this.tideUsed || this.sim.result) return false;
    this.tideUsed = true;
    for (const unit of living(this.sim)) {
      if (unit.team === Team.Player) heal(this.sim, unit, unit.stats.hp * TIDE_POWER.healPct);
      else addStatus(this.sim, unit, StatusKind.Stun, TIDE_POWER.stunTicks);
    }
    this.sim.events.push({ kind: EventKind.TidePower });
    return true;
  }

  private tickDots(unit: CombatUnit): void {
    const sim = this.sim;
    for (const dot of unit.dots) {
      if (sim.tick < dot.nextAt || !unit.alive) continue;
      dot.nextAt += COMBAT.dotTickInterval;
      dealDamage(sim, unitById(sim, dot.sourceId) ?? null, unit, dot.perTick, dot.damageType);
    }
    unit.dots = unit.dots.filter((dot) => dot.until > sim.tick);
  }

  private tickPeriodic(unit: CombatUnit): void {
    if (!unit.alive) return;
    firePassives(this.sim, unit, Trigger.Periodic, (passive) => this.sim.tick % (passive.every ?? 1) === 0);
  }

  private overtime(): void {
    const seconds = (this.sim.tick - COMBAT.overtimeTick) / COMBAT.ticksPerSecond + 1;
    for (const unit of living(this.sim)) {
      dealDamage(this.sim, null, unit, unit.stats.hp * COMBAT.overtimePctPerSecond * seconds, DamageType.True);
    }
  }

  private act(unit: CombatUnit): void {
    const sim = this.sim;
    if (hasStatus(sim, unit, StatusKind.Stun) || sim.tick < unit.busyUntil) return;
    if (unit.ability && unit.mana >= unit.stats.maxMana && this.cast(unit)) return;
    const target = acquireTarget(sim, unit);
    if (!target) return;
    if (canHitFrom(sim, unit, unit.pos, target)) {
      if (sim.tick >= unit.attackReadyAt) this.attack(unit, target);
    } else if (!unit.immobile) this.move(unit, target);
  }

  private cast(unit: CombatUnit): boolean {
    const sim = this.sim;
    const ability = unit.ability;
    if (!ability) return false;
    const targets = resolveTargets(sim, unit, ability.target);
    if (targets.length === 0) return false;
    unit.mana = 0;
    unit.busyUntil = sim.tick + COMBAT.castLockTicks;
    sim.events.push({ kind: EventKind.Cast, id: unit.id });
    const ctx = contextOf(sim, unit);
    for (const target of targets) applyEffects(sim, ctx, target, ability.effects);
    if (unit.alive) firePassives(sim, unit, Trigger.OnCast);
    return true;
  }

  private attack(unit: CombatUnit, target: CombatUnit): void {
    const sim = this.sim;
    const speed = Math.min(COMBAT.maxAttackSpeed, Math.max(COMBAT.minAttackSpeed, unit.stats.attackSpeed));
    unit.attackReadyAt = sim.tick + Math.max(1, Math.round(COMBAT.ticksPerSecond / speed));
    unit.attackCount += 1;
    sim.events.push({ kind: EventKind.Attack, id: unit.id, targetId: target.id, ranged: effectiveRange(sim, unit) > COMBAT.meleeRange });
    if (hasStatus(sim, unit, StatusKind.Blind)) {
      sim.events.push({ kind: EventKind.Miss, id: unit.id });
      return;
    }
    const crit = sim.rng.chance(unit.stats.critChance);
    dealDamage(sim, unit, target, unit.stats.attackDamage * (crit ? COMBAT.critMultiplier : 1), DamageType.Physical, crit);
    if (!unit.alive) return;
    if (unit.ability) unit.mana = Math.min(unit.stats.maxMana, unit.mana + COMBAT.manaPerAttack);
    firePassives(sim, unit, Trigger.OnAttack, (passive) => unit.attackCount % (passive.every ?? 1) === 0);
  }

  private move(unit: CombatUnit, target: CombatUnit): void {
    const sim = this.sim;
    const step = nextStep(sim, unit, target);
    if (!step) return;
    const lane = sim.rule.kind === RuleKind.RowLanes && step.row === unit.pos.row ? sim.rule.moveSpeedBonus : 0;
    const speed = Math.max(1, unit.stats.moveSpeed * (1 + lane));
    const ticks = Math.max(1, Math.round((COMBAT.moveTicks * 100) / speed));
    sim.events.push({ kind: EventKind.Move, id: unit.id, from: unit.pos, to: step, ticks });
    unit.pos = step;
    unit.busyUntil = sim.tick + ticks;
    recompute(sim, unit);
    onEnterHex(sim, unit);
  }

  private onDamaged(unit: CombatUnit): void {
    onFirstHit(this.sim, unit);
    unit.passives.forEach((passive, index) => {
      if (passive.trigger !== Trigger.HpBelow || unit.firedHpPassives.includes(index)) return;
      if (unit.hp / unit.stats.hp > (passive.every ?? 0)) return;
      unit.firedHpPassives.push(index);
      firePassives(this.sim, unit, Trigger.HpBelow, (candidate) => candidate === passive);
    });
  }

  private onDeath(unit: CombatUnit, killer: CombatUnit | null): void {
    firePassives(this.sim, unit, Trigger.OnDeath);
    if (killer?.alive) firePassives(this.sim, killer, Trigger.OnKill);
    onBossDeath(this.sim, unit);
    onDeathRule(this.sim, unit);
  }

  private checkEnd(): void {
    const sim = this.sim;
    const alive = living(sim);
    const players = alive.filter((unit) => unit.team === Team.Player).length;
    const enemies = alive.filter((unit) => unit.team === Team.Enemy).length;
    if (players > 0 && enemies > 0 && sim.tick < COMBAT.maxTicks) return;
    const winner = enemies === 0 && players > 0 ? Team.Player : Team.Enemy;
    const damageByUid: Record<number, number> = {};
    const deadPlayerUids: number[] = [];
    for (const unit of sim.units) {
      if (unit.sourceUid === undefined) continue;
      damageByUid[unit.sourceUid] = unit.damageDealt;
      if (!unit.alive) deadPlayerUids.push(unit.sourceUid);
    }
    sim.result = {
      winner,
      ticks: sim.tick,
      survivors: { [Team.Player]: players, [Team.Enemy]: enemies },
      deadPlayerUids,
      bonusGold: sim.bonusGold + (winner === Team.Player ? sim.treasureGold : 0),
      damageByUid,
    };
  }
}
