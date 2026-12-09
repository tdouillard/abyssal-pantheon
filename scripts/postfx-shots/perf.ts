// Perf probe for the harness: counts GL draw calls and times the JS side of each frame (window.perf).
import type { Scene } from '../../src/render/scene';

interface Frame {
  js: number;
  draws: number;
  heap: number;
  renderMs: number;
  renders: number;
  at: number;
}

export function installPerfProbe(scene: Scene): void {
  const gl = (scene.app.renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  let draws = 0;
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
    const original = gl[name].bind(gl) as (...args: unknown[]) => void;
    (gl as unknown as Record<string, unknown>)[name] = (...args: unknown[]): void => {
      draws++;
      original(...args);
    };
  }
  const frames: Frame[] = [];
  let start = 0;
  let renderMs = 0;
  let renders = 0;
  const renderer = scene.app.renderer;
  const render = renderer.render.bind(renderer) as (options: unknown) => void;
  (renderer as unknown as { render: (options: unknown) => void }).render = (options: unknown): void => {
    const t = performance.now();
    render(options);
    renderMs += performance.now() - t;
    renders++;
  };
  // Priority bounds: the first and last ticker listeners bracket scene.update (the whole JS frame).
  scene.app.ticker.add(() => ((start = performance.now()), (draws = 0), (renderMs = 0), (renders = 0)), undefined, 100);
  scene.app.ticker.add(
    () => {
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      frames.push({ js: performance.now() - start, draws, heap: mem?.usedJSHeapSize ?? 0, renderMs, renders, at: start });
    },
    undefined,
    -100,
  );
  Object.assign(window, { perf: { frames, reset: (): void => void (frames.length = 0) } });
}
