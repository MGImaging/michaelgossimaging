import './style.css'

if (document.body.dataset.page === 'home') {
  import('./home-film.js')
    .then((mod) => { mod.initHomeFilm() })
    .catch(() => { document.documentElement.classList.remove('has-scenes') })
}

const yearEl = document.getElementById('year')
if (yearEl) yearEl.textContent = String(new Date().getFullYear())

const form = document.querySelector('form')
const status = document.getElementById('form-status')
if (form && status) {
  const showSuccess = () => {
    status.className = 'form-ok'
    status.textContent = 'Got it, I’ll reply within one business day.'
  }
  const showError = () => {
    status.className = 'form-error'
    status.replaceChildren('That did not send. Email ')
    const link = document.createElement('a')
    link.href = 'mailto:michael@michaelgossimaging.com'
    link.textContent = 'michael@michaelgossimaging.com'
    status.append(link, '.')
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const data = new FormData(form)
    if (String(data.get('_honey') || '').trim()) {
      showSuccess()
      return
    }
    const name = String(data.get('name') || '').trim()
    const email = String(data.get('email') || '').trim()
    const need = String(data.get('need') || '').trim()
    const message = String(data.get('message') || '').trim()
    if (!name || !email || !need) {
      status.className = 'form-error'
      status.textContent = 'Name, email, and what you need are required.'
      return
    }
    const button = form.querySelector('button')
    if (button) button.disabled = true
    status.className = ''
    status.textContent = ''
    try {
      const response = await fetch('https://formsubmit.co/ajax/michael@michaelgossimaging.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          need,
          message,
          _subject: 'New lead from michaelgossimaging.com',
          _template: 'table',
          _captcha: 'false',
          _honey: '',
        }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || (payload && String(payload.success) === 'false')) throw new Error('send failed')
      form.reset()
      showSuccess()
    } catch {
      showError()
    } finally {
      if (button) button.disabled = false
    }
  })
}

function initNativeProgress() {
  const bar = document.querySelector('.scroll-progress')
  if (!bar) return
  const supports = (() => {
    try {
      return CSS.supports('animation-timeline', 'scroll()') || CSS.supports('animation-timeline: scroll()')
    } catch {
      return false
    }
  })()
  if (supports) {
    document.documentElement.classList.add('has-scroll-timeline')
    return
  }
  if (document.documentElement.classList.contains('js-progress')) return
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`
  }
  bar.style.transformOrigin = 'left center'
  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update, { passive: true })
}

if (document.body.dataset.page !== 'home') {
  initNativeProgress()
}

// "Ask about automation" lands on the form with that choice already picked.
document.addEventListener('click', (event) => {
  const link = event.target.closest && event.target.closest('a[data-need]')
  if (!link) return
  const radio = document.querySelector(`#lead-form input[name="need"][value="${link.dataset.need}"]`)
  if (radio) radio.checked = true
})
