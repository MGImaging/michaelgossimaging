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
  const still = { setProgress() {}, pause() {}, resume() {} }

  // Phones (and low power / no WebGL) use the static PNG. It is drawn once; the slow
  // drift is a compositor-only transform on an oversized layer (no repaint per frame).
  if (reduce || isPhone || isLowPowerDevice() || !hasWebGL2()) {
    if (reduce) return still
    container.classList.add('is-drift')
    let last = 1e9
    return {
      setProgress(t) {
        const y = Math.round(40 - 80 * t)
        if (y === last) return
        last = y
        container.style.transform = `translate3d(0, ${y}px, 0)`
      },
      pause() {},
      resume() {},
    }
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
    // The warp moves at 8% speed: too slow to see at 60fps. Rather than a full-screen GL
    // draw every frame, time is advanced by hand at about 12fps while idle, and the field
    // is held still while the page is being scrolled so the GPU belongs to the fades.
    const SPEED = 0.08
    const shader = new ShaderMount(
      container,
      ditheringFragmentShader,
      uniforms,
      { antialias: false, powerPreference: 'low-power' },
      0,
      0,
      1,
      800 * 450,
    )
    container.classList.add('is-live')
    shader.setFrame(0)

    let frame = 0
    let timer = 0
    let paused = false
    let lastTick = 0
    const idleTick = () => {
      if (document.hidden) return
      const now = performance.now()
      frame += (now - lastTick) * SPEED
      lastTick = now
      shader.setFrame(frame)
    }
    const startIdle = () => {
      if (timer || reduce) return
      lastTick = performance.now()
      timer = window.setInterval(idleTick, 80)
    }
    const stopIdle = () => {
      window.clearInterval(timer)
      timer = 0
    }
    startIdle()

    // Slow drift as a compositor-only transform on an oversized canvas, so scrolling never
    // re-draws the shader.
    container.classList.add('is-drift')
    let lastY = 1e9
    return {
      setProgress(t) {
        const y = Math.round(40 - 80 * t)
        if (y === lastY) return
        lastY = y
        container.style.transform = `translate3d(0, ${y}px, 0)`
      },
      pause() {
        if (paused) return
        paused = true
        stopIdle()
      },
      resume() {
        if (!paused) return
        paused = false
        startIdle()
      },
    }
  } catch {
    return still
  }
}
