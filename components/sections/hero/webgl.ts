/**
 * WebGL check, kept apart from scene.ts: importing scene.ts pulls in all of three.js,
 * which must load only with the lazy 3D canvas.
 */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas")
    return !!(c.getContext("webgl2") || c.getContext("webgl"))
  } catch {
    return false
  }
}
