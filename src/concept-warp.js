import { Curtains, Plane } from 'curtainsjs'

const vertexShader = `
precision mediump float;

attribute vec3 aVertexPosition;
attribute vec2 aTextureCoord;

uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
uniform mat4 uTextureMatrix0;

varying vec2 vTextureCoord;

void main() {
  vTextureCoord = (uTextureMatrix0 * vec4(aTextureCoord, 0.0, 1.0)).xy;
  gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
}
`

const fragmentShader = `
precision mediump float;

varying vec2 vTextureCoord;

uniform sampler2D uSampler0;
uniform vec2 uMouse;
uniform float uHover;
uniform vec2 uRadii;

float roundedMask(vec2 uv, vec2 radius) {
  vec2 r = max(radius, vec2(0.001));
  vec2 q = abs(uv - 0.5) - (0.5 - r);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - min(r.x, r.y);
  return 1.0 - smoothstep(0.0, 0.003, dist);
}

void main() {
  vec2 uv = vTextureCoord;
  vec2 to = uv - uMouse;
  float dist = length(to);
  float falloff = smoothstep(0.62, 0.0, dist);
  float ripple = sin(dist * 26.0 - uHover * 5.0) * 0.016 * uHover * falloff;
  vec2 dir = to / max(dist, 0.0001);
  uv += dir * ripple;
  uv += (uv - 0.5) * (-0.035 * uHover);
  vec4 color = texture2D(uSampler0, uv);
  color.a *= roundedMask(vTextureCoord, uRadii);
  gl_FragColor = color;
}
`

function setMouseFromEvent(plane, event) {
  const rect = plane.htmlElement.getBoundingClientRect()
  const x = (event.clientX - rect.left) / Math.max(rect.width, 1)
  const y = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1)
  plane.uniforms.uMouse.value = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]
}

function setRadii(plane) {
  const el = plane.htmlElement
  const rect = el.getBoundingClientRect()
  const radiusPx = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  plane.uniforms.uRadii.value = [
    radiusPx / Math.max(rect.width, 1),
    radiusPx / Math.max(rect.height, 1),
  ]
}

/** Desktop hover ripple on the three homepage concept thumbnails. */
export function initConceptWarp(row) {
  if (!row) return null
  const shots = [...row.querySelectorAll('.home-concept-shot')]
  if (!shots.length) return null

  let stage = row.querySelector('.home-concept-stage')
  if (!stage) {
    stage = document.createElement('div')
    stage.className = 'home-concept-stage'
    stage.setAttribute('aria-hidden', 'true')
    row.prepend(stage)
  }

  let curtains
  try {
    curtains = new Curtains({
      container: stage,
      autoRender: true,
      watchScroll: true,
      pixelRatio: Math.min(1.5, window.devicePixelRatio || 1),
      production: true,
    })
  } catch {
    return null
  }

  if (!curtains.gl) {
    try { curtains.dispose() } catch { /* ignore */ }
    stage.remove()
    return null
  }

  const planes = []
  let hoverCount = 0
  let readyCount = 0
  let failed = false

  const startDrawing = () => {
    curtains.enableDrawing()
  }

  const stopIfIdle = () => {
    if (hoverCount > 0) return
    const stillSettling = planes.some((plane) => (plane.userData.hover || 0) > 0.01)
    if (!stillSettling) curtains.disableDrawing()
  }

  const markReady = () => {
    readyCount += 1
    if (failed || readyCount < planes.length) return
    row.classList.add('is-warped')
    planes.forEach(setRadii)
    startDrawing()
    requestAnimationFrame(() => {
      requestAnimationFrame(stopIfIdle)
    })
  }

  for (const shot of shots) {
    const img = shot.querySelector('img')
    if (!img) continue

    let plane
    try {
      plane = new Plane(curtains, shot, {
        vertexShader,
        fragmentShader,
        widthSegments: 16,
        heightSegments: 16,
        watchScroll: true,
        transparent: true,
        uniforms: {
          uMouse: { name: 'uMouse', type: '2f', value: [0.5, 0.5] },
          uHover: { name: 'uHover', type: '1f', value: 0 },
          uRadii: { name: 'uRadii', type: '2f', value: [0.06, 0.08] },
        },
      })
    } catch {
      continue
    }

    if (!plane.gl) continue

    plane.userData = { hover: 0, target: 0 }

    plane.onRender(() => {
      const data = plane.userData
      data.hover += (data.target - data.hover) * 0.12
      if (Math.abs(data.target - data.hover) < 0.001) data.hover = data.target
      plane.uniforms.uHover.value = data.hover
      if (data.target === 0 && data.hover < 0.01) stopIfIdle()
    })

    plane.onError(() => {
      failed = true
    })

    plane.onReady(markReady)
    if (plane.loader?.complete) markReady()

    shot.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return
      hoverCount += 1
      plane.userData.target = 1
      setMouseFromEvent(plane, event)
      startDrawing()
    })

    shot.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return
      setMouseFromEvent(plane, event)
    })

    shot.addEventListener('pointerleave', () => {
      hoverCount = Math.max(0, hoverCount - 1)
      plane.userData.target = 0
      startDrawing()
    })

    planes.push(plane)
  }

  if (planes.length) startDrawing()

  if (!planes.length) {
    try { curtains.dispose() } catch { /* ignore */ }
    stage.remove()
    return null
  }

  const visible = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        planes.forEach((plane) => {
          plane.updatePosition()
          setRadii(plane)
        })
      } else {
        hoverCount = 0
        planes.forEach((plane) => {
          plane.userData.target = 0
          plane.userData.hover = 0
          plane.uniforms.uHover.value = 0
        })
        curtains.disableDrawing()
      }
    }
  }, { rootMargin: '20% 0px' })
  visible.observe(row)

  window.addEventListener('resize', () => {
    curtains.resize()
    planes.forEach((plane) => {
      plane.updatePosition()
      setRadii(plane)
    })
  }, { passive: true })

  return {
    curtains,
    planes,
    dispose() {
      visible.disconnect()
      try { curtains.dispose() } catch { /* ignore */ }
      row.classList.remove('is-warped')
    },
  }
}
