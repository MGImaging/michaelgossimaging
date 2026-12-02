import { animate, stagger, splitText, createDrawable, utils } from 'animejs'
import { initPixelField } from './pixel-field.js'
import { initRolodex } from './rolodex.js'
import { initScenes } from './scenes.js'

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

function initStackedTracking(dex) {
  // Reduced motion / fallback: normal stacked page. Keep the rolodex on the section in view.
  const sections = [...document.querySelectorAll('.scene[data-scene-dex]')]
  if (!sections.length || !dex) return
  let ticking = false
  const apply = () => {
    const mid = window.innerHeight * 0.4
    let best = sections[0]
    for (const el of sections) {
      const rect = el.getBoundingClientRect()
      if (rect.top <= mid) best = el
    }
    dex.setCurrent(best.dataset.sceneDex)
  }
  window.addEventListener('scroll', () => {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => { ticking = false; apply() })
  }, { passive: true })
  apply()
}

export function initHomeFilm() {
  const root = document.documentElement
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const field = initPixelField(document.querySelector('.pixel-field'), { reduce })

  let film = null
  const dex = initRolodex({
    reduce,
    scrollToSection: (el) => {
      if (film) film.goToElement(el)
      else scrollToSection(el, reduce)
    },
  })

  if (reduce || !root.classList.contains('has-scenes')) {
    root.classList.remove('has-scenes')
    initStackedTracking(dex)
    if (!reduce) { initHeroIntro(); initConceptHover() }
    return
  }

  try {
    film = initScenes({ dex, field })
  } catch (error) {
    film = null
  }
  if (!film) {
    // Never leave a half-built stage: fall back to the plain stacked page.
    root.classList.remove('has-scenes')
    initStackedTracking(dex)
    initHeroIntro()
    initConceptHover()
    return
  }

  initHeroIntro()
  initConceptHover()
  window.__mgiFilm = film
}
