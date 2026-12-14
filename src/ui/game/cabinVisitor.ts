// Turns a story visitor into the hub's view of them: the cloak tint follows the speaker's accent colour.
import { AccentToken } from '../../core/content/story';
import type { StoryVisitor } from '../../core/run/visitors';
import { VisitorTint, type HubVisitor } from '../../render/hub/types';

const TINT: Readonly<Record<AccentToken, VisitorTint>> = {
  [AccentToken.Brass]: VisitorTint.Brass,
  [AccentToken.Rune]: VisitorTint.Glow,
  [AccentToken.ZoneA]: VisitorTint.Coral,
  [AccentToken.ZoneB]: VisitorTint.Cloth,
};

/** The visitor as the hub draws them. */
export function hubVisitorOf(visitor: StoryVisitor): HubVisitor {
  return { tint: TINT[visitor.accent] };
}
