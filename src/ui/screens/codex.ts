// Codex: everything discovered so far (crew, traits, items, augments, worlds, bosses, stories).
import { SPINE } from '../../config/balance';
import { chapterKey } from '../../core/content/story';
import { UnitRole } from '../../core/content/unit';
import { completedItems, components } from '../../core/items';
import { t, text } from '../../i18n';
import { PORTRAIT_BG, unitPortrait } from '../../render/unitArt';
import { Cls } from '../classes';
import { button, panel, tabs } from '../components/basic';
import { ScreenId, type AppContext, type Screen } from '../context';
import { describeBundle } from '../describe';
import { itemTooltip, traitTooltip, unitTooltip } from '../tooltips';
import { h, img, replace, type Child } from '../dom';

const CodexTab = { Units: 'units', Traits: 'traits', Items: 'items', Augments: 'augments', Worlds: 'worlds', Bosses: 'bosses', Stories: 'stories', Chapters: 'chapters' } as const;
type CodexTab = (typeof CodexTab)[keyof typeof CodexTab];

function entry(icon: Child, title: string, body: Child, locked = false): HTMLElement {
  return h('div', { cls: [Cls.CodexEntry, locked && Cls.CodexLocked] }, icon, h('div', {}, h('b', { text: locked ? t('codex.locked') : title }), locked ? null : body));
}

function entries(ctx: AppContext, tab: CodexTab): HTMLElement[] {
  const { content, meta } = ctx;
  switch (tab) {
    case CodexTab.Units:
      return content.units
        .all()
        .filter((unit) => unit.role === UnitRole.Shop)
        .sort((a, b) => a.cost - b.cost)
        .map((unit) => {
          const el = entry(img(unitPortrait(unit, PORTRAIT_BG), Cls.Portrait, text.unit(unit.id)), text.unit(unit.id), `${t('tip.cost', { n: unit.cost })} · ${unit.traits.map(text.trait).join(' · ')}`, !meta.codex.units.includes(unit.id));
          if (meta.codex.units.includes(unit.id)) ctx.tooltip.attach(el, () => unitTooltip(content, unit, 0));
          return el;
        });
    case CodexTab.Traits:
      return content.traits.all().map((trait) => {
        const el = entry(h('span', { cls: Cls.CardIcon, text: trait.icon }), text.trait(trait.id), text.traitDesc(trait.id));
        ctx.tooltip.attach(el, () => traitTooltip(trait, 0));
        return el;
      });
    case CodexTab.Items:
      return [...components(content), ...completedItems(content)].map((item) => {
        const el = entry(h('span', { cls: Cls.CardIcon, text: item.icon }), text.item(item.id), describeBundle(item).join('; '));
        ctx.tooltip.attach(el, () => itemTooltip(item));
        return el;
      });
    case CodexTab.Augments:
      return content.augments.all().map((augment) => entry(h('span', { cls: Cls.CardIcon, text: augment.icon }), text.augment(augment.id), `${t(`tier.${augment.tier}`)} · ${text.augmentDesc(augment.id)}`));
    case CodexTab.Worlds:
      return content.worlds.all().map((world) => {
        const swatch = h('span', { cls: Cls.CardIcon, text: '🌊', vars: { color: world.palette.accentA } });
        return entry(swatch, text.worldName(world.id), `${text.worldStyle(world.id)}. ${text.worldMood(world.id)} ${text.worldRule(world.id)}`, !meta.codex.worlds.includes(world.id));
      });
    case CodexTab.Bosses:
      return content.bosses.all().map((boss) =>
        entry(h('span', { cls: Cls.CardIcon, text: '🐉' }), text.boss(boss.id), [text.bossLore(boss.id), boss.phases.map((_, i) => text.bossPhase(boss.id, i)).join(' → ')].filter(Boolean).join(' · '), !meta.codex.bosses.includes(boss.id)),
      );
    case CodexTab.Stories:
      return content.stories.all().map((story) => {
        const words = text.story(story.id);
        return entry(h('span', { cls: Cls.CardIcon, text: story.icon }), words?.title ?? story.id, `${words?.hook ?? ''} ${words?.payoff ?? ''}`, !meta.codex.stories.includes(story.id));
      });
    case CodexTab.Chapters:
      return Array.from({ length: SPINE.hiddenChapter }, (_, index) => chapterKey(index + 1)).map((key) =>
        entry(h('span', { cls: Cls.CardIcon, text: '🏮' }), text.chapterTitle(key), text.chapterBody(key), !meta.codex.chapters.includes(key)),
      );
  }
}

const tabLabel = (tab: CodexTab): string => (tab === CodexTab.Chapters ? text.chaptersLabel : t(`codex.${tab}`));

export function codexScreen(ctx: AppContext): Screen {
  const grid = h('div', { cls: Cls.CodexGrid });
  const show = (tab: CodexTab): void => replace(grid, ...entries(ctx, tab));
  const strip = tabs(Object.values(CodexTab).map((id) => ({ id, label: tabLabel(id) })), CodexTab.Units, show);
  show(CodexTab.Units);
  const body = panel(t('codex.title'), strip, grid, h('div', { cls: Cls.Divider }), button(t('codex.back'), () => ctx.navigate(ScreenId.Title), { primary: true }));
  const el = h('div', { cls: Cls.Screen }, h('div', { cls: Cls.Codex }, body));
  ctx.root.append(el);
  return { dispose: () => el.remove() };
}
