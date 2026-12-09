// Settings and the Pearl Shrine (meta unlock shop).
import { Quality, type Settings } from '../../config/settings';
import { buyUnlock, canBuyUnlock } from '../../core/meta';
import { UnlockKind } from '../../core/content/story';
import { t, text, type UiKey } from '../../i18n';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Cls } from '../classes';
import { button, panel, tabs } from '../components/basic';
import { confirmModal } from '../components/overlay';
import { ScreenId, type AppContext, type NavArgs, type Screen } from '../context';
import { h, img, replace } from '../dom';

type BoolKey = 'postfx' | 'particles' | 'impactFlashes' | 'planTimer' | 'skipTextAnimation';
type VolumeKey = 'masterVolume' | 'musicVolume' | 'ambienceVolume' | 'sfxVolume';

function row(label: string, control: HTMLElement): HTMLElement {
  return h('label', { cls: Cls.SettingRow }, h('span', { text: label }), control);
}

function checkbox(ctx: AppContext, key: BoolKey): HTMLInputElement {
  const input = h('input', { attrs: { type: 'checkbox' } });
  input.checked = ctx.settings[key];
  input.addEventListener('change', () => ctx.updateSettings({ [key]: input.checked } as Partial<Settings>));
  return input;
}

const PERCENT = 100;
const SLIDER = { min: 0, max: 1, step: 0.05 } as const;

/** Volume slider with a percent readout; the fill share drives the track gradient. */
function slider(ctx: AppContext, key: VolumeKey): HTMLElement {
  const input = h('input', { attrs: { type: 'range', ...SLIDER } });
  const readout = h('span', { cls: Cls.SliderValue });
  const sync = (): void => {
    const percent = Math.round(Number(input.value) * PERCENT);
    readout.textContent = `${percent}%`;
    input.style.setProperty('--fill', `${percent}%`);
  };
  input.value = String(ctx.settings[key]);
  input.addEventListener('input', () => {
    ctx.updateSettings({ [key]: Number(input.value) } as Partial<Settings>);
    sync();
  });
  sync();
  return h('span', { cls: Cls.SliderGroup }, input, readout);
}

/** The adjustable settings rows, shared by the Settings screen and the in-run Menu overlay. */
export function settingsRows(ctx: AppContext): HTMLElement[] {
  const qualities = Object.values(Quality).map((id) => ({ id, label: t(`settings.quality.${id}`) }));
  return [
    row(t('settings.quality'), tabs(qualities, ctx.settings.quality, (quality) => ctx.updateSettings({ quality }))),
    row(t('settings.volume'), slider(ctx, 'masterVolume')),
    row(t('settings.music'), slider(ctx, 'musicVolume')),
    row(t('settings.ambience'), slider(ctx, 'ambienceVolume')),
    row(t('settings.sfx'), slider(ctx, 'sfxVolume')),
    row(t('settings.postfx'), checkbox(ctx, 'postfx')),
    row(t('settings.particles'), checkbox(ctx, 'particles')),
    row(t('settings.shake'), checkbox(ctx, 'impactFlashes')),
    row(t('settings.timer'), checkbox(ctx, 'planTimer')),
    row(t('settings.skipText'), checkbox(ctx, 'skipTextAnimation')),
  ];
}

export function settingsScreen(ctx: AppContext, args: NavArgs): Screen {
  const body = panel(
    t('settings.title'),
    ...settingsRows(ctx),
    h('div', { cls: Cls.Divider }),
    button(t('settings.reset'), () =>
      confirmModal(t('settings.reset'), t('settings.resetConfirm'), t('confirm.yes'), t('confirm.no'), () => {
        ctx.saves.eraseAll();
        window.location.reload();
      }),
    ),
    ' ',
    button(t('settings.back'), () => ctx.navigate(args.back ?? ScreenId.Title), { primary: true }),
  );
  const el = h('div', { cls: Cls.Screen }, h('div', { cls: Cls.Settings }, body));
  ctx.root.append(el);
  return { dispose: () => el.remove() };
}

const KIND_LABEL: Record<UnlockKind, UiKey> = {
  [UnlockKind.Unit]: 'unlock.kind.unit',
  [UnlockKind.Augment]: 'unlock.kind.augment',
  [UnlockKind.Realm]: 'unlock.kind.realm',
  [UnlockKind.Codex]: 'unlock.kind.codex',
};

export function unlocksScreen(ctx: AppContext): Screen {
  const list = h('div');
  const title = h('h2', { cls: Cls.PanelTitle });
  const render = (): void => {
    title.textContent = `${t('unlocks.title')} · ${t('title.pearls', { n: ctx.meta.pearls })}`;
    replace(
      list,
      ...ctx.content.unlocks.all().map((unlock) => {
        const owned = ctx.meta.unlocks.includes(unlock.id);
        const target = unlock.targetId;
        const isUnit = unlock.kind === UnlockKind.Unit;
        const name = isUnit ? text.unit(target) : unlock.kind === UnlockKind.Augment ? text.augment(target) : unlock.kind === UnlockKind.Realm ? text.worldName(target) : text.boss(target);
        const desc = unlock.kind === UnlockKind.Augment ? text.augmentDesc(target) : t(KIND_LABEL[unlock.kind]);
        const action = owned
          ? h('span', { cls: Cls.Chip, text: t('unlocks.owned') })
          : unlock.cost === 0
            ? h('span', { cls: Cls.Chip, text: t('unlocks.story') })
            : button(t('unlocks.buy', { n: unlock.cost }), () => buyUnlock(ctx.meta, ctx.content, unlock.id) && (ctx.saveMeta(), render()), { disabled: !canBuyUnlock(ctx.meta, ctx.content, unlock.id) });
        const icon = isUnit ? img(unitPortrait(ctx.content.units.get(target), PORTRAIT_BG), Cls.Portrait, name) : h('span', { cls: Cls.CardIcon, text: unlock.kind === UnlockKind.Augment ? ctx.content.augments.get(target).icon : '🗝️' });
        return h('div', { cls: Cls.UnlockRow }, icon, h('div', {}, h('b', { text: name }), h('div', { text: desc })), action);
      }),
    );
  };
  render();
  const el = h('div', { cls: Cls.Screen }, h('div', { cls: Cls.Settings }, h('section', { cls: Cls.Panel }, title, list, h('div', { cls: Cls.Divider }), button(t('codex.back'), () => ctx.navigate(ScreenId.Title), { primary: true }))));
  ctx.root.append(el);
  return { dispose: () => el.remove() };
}
