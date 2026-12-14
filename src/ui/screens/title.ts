// Title screen over the Tidehaven panorama, and the end-of-run screen.
import { APP_VERSION } from '../../config/app';
import { Sfx } from '../../audio/sounds';
import { MusicCueKind } from '../../data/music';
import { RunOutcome } from '../../core/run/state';
import { WorldId } from '../../data/ids';
import { t } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import { applyZoneTokens, ScreenId, type AppContext, type NavArgs, type Screen } from '../context';
import { h } from '../dom';
import { unlockTargetName } from '../game/requirements';
import { openVoyage } from '../game/voyage';
import { TitleBackdrop } from './titleBackdrop';
import { titleMoodOf } from './titleMood';

/** Worlds the title screen cycles through, one per visit. */
const TITLE_WORLDS = [WorldId.SunlitShallows, WorldId.BioluminescentCaverns, WorldId.SunkenRuins, WorldId.StormDomain, WorldId.HadalTrench] as const;
let titleVisits = 0;

export function titleScreen(ctx: AppContext): Screen {
  const world = ctx.content.worlds.get(TITLE_WORLDS[titleVisits++ % TITLE_WORLDS.length] ?? WorldId.SunlitShallows);
  ctx.scene.setWorld(world);
  ctx.scene.setBoss(null);
  applyZoneTokens(world);
  ctx.audio.setZone(world.id, world.depth);
  ctx.audio.setMusic({ kind: MusicCueKind.Hub });
  const saved = ctx.saves.loadRun();
  const backdrop = new TitleBackdrop(ctx.scene, titleMoodOf(ctx.meta.chapter));
  const go = (screen: ScreenId, args?: NavArgs) => () => {
    ctx.audio.unlock();
    ctx.audio.play(Sfx.Click);
    ctx.navigate(screen, args);
  };
  const menu = h(
    'nav',
    { cls: [Cls.Panel, Cls.Menu], attrs: { 'aria-label': t('title.menu') } },
    saved ? button(t('title.continue'), go(ScreenId.Game, { resume: saved }), { primary: true }) : null,
    button(t('title.newRun'), go(ScreenId.Game), { primary: !saved }),
    button(t('title.unlocks'), go(ScreenId.Unlocks)),
    button(t('title.codex'), go(ScreenId.Codex)),
    button(t('title.settings'), go(ScreenId.Settings, { back: ScreenId.Title })),
    ctx.platform.canQuit ? button('✕', () => ctx.platform.quit(), { small: true }) : null,
  );
  const head = h('header', { cls: Cls.TitleHead }, h('h1', { cls: Cls.Logo, text: t('app.title') }), h('p', { cls: Cls.Tagline, text: t('app.subtitle') }));
  const foot = h(
    'footer',
    { cls: Cls.TitleFoot },
    h('span', { text: t('title.version', { version: APP_VERSION }) }),
    h('span', { cls: Cls.Gold, text: t('title.pearlCount', { n: ctx.meta.pearls }) }),
  );
  const el = h('div', { cls: [Cls.Screen, Cls.Title] }, backdrop.canvas, h('div', { cls: Cls.TitleShade }), head, menu, foot);
  ctx.root.append(el);
  el.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  return {
    dispose: () => {
      backdrop.dispose();
      el.remove();
    },
  };
}

export function endScreen(ctx: AppContext, args: NavArgs): Screen {
  const ended = args.ended;
  const victory = ended?.state.outcome === RunOutcome.Victory;
  const stats = ended?.state.stats;
  const unlocked = (ended?.state.earnedUnlocks ?? []).map((id) => {
    const name = unlockTargetName(ctx.content, ctx.content.unlocks.get(id).targetId);
    return h('p', { text: t('end.unlocked', { name }) });
  });
  ctx.audio.play(victory ? Sfx.Victory : Sfx.Defeat);
  const el = h(
    'div',
    { cls: [Cls.Screen, Cls.End, victory && Cls.EndVictory] },
    h(
      'div',
      { cls: Cls.Panel },
      h('h1', { text: t(victory ? 'end.victory' : 'end.defeat') }),
      h('p', { text: t(victory ? 'end.victoryText' : 'end.defeatText') }),
      h('div', { cls: Cls.Divider }),
      stats ? h('p', { text: t('end.stats', { won: stats.roundsWon, lost: stats.roundsLost, bosses: stats.bossesKilled, gold: stats.goldEarned }) }) : null,
      h('p', { cls: Cls.Gold, text: t('end.pearls', { n: ended?.pearls ?? 0 }) }),
      ...unlocked,
      stats ? button(t('voyage.title'), () => openVoyage(ctx.content, stats)) : null,
      ' ',
      button(t('end.title'), () => ctx.navigate(ScreenId.Title), { primary: true }),
    ),
  );
  ctx.root.append(el);
  el.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  return { dispose: () => el.remove() };
}
