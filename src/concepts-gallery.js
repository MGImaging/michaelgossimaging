import './main.js'
import { CONCEPTS, conceptGridHtml } from './concepts-data.js'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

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
  video.dataset.loaded = '1'
  video.load()
}

function playVideo(video) {
  if (!video) return
  loadVideo(video)
  const start = () => {
    video.play().catch(() => {})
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

function showMeta(card) {
  const meta = card.querySelector('.concept-meta')
  const view = card.querySelector('.concept-view')
  const lines = card.querySelectorAll('.concept-line > *')
  if (!meta) return
  if (card._metaTl) card._metaTl.kill()
  const tl = gsap.timeline()
  tl.fromTo(meta, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, ease: 'power3.out' }, 0)
  if (view) {
    tl.fromTo(view, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' }, 0.04)
  }
  lines.forEach((el, i) => {
    tl.fromTo(el, { yPercent: 120 }, { yPercent: 0, duration: 0.7, ease: 'power3.out' }, 0.1 + i * 0.07)
  })
  card._metaTl = tl
}

function hideMeta(card) {
  const meta = card.querySelector('.concept-meta')
  if (card._metaTl) card._metaTl.kill()
  if (!meta) return
  card._metaTl = gsap.to(meta, { autoAlpha: 0, duration: 0.28, ease: 'power2.out' })
}

if (motionOn && cards.length) {
  gsap.registerPlugin(ScrollTrigger)
  document.documentElement.classList.add('has-tile-previews')

  const nearby = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        loadVideo(entry.target.querySelector('.concept-preview'))
      }
    }
  }, { rootMargin: '40% 0px 40% 0px' })

  for (const card of cards) {
    const video = card.querySelector('.concept-preview')
    if (video) nearby.observe(card)

    if (canHover) {
      card.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'touch') return
        card.classList.add('is-playing')
        playVideo(video)
        showMeta(card)
      })
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-playing')
        pauseVideo(video, { reset: true })
        hideMeta(card)
      })
      card.addEventListener('focus', () => {
        card.classList.add('is-playing')
        playVideo(video)
        showMeta(card)
      })
      card.addEventListener('blur', () => {
        card.classList.remove('is-playing')
        pauseVideo(video, { reset: true })
        hideMeta(card)
      })
    } else if (video) {
      ScrollTrigger.create({
        trigger: card,
        start: 'top 85%',
        end: 'bottom 15%',
        scrub: 0.65,
        onEnter: () => {
          loadVideo(video)
          card.classList.add('is-scrubbing')
        },
        onEnterBack: () => {
          loadVideo(video)
          card.classList.add('is-scrubbing')
        },
        onLeave: () => {
          card.classList.remove('is-scrubbing')
          pauseVideo(video)
        },
        onLeaveBack: () => {
          card.classList.remove('is-scrubbing')
          pauseVideo(video)
        },
        onUpdate: (self) => {
          if (!video.duration) return
          video.currentTime = self.progress * video.duration
        },
      })
    }
  }
}
