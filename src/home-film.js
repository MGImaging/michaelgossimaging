import { animate, stagger, splitText, createDrawable, utils } from 'animejs'
import { initPixelField } from './pixel-field.js'
import { initRolodex } from './rolodex.js'

function canHoverDesktop() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function scrollToSection(el, reduce) {
  if (!el) return
  const top = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY))
  if (reduce) {
    window.scrollTo(0, top)
    return
  }
  const start = window.scrollY
  const dist = top - start
  if (Math.abs(dist) < 2) return
  const duration = Math.min(1400, Math.max(700, Math.abs(dist) * 0.35))
  const t0 = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - t0) / duration)
    window.scrollTo(0, start + dist * easeInOutCubic(t))
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

function initHeroIntro() {
  const hero = document.querySelector('.hero h1')
  const lines = document.querySelectorAll('.logo-lockup .line')

  if (lines.length && createDrawable) {
    lines.forEach((line) => {
      try {
        const drawable = createDrawable(line)
        utils.set(drawable, { draw: '0 0' })
        animate(drawable, { draw: '0 1', duration: 1100, ease: 'inOut(2)' })
      } catch {
        /* leave the stroke visible */
      }
    })
  }

  if (!hero || !splitText) return
  const fallback = window.setTimeout(() => {
    hero.classList.add('is-static')
  }, 800)
  try {
    const split = splitText(hero, { chars: false, words: { wrap: 'clip' } })
    window.clearTimeout(fallback)
    hero.classList.add('is-split')
    hero.classList.remove('is-static')
    const words = split.words || []
    if (words.length) {
      utils.set(words, { y: '110%' })
      animate(words, {
        y: '0%',
        duration: 860,
        delay: stagger(50, { start: 160 }),
        ease: 'out(3)',
      })
    }
  } catch {
    window.clearTimeout(fallback)
    hero.classList.add('is-static')
  }
}

function filmState(rect, vh, atEnd) {
  const mid = vh * 0.5
  const top = rect.top
  const bottom = rect.bottom
  const center = top + (bottom - top) / 2
  if (bottom <= 0 || top >= vh) {
    const leavingUp = bottom <= 0
    return { opacity: 0, y: leavingUp ? -40 : 40, dist: Math.abs(center - mid) + vh }
  }
  const stageTop = vh * 0.18
  const stageBottom = vh * 0.82
  const intersectsStage = bottom > stageTop && top < stageBottom
  const coversMid = top <= mid && bottom >= mid
  if (coversMid || (atEnd && bottom > vh * 0.16 && top < vh)) {
    return { opacity: 1, y: 0, dist: 0, pin: true }
  }
  if (intersectsStage) {
    const visible = Math.min(bottom, stageBottom) - Math.max(top, stageTop)
    if (visible >= vh * 0.22) return { opacity: 1, y: 0, dist: Math.abs(center - mid), pin: true }
  }

  const leavingUp = bottom < mid
  const dist = leavingUp ? mid - bottom : top - mid
  const range = vh * 0.7
  const t = Math.min(1, Math.max(0, dist / range))
  const ease = t * t * (3 - 2 * t)
  return {
    opacity: Math.max(0, 1 - ease),
    y: (leavingUp ? -1 : 1) * 40 * ease,
    dist: Math.abs(center - mid),
    pin: false,
  }
}

function initFilmScroll(dex) {
  const blocks = [...document.querySelectorAll('[data-film]')]
  if (!blocks.length) return

  const sectionIds = (dex?.sections || []).map((s) => s.id)

  const apply = () => {
    const vh = window.innerHeight
    const max = document.documentElement.scrollHeight - vh
    const atEnd = window.scrollY >= max - 4
    let currentId = sectionIds[0] || 'top'
    let best = Infinity
    let pin = null
    const states = []

    for (const block of blocks) {
      const rect = block.getBoundingClientRect()
      const state = filmState(rect, vh, atEnd)
      states.push({ block, rect, state })
      const id = block.getAttribute('data-film-section') || block.closest('[id]')?.id
      if (id && sectionIds.includes(id) && state.dist < best && rect.bottom > 0 && rect.top < vh) {
        best = state.dist
        currentId = id
        pin = block
      } else if (!pin && rect.bottom > 0 && rect.top < vh && state.dist < best) {
        best = state.dist
        pin = block
      }
    }

    // Always keep the closest in-view block fully readable so the stage never goes blank.
    for (const { block, state } of states) {
      const live = block === pin ? { opacity: 1, y: 0 } : state
      block.style.opacity = String(live.opacity)
      block.style.transform = `translate3d(0, ${live.y}px, 0)`
    }
    dex?.setCurrent(currentId)
  }

  let ticking = false
  const onScroll = () => {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => {
      ticking = false
      apply()
    })
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  apply()

  document.querySelectorAll('form input, form textarea, form button').forEach((el) => {
    el.addEventListener('focusin', () => {
      const block = el.closest('[data-film]')
      if (!block) return
      block.style.opacity = '1'
      block.style.transform = 'translate3d(0, 0, 0)'
    })
  })
}

function initShotParallax() {
  const shots = [...document.querySelectorAll('.shot-frame img')]
  if (!shots.length) return
  const apply = () => {
    const vh = window.innerHeight
    for (const img of shots) {
      const frame = img.closest('.shot')
      if (!frame) continue
      const rect = frame.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > vh) continue
      const t = (rect.top + rect.height / 2 - vh / 2) / vh
      img.style.transform = `translate3d(0, ${(-t * 8).toFixed(2)}%, 0) scale(1.08)`
    }
  }
  let ticking = false
  window.addEventListener('scroll', () => {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => { ticking = false; apply() })
  }, { passive: true })
  apply()
}

function initConceptHover() {
  if (!canHoverDesktop()) return
  const row = document.querySelector('.home-concept-row')
  if (!row) return
  const lazy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      lazy.disconnect()
      import('./concept-warp.js')
        .then((mod) => { mod.initConceptWarp(row) })
        .catch(() => {})
    }
  }, { rootMargin: '25% 0px' })
  lazy.observe(row)
}

export function initHomeFilm() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  initPixelField(document.querySelector('.pixel-field'), { reduce })

  const dex = initRolodex({
    reduce,
    scrollToSection: (el) => scrollToSection(el, reduce),
  })

  if (reduce) return

  document.documentElement.classList.add('is-film')
  initHeroIntro()
  initFilmScroll(dex)
  initShotParallax()
  initConceptHover()
}
