// Round-start banner: boss name with an entrance sting, or the round label and world name.
import { WaveKind } from '../../core/content/wave';
import { roundInfo, waveFor, worldFor } from '../../core/run/route';
import type { Run } from '../../core/run/run';
import { t, text } from '../../i18n';
import type { AppContext } from '../context';
import type { Hud } from './hud';

/** Announces the current round on the HUD. */
export function announceRound(ctx: AppContext, run: Run, hud: Hud): void {
  const { state, content } = run;
  const wave = waveFor(state, content);
  if (wave.kind === WaveKind.Boss && wave.bossId) {
    hud.showBanner(text.boss(wave.bossId), t('hud.wave.boss'), true);
    ctx.audio.bossEntrance(wave.bossId);
    return;
  }
  const label = roundInfo(content, state.roundIndex)?.label ?? '';
  hud.showBanner(t('hud.round', { label }), text.worldName(worldFor(state, content).id));
}
