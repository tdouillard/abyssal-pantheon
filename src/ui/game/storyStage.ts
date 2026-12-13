// Scene stage: the framed pixel plate with marine snow over it, and the title plate (title, zone and beat pips) over the top-left corner.
import { STORY_MOTES } from '../../config/storyVignette';
import { t } from '../../i18n';
import { Cls } from '../classes';
import { h } from '../dom';
import { startMotes } from './storyMotes';

export interface StageView {
  readonly plateUrl: string;
  readonly title: string;
  readonly zone: string;
  /** 0-based index of the beat on show. */
  readonly beat: number;
  readonly beats: number;
  /** False under reduced motion: the snow draws one still frame. */
  readonly animate: boolean;
}

function pips(view: StageView): HTMLElement {
  const dots = Array.from({ length: view.beats }, (_, index) => h('span', { cls: [Cls.StoryPip, index <= view.beat && Cls.StoryPipOn] }));
  return h('span', { cls: Cls.StoryPips, attrs: { role: 'img', 'aria-label': t('story.beatPips', { n: view.beat + 1, total: view.beats }) } }, ...dots);
}

/** The scene plate, its snow and its title plate. The plate covers the stage and keeps its pixels. */
export function storyStage(view: StageView): HTMLElement {
  const plate = h('img', { cls: Cls.StoryPlate, attrs: { src: view.plateUrl, alt: '', draggable: 'false' } });
  const motes = h('canvas', { cls: Cls.StoryMotes, attrs: { 'aria-hidden': 'true' } });
  startMotes(motes, STORY_MOTES.colour, view.animate);
  const title = h('div', { cls: Cls.StoryTitlePlate }, h('h2', { cls: Cls.StoryTitle, text: view.title }), h('p', { cls: Cls.StoryZone, text: view.zone }), pips(view));
  return h('figure', { cls: Cls.StoryStage }, plate, motes, title);
}
