// Dev harness for post-FX screenshots and perf runs (driven by Playwright): one live battle with no UI around it.
// Query: ?zone=<worldId>&quality=low|medium|high&postfx=0|1&boss=<bossId>&units=<per side>
import { DEFAULT_STATS } from '../../src/config/combat';
import { DEFAULT_SETTINGS, Quality, type Settings } from '../../src/config/settings';
import { CombatSim } from '../../src/core/combat/sim';
import { EventKind, Team, type UnitSpec } from '../../src/core/combat/types';
import { createContent } from '../../src/data/content';
import { UnitId } from '../../src/data/ids';
import { BattleView } from '../../src/render/battleView';
import { Scene } from '../../src/render/scene';
import type { Hex } from '../../src/utils/hex';
import { installPerfProbe } from './perf';

const params = new URLSearchParams(window.location.search);
const content = createContent();
const quality = (params.get('quality') ?? Quality.High) as Quality;
const settings: Settings = { ...DEFAULT_SETTINGS, quality, postfx: params.get('postfx') !== '0' };
const world = content.worlds.get(params.get('zone') ?? content.worlds.all()[0]?.id ?? '');
const boss = params.get('boss') ? content.bosses.get(params.get('boss') ?? '') : undefined;
const perSide = Number(params.get('units') ?? 6);

function spec(defId: string, team: Team, pos: Hex, star = 1): UnitSpec {
  const def = content.units.get(defId);
  const merged = { ...DEFAULT_STATS, ...def.stats };
  // Tanky player side keeps the boss fight running long enough to measure.
  const stats = boss && team === Team.Player ? { ...merged, hp: merged.hp * 4 } : merged;
  return { defId, team, star, pos, stats, passives: [], ability: def.ability, immobile: def.immobile };
}

const player = [UnitId.ReefWarden, UnitId.TideAcolyte, UnitId.StormCaller, UnitId.PearlDiver, UnitId.CoralKnight, UnitId.WispLantern];
const enemy = [UnitId.ReefCrab, UnitId.NeedleFish, UnitId.StingJelly, UnitId.InkSpawn, UnitId.KelpCreeper, UnitId.ReefCrab];
const COLS = 7;
const side = (ids: UnitId[], team: Team, baseRow: number): UnitSpec[] =>
  Array.from({ length: perSide }, (_, i) => spec(ids[i % ids.length] as string, team, { col: i % COLS, row: baseRow + (Math.floor(i / COLS) % 2) }, 2));
const bossParts = (boss?.parts ?? []).map((part) => spec(part.unitId, Team.Enemy, { col: part.col, row: part.row }));
const units = [...side(player, Team.Player, 5), ...(boss ? [] : side(enemy, Team.Enemy, 1)), ...bossParts];

const host = document.getElementById('host');
if (!host) throw new Error('#host missing');
const scene = await Scene.create(host, settings);
scene.setWorld(world);
scene.setBoss(boss ?? null);
const view = new BattleView(scene, content);
view.setVisible(true);
view.relayout();
const setup = { seed: 3, rule: world.rule, units, boss };
view.startCombat(new CombatSim(setup, content));
const state = { deaths: 0, ready: true, units: units.length };
scene.onTick((dt) => {
  for (const event of view.advance(dt, 1)) if (event.kind === EventKind.Death) state.deaths++;
});
installPerfProbe(scene);
Object.assign(window, { shot: state });
