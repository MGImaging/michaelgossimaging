import { createTimeline, animate } from 'animejs'

/*
 * Scene-by-scene film.
 *
 * The page is one tall track with a pinned (sticky) stage. Every scene is a
 * full-viewport layer on that stage. Scroll position is mapped to a timeline
 * measured in "units" of one viewport height of scroll. Each scene gets:
 *
 *   fade in  (IN)   ->  hold (fully visible, nothing moves)  ->  fade out (OUT)
 *
 * and the next scene's fade-in starts exactly when the previous fade-out ends,
 * so two scenes are never visible together. The timeline is an Anime.js v4
 * timeline that is seeked from the scroll position (scroll-linked, paused).
 * Scrolling down: a scene rises in from below and leaves upward.
 * Scrolling up plays the same timeline backwards: it returns from above and
 * leaves downward.
 *
 * Smoothness: the scrollbar position is only the *target*. The position that is
 * drawn chases it with a short exponential ease (see SMOOTH_TAU), driven by one
 * rAF loop that sleeps whenever the drawing has caught up.
 */

export const SCENE_TIMING = { IN: 0.28, OUT: 0.28, HOLD: 0.4, FIRST_HOLD: 0.45, LAST_HOLD: 0.4, TRAVEL: 28 }

/*
 * The drawn position chases the scroll position with this time-constant (seconds).
 * Wheel notches and iOS momentum arrive as uneven steps; the drawn position eases
 * between them so fades move at an even pace. It never decides *which* scene is
 * showing, only how far through a fade we are.
 */
