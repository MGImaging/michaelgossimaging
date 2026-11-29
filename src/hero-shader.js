import {
  ShaderMount,
  meshGradientFragmentShader,
  getShaderColorFromString,
  ShaderFitOptions,
  defaultObjectSizing,
} from '@paper-design/shaders'

function isLowPowerDevice() {
  try {
    const connection = navigator.connection
    if (connection?.saveData) return true
    if (connection?.effectiveType === '2g' || connection?.effectiveType === 'slow-2g') return true
    if (window.matchMedia('(prefers-reduced-data: reduce)').matches) return true
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory < 4) return true
    if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) return true
  } catch {
    /* ignore */
  }
  return false
}

function hasWebGL2() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2'))
  } catch {
    return false
  }
}

/** Slow mint/sage mesh in the dark hero. Static CSS on .hero-fx is the fallback. */
export function initHeroShader(container) {
  if (!container || isLowPowerDevice() || !hasWebGL2()) return null

  const sizing = defaultObjectSizing
  const uniforms = {
    u_colors: ['#101614', '#1a2620', '#5f8570', '#9dffc2'].map(getShaderColorFromString),
    u_colorsCount: 4,
    u_distortion: 0.5,
    u_swirl: 0.16,
    u_grainMixer: 0.22,
    u_grainOverlay: 0.4,
    u_fit: ShaderFitOptions.cover,
    u_rotation: sizing.rotation,
    u_scale: 1.2,
    u_offsetX: 0.12,
    u_offsetY: -0.04,
    u_originX: sizing.originX,
    u_originY: sizing.originY,
    u_worldWidth: sizing.worldWidth,
    u_worldHeight: sizing.worldHeight,
  }

  try {
    // ShaderMount already pauses when the canvas leaves the viewport or the tab hides.
    const shader = new ShaderMount(
      container,
      meshGradientFragmentShader,
      uniforms,
      { antialias: false, powerPreference: 'low-power' },
      0.1,
      24000,
      1,
      1920 * 900,
    )
    container.classList.add('is-live')
    return shader
  } catch {
    return null
  }
}
