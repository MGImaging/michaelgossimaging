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
 */

export const SCENE_TIMING = { IN: 0.24, OUT: 0.24, HOLD: 0.52, FIRST_HOLD: 0.5, LAST_HOLD: 0.4, TRAVEL: 34 }

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function initScenes({ dex } = {}) {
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
      tl.add(s.el, { opacity: [0, 1], y: [TRAVEL, 0], duration: IN * 1000, ease: 'out(2)', composition: 'none' }, s.inStart * 1000)
    }
    if (i < plan.length - 1) {
      tl.add(s.el, { opacity: [1, 0], y: [0, -TRAVEL], duration: OUT * 1000, ease: 'in(2)', composition: 'none' }, s.holdEnd * 1000)
    }
  })
  tl.add({ duration: 1 }, total * 1000)

  let unit = 0
  let top0 = 0
  let current = -1

  function layout() {
    unit = stage.clientHeight || window.innerHeight
    top0 = film.getBoundingClientRect().top + window.scrollY
    film.style.setProperty('--film-len', String(total + 1))
  }

  function indexAt(u) {
    for (let i = plan.length - 1; i >= 0; i--) {
      if (u >= plan[i].inStart - 1e-6) return i
    }
    return 0
  }

  function setCurrent(i) {
    if (i === current) return
    current = i
    plan.forEach((s, k) => {
      const near = Math.abs(k - i) <= 1
      s.el.style.pointerEvents = k === i ? 'auto' : 'none'
      s.el.style.willChange = near ? 'opacity, transform' : 'auto'
      s.el.classList.toggle('is-current', k === i)
      s.el.toggleAttribute('data-scene-active', k === i)
    })
    film.dataset.sceneCurrent = plan[i].id
    film.dataset.sceneIndex = String(i)
  }

  function apply() {
    const u = clamp((window.scrollY - top0) / unit, 0, total)
    tl.seek(u * 1000)
    setCurrent(indexAt(u))
    if (dex) dex.setCurrent(plan[current].dex)
  }

  let ticking = false
  function onScroll() {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => {
      ticking = false
      apply()
    })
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
        apply()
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
      apply()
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
  apply()
  window.addEventListener('scroll', onScroll, { passive: true })

  let lastUnit = unit
  let resizeTimer = 0
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      const nextUnit = stage.clientHeight || window.innerHeight
      if (Math.abs(nextUnit - lastUnit) < 1) {
        apply()
        return
      }
      const u = clamp((window.scrollY - top0) / lastUnit, 0, total)
      lastUnit = nextUnit
      layout()
      window.scrollTo(0, Math.round(top0 + u * unit))
      apply()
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
    refresh() { layout(); apply() },
  }
}
