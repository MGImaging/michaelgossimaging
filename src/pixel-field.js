import {
  ShaderMount,
  ditheringFragmentShader,
  getShaderColorFromString,
  ShaderFitOptions,
  defaultPatternSizing,
  DitheringShapes,
  DitheringTypes,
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

/**
 * Full-page mint/sage Bayer dither on ink.
 * ShaderMount already pauses when the canvas leaves the viewport or the tab hides.
 * Reduced motion, low power, or no WebGL keep the static PNG fallback in CSS.
 */
export function initPixelField(container, { reduce = false } = {}) {
  if (!container) return null
  const isPhone = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches
  // Phones use the static PNG (shifted on scroll) so the film stays at 60fps.
  if (reduce || isPhone || isLowPowerDevice() || !hasWebGL2()) {
    if (!reduce) {
      let ticking = false
      const drift = () => {
        ticking = false
        const max = document.documentElement.scrollHeight - window.innerHeight
        const t = max > 0 ? window.scrollY / max : 0
        container.style.backgroundPosition = `${50 + t * 8}% ${50 + t * 24}%`
      }
      window.addEventListener('scroll', () => {
        if (ticking) return
        ticking = true
        requestAnimationFrame(drift)
      }, { passive: true })
    }
    return null
  }

  const sizing = defaultPatternSizing
  const uniforms = {
    u_colorBack: getShaderColorFromString('#101614'),
    u_colorFront: getShaderColorFromString('#9dffc2'),
    u_shape: DitheringShapes.warp,
    u_type: DitheringTypes['8x8'],
    u_pxSize: 3.2,
    u_fit: ShaderFitOptions.cover,
    u_rotation: sizing.rotation ?? 0,
    u_scale: 1.15,
    u_offsetX: 0,
    u_offsetY: 0,
    u_originX: sizing.originX,
    u_originY: sizing.originY,
    u_worldWidth: sizing.worldWidth,
    u_worldHeight: sizing.worldHeight,
  }

  try {
    const shader = new ShaderMount(
      container,
      ditheringFragmentShader,
      uniforms,
      { antialias: false, powerPreference: 'low-power' },
      0.08,
      0,
      1,
      800 * 450,
    )
    container.classList.add('is-live')

    let ticking = false
    const drift = () => {
      ticking = false
      const max = document.documentElement.scrollHeight - window.innerHeight
      const t = max > 0 ? window.scrollY / max : 0
      shader.setUniforms({
        u_offsetY: t * 0.42,
        u_offsetX: t * 0.08,
      })
    }
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(drift)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    drift()
    return shader
  } catch {
    return null
  }
}
