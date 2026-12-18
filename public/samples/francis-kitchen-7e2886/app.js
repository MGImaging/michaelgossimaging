(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = document.querySelectorAll('.reveal, .reveal-art');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in'));
    return;
  }
  // stagger siblings that reveal together
  const groups = new Map();
  document.querySelectorAll('.reveal').forEach((el) => {
    const p = el.parentElement;
    if (!groups.has(p)) groups.set(p, 0);
    const i = groups.get(p);
    if (i > 0) el.style.setProperty('--d', Math.min(i * 0.12, 0.5) + 's');
    groups.set(p, i + 1);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((el) => io.observe(el));
  // hero art shows on load
  requestAnimationFrame(() => {
    document.querySelectorAll('.hero .reveal, .hero .reveal-art').forEach((el) => el.classList.add('in'));
  });
})();
