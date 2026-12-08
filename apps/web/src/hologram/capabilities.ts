export function detectWebGL(createCanvas: () => { getContext(id: string): unknown }): boolean {
  try {
    const canvas = createCanvas();
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export interface RenderEnv {
  webgl: boolean;
  reducedMotion: boolean;
  saveData: boolean;
}

/** saveData is handled by chooseQuality (low tier), not by disabling 3D. */
export function shouldRender3D({ webgl, reducedMotion }: RenderEnv): boolean {
  return webgl && !reducedMotion;
}
