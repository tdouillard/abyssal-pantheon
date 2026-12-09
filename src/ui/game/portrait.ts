// Speaker portrait element: the generated 24x24 pixels, scaled by whole numbers with nearest-neighbour, framed in the speaker's accent.
import type { SpeakerDef } from '../../core/content/story';
import { t, text } from '../../i18n';
import { portraitUrl } from '../../render/pixel/portrait';
import { Cls } from '../classes';
import { h } from '../dom';

/** Frame colour variable read by the portrait CSS. */
const FRAME_VAR = '--portrait-frame';

/** Portrait box for a speaker; `small` is the backlog size. */
export function portraitEl(speaker: SpeakerDef, small = false): HTMLElement {
  const name = text.speaker(speaker.id) ?? speaker.id;
  const img = h('img', { attrs: { src: portraitUrl(speaker.id), alt: '', draggable: 'false' } });
  return h('div', { cls: [Cls.StoryPortrait, small && Cls.StoryPortraitSmall], attrs: { role: 'img', 'aria-label': t('story.portrait', { name }) }, vars: { [FRAME_VAR]: `var(${speaker.accent})` } }, img);
}
