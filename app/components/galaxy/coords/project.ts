export function worldToScreen(
  pos: { x: number; y: number; z: number },
  _viewProj: Float32Array,
  viewport: { width: number; height: number },
) {
  // Minimal placeholder; not projecting
  return { x: viewport.width / 2, y: viewport.height / 2 };
}

