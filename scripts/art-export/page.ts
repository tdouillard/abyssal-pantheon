// Browser side of the art export: paints every backdrop and boss with the real generators and prints PNG data URLs as JSON.
import { BOSS_ART_HEIGHT, BOSS_COLORS, NATIVE, PARALLAX } from '../../src/config/art';
import { createContent } from '../../src/data/content';
import { paintBossArt } from '../../src/render/paint/bossArt';
import { paintBackdrop } from '../../src/render/pixel/backdrop/paintBackdrop';
import { quantize } from '../../src/render/pixel/backdrop/quantize';

const content = createContent();
const out: Record<string, string> = {};
const margin = PARALLAX.near * 2;

for (const world of content.worlds.all()) {
  const backdrop = paintBackdrop(world, NATIVE.width + margin, NATIVE.height + margin);
  out[`backgrounds/${world.id}-far`] = backdrop.far.toDataURL('image/png');
  out[`backgrounds/${world.id}-near`] = backdrop.near.toDataURL('image/png');
}
for (const boss of content.bosses.all()) {
  const canvas = paintBossArt(boss, NATIVE.width, Math.round(NATIVE.height * BOSS_ART_HEIGHT));
  const ctx = canvas.getContext('2d');
  if (ctx) quantize(ctx, BOSS_COLORS);
  out[`bosses/${boss.id}`] = canvas.toDataURL('image/png');
}
const target = document.getElementById('result');
if (target) target.textContent = JSON.stringify(out);