export const SMOOTH_TAU = { touch: 0.07, pointer: 0.11 }

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function initScenes({ dex, field } = {}) {
  const film = document.getElementById('film')
  const stage = film && film.querySelector('.stage')
  if (!film || !stage) return null
  const scenes = [...stage.querySelectorAll(':scope > .scene')]
  if (scenes.length < 2) return null

  const { IN, OUT, HOLD, FIRST_HOLD, LAST_HOLD, TRAVEL } = SCENE_TIMING

  /* ---- plan: contiguous, non-overlapping spans, in viewport-height units ---- */
  const plan = []
  let cursor = 0
  scenes.forEach((el, i) => {
    const first = i === 0
    const last = i === scenes.length - 1
    const inStart = cursor
    const inEnd = first ? cursor : cursor + IN
    const holdEnd = inEnd + (first ? FIRST_HOLD : last ? LAST_HOLD : HOLD)
    const outEnd = last ? holdEnd : holdEnd + OUT
    plan.push({
      el,
      id: el.dataset.scene,
      dex: el.dataset.sceneDex || el.dataset.scene,
      inStart,
      inEnd,
      holdEnd,
      outEnd,
      // where a jump lands: the middle of the hold (the very top for the first scene)
      landing: first ? 0 : (inEnd + holdEnd) / 2,
    })
    cursor = outEnd
  })
  const total = cursor

  /* ---- Anime.js timeline: opacity + a small travel, nothing else ---- */
  const tl = createTimeline({ autoplay: false, defaults: { ease: 'linear' } })
  plan.forEach((s, i) => {
    if (i > 0) {
      tl.add(s.el, { opacity: [0, 1], y: [TRAVEL, 0], duration: IN * 1000, ease: 'inOutSine', composition: 'none' }, s.inStart * 1000)
    }
    if (i < plan.length - 1) {
      tl.add(s.el, { opacity: [1, 0], y: [0, -TRAVEL], duration: OUT * 1000, ease: 'inOutSine', composition: 'none' }, s.holdEnd * 1000)
    }
  })
  tl.add({ duration: 1 }, total * 1000)

  let unit = 0
  let top0 = 0
  let current = -1
  let target = 0 // scroll position in film units: where the scrollbar is
  let shown = 0 // scroll position in film units: what is drawn
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const tau = coarse ? SMOOTH_TAU.touch : SMOOTH_TAU.pointer

  // Only a scene that is really taller than the screen becomes its own scroller. Everything
  // else stays overflow: clip, so touches never land on a nested scroller (iOS chaining).
  function markTall() {
    plan.forEach((s) => {
      s.el.classList.toggle('is-tall', !s.el.classList.contains('hero') && s.el.scrollHeight > s.el.clientHeight + 2)
    })
  }

  function layout() {
    unit = stage.clientHeight || window.innerHeight
    markTall()
    top0 = film.getBoundingClientRect().top + window.scrollY
    film.style.setProperty('--film-len', String(total + 1))
  }

  function indexAt(u) {
    for (let i = plan.length - 1; i >= 0; i--) {
      if (u >= plan[i].inStart - 1e-6) return i
    }
    return 0
  }

  // Images are decoded ahead of time for the scenes either side of the current one,
  // so a fade never has to wait on a JPEG decode.
  const decoded = new WeakSet()
  function predecode(i) {
    const s = plan[i]
    if (!s) return
    s.el.querySelectorAll('img').forEach((img) => {
      if (decoded.has(img)) return
      decoded.add(img)
      if (img.loading === 'lazy') img.loading = 'eager'
      if (typeof img.decode === 'function') img.decode().catch(() => {})
    })
  }

  function setCurrent(i) {
    if (i === current) return
    current = i
    plan.forEach((s, k) => {
      const near = Math.abs(k - i) <= 1
      s.el.style.pointerEvents = k === i ? 'auto' : 'none'
      s.el.style.willChange = near ? 'opacity, transform' : ''
      s.el.classList.toggle('is-current', k === i)
      s.el.toggleAttribute('data-scene-active', k === i)
    })
    film.dataset.sceneCurrent = plan[i].id
    film.dataset.sceneIndex = String(i)
    predecode(i)
    predecode(i + 1)
    predecode(i - 1)
  }

  function render() {
    tl.seek(shown * 1000)
    setCurrent(indexAt(shown))
    if (dex) dex.setCurrent(plan[current].dex)
    if (field) field.setProgress(shown / total)
  }

  /* One rAF loop that only runs while the drawn position is still catching up. */
  let raf = 0
  let lastT = 0
  let moving = false
  let restTimer = 0

  function tick(now) {
    raf = 0
    const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000))
    lastT = now
    const gap = target - shown
    if (Math.abs(gap) < 0.0006) shown = target
    else shown += gap * (1 - Math.exp(-dt / tau))
    render()
    if (shown !== target) {
      raf = requestAnimationFrame(tick)
    } else {
      window.clearTimeout(restTimer)
      restTimer = window.setTimeout(() => {
        moving = false
        if (field) field.resume()
      }, 320)
    }
  }

  function kick() {
    if (!moving) {
      moving = true
      if (field) field.pause()
    }
    window.clearTimeout(restTimer)
    if (!raf) {
      lastT = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }

  // scrollY is read once per scroll event (before the frame's style work), never inside the draw loop.
  function readScroll() {
    target = clamp((window.scrollY - top0) / unit, 0, total)
  }

  function onScroll() {
    readScroll()
    if (target !== shown) kick()
  }

  // Draw the scroll position right now with no easing (resize, hash, cuts, first paint).
  function snap() {
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    readScroll()
    shown = target
    render()
  }

  function yFor(i) {
    return Math.round(top0 + plan[i].landing * unit)
  }

  let travel = 0
  function smoothTo(y) {
    const start = window.scrollY
    const dist = y - start
    if (Math.abs(dist) < 2) return
    const duration = clamp(Math.abs(dist) * 0.55, 520, 1100)
    const t0 = performance.now()
    const id = ++travel
    const step = (now) => {
      if (id !== travel) return
      const t = Math.min(1, (now - t0) / duration)
      window.scrollTo(0, start + dist * easeInOutCubic(t))
      if (t < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  let cutting = false
  function cutTo(y) {
    if (cutting) return
    cutting = true
    travel++
    animate(stage, {
      opacity: [1, 0],
      duration: 150,
      ease: 'in(2)',
      onComplete: () => {
        window.scrollTo(0, y)
        snap()
        animate(stage, {
          opacity: [0, 1],
          duration: 280,
          ease: 'out(2)',
          onComplete: () => {
            stage.style.opacity = ''
            cutting = false
          },
        })
      },
    })
  }

  function goTo(index, { instant = false } = {}) {
    const i = clamp(index, 0, plan.length - 1)
    const y = yFor(i)
    if (instant) {
      travel++
      window.scrollTo(0, y)
      snap()
      return
    }
    if (Math.abs(i - Math.max(0, current)) <= 1) smoothTo(y)
    else cutTo(y)
  }

  function sceneIndexOf(el) {
    if (!el) return -1
    const sceneEl = el.closest ? el.closest('.scene') : null
    return sceneEl ? scenes.indexOf(sceneEl) : -1
  }

  function goToElement(el) {
    const i = sceneIndexOf(el)
    if (i >= 0) goTo(i)
  }

  function indexOfId(id) {
    const el = document.getElementById(id)
    return sceneIndexOf(el)
  }

  /* ---- wiring ---- */
  layout()
  snap()
  window.addEventListener('scroll', onScroll, { passive: true })

  let lastUnit = unit
  let resizeTimer = 0
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      const nextUnit = stage.clientHeight || window.innerHeight
      if (Math.abs(nextUnit - lastUnit) < 1) {
        // iOS toolbar show/hide: the stage uses svh so nothing changes. Keep easing, never jump.
        markTall()
        onScroll()
        return
      }
      const u = clamp((window.scrollY - top0) / lastUnit, 0, total)
      lastUnit = nextUnit
      layout()
      window.scrollTo(0, Math.round(top0 + u * unit))
      snap()
    }, 120)
  }, { passive: true })

  // In-page links jump to a scene instead of the browser's anchor scroll.
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return
    const link = event.target.closest && event.target.closest('a[href^="#"]')
    if (!link) return
    const id = decodeURIComponent((link.getAttribute('href') || '').slice(1))
    if (!id) return
    const i = indexOfId(id)
    if (i < 0) return
    event.preventDefault()
    goTo(i)
  })

  // Keyboard users who Tab into a scene that is not showing bring it on stage.
  stage.addEventListener('focusin', (event) => {
    const i = sceneIndexOf(event.target)
    if (i >= 0 && i !== current) goTo(i, { instant: true })
  })

  if (location.hash && location.hash.length > 1) {
    const i = indexOfId(decodeURIComponent(location.hash.slice(1)))
    if (i > 0) window.requestAnimationFrame(() => goTo(i, { instant: true }))
  }

  document.documentElement.classList.add('scenes-ready')

  return {
    goTo,
    goToElement,
    indexOfId,
    plan,
    total,
    get current() { return current },
    get unit() { return unit },
    // drawn position in pixels of scroll (what is on screen), and the scrollbar target
    get applied() { return shown * unit },
    get targetPx() { return target * unit },
    refresh() { layout(); snap() },
  }
}
