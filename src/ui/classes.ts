// Every CSS class the UI code applies, defined once. The stylesheets in src/styles use the same names.

import { CABIN_CLASSES } from './cabinClasses';
import { GAME_CLASSES } from './gameClasses';
import { PLANNER_CLASSES } from './plannerClasses';
import { LOG_CLASSES } from './logClasses';
import { TITLE_CLASSES } from './titleClasses';
import { REWARD_CLASSES } from './rewardClasses';
import { EPILOGUE_CLASSES } from './epilogueClasses';

export const Cls = {
  // Generic components
  Btn: 'btn',
  BtnPrimary: 'btn--primary',
  BtnSmall: 'btn--small',
  BtnActive: 'btn--active',
  ...CABIN_CLASSES,
  Panel: 'panel',
  PanelTitle: 'panel__title',
  Divider: 'divider',
  Tooltip: 'tooltip',
  TooltipShow: 'tooltip--show',
  TipTitle: 'tip__title',
  TipSub: 'tip__sub',
  TipRow: 'tip__row',
  TipStats: 'tip__stats',
  TipMuted: 'tip__muted',
  TipAbility: 'tip__ability',
  TipItems: 'tip__items',
  TipWithIcon: 'tip__title--icon',
  TipTier: 'tip__tier',
  TipTierActive: 'tip__tier--active',
  StatLines: 'stat-lines',
  StatLine: 'stat-line',
  StatIcon: 'stat-line__icon',
  ItemIcon: 'item-icon',
  ModalBackdrop: 'modal-backdrop',
  Modal: 'modal',
  ModalCompact: 'modal--compact',
  ModalTitle: 'modal__title',
  ModalBody: 'modal__body',
  ModalActions: 'modal__actions',
  // Captain's log (book modal over the battle view)
  ...LOG_CLASSES,
  ...REWARD_CLASSES,
  ...EPILOGUE_CLASSES,
  ModalActionsStacked: 'modal__actions--stacked',
  ModalCards: 'modal__cards',
  ModalHero: 'modal__hero',
  Card: 'card',
  CardIcon: 'card__icon',
  CardTitle: 'card__title',
  CardText: 'card__text',
  CardDisabled: 'card--disabled',
  Tier: 'tier--',
  Progress: 'progress',
  ProgressFill: 'progress__fill',
  ProgressLabel: 'progress__label',
  Tabs: 'tabs',
  Tab: 'tab',
  TabActive: 'tab--active',
  Chip: 'chip',
  Toast: 'toast',
  Hidden: 'hidden',
  DragGhost: 'drag-ghost',
  Dragging: 'is-dragging',
  Selected: 'is-selected',
  Portrait: 'portrait',
  Stars: 'stars',
  Cost: 'cost--',
  ...GAME_CLASSES,
  // Screens
  Screen: 'screen',
  Title: 'title-screen',
  ...TITLE_CLASSES,
  Codex: 'codex',
  CodexGrid: 'codex-grid',
  CodexEntry: 'codex-entry',
  CodexLocked: 'codex-entry--locked',
  Settings: 'settings',
  SettingRow: 'setting-row',
  SliderGroup: 'setting-slider',
  SliderValue: 'setting-value',
  UnlockRow: 'unlock-row',
  End: 'end-screen',
  EndVictory: 'end-screen--victory',
  DockShop: 'dock__shop',
  GoldWrap: 'gold-wrap',
  GoldNext: 'gold-next',
  IncomeTip: 'income-tip',
  ShopTrait: 'shop-card__trait',
  ShopOwnedBadge: 'shop-card__owned',
  ShopUpgrade: 'shop-card__upgrade',
  ShopHeart: 'shop-card__heart',
  ShopPlanned: 'shop-card--planned',
  ProfileItemWrap: 'profile__item-wrap',
  ...PLANNER_CLASSES,
  BenchTraits: 'bench-slot__traits',
} as const;

export type Cls = (typeof Cls)[keyof typeof Cls];

/** Modifier class for a shop card's price tier. */
export function costClass(cost: number): string {
  return `${Cls.Cost}${cost}`;
}

/** Data attributes used for focus navigation and drag-and-drop targets. */
export const Attr = {
  Focus: 'data-focus',
  Drop: 'data-drop',
  Index: 'data-index',
  Col: 'data-col',
  Row: 'data-row',
} as const;
