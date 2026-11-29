import './main.js'
import { CONCEPTS, conceptGridHtml } from './concepts-data.js'
import gsap from 'gsap'

const grid = document.getElementById('gallery-grid')
if (grid && grid.childElementCount === 0) {
  grid.innerHTML = conceptGridHtml(CONCEPTS)
}

const motionOn = document.documentElement.classList.contains('motion')
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
const cards = [...document.querySelectorAll('.concept-card')]

function loadVideo(video) {
  if (!video || video.dataset.loaded === '1') return
  const src = video.dataset.src
  if (!src) return
  video.src = src
  video.preload = 'auto'
  video.dataset.loaded = '1'
  video.load()
}

function playVideo(video) {
  if (!video) return
  loadVideo(video)
  const start = () => {
    const play = video.play()
    if (play && typeof play.catch === 'function') play.catch(() => {})
  }
  if (video.readyState >= 2) start()
  else video.addEventListener('canplay', start, { once: true })
}

function pauseVideo(video, { reset = false } = {}) {
  if (!video) return
  video.pause()
  if (reset) {
    try { video.currentTime = 0 } catch { /* ignore */ }
  }
}

function warmVideo(video) {
  if (!video) return
  loadVideo(video)
  const prime = () => {
    if (video.readyState < 2) return
    try { video.currentTime = 0 } catch { /* ignore */ }
  }
  if (video.readyState >= 2) prime()
  else video.addEventListener('loadeddata', prime, { once: true })
}

function videoOf(card) {
  return card?.querySelector('.concept-preview')
}

let activeCard = null

function activeVideo() {
  return videoOf(activeCard)
}

function ensureMetaTimeline(card) {
  if (card._metaTl) return card._metaTl
  const meta = card.querySelector('.concept-meta')
  const view = card.querySelector('.concept-view')
  const lines = card.querySelectorAll('.concept-line > *')
  if (!meta) return null
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
  tl.fromTo(meta, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0)
  if (view) {
    tl.fromTo(view, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45 }, 0.04)
  }
  lines.forEach((el, i) => {
    tl.fromTo(el, { yPercent: 120 }, { yPercent: 0, duration: 0.7 }, 0.1 + i * 0.07)
  })
  card._metaTl = tl
  return tl
}

function showMeta(card) {
  const tl = ensureMetaTimeline(card)
  if (tl) tl.play()
}

function hideMeta(card) {
  if (card._metaTl) card._metaTl.reverse()
}

function activateCard(card) {
  if (!card || activeCard === card) return
  if (activeCard) deactivateCard(activeCard)
  activeCard = card
  card.classList.add('is-playing')
  playVideo(videoOf(card))
  if (canHover) showMeta(card)
}

function deactivateCard(card) {
  if (!card) return
  const video = videoOf(card)
  card.classList.remove('is-playing')
  if (canHover) hideMeta(card)
  pauseVideo(video, { reset: false })
  if (video && canHover) {
    const token = (card._resetToken || 0) + 1
    card._resetToken = token
    window.setTimeout(() => {
      if (card._resetToken !== token || activeCard === card) return
      try { video.currentTime = 0 } catch { /* ignore */ }
    }, 400)
  }
  if (activeCard === card) activeCard = null
}

if (motionOn && cards.length) {
  document.documentElement.classList.add('has-tile-previews')

  const nearby = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const video = videoOf(entry.target)
      if (canHover) warmVideo(video)
      else loadVideo(video)
    }
  }, { rootMargin: '40% 0px 40% 0px' })

  for (const card of cards) {
    if (videoOf(card)) nearby.observe(card)
  }

  if (canHover) {
    for (const card of cards) {
      card.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'touch') return
        activateCard(card)
      })
      card.addEventListener('pointerleave', () => {
        if (activeCard === card) deactivateCard(card)
      })
      card.addEventListener('focus', () => activateCard(card))
      card.addEventListener('blur', () => {
        if (activeCard === card) deactivateCard(card)
      })
    }
  } else {
    const ratios = new Map()
    const visible = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        ratios.set(entry.target, entry.intersectionRatio)
      }
      let best = null
      let bestRatio = 0.55
      for (const card of cards) {
        const ratio = ratios.get(card) || 0
        if (ratio > bestRatio) {
          bestRatio = ratio
          best = card
        }
      }
      if (best) activateCard(best)
      else if (activeCard) deactivateCard(activeCard)
    }, {
      threshold: [0, 0.25, 0.4, 0.55, 0.7, 0.85, 1],
      rootMargin: '-8% 0px -12% 0px',
    })

    for (const card of cards) {
      if (videoOf(card)) visible.observe(card)
    }
  }
}
