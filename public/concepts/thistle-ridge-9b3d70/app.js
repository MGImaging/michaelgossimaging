(function () {
  var form = document.querySelector(".quote-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var note = document.getElementById("concept-note");
      if (note) note.classList.add("is-on");
      form.reset();
    });
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap;
  var plugins = [window.ScrollTrigger];
  if (window.SplitText) plugins.push(window.SplitText);
  if (window.DrawSVGPlugin) plugins.push(window.DrawSVGPlugin);
  if (window.Flip) plugins.push(window.Flip);
  gsap.registerPlugin.apply(gsap, plugins);

  document.documentElement.classList.add("is-assemble");
  ScrollTrigger.config({ ignoreMobileResize: true });

  var SCRUB = 0.6;
  var visible = "opacity,visibility,transform";
  var started = false;

  function revealAll() {
    if (window.SplitText && typeof SplitText.revert === "function") {
      try { SplitText.revert(); } catch (err) { /* leave text as-is */ }
    }
    if (window.ScrollTrigger) ScrollTrigger.getAll().forEach(function (st) { st.kill(); });
    gsap.killTweensOf("*");
    teardownHeroPhoto();
    gsap.set("header .brand, header nav a, .hero-card, .hero-card .eyebrow, .hero-card h1, .hero-card .lede, .hero-card .button, .hero-frame, .hero-frame img, .band h2, .section-rule, .rows article, .process li, .step-idx, #area p, #questions details, #quote > div, #quote .quote-form, #quote .quote-form > *, footer, footer p, .brand-roof", {
      clearProps: "all"
    });
    document.querySelectorAll(".step-idx[data-final]").forEach(function (el) {
      el.textContent = el.getAttribute("data-final");
    });
    document.documentElement.classList.remove("is-assemble");
  }

  function splitWords(el) {
    if (!el || !window.SplitText) return null;
    try {
      return SplitText.create(el, {
        type: "words",
        mask: "words",
        aria: "auto",
        smartWrap: true
      });
    } catch (err) {
      return null;
    }
  }

  function enter(trigger, extra) {
    var conf = {
      trigger: trigger,
      start: "top 86%",
      end: "top 38%",
      scrub: SCRUB,
      invalidateOnRefresh: true
    };
    if (extra) {
      Object.keys(extra).forEach(function (key) { conf[key] = extra[key]; });
    }
    return conf;
  }

  function drawLine(tl, root, position) {
    var line = root && root.querySelector(".section-rule line");
    if (!line) return;
    if (window.DrawSVGPlugin) {
      tl.fromTo(line, { drawSVG: "0%" }, { drawSVG: "100%", ease: "none", duration: 0.5 }, position);
    } else {
      tl.fromTo(line, { autoAlpha: 0 }, { autoAlpha: 1, ease: "none", duration: 0.4 }, position);
    }
  }

  function afterImage(img, fn) {
    if (!img) { fn(); return; }
    var started = false;
    function go() {
      if (started) return;
      started = true;
      fn();
    }
    if (img.complete && img.naturalWidth) {
      if (img.decode) img.decode().then(go).catch(go);
      else go();
      return;
    }
    img.addEventListener("load", function () {
      if (img.decode) img.decode().then(go).catch(go);
      else go();
    }, { once: true });
    img.addEventListener("error", go, { once: true });
    window.setTimeout(go, 900);
  }

  function heroMode() {
    try {
      var value = new URLSearchParams(window.location.search).get("hero");
      if (value === "b" || value === "c") return value;
    } catch (err) { /* default */ }
    return "a";
  }

  function teardownHeroPhoto() {
    var frame = document.querySelector(".hero-frame");
    if (!frame) return;
    frame.querySelectorAll(".hero-panel, .hero-veil").forEach(function (el) { el.remove(); });
    frame.classList.remove("is-panels");
    var original = frame.querySelector(":scope > img");
    if (original) {
      original.style.display = "";
      original.style.visibility = "";
    }
    gsap.set(frame, { clearProps: "clip-path,webkitClipPath,willChange,transform" });
    if (original) gsap.set(original, { clearProps: "transform,opacity,visibility,clip-path,webkitClipPath" });
  }

  function gableClip(kind) {
    if (kind === "peak") return "polygon(50% 20%, 50% 20%, 63% 46%, 37% 46%)";
    if (kind === "roof") return "polygon(50% 0%, 50% 0%, 100% 100%, 0% 100%)";
    return "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";
  }

  function buildHeroGable(tl, frame, photo) {
    if (!frame || !photo) return;
    frame.style.willChange = "clip-path";
    tl.fromTo(photo, { scale: 1.16 }, { scale: 1, duration: 1.55, ease: "power4.out" }, 0.05);
    tl.fromTo(frame, { clipPath: gableClip("peak"), webkitClipPath: gableClip("peak") }, {
      clipPath: gableClip("roof"),
      webkitClipPath: gableClip("roof"),
      duration: 0.72,
      ease: "power4.out"
    }, 0.06);
    tl.to(frame, {
      clipPath: gableClip("full"),
      webkitClipPath: gableClip("full"),
      duration: 0.85,
      ease: "expo.out",
      onComplete: function () {
        gsap.set(frame, { clearProps: "clip-path,webkitClipPath,willChange" });
        gsap.set(photo, { clearProps: "transform" });
      }
    }, 0.7);
  }

  function buildHeroZoom(frame, photo) {
    if (!frame || !photo) return;
    var veil = document.createElement("span");
    veil.className = "hero-veil";
    veil.setAttribute("aria-hidden", "true");
    frame.appendChild(veil);
    var startAt = Math.max(0, Math.round(frame.getBoundingClientRect().top));
    gsap.set(photo, { scale: 1.28, transformOrigin: "50% 50%" });
    gsap.set(veil, { opacity: 0.45 });
    var zoom = {
      trigger: frame,
      start: "top " + startAt + "px",
      end: "+=90%",
      scrub: 0.65,
      invalidateOnRefresh: true
    };
    gsap.to(photo, { scale: 1, ease: "none", scrollTrigger: zoom });
    gsap.to(veil, {
      opacity: 0,
      ease: "none",
      scrollTrigger: zoom,
      onComplete: function () {
        if (veil.parentNode) veil.remove();
        gsap.set(photo, { clearProps: "transform" });
      }
    });
  }

  function layoutHeroPanels(frame, panels) {
    var fw = frame.clientWidth;
    var fh = Math.max(frame.clientHeight, Math.round(window.innerHeight * 0.78));
    var n = panels.length;
    var slice = fw / n;
    panels.forEach(function (panel, i) {
      panel.style.left = (i * slice) + "px";
      panel.style.width = (slice + 1) + "px";
      panel.style.height = fh + "px";
      var img = panel.querySelector("img");
      img.style.width = fw + "px";
      img.style.height = fh + "px";
      img.style.left = (-i * slice) + "px";
    });
  }

  function buildHeroPanels(tl, frame, photo) {
    if (!frame || !photo) return;
    var src = photo.getAttribute("src");
    var w = photo.getAttribute("width") || 1600;
    var h = photo.getAttribute("height") || 1066;
    var panels = [];
    frame.classList.add("is-panels");
    for (var i = 0; i < 4; i += 1) {
      var panel = document.createElement("div");
      panel.className = "hero-panel";
      var slice = document.createElement("img");
      slice.src = src;
      slice.width = Number(w);
      slice.height = Number(h);
      slice.alt = "";
      slice.setAttribute("aria-hidden", "true");
      slice.decoding = "async";
      panel.appendChild(slice);
      frame.appendChild(panel);
      panels.push(panel);
    }
    layoutHeroPanels(frame, panels);
    photo.style.display = "none";
    gsap.set(panels, { willChange: "transform" });
    tl.fromTo(panels, {
      xPercent: function (i) { return i % 2 === 0 ? -100 : 100; }
    }, {
      xPercent: 0,
      duration: 1.15,
      stagger: 0.085,
      ease: "expo.out",
      onComplete: function () {
        gsap.set(panels, { clearProps: "transform,willChange" });
      }
    }, 0.04);
  }

  function buildIntro() {
    var headerBrand = document.querySelector("header .brand");
    var navLinks = document.querySelectorAll("header nav a");
    var roofs = document.querySelectorAll(".brand-roof");
    var frame = document.querySelector(".hero-frame");
    var photo = frame ? frame.querySelector("img") : null;
    var card = document.querySelector(".hero-card");
    var eyebrow = card ? card.querySelector(".eyebrow") : null;
    var headline = card ? card.querySelector("h1") : null;
    var lede = card ? card.querySelector(".lede") : null;
    var button = card ? card.querySelector(".button") : null;
    var atTop = window.scrollY < 100;
    var mode = heroMode();
    var split = splitWords(headline);
    var words = split && split.words && split.words.length ? split.words : (headline ? [headline] : []);

    document.documentElement.setAttribute("data-hero", mode);

    if (!atTop) {
      if (photo) gsap.set(photo, { clearProps: visible });
      return;
    }

    var tl = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: function () {
        gsap.set([headerBrand, navLinks, eyebrow, lede, button].filter(Boolean), {
          clearProps: visible
        });
      }
    });

    if (headerBrand) {
      tl.from(headerBrand, { y: -28, autoAlpha: 0, duration: 0.7, clearProps: visible }, 0);
    }
    if (navLinks.length) {
      tl.from(navLinks, { y: -18, autoAlpha: 0, duration: 0.5, stagger: 0.06, clearProps: visible }, 0.1);
    }
    if (roofs.length && window.DrawSVGPlugin) {
      tl.fromTo(roofs, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.85, stagger: 0.12, ease: "power2.out" }, 0.05);
    }

    if (mode === "b") {
      buildHeroZoom(frame, photo);
    } else if (mode === "c") {
      buildHeroPanels(tl, frame, photo);
    } else {
      buildHeroGable(tl, frame, photo);
    }

    if (eyebrow) {
      tl.from(eyebrow, { x: -28, autoAlpha: 0, duration: 0.55, clearProps: visible }, 0.28);
    }
    if (words.length) {
      tl.from(words, { yPercent: 110, duration: 0.8, stagger: 0.07, ease: "power3.out" }, 0.38);
    }
    if (lede) {
      tl.from(lede, { y: 22, autoAlpha: 0, duration: 0.6, clearProps: visible }, 0.7);
    }
    if (button) {
      tl.from(button, { y: 16, autoAlpha: 0, duration: 0.5, clearProps: visible }, 0.82);
    }
  }

  function buildServices() {
    var section = document.getElementById("services");
    if (!section) return;
    var heading = section.querySelector("h2");
    var split = splitWords(heading);
    var cards = section.querySelectorAll(".rows article");
    var head = heading || section;
    var tl = gsap.timeline({ scrollTrigger: enter(head, { end: "top 52%" }) });
    if (split && split.words.length) {
      tl.from(split.words, { yPercent: 110, stagger: 0.06, ease: "none", duration: 0.45 }, 0);
    } else if (heading) {
      tl.from(heading, { y: 20, autoAlpha: 0, duration: 0.4, ease: "none" }, 0);
    }
    drawLine(tl, section, 0.08);
    cards.forEach(function (card, i) {
      gsap.from(card, {
        x: i % 2 === 0 ? -72 : 72,
        autoAlpha: 0,
        ease: "power2.out",
        scrollTrigger: enter(card, { start: "top 90%", end: "top 58%" })
      });
    });
  }

  function buildProcess() {
    var section = document.getElementById("process");
    if (!section) return;
    var heading = section.querySelector("h2");
    var split = splitWords(heading);
    var steps = section.querySelectorAll("li");
    var head = heading || section;
    var tl = gsap.timeline({ scrollTrigger: enter(head, { end: "top 52%" }) });
    if (split && split.words.length) {
      tl.from(split.words, { yPercent: 110, stagger: 0.04, ease: "none", duration: 0.45 }, 0);
    } else if (heading) {
      tl.from(heading, { y: 20, autoAlpha: 0, duration: 0.4, ease: "none" }, 0);
    }
    drawLine(tl, section, 0.08);
    steps.forEach(function (step, i) {
      var el = step.querySelector(".step-idx");
      var target = i + 1;
      var finalLabel = el ? el.textContent : "";
      if (el) el.setAttribute("data-final", finalLabel);
      gsap.from(step, {
        y: 36,
        autoAlpha: 0,
        ease: "power2.out",
        scrollTrigger: enter(step, { start: "top 90%", end: "top 52%" }),
        onUpdate: function () {
          if (!el) return;
          var value = Math.round(Math.min(1, this.progress() / 0.55) * target);
          el.textContent = value < 10 ? "0" + value : String(value);
        },
        onComplete: function () { if (el) el.textContent = finalLabel; },
        onReverseComplete: function () { if (el) el.textContent = "00"; }
      });
    });
  }

  function buildArea() {
    var section = document.getElementById("area");
    if (!section) return;
    var heading = section.querySelector("h2");
    var copy = section.querySelector("p");
    var titleSplit = splitWords(heading);
    var lineSplit = null;
    if (copy && window.SplitText) {
      try {
        lineSplit = SplitText.create(copy, {
          type: "lines",
          mask: "lines",
          aria: "auto"
        });
      } catch (err) {
        lineSplit = null;
      }
    }
    var tl = gsap.timeline({ scrollTrigger: enter(section, { end: "top 42%" }) });
    if (titleSplit && titleSplit.words.length) {
      tl.from(titleSplit.words, { yPercent: 110, stagger: 0.05, ease: "none", duration: 0.4 }, 0);
    } else if (heading) {
      tl.from(heading, { y: 18, autoAlpha: 0, duration: 0.4, ease: "none" }, 0);
    }
    drawLine(tl, section, 0.06);
    var lines = lineSplit && lineSplit.lines && lineSplit.lines.length ? lineSplit.lines : (copy ? [copy] : []);
    if (lines.length) {
      tl.from(lines, { yPercent: 110, autoAlpha: 0, stagger: 0.1, ease: "power2.out", duration: 0.5 }, 0.16);
    }
  }

  function buildQuestions() {
    var section = document.getElementById("questions");
    if (!section) return;
    var heading = section.querySelector("h2");
    var split = splitWords(heading);
    var items = section.querySelectorAll("details");
    var head = heading || section;
    var tl = gsap.timeline({ scrollTrigger: enter(head, { end: "top 52%" }) });
    if (split && split.words.length) {
      tl.from(split.words, { yPercent: 110, stagger: 0.05, ease: "none", duration: 0.4 }, 0);
    } else if (heading) {
      tl.from(heading, { y: 18, autoAlpha: 0, duration: 0.4, ease: "none" }, 0);
    }
    drawLine(tl, section, 0.06);
    items.forEach(function (item, i) {
      gsap.from(item, {
        x: i % 2 === 0 ? -48 : 48,
        autoAlpha: 0,
        ease: "power2.out",
        scrollTrigger: enter(item, { start: "top 92%", end: "top 62%" })
      });
    });
  }

  function buildQuote() {
    var section = document.getElementById("quote");
    if (!section) return;
    var copyCol = section.querySelector(":scope > div");
    var heading = section.querySelector("h2");
    var split = splitWords(heading);
    var form = section.querySelector(".quote-form");
    var fields = form ? form.querySelectorAll(":scope > *:not(.form-note)") : [];
    var rest = [];
    if (copyCol) {
      rest = Array.prototype.filter.call(copyCol.children, function (el) {
        return el !== heading && !el.classList.contains("section-rule");
      });
    }
    var tl = gsap.timeline({ scrollTrigger: enter(section, { start: "top 88%", end: "top 40%" }) });
    if (split && split.words.length) {
      tl.from(split.words, { yPercent: 110, stagger: 0.05, ease: "none", duration: 0.4 }, 0);
    } else if (heading) {
      tl.from(heading, { y: 18, autoAlpha: 0, duration: 0.4, ease: "none" }, 0);
    }
    drawLine(tl, section, 0.06);
    if (rest.length) {
      tl.from(rest, { y: 18, autoAlpha: 0, stagger: 0.08, ease: "power2.out", duration: 0.45 }, 0.12);
    }
    if (fields.length) {
      tl.from(fields, { y: 24, autoAlpha: 0, stagger: 0.07, ease: "power2.out", duration: 0.45 }, 0.2);
    }
  }

  function buildFooter() {
    var footer = document.querySelector("footer");
    if (!footer) return;
    var parts = footer.querySelectorAll("p");
    var tl = gsap.timeline({
      scrollTrigger: enter(footer, { start: "top 98%", end: "top 72%" })
    });
    if (parts.length) {
      tl.from(parts, { y: 20, autoAlpha: 0, stagger: 0.12, ease: "power2.out", duration: 0.5 }, 0);
    } else {
      tl.from(footer, { y: 28, autoAlpha: 0, ease: "power2.out", duration: 0.5 }, 0);
    }
  }

  function start() {
    if (started) return;
    started = true;
    try {
      buildIntro();
      buildServices();
      buildProcess();
      buildArea();
      buildQuestions();
      buildQuote();
      buildFooter();
      ScrollTrigger.refresh();
    } catch (err) {
      revealAll();
    }
  }

  afterImage(document.querySelector(".hero-frame img"), start);

  window.setTimeout(function () {
    if (!started) revealAll();
  }, 2000);
})();
