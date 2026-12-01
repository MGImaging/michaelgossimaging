import {
  animate,
  createTimeline,
  onScroll,
  stagger,
  splitText,
  createDrawable,
  morphTo,
  utils,
} from 'https://cdn.jsdelivr.net/npm/animejs@4.5.0/+esm';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

initBook();

if (!reduce && createTimeline && onScroll) {
  initFilm();
}

function initBook() {
  const form = document.getElementById('book-form');
  if (!form) return;

  const root = document.documentElement;
  const live = document.getElementById('book-live');
  const status = document.getElementById('book-step-status');
  const summary = document.getElementById('book-summary');
  const slotIntro = form.querySelector('[data-slot-intro]');
  const serviceBox = form.querySelector('[data-choice="service"]');
  const stylistBox = form.querySelector('[data-choice="stylist"]');
  const slotsBox = form.querySelector('.slots');
  const grid = form.querySelector('.cal-grid');
  const monthLabel = form.querySelector('.cal-month');
  const prevBtn = form.querySelector('.cal-prev');
  const nextBtn = form.querySelector('.cal-next');
  const backBtn = form.querySelector('.book-back');
  const nextBtnStep = form.querySelector('.book-next');
  const resetBtn = form.querySelector('.book-reset');
  const serviceInput = form.querySelector('input[name="service"]');
  const stylistInput = form.querySelector('input[name="stylist"]');
  const dayInput = form.querySelector('input[name="day"]');
  const timeInput = form.querySelector('input[name="time"]');
  const panels = [...form.querySelectorAll('.book-panel')];
  const confirm = form.querySelector('.book-confirm');

  const SERVICES = [
    { id: 'cut', name: 'Cut', minutes: 60, price: 68, note: 'A dry consult, then the cut.' },
    { id: 'color', name: 'Color', minutes: 120, price: 110, note: 'Root color, a gloss, or a lighter piece.' },
    { id: 'cut-color', name: 'Cut and color', minutes: 150, price: 155, note: 'Both in one visit, when the chair allows.' },
    { id: 'shape', name: 'Shape only', minutes: 30, price: 32, note: 'A fringe trim or a small clean-up.' },
  ];
  const STYLISTS = [
    { id: 'a', name: 'Stylist A', note: 'Placeholder — cuts and the shape of the line.' },
    { id: 'b', name: 'Stylist B', note: 'Placeholder — color, gloss, and grow-out planning.' },
    { id: 'any', name: 'No preference', note: 'Placeholder — whichever chair is free.' },
  ];

  let selectedService = null;
  let selectedStylist = null;
  let selectedDay = null;
  let selectedTime = null;
  let step = 1;
  let view = startOfDay(new Date());
  let animating = false;

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseKey(s) {
    const p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function today() { return startOfDay(new Date()); }
  function lastBookable() {
    const d = today();
    d.setMonth(d.getMonth() + 2);
    d.setDate(0);
    return d;
  }
  function isClosed(d) {
    const day = d.getDay();
    return day === 0 || day === 1 || d < today();
  }
  function formatDay(d, compact) {
    return d.toLocaleDateString('en-US', compact
      ? { weekday: 'long', month: 'short', day: 'numeric' }
      : { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }
  function formatDuration(minutes) {
    if (minutes < 60) return minutes + ' minutes';
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const hourLabel = hours === 1 ? '1 hour' : hours + ' hours';
    return rest ? hourLabel + ' ' + rest + ' minutes' : hourLabel;
  }
  function formatClock(totalMinutes) {
    let h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    const suffix = h < 12 ? 'a.m.' : 'p.m.';
    h = h % 12;
    if (h === 0) h = 12;
    return h + ':' + pad(m) + ' ' + suffix;
  }
  function slotsFor(day, minutes) {
    if (!day || !minutes) return [];
    const saturday = day.getDay() === 6;
    const open = saturday ? 9 * 60 : 10 * 60;
    const close = saturday ? 15 * 60 : 18 * 60;
    const list = [];
    for (let t = open; t + minutes <= close; t += 60) {
      list.push({ minutes: t, label: formatClock(t) });
    }
    return list;
  }
  function announce(msg) {
    if (live) live.textContent = msg;
  }
  function monthStart(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function canPrev() { return monthStart(view) > monthStart(today()); }
  function canNext() { return monthStart(view) < monthStart(lastBookable()); }
  function firstViewMonth() {
    const t = today();
    let open = 0;
    const d = startOfDay(t);
    const end = new Date(t.getFullYear(), t.getMonth() + 1, 0);
    while (d <= end) {
      if (!isClosed(d)) open += 1;
      d.setDate(d.getDate() + 1);
    }
    if (open <= 1) {
      const next = new Date(t.getFullYear(), t.getMonth() + 1, 1);
      if (next <= lastBookable()) return next;
    }
    return monthStart(t);
  }
  view = firstViewMonth();

  function serviceById(id) { return SERVICES.find((item) => item.id === id) || null; }
  function stylistById(id) { return STYLISTS.find((item) => item.id === id) || null; }

  function renderChoices() {
    if (serviceBox) {
      serviceBox.innerHTML = '';
      SERVICES.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice';
        btn.setAttribute('data-id', item.id);
        btn.setAttribute('aria-pressed', selectedService && selectedService.id === item.id ? 'true' : 'false');
        btn.innerHTML = '<span class="choice-name"></span><span class="choice-meta"></span><span class="choice-note"></span>';
        btn.querySelector('.choice-name').textContent = item.name;
        btn.querySelector('.choice-meta').textContent = formatDuration(item.minutes) + ' · $' + item.price + ' example';
        btn.querySelector('.choice-note').textContent = item.note;
        serviceBox.appendChild(btn);
      });
    }
    if (stylistBox) {
      stylistBox.innerHTML = '';
      STYLISTS.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice';
        btn.setAttribute('data-id', item.id);
        btn.setAttribute('aria-pressed', selectedStylist && selectedStylist.id === item.id ? 'true' : 'false');
        btn.innerHTML = '<span class="choice-name"></span><span class="choice-note"></span>';
        btn.querySelector('.choice-name').textContent = item.name;
        btn.querySelector('.choice-note').textContent = item.note;
        stylistBox.appendChild(btn);
      });
    }
  }

  function renderSlots() {
    if (!slotsBox) return;
    slotsBox.innerHTML = '';
    const minutes = selectedService ? selectedService.minutes : 0;
    const list = slotsFor(selectedDay, minutes);
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'book-hint';
      empty.textContent = 'No example times fit that service on the day you picked. Choose another day.';
      slotsBox.appendChild(empty);
      return;
    }
    list.forEach((slot) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot';
      btn.setAttribute('data-time', slot.label);
      btn.setAttribute('aria-pressed', selectedTime === slot.label ? 'true' : 'false');
      btn.textContent = slot.label;
      slotsBox.appendChild(btn);
    });
  }

  function renderMonth() {
    if (!grid || !monthLabel) return;
    monthLabel.textContent = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    if (prevBtn) prevBtn.disabled = !canPrev();
    if (nextBtn) nextBtn.disabled = !canNext();
    grid.innerHTML = '';
    const first = monthStart(view);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let i = 0; i < startWeekday; i += 1) {
      const padEl = document.createElement('span');
      padEl.className = 'cal-pad';
      padEl.setAttribute('aria-hidden', 'true');
      grid.appendChild(padEl);
    }
    for (let i = 1; i <= daysInMonth; i += 1) {
      const d = new Date(view.getFullYear(), view.getMonth(), i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day';
      btn.textContent = String(i);
      btn.setAttribute('data-date', dateKey(d));
      btn.setAttribute('role', 'gridcell');
      const closed = isClosed(d);
      const label = formatDay(d);
      if (closed) {
        btn.disabled = true;
        let why = ', past date';
        if (d.getDay() === 0) why = ', closed Sundays';
        else if (d.getDay() === 1) why = ', closed Mondays';
        btn.setAttribute('aria-label', label + why);
      } else {
        btn.setAttribute('aria-label', label);
        btn.setAttribute('aria-pressed', selectedDay && dateKey(selectedDay) === dateKey(d) ? 'true' : 'false');
      }
      if (dateKey(d) === dateKey(today())) btn.classList.add('is-today');
      grid.appendChild(btn);
    }
  }

  function setStatus() {
    const labels = [
      'Step 1 of 5: choose a service',
      'Step 2 of 5: choose a stylist',
      'Step 3 of 5: choose a day',
      'Step 4 of 5: choose a time',
      'Step 5 of 5: enter your details',
    ];
    if (status) status.textContent = labels[step - 1] || '';
  }

  function focusStep(next) {
    if (next === 1) {
      const btn = form.querySelector('.book-panel[data-step="1"] .choice[aria-pressed="true"]') || form.querySelector('.book-panel[data-step="1"] .choice');
      if (btn) btn.focus();
    } else if (next === 2) {
      const btn = form.querySelector('.book-panel[data-step="2"] .choice[aria-pressed="true"]') || form.querySelector('.book-panel[data-step="2"] .choice');
      if (btn) btn.focus();
    } else if (next === 3) {
      const btn = grid && (grid.querySelector('.cal-day[aria-pressed="true"]') || grid.querySelector('.cal-day:not(:disabled)'));
      if (btn) btn.focus();
    } else if (next === 4) {
      const btn = form.querySelector('.slot[aria-pressed="true"]') || form.querySelector('.slot');
      if (btn) btn.focus();
    } else {
      const name = form.querySelector('input[name="name"]');
      if (name) name.focus();
    }
  }

  function scrollStepIntoView() {
    let target = null;
    if (root.classList.contains('is-book-done') && confirm) target = confirm;
    else {
      const panel = panels.find((panel) => Number(panel.dataset.step) === step);
      if (panel) target = panel.querySelector('legend') || panel;
    }
    if (!target) return;
    target.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }

  function announceStep(next) {
    if (next === 1) announce('Step 1 of 5: choose a service' + (selectedService ? '. ' + selectedService.name + ' is selected.' : '.'));
    else if (next === 2) announce('Step 2 of 5: choose a stylist. These are placeholder stylists, not real people.');
    else if (next === 3) announce('Step 3 of 5: choose a day. Sundays and Mondays are closed.');
    else if (next === 4) announce('Step 4 of 5: choose a time' + (selectedDay ? ' for ' + formatDay(selectedDay) : '') + '.');
    else announce('Step 5 of 5: enter your details.');
  }

  function setStep(next, opts) {
    const previous = step;
    step = next;
    root.setAttribute('data-book-step', String(step));
    setStatus();
    const from = panels.find((panel) => Number(panel.dataset.step) === previous);
    const to = panels.find((panel) => Number(panel.dataset.step) === next);
    const instant = reduce || !animate || !opts || !opts.animate || !from || from === to;
    panels.forEach((panel) => {
      const on = Number(panel.dataset.step) === step;
      if (instant || !opts || !opts.animate) {
        panel.hidden = !on;
        utils.set(panel, { opacity: 1, y: 0 });
      }
    });
    if (next === 4) {
      renderSlots();
      if (slotIntro && selectedDay && selectedService) {
        slotIntro.textContent = 'Example time slots for a ' + selectedService.name.toLowerCase() + ' on ' + formatDay(selectedDay) + '. A live calendar would show real openings. Saturday appointments end by 3:00 p.m.';
      }
    }
    if (instant) {
      announceStep(next);
      if (opts && opts.focus) focusStep(next);
      if (opts && opts.scroll) requestAnimationFrame(scrollStepIntoView);
      return;
    }
    if (!from || !to || animating) {
      announceStep(next);
      if (opts && opts.focus) focusStep(next);
      if (opts && opts.scroll) requestAnimationFrame(scrollStepIntoView);
      return;
    }
    animating = true;
    to.hidden = false;
    utils.set(to, { opacity: 0, y: 16 });
    animate(from, {
      opacity: 0,
      y: -12,
      duration: 240,
      ease: 'out(2)',
      onComplete: () => {
        from.hidden = true;
        utils.set(from, { opacity: 1, y: 0 });
      },
    });
    animate(to, {
      opacity: 1,
      y: 0,
      duration: 340,
      delay: 80,
      ease: 'out(3)',
      onComplete: () => {
        animating = false;
        announceStep(next);
        if (opts && opts.focus) focusStep(next);
        if (opts && opts.scroll) scrollStepIntoView();
      },
    });
  }

  function pickService(id, silent) {
    selectedService = serviceById(id);
    if (serviceInput) serviceInput.value = selectedService ? selectedService.id : '';
    if (serviceBox) {
      serviceBox.querySelectorAll('.choice').forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-id') === id ? 'true' : 'false');
      });
    }
    if (selectedDay && selectedTime) {
      const still = slotsFor(selectedDay, selectedService.minutes).some((slot) => slot.label === selectedTime);
      if (!still) {
        selectedTime = null;
        if (timeInput) timeInput.value = '';
      }
    }
    if (!silent && selectedService) announce(selectedService.name + ' selected, ' + formatDuration(selectedService.minutes) + ', $' + selectedService.price + ' example. Continue to choose a stylist.');
  }

  function pickStylist(id, silent) {
    selectedStylist = stylistById(id);
    if (stylistInput) stylistInput.value = selectedStylist ? selectedStylist.id : '';
    if (stylistBox) {
      stylistBox.querySelectorAll('.choice').forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-id') === id ? 'true' : 'false');
      });
    }
    if (!silent && selectedStylist) announce(selectedStylist.name + ' selected. This is a placeholder stylist. Continue to choose a day.');
  }

  function pickDay(d, silent) {
    selectedDay = startOfDay(d);
    selectedTime = null;
    if (dayInput) dayInput.value = dateKey(selectedDay);
    if (timeInput) timeInput.value = '';
    form.querySelectorAll('.cal-day').forEach((btn) => {
      if (btn.disabled) return;
      btn.setAttribute('aria-pressed', btn.getAttribute('data-date') === dateKey(selectedDay) ? 'true' : 'false');
    });
    if (!silent) announce(formatDay(selectedDay) + ' selected. Continue to choose a time.');
  }

  function pickTime(label, silent) {
    selectedTime = label;
    if (timeInput) timeInput.value = label;
    form.querySelectorAll('.slot').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-time') === label ? 'true' : 'false');
    });
    if (!silent) announce(label + ' selected. Continue to enter your details.');
  }

  function moveMonth(delta) {
    const next = new Date(view.getFullYear(), view.getMonth() + delta, 1);
    if (delta < 0 && !canPrev()) return;
    if (delta > 0 && !canNext()) return;
    view = next;
    renderMonth();
    announce(monthLabel.textContent + '.');
    const target = grid.querySelector('.cal-day[aria-pressed="true"]') || grid.querySelector('.cal-day:not(:disabled)');
    if (target) target.focus();
  }

  function adjacentDay(from, days) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
    if (d < today() || d > lastBookable()) return null;
    return d;
  }

  function focusDate(d) {
    if (!d) return;
    if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) {
      view = monthStart(d);
      renderMonth();
    }
    const btn = grid.querySelector('.cal-day[data-date="' + dateKey(d) + '"]');
    if (btn) btn.focus();
  }

  function stepFromDay(current, delta) {
    let d = current;
    for (let guard = 0; guard < 60; guard += 1) {
      d = adjacentDay(d, delta);
      if (!d) return null;
      if (!isClosed(d)) return d;
    }
    return null;
  }

  if (serviceBox) {
    serviceBox.addEventListener('click', (event) => {
      const btn = event.target.closest('.choice');
      if (!btn) return;
      pickService(btn.getAttribute('data-id'));
    });
  }
  if (stylistBox) {
    stylistBox.addEventListener('click', (event) => {
      const btn = event.target.closest('.choice');
      if (!btn) return;
      pickStylist(btn.getAttribute('data-id'));
    });
  }
  if (grid) {
    grid.addEventListener('click', (event) => {
      const btn = event.target.closest('.cal-day');
      if (!btn || btn.disabled) return;
      pickDay(parseKey(btn.getAttribute('data-date')));
    });
    grid.addEventListener('keydown', (event) => {
      const btn = event.target.closest('.cal-day');
      if (!btn) return;
      const current = parseKey(btn.getAttribute('data-date'));
      let next = null;
      if (event.key === 'ArrowLeft') next = stepFromDay(current, -1);
      else if (event.key === 'ArrowRight') next = stepFromDay(current, 1);
      else if (event.key === 'ArrowUp') next = stepFromDay(current, -7);
      else if (event.key === 'ArrowDown') next = stepFromDay(current, 7);
      else if (event.key === 'Home') next = stepFromDay(new Date(current.getFullYear(), current.getMonth(), 0), 1);
      else if (event.key === 'End') next = stepFromDay(new Date(current.getFullYear(), current.getMonth() + 1, 1), -1);
      else if (event.key === 'PageUp') { event.preventDefault(); moveMonth(-1); return; }
      else if (event.key === 'PageDown') { event.preventDefault(); moveMonth(1); return; }
      else return;
      if (next) {
        event.preventDefault();
        focusDate(next);
      }
    });
  }
  if (slotsBox) {
    slotsBox.addEventListener('click', (event) => {
      const btn = event.target.closest('.slot');
      if (!btn) return;
      pickTime(btn.getAttribute('data-time'));
    });
  }
  if (prevBtn) prevBtn.addEventListener('click', () => moveMonth(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => moveMonth(1));

  if (nextBtnStep) {
    nextBtnStep.addEventListener('click', () => {
      if (step === 1) {
        if (!selectedService) { announce('Choose a service to continue.'); return; }
        setStep(2, { focus: true, animate: true, scroll: true });
      } else if (step === 2) {
        if (!selectedStylist) { announce('Choose a stylist to continue.'); return; }
        setStep(3, { focus: true, animate: true, scroll: true });
      } else if (step === 3) {
        if (!selectedDay) { announce('Choose a day to continue.'); return; }
        setStep(4, { focus: true, animate: true, scroll: true });
      } else if (step === 4) {
        if (!selectedTime) { announce('Choose a time to continue.'); return; }
        setStep(5, { focus: true, animate: true, scroll: true });
      }
    });
  }
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (step > 1) setStep(step - 1, { focus: true, animate: true, scroll: true });
    });
  }

  function validateDetails() {
    const name = form.querySelector('input[name="name"]');
    const email = form.querySelector('input[name="email"]');
    if (!name || !name.value.trim()) {
      if (name) name.focus();
      announce('Please enter your name.');
      return false;
    }
    if (!email || !email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      if (email) email.focus();
      announce('Please enter a valid email address.');
      return false;
    }
    return true;
  }

  function confirmationText() {
    const serviceName = selectedService ? selectedService.name : 'a service';
    let withWho;
    if (!selectedStylist || selectedStylist.id === 'any') withWho = ', no stylist preference,';
    else withWho = ' with ' + selectedStylist.name;
    const when = selectedDay ? formatDay(selectedDay, true) : 'the selected day';
    const time = selectedTime || 'the selected time';
    return "You're booked for " + serviceName + withWho + ' on ' + when + ' at ' + time;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!root.classList.contains('is-booking')) return;
    if (!selectedService) { setStep(1, { focus: true, scroll: true }); announce('Choose a service, stylist, day, and time before confirming.'); return; }
    if (!selectedStylist) { setStep(2, { focus: true, scroll: true }); return; }
    if (!selectedDay) { setStep(3, { focus: true, scroll: true }); return; }
    if (!selectedTime) { setStep(4, { focus: true, scroll: true }); return; }
    if (step !== 5) { setStep(5, { focus: true, animate: true, scroll: true }); return; }
    if (!validateDetails()) return;
    if (summary) summary.textContent = confirmationText();
    if (confirm) confirm.hidden = false;
    root.classList.add('is-book-done');
    announce(confirmationText() + ' This is a demo. Nothing was booked.');
    requestAnimationFrame(scrollStepIntoView);
    if (resetBtn) resetBtn.focus();
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      selectedService = null;
      selectedStylist = null;
      selectedDay = null;
      selectedTime = null;
      if (serviceInput) serviceInput.value = '';
      if (stylistInput) stylistInput.value = '';
      if (dayInput) dayInput.value = '';
      if (timeInput) timeInput.value = '';
      form.reset();
      if (confirm) confirm.hidden = true;
      root.classList.remove('is-book-done');
      renderChoices();
      renderMonth();
      renderSlots();
      setStep(1, { focus: true, scroll: true });
      announce('Schedule another appointment. Choose a service.');
    });
  }

  function keepFieldInView(el) {
    const move = () => {
      const viewport = window.visualViewport;
      const height = viewport ? viewport.height : window.innerHeight;
      const offset = viewport ? viewport.offsetTop : 0;
      const rect = el.getBoundingClientRect();
      const top = offset + 12;
      const bottom = offset + height - 16;
      if (rect.bottom > bottom || rect.top < top) {
        el.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    };
    requestAnimationFrame(() => setTimeout(move, 60));
  }

  form.querySelectorAll('input, textarea, select').forEach((el) => {
    el.addEventListener('focus', () => keepFieldInView(el));
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      const el = document.activeElement;
      if (el && form.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
        keepFieldInView(el);
      }
    });
  }

  renderChoices();
  renderMonth();
  setStep(1);
  root.classList.add('is-booking');
}

