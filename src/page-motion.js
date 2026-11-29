const fontsReady = document.fonts?.ready ?? Promise.resolve()

function canHoverDesktop() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function supportsScrollTimeline() {
  try {
    return CSS.supports('animation-timeline', 'scroll()') || CSS.supports('animation-timeline: scroll()')
  } catch {
    return false
  }
}

export function initScrollProgress(gsap, ScrollTrigger) {
  const bar = document.querySelector('.scroll-progress')
  if (!bar) return
  if (supportsScrollTimeline()) {
    document.documentElement.classList.add('has-scroll-timeline')
    return
  }
  document.documentElement.classList.add('js-progress')
  gsap.set(bar, { scaleX: 0, transformOrigin: 'left center' })
  gsap.to(bar, {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: {
      start: 0,
      end: 'max',
      scrub: 0.15,
      invalidateOnRefresh: true,
    },
  })
}

function addSectionRules() {
  document.querySelectorAll('.section-head').forEach((head) => {
    if (head.querySelector('.section-rule')) return
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('class', 'section-rule')
    svg.setAttribute('viewBox', '0 0 120 2')
    svg.setAttribute('preserveAspectRatio', 'none')
    svg.setAttribute('aria-hidden', 'true')
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    line.setAttribute('pathLength', '100')
    line.setAttribute('x1', '0')
    line.setAttribute('y1', '1')
    line.setAttribute('x2', '120')
    line.setAttribute('y2', '1')
    svg.append(line)
    const kicker = head.querySelector('.kicker')
    if (kicker) kicker.after(svg)
    else head.prepend(svg)
  })
}

function initLogoDraw(gsap) {
  const lines = document.querySelectorAll('.logo .line')
  if (!lines.length) return
  document.documentElement.classList.add('js-draw')
  gsap.fromTo(lines, { drawSVG: '0%' }, {
    drawSVG: '100%',
    duration: 1,
    ease: 'power2.inOut',
  })
}

function initHeroSplit(gsap, SplitText) {
  const hero = document.querySelector('.hero h1')
  if (!hero) return
  const fallback = window.setTimeout(() => {
    if (!hero.classList.contains('is-split')) hero.classList.add('is-static')
  }, 700)

  SplitText.create(hero, {
    type: 'words',
    mask: 'words',
    aria: 'auto',
    smartWrap: true,
    autoSplit: true,
    onSplit(self) {
      window.clearTimeout(fallback)
      hero.classList.add('is-split')
      hero.classList.remove('is-static')
      return gsap.from(self.words, {
        yPercent: 110,
        duration: 0.9,
        stagger: 0.05,
        ease: 'power3.out',
        delay: 0.18,
      })
    },
  })
}

function initTitleSplits(gsap, ScrollTrigger, SplitText) {
  document.querySelectorAll('.section-head h2').forEach((title) => {
    const head = title.closest('.section-head')
    if (!head) return
    if (head.hasAttribute('data-reveal')) head.removeAttribute('data-reveal')

    const split = SplitText.create(title, {
      type: 'words',
      mask: 'words',
      aria: 'auto',
      smartWrap: true,
    })

    const rule = head.querySelector('.section-rule line')
    const rest = [...head.children].filter((el) => el !== title && !el.classList.contains('section-rule'))
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: head,
        start: 'top 88%',
        once: true,
      },
    })
    if (rule) {
      tl.fromTo(rule, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.7, ease: 'power2.out' }, 0)
    }
    if (rest.length) {
      tl.from(rest, { y: 14, autoAlpha: 0, duration: 0.55, stagger: 0.06, ease: 'power3.out' }, 0.08)
    }
    if (split.words.length) {
      tl.from(split.words, { yPercent: 110, duration: 0.8, stagger: 0.04, ease: 'power3.out' }, 0.12)
    }
  })
}

function initPriceCard(gsap, ScrollTrigger) {
  const card = document.querySelector('.price-card-main')
  if (!card) return
  card.removeAttribute('data-reveal')

  const amount = card.querySelector('.amount')
  if (amount) amount.classList.add('is-masked')

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: card,
      start: 'top 88%',
      once: true,
    },
  })
  tl.from(card, {
    y: 40,
    autoAlpha: 0,
    scale: 0.985,
    duration: 0.95,
    ease: 'power3.out',
    transformOrigin: '50% 100%',
  })
  const sum = card.querySelector('.sum')
  const once = card.querySelector('.once')
  if (sum) {
    tl.from(sum, { yPercent: 80, duration: 0.8, ease: 'power3.out' }, 0.16)
  }
  if (once) {
    tl.from(once, { autoAlpha: 0, y: 8, duration: 0.45, ease: 'power2.out' }, 0.32)
  }
}

function initHeroFx() {
  const hero = document.querySelector('.hero')
  if (!hero) return
  let fx = hero.querySelector('.hero-fx')
  if (!fx) {
    fx = document.createElement('div')
    fx.className = 'hero-fx'
    fx.setAttribute('aria-hidden', 'true')
    hero.prepend(fx)
  }

  const lazy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      lazy.disconnect()
      import('./hero-shader.js')
        .then((mod) => {
          mod.initHeroShader(fx)
        })
        .catch(() => {})
    }
  }, { rootMargin: '10% 0px' })
  lazy.observe(hero)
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
        .then((mod) => {
          mod.initConceptWarp(row)
        })
        .catch(() => {})
    }
  }, { rootMargin: '25% 0px' })
  lazy.observe(row)
}

export async function initPageMotion(gsap, ScrollTrigger, SplitText, DrawSVGPlugin) {
  gsap.registerPlugin(SplitText, DrawSVGPlugin)
  addSectionRules()
  initScrollProgress(gsap, ScrollTrigger)
  initLogoDraw(gsap)
  initPriceCard(gsap, ScrollTrigger)
  initHeroFx()
  initConceptHover()
  await fontsReady
  initHeroSplit(gsap, SplitText)
  initTitleSplits(gsap, ScrollTrigger, SplitText)
  ScrollTrigger.refresh()
}
