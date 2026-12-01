import {
  createTimeline,
  onScroll,
  stagger,
  splitText,
  createDrawable,
  morphTo,
  utils,
} from 'https://cdn.jsdelivr.net/npm/animejs@4.5.0/+esm';

const form = document.querySelector('.book-form');
if (form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const note = document.getElementById('concept-note');
    if (note) note.classList.add('is-on');
    form.reset();
  });
}

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduce && createTimeline && onScroll) {
  initFilm();
}

function initFilm() {
  const track = document.getElementById('film');
  const stage = document.getElementById('stage');
  const progressBar = document.querySelector('.lb-progress i');
  const wipe = document.querySelector('.wipe');
  const svg = document.querySelector('.film-svg');
  if (!track || !stage) return;

  document.documentElement.classList.add('is-film');
  document.documentElement.style.setProperty('--film-height', '1100vh');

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
    book: document.querySelector('.shot-book'),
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
  const bookTitle = split('.shot-book h2', charClip);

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
  hideChars(bookTitle);

  utils.set('.title-kicker, .chair-logo', { opacity: 0 });
  utils.set('.shot-room .lede, .shot-room .kicker', { opacity: 0, y: 16 });
  utils.set('.shot-services .kicker, .shot-services .lede, .shot-services .service-list li', { opacity: 0, y: 16 });
  utils.set('.shot-process .kicker, .shot-process li', { opacity: 0, y: 16 });
  utils.set('.shot-stylists .kicker, .shot-stylists .lede, .shot-stylists .stylist-card', { opacity: 0, y: 16 });
  utils.set('.shot-studio .kicker, .shot-studio .lede, .shot-studio .hours', { opacity: 0, y: 16 });
  utils.set('.shot-questions .kicker, .shot-questions details', { opacity: 0, y: 16 });
  utils.set('.shot-book .kicker, .shot-book .lede, .shot-book .contact, .shot-book .example-note, .shot-book .book-form', { opacity: 0, y: 16 });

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

  // Opening title plays in real time, like a film starting. It is not scrubbed,
  // so the first frame is not a blank card if the user has not scrolled yet.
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
  if (morphLine) intro.add(morphLine, { opacity: 1, duration: 500 }, 700);

  // Scroll-scrubbed film. Title is already on screen; each scene reveals quickly, then holds.
  const tl = createTimeline({
    defaults: { ease: 'inOut(2)', duration: 700 },
    autoplay: false,
  });

  const holdTitle = 0;
  const wipeToRoom = 2000;
  const roomStart = wipeToRoom + 480;
  const toServices = 5600;
  const servicesIn = toServices;
  const wipeToProcess = 8800;
  const processStart = wipeToProcess + 480;
  const toStylists = 11800;
  const toStudio = 14600;
  const toQuestions = 17600;
  const wipeToBook = 20600;
  const bookStart = wipeToBook + 480;

  tl.add({ duration: wipeToRoom }, holdTitle);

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

  if (wipe) tl.add(wipe, { y: ['101%', '0%'], duration: 480, ease: 'inOut(3)' }, wipeToBook);
  tl.add(shots.questions, { opacity: 0, duration: 1, ease: 'linear' }, bookStart);
  tl.add(shots.book, { opacity: 1, duration: 1, ease: 'linear' }, bookStart);
  if (wipe) tl.add(wipe, { y: ['0%', '-101%'], duration: 480, ease: 'inOut(3)' }, bookStart);
  if (morphLine) tl.add(morphLine, { opacity: 0, duration: 400, ease: 'out(2)' }, wipeToBook);
  tl.add('.shot-book .kicker', { opacity: 1, y: 0, duration: 360, ease: 'out(2)' }, bookStart + 40);
  revealChars(tl, bookTitle, '.shot-book h2', bookStart + 80, 16);
  tl.add('.shot-book .lede', { opacity: 1, y: 0, duration: 400, ease: 'out(2)' }, bookStart + 300);
  tl.add('.shot-book .contact', { opacity: 1, y: 0, duration: 400, ease: 'out(2)' }, bookStart + 400);
  tl.add('.shot-book .example-note', { opacity: 1, y: 0, duration: 400, ease: 'out(2)' }, bookStart + 480);
  tl.add('.shot-book .book-form', { opacity: 1, y: 0, duration: 500, ease: 'out(2)' }, bookStart + 560);

  // Hold the booking card until the pin can release into the footer credits.
  tl.add({ duration: 2200 }, bookStart + 1200);

  const duration = tl.duration || 1;
  const sceneAt = {
    top: 0,
    room: roomStart / duration,
    services: toServices / duration,
    process: processStart / duration,
    stylists: toStylists / duration,
    area: toStudio / duration,
    questions: toQuestions / duration,
    book: bookStart / duration,
  };

  const points = [
    { id: 'title', at: 0 },
    { id: 'room', at: roomStart / duration },
    { id: 'services', at: toServices / duration },
    { id: 'process', at: processStart / duration },
    { id: 'stylists', at: toStylists / duration },
    { id: 'studio', at: toStudio / duration },
    { id: 'questions', at: toQuestions / duration },
    { id: 'book', at: bookStart / duration },
  ];

  function setActiveShot(progress) {
    let current = 'title';
    for (const point of points) {
      if (progress >= point.at - 0.001) current = point.id;
    }
    shotList.forEach((shot) => {
      shot.style.pointerEvents = shot.dataset.shot === current ? 'auto' : 'none';
    });
    if (svg) svg.classList.toggle('is-morph-off', current === 'book');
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

  document.querySelector('.top')?.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href').slice(1);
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