function initFilm() {
  const track = document.getElementById('film');
  const stage = document.getElementById('stage');
  const progressBar = document.querySelector('.lb-progress i');
  const wipe = document.querySelector('.wipe');
  const svg = document.querySelector('.film-svg');
  if (!track || !stage) return;

  document.documentElement.classList.add('is-film');
  document.documentElement.style.setProperty('--film-height', '900vh');

  const header = document.querySelector('.top');
  function syncLetterbox() {
    if (!header) return;
    const height = Math.ceil(header.getBoundingClientRect().height);
    if (height > 0) document.documentElement.style.setProperty('--lb-top', height + 'px');
  }
  syncLetterbox();

  const shots = {
    title: document.querySelector('.shot-title'),
    room: document.querySelector('.shot-room'),
    services: document.querySelector('.shot-services'),
    process: document.querySelector('.shot-process'),
    stylists: document.querySelector('.shot-stylists'),
    studio: document.querySelector('.shot-studio'),
    questions: document.querySelector('.shot-questions'),
  };
  const shotList = Object.values(shots).filter(Boolean);

  utils.set(shotList, { opacity: 0, pointerEvents: 'none' });
  utils.set(shots.title, { opacity: 1 });
  if (wipe) utils.set(wipe, { y: '101%' });

  const roomImg = shots.room && shots.room.querySelector('.media img');
  const hairImg = shots.services && shots.services.querySelector('.media img');
  const studioImg = shots.studio && shots.studio.querySelector('.media img');
  if (roomImg) utils.set(roomImg, { scale: 1.12, x: '0%', y: '0%' });
  if (hairImg) utils.set(hairImg, { scale: 1.16, x: '3%', y: '-2%' });
  if (studioImg) utils.set(studioImg, { scale: 1.14, x: '-3%', y: '2%' });

  const splits = [];
  function split(selector, params) {
    const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!el) return null;
    try {
      const s = splitText(el, params);
      splits.push(s);
      return s;
    } catch (err) {
      return null;
    }
  }

  const charClip = { chars: true, words: { wrap: 'clip' } };
  const titleSplit = split('.film-title', charClip);
  const tagSplit = split('.title-tag', { chars: true });
  const roomA = split('.room-title:not(.room-title-b)', charClip);
  const roomB = split('.room-title-b', charClip);
  const servicesTitle = split('.shot-services h2', charClip);
  const processTitle = split('.shot-process h2', charClip);
  const stylistsTitle = split('.shot-stylists h2', charClip);
  const studioTitle = split('.shot-studio h2', charClip);
  const questionsTitle = split('.shot-questions h2', charClip);

  function hideChars(splitObj) {
    if (splitObj && splitObj.chars) utils.set(splitObj.chars, { y: '110%', opacity: 0 });
  }
  hideChars(titleSplit);
  if (tagSplit) utils.set(tagSplit.chars, { opacity: 0 });
  hideChars(roomA);
  hideChars(roomB);
  hideChars(servicesTitle);
  hideChars(processTitle);
  hideChars(stylistsTitle);
  hideChars(studioTitle);
  hideChars(questionsTitle);

  utils.set('.title-kicker, .chair-logo, .schedule-cta', { opacity: 0 });
  utils.set('.shot-room .lede, .shot-room .kicker', { opacity: 0, y: 16 });
  utils.set('.shot-services .kicker, .shot-services .lede, .shot-services .service-list li', { opacity: 0, y: 16 });
  utils.set('.shot-process .kicker, .shot-process li', { opacity: 0, y: 16 });
  utils.set('.shot-stylists .kicker, .shot-stylists .lede, .shot-stylists .stylist-card', { opacity: 0, y: 16 });
  utils.set('.shot-studio .kicker, .shot-studio .lede, .shot-studio .hours', { opacity: 0, y: 16 });
  utils.set('.shot-questions .kicker, .shot-questions details', { opacity: 0, y: 16 });

  let drawables = [];
  try {
    drawables = createDrawable('.logo-stroke');
    if (drawables && drawables.length) utils.set(drawables, { draw: '0 0' });
  } catch (err) {
    drawables = [];
  }

  const morphLine = document.querySelector('.morph-line');
  const morphB = document.querySelector('.morph-line-b');
  const morphC = document.querySelector('.morph-line-c');
  if (morphLine) utils.set(morphLine, { opacity: 0 });

  function revealChars(timeline, splitObj, fallback, start, staggerMs) {
    if (splitObj && splitObj.chars && splitObj.chars.length) {
      timeline.add(
        splitObj.chars,
        { y: '0%', opacity: 1, duration: 420, ease: 'out(3)' },
        stagger(staggerMs, { start })
      );
    } else if (fallback) {
      timeline.add(fallback, { opacity: 1, duration: 400, ease: 'out(2)' }, start);
    }
  }

  const intro = createTimeline({
    autoplay: true,
    defaults: { ease: 'out(3)', duration: 700 },
  });
  if (drawables && drawables.length) {
    intro.add(drawables, { draw: '0 1', duration: 1100, ease: 'inOut(3)' }, 0);
  }
  intro.add('.chair-logo', { opacity: 1, duration: 600, ease: 'out(2)' }, 0);
  intro.add('.title-kicker', { opacity: 1, duration: 500 }, 180);
  revealChars(intro, titleSplit, '.film-title', 260, 26);
  if (tagSplit && tagSplit.chars) {
    intro.add(tagSplit.chars, { opacity: 1, duration: 30, ease: 'linear' }, stagger(16, { start: 820 }));
  } else {
    intro.add('.title-tag', { opacity: 1, duration: 500 }, 820);
  }
  intro.add('.schedule-cta', { opacity: 1, duration: 500, ease: 'out(2)' }, 1100);
  if (morphLine) intro.add(morphLine, { opacity: 1, duration: 500 }, 700);

  const tl = createTimeline({
    defaults: { ease: 'inOut(2)', duration: 700 },
    autoplay: false,
  });

  const wipeToRoom = 2000;
  const roomStart = wipeToRoom + 480;
  const toServices = 5600;
  const servicesIn = toServices;
  const wipeToProcess = 8800;
  const processStart = wipeToProcess + 480;
  const toStylists = 11800;
  const toStudio = 14600;
  const toQuestions = 17600;

  tl.add({ duration: wipeToRoom }, 0);

  if (wipe) tl.add(wipe, { y: ['101%', '0%'], duration: 480, ease: 'inOut(3)' }, wipeToRoom);
  tl.add(shots.title, { opacity: 0, duration: 1, ease: 'linear' }, roomStart);
  tl.add(shots.room, { opacity: 1, duration: 1, ease: 'linear' }, roomStart);
  if (wipe) tl.add(wipe, { y: ['0%', '-101%'], duration: 480, ease: 'inOut(3)' }, roomStart);

  if (roomImg) {
    tl.add(roomImg, { scale: 1.2, x: '-4%', y: '3%', duration: toServices - roomStart, ease: 'linear' }, roomStart);
  }
  tl.add('.shot-room .kicker', { opacity: 1, y: 0, duration: 360, ease: 'out(2)' }, roomStart + 80);
  revealChars(tl, roomA, '.room-title:not(.room-title-b)', roomStart + 120, 16);
  revealChars(tl, roomB, '.room-title-b', roomStart + 360, 16);
  tl.add('.shot-room .lede', { opacity: 1, y: 0, duration: 500, ease: 'out(2)' }, roomStart + 700);
  if (morphLine && morphB) {
    tl.add(morphLine, { d: morphTo(morphB), duration: 1200, ease: 'inOut(3)' }, roomStart);
  }

  tl.add(shots.room, { opacity: 0, duration: 700, ease: 'inOut(2)' }, toServices);
  tl.add(shots.services, { opacity: 1, duration: 700, ease: 'inOut(2)' }, toServices);
  if (hairImg) {
    tl.add(hairImg, { scale: 1.22, x: '-3%', y: '3%', duration: wipeToProcess - toServices, ease: 'linear' }, servicesIn);
  }
  tl.add('.shot-services .kicker', { opacity: 1, y: 0, duration: 360, ease: 'out(2)' }, servicesIn + 80);
  revealChars(tl, servicesTitle, '.shot-services h2', servicesIn + 120, 16);
  tl.add('.shot-services .lede', { opacity: 1, y: 0, duration: 450, ease: 'out(2)' }, servicesIn + 360);
  tl.add('.shot-services .service-list li', { opacity: 1, y: 0, duration: 400, ease: 'out(2)' }, stagger(70, { start: servicesIn + 480 }));

  if (wipe) tl.add(wipe, { y: ['101%', '0%'], duration: 480, ease: 'inOut(3)' }, wipeToProcess);
  tl.add(shots.services, { opacity: 0, duration: 1, ease: 'linear' }, processStart);
  tl.add(shots.process, { opacity: 1, duration: 1, ease: 'linear' }, processStart);
  if (wipe) tl.add(wipe, { y: ['0%', '-101%'], duration: 480, ease: 'inOut(3)' }, processStart);
  tl.add('.shot-process .kicker', { opacity: 1, y: 0, duration: 360, ease: 'out(2)' }, processStart + 40);
  revealChars(tl, processTitle, '.shot-process h2', processStart + 80, 16);
  tl.add('.shot-process li', { opacity: 1, y: 0, duration: 420, ease: 'out(2)' }, stagger(90, { start: processStart + 320 }));
  if (morphLine && morphC) {
    tl.add(morphLine, { d: morphTo(morphC), duration: 1000, ease: 'inOut(3)' }, processStart);
  }

  tl.add(shots.process, { opacity: 0, duration: 600, ease: 'inOut(2)' }, toStylists);
  tl.add(shots.stylists, { opacity: 1, duration: 600, ease: 'inOut(2)' }, toStylists);
  tl.add('.shot-stylists .kicker', { opacity: 1, y: 0, duration: 360, ease: 'out(2)' }, toStylists + 80);
  revealChars(tl, stylistsTitle, '.shot-stylists h2', toStylists + 120, 16);
  tl.add('.shot-stylists .lede', { opacity: 1, y: 0, duration: 400, ease: 'out(2)' }, toStylists + 360);
  tl.add('.shot-stylists .stylist-card', { opacity: 1, y: 0, duration: 450, ease: 'out(2)' }, stagger(100, { start: toStylists + 480 }));

  tl.add(shots.stylists, { opacity: 0, duration: 700, ease: 'inOut(2)' }, toStudio);
  tl.add(shots.studio, { opacity: 1, duration: 700, ease: 'inOut(2)' }, toStudio);
  if (studioImg) {
    tl.add(studioImg, { scale: 1.22, x: '3%', y: '-3%', duration: toQuestions - toStudio, ease: 'linear' }, toStudio);
  }
  tl.add('.shot-studio .kicker', { opacity: 1, y: 0, duration: 360, ease: 'out(2)' }, toStudio + 80);
  revealChars(tl, studioTitle, '.shot-studio h2', toStudio + 120, 16);
  tl.add('.shot-studio .lede', { opacity: 1, y: 0, duration: 500, ease: 'out(2)' }, toStudio + 480);
  tl.add('.shot-studio .hours', { opacity: 1, y: 0, duration: 500, ease: 'out(2)' }, toStudio + 640);
  if (morphLine && morphB) {
    tl.add(morphLine, { d: morphTo(morphB), duration: 1200, ease: 'inOut(3)' }, toStudio);
  }

  tl.add(shots.studio, { opacity: 0, duration: 650, ease: 'inOut(2)' }, toQuestions);
  tl.add(shots.questions, { opacity: 1, duration: 650, ease: 'inOut(2)' }, toQuestions);
  tl.add('.shot-questions .kicker', { opacity: 1, y: 0, duration: 360, ease: 'out(2)' }, toQuestions + 80);
  revealChars(tl, questionsTitle, '.shot-questions h2', toQuestions + 120, 16);
  tl.add('.shot-questions details', { opacity: 1, y: 0, duration: 400, ease: 'out(2)' }, stagger(70, { start: toQuestions + 400 }));
  tl.add({ duration: 1800 }, toQuestions + 1600);

  const duration = tl.duration || 1;
  const sceneAt = {
    top: 0,
    room: roomStart / duration,
    services: toServices / duration,
    process: processStart / duration,
    stylists: toStylists / duration,
    area: toStudio / duration,
    questions: toQuestions / duration,
  };

  const points = [
    { id: 'title', at: 0 },
    { id: 'room', at: roomStart / duration },
    { id: 'services', at: toServices / duration },
    { id: 'process', at: processStart / duration },
    { id: 'stylists', at: toStylists / duration },
    { id: 'studio', at: toStudio / duration },
    { id: 'questions', at: toQuestions / duration },
  ];

  function setActiveShot(progress) {
    let current = 'title';
    for (const point of points) {
      if (progress >= point.at - 0.001) current = point.id;
    }
    shotList.forEach((shot) => {
      shot.style.pointerEvents = shot.dataset.shot === current ? 'auto' : 'none';
    });
    if (svg) svg.classList.toggle('is-morph-off', false);
  }

  const scrollObserver = onScroll({
    target: track,
    enter: 'top top',
    leave: 'bottom bottom',
    sync: true,
    onUpdate: (self) => {
      if (progressBar) progressBar.style.transform = 'scaleX(' + self.progress + ')';
      setActiveShot(self.progress);
    },
  });
  scrollObserver.link(tl);

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !document.documentElement.classList.contains('is-film')) return;
    const id = link.getAttribute('href').slice(1);
    if (id === 'book') {
      event.preventDefault();
      const el = document.getElementById('book');
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'auto' });
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(sceneAt, id) && id !== 'top') return;
    event.preventDefault();
    const progress = sceneAt[id] || 0;
    const max = Math.max(1, track.offsetHeight - window.innerHeight);
    const top = track.getBoundingClientRect().top + window.scrollY + progress * max;
    window.scrollTo({ top, behavior: 'auto' });
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      syncLetterbox();
      splits.forEach((s) => {
        try { s.refresh(); } catch (err) { /* ignore */ }
      });
      try { scrollObserver.refresh(); } catch (err) { /* ignore */ }
    }, 160);
  });

  const images = [roomImg, hairImg, studioImg].filter(Boolean);
  Promise.race([
    Promise.all(images.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()))),
    new Promise((resolve) => setTimeout(resolve, 900)),
  ]).then(() => {
    syncLetterbox();
    try { scrollObserver.refresh(); } catch (err) { /* ignore */ }
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      syncLetterbox();
      try { scrollObserver.refresh(); } catch (err) { /* ignore */ }
    });
  }
}
