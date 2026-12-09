// Creates a unit's view once per key and adds it to the units layer, so the plan and combat share views.
import type { Content } from '../core/content';
import type { Scene } from './scene';
import { UnitView } from './unitView';

/** Returns the view stored under `key`, creating and parenting it on first use. */
export function ensureUnitView(
  views: Map<string, UnitView>,
  scene: Scene,
  content: Content,
  key: string,
  defId: string,
  enemy: boolean,
  star: number,
): UnitView {
  let view = views.get(key);
  if (!view) {
    const def = content.units.get(defId);
    const traits = def.traits.map((id) => content.traits.get(id));
    view = new UnitView(scene, def, enemy, star, traits);
    views.set(key, view);
    scene.units.addChild(view.container);
  }
  return view;
}
