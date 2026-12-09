// Pure depth-fog layout: flat horizontal bands, thickest at the far (top) edge and thin behind the board.
import { FOG } from '../../config/postfx';

export interface FogBand {
  readonly y: number;
  readonly height: number;
  readonly alpha: number;
}

/** Bands top to bottom. Deeper zones keep more fog; the bottom share (board area) is thinned. */
export function fogBands(height: number, depth: number): FogBand[] {
  const strength = FOG.maxAlpha * (FOG.depthFloor + (1 - FOG.depthFloor) * Math.min(1, Math.max(0, depth)));
  const bandHeight = Math.ceil(height / FOG.bands);
  const nearFrom = height * (1 - FOG.nearShare);
  return Array.from({ length: FOG.bands }, (_, i) => {
    const y = i * bandHeight;
    const near = y + bandHeight > nearFrom ? FOG.nearScale : 1;
    return { y, height: Math.min(bandHeight, height - y), alpha: (strength * (FOG.bands - i)) / FOG.bands * near };
  });
}
