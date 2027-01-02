export type RendererType = 'hardware' | 'software' | 'unknown';
export type WebGlContextState = 'starting' | 'active' | 'lost' | 'unsupported' | 'error';

export interface RendererDetails {
  readonly type: RendererType;
  readonly name: string;
}

export function classifyRenderer(name: string, unmasked: boolean): RendererType {
  if (/swiftshader|llvmpipe|softpipe|software|basic render(?: driver)?|lavapipe|swrast|warp rasterizer/i.test(name)) return 'software';
  if (unmasked && /\b(adreno|mali|powervr|geforce|quadro|radeon|tegra|intel\(r\).*graphics|intel\s+(?:iris|arc|uhd|hd graphics)|apple (?:m\d|a\d|gpu)|xclipse|vivante|videocore)\b/i.test(name)) return 'hardware';
  return 'unknown';
}

export function readRendererDetails(gl: WebGLRenderingContext | WebGL2RenderingContext): RendererDetails {
  try {
    const extension = gl.getExtension('WEBGL_debug_renderer_info');
    const name = extension && gl.getParameter(extension.UNMASKED_RENDERER_WEBGL);
    if (typeof name === 'string' && name.trim()) return { name, type: classifyRenderer(name, true) };
  } catch {
    // Restricted renderer strings are not evidence of hardware acceleration.
  }
  const masked = gl.getParameter(gl.RENDERER);
  const name = typeof masked === 'string' && masked.trim() ? masked : 'Renderer unavailable';
  return { name, type: classifyRenderer(name, false) };
}

/** Ownership belongs to the mounted renderer, rather than the retry button or its parent. */
export function observeWebGlContext(
  canvas: EventTarget, onState: (state: 'lost' | 'active') => void, isLost: () => boolean,
): () => void {
  const lost = (event: Event) => { event.preventDefault(); onState('lost'); };
  const restored = () => { if (!isLost()) onState('active'); };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return () => {
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
  };
}
