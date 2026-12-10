import { animate } from 'animejs'

const SECTIONS = [
  { id: 'top', label: 'Intro' },
  { id: 'websites', label: 'Websites' },
  { id: 'website-concepts', label: 'Concepts' },
  { id: 'method', label: 'How I work' },
  { id: 'contact', label: 'Contact' },
]

const N = SECTIONS.length
const FLIP_MS = 420
const USER_LOCK_MS = 1400
const WHEEL_NOTCH = 50
const WHEEL_COOL_MS = 280
const WHEEL_IDLE_MS = 160

function prefersFinePointer() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function isDesktopDex() {
  return prefersFinePointer() && window.matchMedia('(min-width: 700px)').matches
}

function vibrate(ms = 10) {
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(ms)
  } catch {
    /* ignore */
  }
}

function wrapIndex(i) {
  return ((i % N) + N) % N
}

function shortestTarget(from, to) {
  const a = wrapIndex(Math.round(to))
  let d = a - from
  d = d - N * Math.round(d / N)
  return from + d
}

function circularDelta(i, spin) {
  let d = i - spin
  d -= N * Math.round(d / N)
  return d
}

export function initRolodex({ reduce = false, scrollToSection } = {}) {
  const root = document.getElementById('dex')
  if (!root) return { setCurrent() {}, getIndex() { return 0 } }

  const items = [...root.querySelectorAll('[data-dex]')]
  const live = root.querySelector('.dex-live')
  // The listbox that owns the options; aria-activedescendant is only valid there, not on <nav>.
  const wheel = root.querySelector('.dex-wheel')
  let index = 0
  let expanded = false
  let holding = false
  let dragging = false
  let holdTimer = 0
  let peekTimer = 0
  let leaveTimer = 0
  let startY = 0
  let startIndex = 0
  let pointerId = null

  /* Desktop drum state */
  let spin = 0
  let flipAnim = null
  let flipping = false
  let queuedDir = 0
  let queuedNoWrap = false
  let queuedScroll = false
  let destIndex = 0
  let sceneIndex = 0
  let browsing = false
  let userControl = false
  let userTimer = 0
  const proxy = { spin: 0 }
  let wheelAccum = 0
  let wheelCoolUntil = 0
  let wheelLastDir = 0
  let wheelIdleTimer = 0

  function desktop() {
    return isDesktopDex()
  }

  function syncMode() {
    document.documentElement.classList.toggle('is-dex-desktop', desktop())
    if (desktop()) applySpin(spin, { snap: true })
  }

  function sectionOf(i) {
    return SECTIONS[wrapIndex(i)]
  }

  function markUser() {
    userControl = true
    window.clearTimeout(userTimer)
    userTimer = window.setTimeout(() => { userControl = false }, USER_LOCK_MS)
  }

  function applySpin(value, { snap = false } = {}) {
    const current = wrapIndex(Math.round(value))
    items.forEach((item, i) => {
      const slot = circularDelta(i, value)
      const abs = Math.abs(slot)
      const visible = abs <= 1.35
      const isCurrent = abs < 0.5
      let transform
      let opacity
      if (reduce) {
        const y = slot * 52
        const scale = isCurrent ? 1 : 0.92
        transform = `translateY(calc(-50% + ${y}px)) scale(${scale})`
        opacity = visible ? (isCurrent ? 1 : 0.55) : 0
      } else {
        const angle = slot * -28
        const scale = isCurrent ? 1 : Math.max(0.88, 1 - abs * 0.1)
        const y = slot * 54
        transform = `translateY(calc(-50% + ${y}px)) rotateX(${angle}deg) scale(${scale})`
        opacity = visible ? (isCurrent ? 1 : Math.max(0.68, 0.9 - (abs - 0.15) * 0.22)) : 0
      }
      item.style.transform = transform
      item.style.opacity = String(opacity)
      item.style.zIndex = String(30 - Math.round(abs * 10))
      item.style.pointerEvents = abs <= 1.08 ? 'auto' : 'none'
      item.style.visibility = visible || (!snap && abs <= 1.6) ? 'visible' : 'hidden'
      item.classList.toggle('is-current', isCurrent)
      item.classList.toggle('is-scene', i === sceneIndex)
      item.setAttribute('aria-current', i === sceneIndex ? 'true' : 'false')
      item.setAttribute('aria-selected', isCurrent ? 'true' : 'false')
      item.tabIndex = isCurrent ? 0 : -1
    })
    index = current
    root.style.setProperty('--dex-index', String(index))
    const currentSection = sectionOf(index)
    const now = root.querySelector('.dex-now')
    if (now) now.textContent = currentSection.label
    wheel.setAttribute('aria-activedescendant', 'dex-item-' + currentSection.id)
  }

  function announce() {
    const current = sectionOf(index)
    if (live) live.textContent = current.label
  }

  function syncSceneMarks() {
    items.forEach((item, i) => {
      item.classList.toggle('is-scene', i === sceneIndex)
      item.setAttribute('aria-current', i === sceneIndex ? 'true' : 'false')
    })
  }

  function revertToScene() {
    browsing = false
    wheelAccum = 0
    if (!desktop()) return
    if (index === sceneIndex && !flipping) return
    flipTo(sceneIndex)
  }

  function stopFlip() {
    if (flipAnim && typeof flipAnim.pause === 'function') {
      try { flipAnim.pause() } catch { /* ignore */ }
    }
    flipAnim = null
    flipping = false
  }

  function scrollFilm(i) {
    const el = document.getElementById(sectionOf(i).id)
    if (!el) return
    if (typeof scrollToSection === 'function') scrollToSection(el)
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }

  function flipTo(target, { announce: shouldAnnounce = false, immediate = false } = {}) {
    const dest = wrapIndex(target)
    destIndex = dest
    if (immediate || reduce) {
      stopFlip()
      spin = dest
      proxy.spin = dest
      applySpin(spin, { snap: true })
      if (shouldAnnounce) announce()
      return dest !== index
    }
    const to = shortestTarget(spin, dest)
    if (Math.abs(to - spin) < 0.001) {
      applySpin(spin, { snap: true })
      return false
    }
    stopFlip()
    flipping = true
    proxy.spin = spin
    flipAnim = animate(proxy, {
      spin: to,
      duration: FLIP_MS,
      ease: 'out(3)',
      onRender() {
        spin = proxy.spin
        applySpin(spin)
      },
      onComplete() {
        spin = dest
        proxy.spin = dest
        flipping = false
        flipAnim = null
        applySpin(spin, { snap: true })
        if (queuedDir) {
          const dir = queuedDir
          const noWrap = queuedNoWrap
          const scroll = queuedScroll
          queuedDir = 0
          queuedNoWrap = false
          queuedScroll = false
          const next = dest + dir
          if (noWrap && (next < 0 || next >= N)) return
          flipTo(next, { announce: shouldAnnounce })
          if (scroll) scrollFilm(wrapIndex(next))
        }
      },
    })
    if (shouldAnnounce) announce()
    return true
  }

  function flipBy(dir, opts = {}) {
    if (!dir) return false
    const noWrap = !!opts.noWrap
    const from = flipping ? destIndex : index
    const next = from + dir
    if (noWrap && (next < 0 || next >= N)) {
      queuedDir = 0
      return false
    }
    if (flipping) {
      queuedDir = dir
      queuedNoWrap = noWrap
      queuedScroll = !!opts.scroll
      return true
    }
    const changed = flipTo(next, opts)
    if (opts.scroll) scrollFilm(wrapIndex(next))
    return changed
  }

  function canWheelFlip(dir) {
    if (!dir) return false
    const i = flipping ? destIndex : index
    if (dir < 0 && i <= 0) return false
    if (dir > 0 && i >= N - 1) return false
    return true
  }

  function onDesktopWheel(event) {
    if (event.ctrlKey || event.metaKey) return
    let dy = event.deltaY
    if (!dy) dy = event.deltaX
    if (!dy) return
    if (event.deltaMode === 1) dy *= 16
    if (event.deltaMode === 2) dy *= WHEEL_NOTCH
    const dir = Math.sign(dy)
    const now = performance.now()

    /* Always consume wheel over the drum, including at the first and last card,
       so the page and home film stay put until the user clicks a card. */
    event.preventDefault()

    /* Eat the tail of a flick after a real flip so inertia doesn't skip cards. */
    if (now < wheelCoolUntil && dir === wheelLastDir) {
      return
    }

    if (!canWheelFlip(dir)) {
      wheelAccum = 0
      return
    }

    browsing = true
    if (wheelAccum && Math.sign(wheelAccum) !== dir) wheelAccum = 0
    wheelAccum += dy
    window.clearTimeout(wheelIdleTimer)
    wheelIdleTimer = window.setTimeout(() => { wheelAccum = 0 }, WHEEL_IDLE_MS)

    if (Math.abs(wheelAccum) < WHEEL_NOTCH) return
    wheelAccum = 0
    wheelLastDir = dir
    wheelCoolUntil = now + WHEEL_COOL_MS
    flipBy(dir, { announce: true, noWrap: true })
  }

  function setIndexPhone(next, { announce: shouldAnnounce = false } = {}) {
    const clamped = Math.max(0, Math.min(N - 1, next))
    const changed = clamped !== index
    index = clamped
    items.forEach((item, i) => {
      const offset = i - index
      item.style.setProperty('--offset', String(offset))
      item.style.setProperty('--abs', String(Math.abs(offset)))
      item.style.transform = ''
      item.style.opacity = ''
      item.style.zIndex = ''
      item.style.pointerEvents = ''
      item.style.visibility = ''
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
    wheel.setAttribute('aria-activedescendant', 'dex-item-' + current.id)
    if (shouldAnnounce && live) live.textContent = current.label
    return changed
  }

  function setIndex(next, opts = {}) {
    if (desktop()) return flipTo(next, opts)
    return setIndexPhone(next, opts)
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
    const dest = desktop() ? wrapIndex(i) : Math.max(0, Math.min(N - 1, i))
    const section = sectionOf(dest)
    const el = document.getElementById(section.id)
    browsing = false
    sceneIndex = dest
    setIndex(dest, { announce: true, immediate: true })
    syncSceneMarks()
    if (!desktop()) collapse()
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
    if (desktop()) {
      root.classList.add('is-hot')
      return
    }
    if (!prefersFinePointer()) return
    expand()
  })
  root.addEventListener('pointerleave', () => {
    if (desktop()) {
      root.classList.remove('is-hot')
      revertToScene()
      return
    }
    if (holding) return
    if (!prefersFinePointer()) return
    window.clearTimeout(leaveTimer)
    leaveTimer = window.setTimeout(() => {
      if (!root.matches(':hover') && !root.contains(document.activeElement)) collapse()
    }, 160)
  })

  /* Desktop only: wheel over the drum browses one card at a time and never
     moves the page or film. Phone and touch behavior is unchanged. */
  root.addEventListener('wheel', (event) => {
    if (!desktop()) return
    onDesktopWheel(event)
  }, { passive: false })

  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (desktop()) return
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
    if (desktop()) return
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
      const step = 36
      const next = startIndex + Math.round(dy / step)
      if (setIndexPhone(next, { announce: true })) vibrate(10)
    }
  }

  const onPointerUp = (event) => {
    if (desktop()) return
    if (pointerId == null || event.pointerId !== pointerId) return
    const wasDragging = dragging
    const wasHolding = holding
    const didHoldTimerFire = wasHolding
    clearTimers()
    try { root.releasePointerCapture(pointerId) } catch { /* ignore */ }
    pointerId = null

    if (prefersFinePointer()) {
      dragging = false
      holding = false
      return
    }

    if (wasDragging) {
      jump(index)
    } else if (!didHoldTimerFire) {
      expand()
      peekTimer = window.setTimeout(collapse, 1400)
    } else {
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

  const blockScroll = (event) => {
    if (holding || dragging || root.classList.contains('is-holding')) event.preventDefault()
  }
  root.addEventListener('touchmove', blockScroll, { passive: false })

  items.forEach((item, i) => {
    item.addEventListener('click', (event) => {
      if (!desktop() && !prefersFinePointer() && dragging) {
        event.preventDefault()
        return
      }
      event.preventDefault()
      if (desktop()) markUser()
      jump(i)
    })
  })

  root.addEventListener('keydown', (event) => {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End', 'Enter', ' ', 'Escape']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    if (desktop()) {
      if (event.key === 'Enter' || event.key === ' ') {
        markUser()
        jump(index)
        return
      }
      browsing = true
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') flipBy(1, { announce: true, noWrap: true })
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') flipBy(-1, { announce: true, noWrap: true })
      else if (event.key === 'Home') flipTo(0, { announce: true })
      else if (event.key === 'End') flipTo(N - 1, { announce: true })
      return
    }
    expand()
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') setIndexPhone(index + 1, { announce: true })
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') setIndexPhone(index - 1, { announce: true })
    else if (event.key === 'Home') setIndexPhone(0, { announce: true })
    else if (event.key === 'End') setIndexPhone(N - 1, { announce: true })
    else if (event.key === 'Enter' || event.key === ' ') jump(index)
    else if (event.key === 'Escape') collapse()
  })

  root.addEventListener('focusin', () => {
    if (desktop()) {
      root.classList.add('is-hot')
      return
    }
    expand()
  })
  root.addEventListener('focusout', (event) => {
    if (desktop()) {
      if (!root.contains(event.relatedTarget)) {
        root.classList.remove('is-hot')
        if (!root.matches(':hover')) revertToScene()
      }
      return
    }
    if (!root.contains(event.relatedTarget)) collapse()
  })

  const modeQuery = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 700px)')
  const onModeChange = () => {
    stopFlip()
    syncMode()
    if (!desktop()) setIndexPhone(index)
    else applySpin(index, { snap: true })
  }
  if (typeof modeQuery.addEventListener === 'function') modeQuery.addEventListener('change', onModeChange)
  else if (typeof modeQuery.addListener === 'function') modeQuery.addListener(onModeChange)

  syncMode()
  if (desktop()) applySpin(0, { snap: true })
  else setIndexPhone(0)
  document.documentElement.classList.add('is-dex')

  return {
    setCurrent(id) {
      const i = SECTIONS.findIndex((section) => section.id === id)
      if (i < 0) return
      if (!userControl && i !== sceneIndex) {
        sceneIndex = i
        syncSceneMarks()
      }
      if (holding || dragging || userControl || browsing) return
      if (desktop() && root.classList.contains('is-hot')) return
      if (i === index) return
      if (desktop()) flipTo(i)
      else setIndexPhone(i)
    },
    getIndex() { return index },
    sections: SECTIONS,
  }
}
