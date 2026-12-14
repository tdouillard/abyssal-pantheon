// End-of-run screen: the epilogue, a parchment book in the captain's log style. Facts and pearls on the left, the chronicle and route on the right.
import { Sfx } from '../../audio/sounds';
import { RunOutcome, type RunState } from '../../core/run/state';
import { t } from '../../i18n';
import { Cls } from '../classes';
import { button } from '../components/basic';
import { ScreenId, type AppContext, type NavArgs, type Screen } from '../context';
import { h } from '../dom';
import { journeyStops } from '../game/chronicleText';
import { epilogueFacts } from '../game/epilogueFacts';
import { unlockTargetName } from '../game/requirements';
import { journeyMap } from '../game/journeyMap';
import { chronicleBody } from '../game/voyagePages';

type Ended = NonNullable<NavArgs['ended']>;

export function endScreen(ctx: AppContext, args: NavArgs): Screen {
  const ended = args.ended;
  const victory = ended?.state.outcome === RunOutcome.Victory;
  ctx.audio.play(victory ? Sfx.Victory : Sfx.Defeat);
  const content = ended ? epilogue(ctx, ended, victory) : button(t('end.title'), () => ctx.navigate(ScreenId.Title), { primary: true });
  const el = h('div', { cls: [Cls.Screen, Cls.End, victory && Cls.EndVictory] }, content);
  ctx.root.append(el);
  el.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  return { dispose: () => el.remove() };
}

/** The two-page epilogue: the verdict and facts on the left, the chronicle and the route on the right. */
function epilogue(ctx: AppContext, ended: Ended, victory: boolean): HTMLElement {
  return h(
    'div',
    { cls: Cls.Epilogue },
    h('div', { cls: Cls.LogSpread }, leftPage(ctx, ended, victory), rightPage(ctx, ended.state)),
  );
}

function leftPage(ctx: AppContext, ended: Ended, victory: boolean): HTMLElement {
  const { state, pearls } = ended;
  const facts = epilogueFacts(state.stats, pearls).flatMap((fact) => [h('dt', { text: t(fact.key) }), h('dd', { text: String(fact.value) })]);
  const unlocks = state.earnedUnlocks.map((id) => {
    const name = unlockTargetName(ctx.content, ctx.content.unlocks.get(id).targetId);
    return h('p', { cls: Cls.EpilogueUnlock, text: t('end.unlocked', { name }) });
  });
  return h(
    'section',
    { cls: [Cls.LogPage, Cls.EpilogueLeft] },
    h('h1', { cls: Cls.EpilogueTitle, text: t('end.heading') }),
    h('p', { cls: Cls.EpilogueVerdict, text: t(victory ? 'end.victory' : 'end.defeat') }),
    h('p', { cls: [Cls.LogEntry, Cls.EpilogueText], text: t(victory ? 'end.victoryText' : 'end.defeatText') }),
    h('dl', { cls: Cls.EpilogueFacts }, ...facts),
    ...unlocks,
    h('div', { cls: Cls.LogFoot }, logButton(t('end.title'), () => ctx.navigate(ScreenId.Title), true), logButton(t('title.newRun'), () => ctx.navigate(ScreenId.Game), false)),
  );
}

function rightPage(ctx: AppContext, state: RunState): HTMLElement {
  return h(
    'section',
    { cls: [Cls.LogPage, Cls.LogChronicle, Cls.EpilogueRight] },
    h('h2', { text: t('log.chronicle.title') }),
    ...chronicleBody(state.journal),
    h('div', { cls: Cls.EpilogueRoute }, journeyMap(journeyStops(state.journal, ctx.content))),
  );
}

/** A button in the book's style: dark ink with a brass frame; the primary one glows. */
function logButton(label: string, onClick: () => void, primary: boolean): HTMLButtonElement {
  const el = button(label, onClick, { primary });
  el.classList.add(Cls.LogClose);
  return el;
}
