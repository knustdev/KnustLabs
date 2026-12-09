interface ProbeContext {
  getExtension?(name: string): { loseContext(): void } | null;
}

export function detectWebGL(createCanvas: () => { getContext(id: string): unknown }): boolean {
  try {
    const canvas = createCanvas();
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as ProbeContext | null;
    if (!gl) return false;
    // Release the probe context so it does not count against the browser's context limit.
    gl.getExtension?.('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export interface RenderEnv {
  webgl: boolean;
  reducedMotion: boolean;
  saveData: boolean;
}

/**
 * saveData is handled by chooseQuality (low tier), not by disabling 3D. Reduced motion keeps the 3D head as a
 * gentle loop (HoloFace.setGentle: halved head motion, no orbit, scan or flicker): many Windows setups report it,
 * and the SVG fallback is not the product.
 */
export function shouldRender3D({ webgl }: RenderEnv): boolean {
  return webgl;
}
