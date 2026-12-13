// Browser side of the art export: paints every backdrop and boss with the real generators and prints PNG data URLs as JSON.
import { NATIVE, PARALLAX } from '../../src/config/art';
import { createContent } from '../../src/data/content';
import { paintBossArena } from '../../src/render/boss';
import { paintBackdrop } from '../../src/render/pixel/backdrop/paintBackdrop';

const content = createContent();
const out: Record<string, string> = {};
const margin = PARALLAX.near * 2;

for (const world of content.worlds.all()) {
  const backdrop = paintBackdrop(world, NATIVE.width + margin, NATIVE.height + margin);
  out[`backgrounds/${world.id}-far`] = backdrop.far.toDataURL('image/png');
  out[`backgrounds/${world.id}-near`] = backdrop.near.toDataURL('image/png');
}
for (const boss of content.bosses.all()) {
  const arena = paintBossArena(boss, NATIVE.width, NATIVE.height);
  out[`bosses/${boss.id}-back`] = arena.back.toDataURL('image/png');
  out[`bosses/${boss.id}-body`] = arena.body.toDataURL('image/png');
  out[`bosses/${boss.id}-glow`] = arena.glow.toDataURL('image/png');
}
const target = document.getElementById('result');
if (target) target.textContent = JSON.stringify(out);
