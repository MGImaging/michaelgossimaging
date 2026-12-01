const SECTIONS = [
  { id: 'top', label: 'Intro' },
  { id: 'websites', label: 'Websites' },
  { id: 'website-concepts', label: 'Concepts' },
  { id: 'automation', label: 'Automation' },
  { id: 'method', label: 'How I work' },
  { id: 'standards', label: 'Standards' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
]

function prefersFinePointer() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function vibrate(ms = 10) {
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(ms)
  } catch {
    /* ignore */
  }
}

export function initRolodex({ reduce = false, scrollToSection } = {}) {
  const root = document.getElementById('dex')
  if (!root) return { setCurrent() {}, getIndex() { return 0 } }

  const items = [...root.querySelectorAll('[data-dex]')]
  const live = root.querySelector('.dex-live')
  let index = 0
  let expanded = false
  let holding = false
  let dragging = false
  let holdTimer = 0
  let peekTimer = 0
  let startY = 0
  let startIndex = 0
  let pointerId = null

  function sectionOf(i) {
    return SECTIONS[Math.max(0, Math.min(SECTIONS.length - 1, i))]
  }

  function setIndex(next, { announce = false } = {}) {
    const clamped = Math.max(0, Math.min(SECTIONS.length - 1, next))
    const changed = clamped !== index
    index = clamped
    items.forEach((item, i) => {
      const offset = i - index
      item.style.setProperty('--offset', String(offset))
      item.style.setProperty('--abs', String(Math.abs(offset)))
      item.classList.toggle('is-current', i === index)
      item.setAttribute('aria-current', i === index ? 'true' : 'false')
      item.setAttribute('aria-selected', i === index ? 'true' : 'false')
      item.tabIndex = i === index ? 0 : -1
    })
    root.style.setProperty('--dex-index', String(index))
    const current = sectionOf(index)
    if (root.querySelector('.dex-now')) {
      root.querySelector('.dex-now').textContent = current.label
    }
    root.setAttribute('aria-activedescendant', 'dex-item-' + current.id)
    if (announce && live) live.textContent = current.label
    return changed
  }

  function expand() {
    expanded = true
    root.classList.add('is-expanded')
  }

  function collapse() {
    expanded = false
    holding = false
    dragging = false
    root.classList.remove('is-expanded', 'is-holding')
  }

  function jump(i) {
    const section = sectionOf(i)
    const el = document.getElementById(section.id)
    setIndex(i, { announce: true })
    collapse()
    if (el && typeof scrollToSection === 'function') scrollToSection(el)
    else if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }

  function clearTimers() {
    window.clearTimeout(holdTimer)
    window.clearTimeout(peekTimer)
    holdTimer = 0
    peekTimer = 0
  }

  root.addEventListener('pointerenter', () => {
    window.clearTimeout(leaveTimer)
    if (!prefersFinePointer()) return
    expand()
  })
  let leaveTimer = 0
  root.addEventListener('pointerleave', () => {
    if (holding) return
    if (!prefersFinePointer()) return
    window.clearTimeout(leaveTimer)
    leaveTimer = window.setTimeout(() => {
      if (!root.matches(':hover') && !root.contains(document.activeElement)) collapse()
    }, 160)
  })

  root.addEventListener('wheel', (event) => {
    event.preventDefault()
    expand()
    const dir = Math.sign(event.deltaY) || Math.sign(event.deltaX)
    if (!dir) return
    if (setIndex(index + dir, { announce: true })) vibrate(8)
  }, { passive: false })

  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    // Let keyboard-focusable links work; we handle the dex gestures here.
    startY = event.clientY
    startIndex = index
    dragging = false
    holding = false
    pointerId = event.pointerId
    clearTimers()
    try { root.setPointerCapture(pointerId) } catch { /* ignore */ }

    if (prefersFinePointer()) {
      expand()
      return
    }

    holdTimer = window.setTimeout(() => {
      holding = true
      root.classList.add('is-holding')
      expand()
      vibrate(12)
    }, 280)
  }

  const onPointerMove = (event) => {
    if (pointerId == null || event.pointerId !== pointerId) return
    const dy = event.clientY - startY
    if (!prefersFinePointer() && Math.abs(dy) > 8) {
      if (!holding) {
        holding = true
        root.classList.add('is-holding')
        expand()
        clearTimeout(holdTimer)
      }
      dragging = true
    }
    if (!holding && !expanded) return
    if (!prefersFinePointer() || dragging || holding) {
      // One item per ~36px of drag, snapped.
      const step = 36
      const next = startIndex + Math.round(dy / step)
      if (setIndex(next, { announce: true })) vibrate(10)
    }
  }

  const onPointerUp = (event) => {
    if (pointerId == null || event.pointerId !== pointerId) return
    const wasDragging = dragging
    const wasHolding = holding
    const didHoldTimerFire = wasHolding
    clearTimers()
    try { root.releasePointerCapture(pointerId) } catch { /* ignore */ }
    pointerId = null

    if (prefersFinePointer()) {
      // Click is handled on the item.
      dragging = false
      holding = false
      return
    }

    if (wasDragging) {
      jump(index)
    } else if (!didHoldTimerFire) {
      // Quick tap: expand briefly, no jump.
      expand()
      peekTimer = window.setTimeout(collapse, 1400)
    } else {
      // Hold without drag: leave expanded a moment, then fold.
      peekTimer = window.setTimeout(collapse, 900)
    }
    holding = false
    dragging = false
    root.classList.remove('is-holding')
  }

  root.addEventListener('pointerdown', onPointerDown)
  root.addEventListener('pointermove', onPointerMove)
  root.addEventListener('pointerup', onPointerUp)
  root.addEventListener('pointercancel', onPointerUp)

  // While holding, block page scroll on iOS (touch-action is not always enough).
  const blockScroll = (event) => {
    if (holding || dragging || root.classList.contains('is-holding')) event.preventDefault()
  }
  root.addEventListener('touchmove', blockScroll, { passive: false })

  items.forEach((item, i) => {
    item.addEventListener('click', (event) => {
      if (!prefersFinePointer() && dragging) {
        event.preventDefault()
        return
      }
      event.preventDefault()
      jump(i)
    })
  })

  root.addEventListener('keydown', (event) => {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End', 'Enter', ' ', 'Escape']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    expand()
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') setIndex(index + 1, { announce: true })
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') setIndex(index - 1, { announce: true })
    else if (event.key === 'Home') setIndex(0, { announce: true })
    else if (event.key === 'End') setIndex(SECTIONS.length - 1, { announce: true })
    else if (event.key === 'Enter' || event.key === ' ') jump(index)
    else if (event.key === 'Escape') collapse()
  })

  root.addEventListener('focusin', expand)
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget)) collapse()
  })

  setIndex(0)
  document.documentElement.classList.add('is-dex')

  return {
    setCurrent(id) {
      if (holding || dragging) return
      const i = SECTIONS.findIndex((section) => section.id === id)
      if (i >= 0) setIndex(i)
    },
    getIndex() { return index },
    sections: SECTIONS,
  }
}
