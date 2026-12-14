import './style.css'

const yearEl = document.getElementById('year')
if (yearEl) yearEl.textContent = String(new Date().getFullYear())

// Same FormSubmit inbox as the homepage contact form (src/main.js).
const ENDPOINT = 'https://formsubmit.co/ajax/michael@michaelgossimaging.com'
const THANKS_PATH = 'inquiry/thanks/'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const form = document.getElementById('inquiry-form')
if (form) {
  const status = document.getElementById('form-status')
  const subject = document.getElementById('inquiry-subject')
  const business = form.elements.business
  const urlField = form.querySelector('.inq-url')
  const urlInput = form.elements.website_url

  // Custom inline messages replace the browser bubbles once JS is running.
  form.noValidate = true

  const setSubject = () => {
    const name = String(business.value || '').replace(/\s+/g, ' ').trim()
    subject.value = name ? `New website inquiry: ${name}` : 'New website inquiry'
  }
  business.addEventListener('input', setSubject)
  setSubject()

  const syncUrl = () => {
    const yes = form.querySelector('input[name="has_website"][value="Yes"]')
    const show = !!(yes && yes.checked)
    urlField.classList.toggle('is-shown', show)
    urlInput.disabled = !show
    if (!show) clearError(urlInput)
  }
  form.querySelectorAll('input[name="has_website"]').forEach((r) => r.addEventListener('change', syncUrl))
  syncUrl()

  function errorBox(el) {
    const id = el.getAttribute('aria-describedby')
    return id ? document.getElementById(id) : null
  }

  function setError(el, message) {
    el.setAttribute('aria-invalid', 'true')
    const box = errorBox(el)
    if (box) box.textContent = message
  }

  function clearError(el) {
    el.removeAttribute('aria-invalid')
    const box = errorBox(el)
    if (box) box.textContent = ''
  }

  const checks = {
    name: (v) => (v ? '' : 'Please enter your name.'),
    business: (v) => (v ? '' : 'Please enter your business name.'),
    email: (v) => (!v ? 'Please enter your email.' : EMAIL_RE.test(v) ? '' : 'Please enter a valid email address.'),
    phone: (v) => {
      if (!v) return ''
      const digits = v.replace(/\D/g, '')
      return digits.length >= 7 && digits.length <= 15 && /^[\d\s()+.\-]+$/.test(v) ? '' : 'Please check the phone number, or leave it blank.'
    },
    website_url: (v) => {
      if (!v || urlInput.disabled) return ''
      return /^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i.test(v) ? '' : 'Please enter a website address like example.com, or leave it blank.'
    },
  }

  function validateField(el) {
    const check = checks[el.name]
    if (!check) return true
    const message = check(String(el.value || '').trim())
    if (message) setError(el, message)
    else clearError(el)
    return !message
  }

  Object.keys(checks).forEach((name) => {
    const el = form.elements[name]
    el.addEventListener('blur', () => validateField(el))
    el.addEventListener('input', () => {
      if (el.getAttribute('aria-invalid') === 'true') validateField(el)
    })
  })

  // No-JS posts land on /inquiry/thanks/ through the form's _next. With JS, the
  // thank-you is an in-page dialog instead.
  const dialog = document.getElementById('inquiry-thanks')
  const submitButton = form.querySelector('button[type="submit"]')

  const showThanks = () => {
    form.reset()
    syncUrl()
    setSubject()
    status.className = ''
    status.textContent = ''
    if (submitButton) {
      submitButton.disabled = false
      submitButton.textContent = 'Send my inquiry'
    }
    if (dialog && typeof dialog.showModal === 'function') {
      dialog.showModal()
      const heading = document.getElementById('inquiry-thanks-title')
      if (heading) heading.focus()
    } else {
      // Very old browsers without <dialog>: fall back to the thanks page.
      window.location.assign(new URL(`${import.meta.env.BASE_URL}${THANKS_PATH}`, window.location.origin).href)
      return
    }
    // Google Ads: the conversion event call goes here, when the thank-you pop-up opens:
    // gtag('event', 'conversion', { send_to: 'AW-XXXXXXXXX/YYYYYYYYYYYY' });
  }

  if (dialog) {
    dialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close())
    })
    // Esc closes a modal dialog natively. Clicking the backdrop also closes it.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close()
    })
    dialog.addEventListener('close', () => {
      // Return focus to the submit button so keyboard users stay where they were.
      if (submitButton) submitButton.focus()
    })
  }

  const showSendError = () => {
    status.className = 'form-error'
    status.replaceChildren("That didn't send. Please try again, or email me at ")
    const link = document.createElement('a')
    link.href = 'mailto:michael@michaelgossimaging.com'
    link.textContent = 'michael@michaelgossimaging.com'
    status.append(link, '.')
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    status.className = ''
    status.textContent = ''

    const invalid = Object.keys(checks)
      .map((name) => form.elements[name])
      .filter((el) => !validateField(el))
    if (invalid.length) {
      status.className = 'form-error'
      status.textContent = invalid.length === 1 ? 'Please fix the highlighted field.' : 'Please fix the highlighted fields.'
      invalid[0].focus()
      return
    }

    const data = new FormData(form)
    if (String(data.get('_honey') || '').trim()) {
      showThanks()
      return
    }

    setSubject()
    const val = (name) => String(data.get(name) || '').trim()
    const payload = {
      name: val('name'),
      business: val('business'),
      email: val('email'),
      phone: val('phone'),
      city: val('city'),
      business_type: val('business_type'),
      has_website: val('has_website'),
      website_url: urlInput.disabled ? '' : val('website_url'),
      needs: data.getAll('needs').join(', '),
      timeline: val('timeline'),
      details: val('details'),
      source: 'inquiry page',
      _subject: subject.value,
      _template: 'table',
      _captcha: 'false',
      _honey: '',
    }

    const button = form.querySelector('button[type="submit"]')
    if (button) {
      button.disabled = true
      button.textContent = 'Sending…'
    }
    status.textContent = 'Sending…'
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok || !result || String(result.success) !== 'true') throw new Error('send failed')
      showThanks()
    } catch {
      showSendError()
      if (button) {
        button.disabled = false
        button.textContent = 'Send my inquiry'
      }
    }
  })
}
