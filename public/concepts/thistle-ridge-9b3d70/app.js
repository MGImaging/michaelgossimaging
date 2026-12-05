(function () {
  initConsult();
  initAreaChecker();
  initMapChrome();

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
    gsap.set("header .brand, header nav a, .hero-card, .hero-card .eyebrow, .hero-card h1, .hero-card .lede, .hero-card .button, .hero-frame, .hero-frame img, .band h2, .section-rule, .rows article, .process li, .step-idx, #area .area-intro, #area .area-example-note, #area .area-map-wrap, #area .area-checker, #area .area-zones, #examples .examples-note, #examples .example-card, #questions details, #consult > div, #consult .consult-form, #consult .consult-intro, #consult .consult-intro p, #consult .consult-enhanced, #consult .consult-details, footer, footer p, .brand-roof", {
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

  function teardownHeroPhoto() {
    var frame = document.querySelector(".hero-frame");
    if (!frame) return;
    var photo = frame.querySelector("img");
    gsap.set(frame, { clearProps: "clip-path,webkitClipPath,willChange,transform" });
    if (photo) gsap.set(photo, { clearProps: "transform,opacity,visibility,clip-path,webkitClipPath" });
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
    var split = splitWords(headline);
    var words = split && split.words && split.words.length ? split.words : (headline ? [headline] : []);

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

    buildHeroGable(tl, frame, photo);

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
    var copy = section.querySelector(".area-intro");
    var note = section.querySelector(".area-example-note");
    var map = section.querySelector(".area-map-wrap");
    var checker = section.querySelector(".area-checker");
    var zones = section.querySelector(".area-zones");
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
    if (note) tl.from(note, { y: 14, autoAlpha: 0, ease: "power2.out", duration: 0.4 }, 0.28);
    if (map) tl.from(map, { y: 22, autoAlpha: 0, ease: "power2.out", duration: 0.55 }, 0.34);
    if (checker) tl.from(checker, { y: 22, autoAlpha: 0, ease: "power2.out", duration: 0.55 }, 0.4);
    if (zones) tl.from(zones, { y: 16, autoAlpha: 0, ease: "power2.out", duration: 0.45 }, 0.48);
  }


  function buildExamples() {
    var section = document.getElementById("examples");
    if (!section) return;
    var heading = section.querySelector("h2");
    var note = section.querySelector(".examples-note");
    var cards = section.querySelectorAll(".example-card");
    var split = splitWords(heading);
    var head = heading || section;
    var tl = gsap.timeline({ scrollTrigger: enter(head, { end: "top 52%" }) });
    if (split && split.words.length) {
      tl.from(split.words, { yPercent: 110, stagger: 0.05, ease: "none", duration: 0.4 }, 0);
    } else if (heading) {
      tl.from(heading, { y: 18, autoAlpha: 0, duration: 0.4, ease: "none" }, 0);
    }
    drawLine(tl, section, 0.06);
    if (note) {
      tl.from(note, { y: 16, autoAlpha: 0, ease: "power2.out", duration: 0.45 }, 0.12);
    }
    cards.forEach(function (card, i) {
      gsap.from(card, {
        x: i % 2 === 0 ? -48 : 48,
        autoAlpha: 0,
        ease: "power2.out",
        scrollTrigger: enter(card, { start: "top 90%", end: "top 58%" })
      });
    });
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

  function buildConsult() {
    var section = document.getElementById("consult");
    if (!section) return;
    var copyCol = section.querySelector(".consult-intro");
    var heading = section.querySelector("h2");
    var split = splitWords(heading);
    var widget = section.querySelector(".consult-form");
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
    if (widget) {
      tl.from(widget, { y: 24, autoAlpha: 0, ease: "power2.out", duration: 0.55 }, 0.2);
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
      buildExamples();
      buildQuestions();
      buildConsult();
      buildFooter();
      ScrollTrigger.refresh();
    } catch (err) {
      revealAll();
    }
  }



  function initAreaChecker() {
    var form = document.getElementById("area-form");
    var input = document.getElementById("area-query");
    var live = document.getElementById("area-live");
    var map = document.getElementById("area-map");
    if (!form || !input || !live) return;

    var yesZips = { "00012": 1, "00014": 1, "00018": 1 };
    var maybeZips = { "00021": 1, "00024": 1 };
    var places = {
      "ridge streets": { zone: "yes", place: "ridge-streets" },
      "ridge street": { zone: "yes", place: "ridge-streets" },
      "old blocks": { zone: "yes", place: "old-blocks" },
      "older blocks": { zone: "yes", place: "old-blocks" },
      "millrace": { zone: "yes", place: "millrace" },
      "mill race": { zone: "yes", place: "millrace" },
      "brookbend": { zone: "yes", place: "brookbend" },
      "brook bend": { zone: "yes", place: "brookbend" },
      "cedar hollow": { zone: "maybe", place: "cedar-hollow" },
      "quarry end": { zone: "maybe", place: "quarry-end" },
      "ash common": { zone: "maybe", place: "ash-common" }
    };

    function normalize(value) {
      return String(value || "").trim().toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ");
    }
    function zip5(value) {
      var match = String(value || "").trim().match(/^(\d{5})(?:-\d{4})?$/);
      return match ? match[1] : null;
    }
    function clearLive() {
      while (live.firstChild) live.removeChild(live.firstChild);
    }
    function setMatch(kind, place) {
      if (map) {
        if (kind === "yes" || kind === "maybe" || kind === "no") map.setAttribute("data-match", kind);
        else map.removeAttribute("data-match");
        map.querySelectorAll("[data-place]").forEach(function (el) {
          if (place && el.getAttribute("data-place") === place) el.classList.add("is-current");
          else el.classList.remove("is-current");
        });
      }
      live.className = "area-live" + (kind ? " is-" + kind : "");
      document.querySelectorAll(".area-chip").forEach(function (chip) {
        var on = chip.getAttribute("data-query") === input.value.trim();
        chip.classList.toggle("is-on", on);
        if (on) chip.setAttribute("aria-pressed", "true");
        else chip.removeAttribute("aria-pressed");
      });
    }
    function addText(text) {
      live.appendChild(document.createTextNode(text));
    }
    function addLink(href, text) {
      var link = document.createElement("a");
      link.href = href;
      link.textContent = text;
      live.appendChild(link);
    }

    function check(raw) {
      var text = String(raw == null ? input.value : raw);
      input.value = text.trim();
      var zip = zip5(input.value);
      var key = normalize(input.value);
      var place = key ? places[key] : null;
      clearLive();
      if (!key) {
        setMatch("hint", null);
        addText("Try a ZIP or neighborhood from the examples on this page.");
        return;
      }
      if (place && place.zone === "yes") {
        setMatch("yes", place.place);
        addText("We serve that area. ");
        addLink("#consult", "Schedule a consultation");
        addText(".");
        return;
      }
      if (place && place.zone === "maybe") {
        setMatch("maybe", place.place);
        addText("Maybe, call us. This is on the edge of the example service area. ");
        addLink("tel:+15550100194", "(555) 010-0194");
        addText(".");
        return;
      }
      if (zip && yesZips[zip]) {
        setMatch("yes", null);
        addText("We serve that area. ");
        addLink("#consult", "Schedule a consultation");
        addText(".");
        return;
      }
      if (zip && maybeZips[zip]) {
        setMatch("maybe", null);
        addText("Maybe, call us. This is on the edge of the example service area. ");
        addLink("tel:+15550100194", "(555) 010-0194");
        addText(".");
        return;
      }
      if (zip) {
        setMatch("no", null);
        addText("That looks like it is outside the example service area. We decline work outside a reasonable drive.");
        return;
      }
      setMatch("hint", null);
      addText("Try a ZIP or neighborhood from the examples on this page.");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      check();
    });
    document.querySelectorAll(".area-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        check(chip.getAttribute("data-query") || "");
        input.focus();
      });
    });
  }


  function initMapChrome() {
    var svg = document.getElementById("area-map");
    var frame = svg && svg.closest(".area-map-frame");
    if (!svg || !frame) return;
    var levels = ["0 0 680 540", "80 60 520 413", "150 110 380 302"];
    var level = 0;
    function apply() {
      svg.setAttribute("viewBox", levels[level]);
    }
    var zoomIn = frame.querySelector(".map-zoom-in");
    var zoomOut = frame.querySelector(".map-zoom-out");
    if (zoomIn) {
      zoomIn.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (level < levels.length - 1) {
          level += 1;
          apply();
        }
      });
    }
    if (zoomOut) {
      zoomOut.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (level > 0) {
          level -= 1;
          apply();
        }
      });
    }
  }


  function initConsult() {
    var form = document.getElementById("consult-form");
    if (!form) return;

    var root = document.documentElement;
    var live = document.getElementById("consult-live");
    var grid = form.querySelector(".cal-grid");
    var monthLabel = form.querySelector(".cal-month");
    var prevBtn = form.querySelector(".cal-prev");
    var nextBtn = form.querySelector(".cal-next");
    var backBtn = form.querySelector(".consult-back");
    var nextStepBtn = form.querySelector(".consult-next");
    var resetBtn = form.querySelector(".consult-reset");
    var summary = document.getElementById("consult-summary");
    var dayInput = form.querySelector('input[name="day"]');
    var timeInput = form.querySelector('input[name="time"]');
    var step1 = form.querySelector('.consult-panel[data-step="1"]');
    var step2 = form.querySelector('.consult-panel[data-step="2"]');
    var slotIntro = form.querySelector("[data-slot-intro]");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var TIMES = ["8:00 a.m.", "10:00 a.m.", "1:00 p.m.", "3:00 p.m."];
    var view = startOfDay(new Date());
    var selectedDay = null;
    var selectedTime = null;
    var step = 1;

    function pad(n) { return n < 10 ? "0" + n : String(n); }
    function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function dateKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
    function parseKey(s) {
      var p = s.split("-");
      return new Date(+p[0], +p[1] - 1, +p[2]);
    }
    function today() { return startOfDay(new Date()); }
    function lastBookable() {
      var d = today();
      d.setMonth(d.getMonth() + 2);
      d.setDate(0);
      return d;
    }
    function isClosed(d) {
      return d.getDay() === 0 || d < today();
    }
    function formatDay(d) {
      return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    }
    function announce(msg) {
      if (live) live.textContent = msg;
    }
    function monthStart(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
    function canPrev() { return monthStart(view) > monthStart(today()); }
    function canNext() { return monthStart(view) < monthStart(lastBookable()); }
    function firstViewMonth() {
      var t = today();
      var open = 0;
      var d = startOfDay(t);
      var end = new Date(t.getFullYear(), t.getMonth() + 1, 0);
      while (d <= end) {
        if (!isClosed(d)) open += 1;
        d.setDate(d.getDate() + 1);
      }
      if (open <= 1) {
        var next = new Date(t.getFullYear(), t.getMonth() + 1, 1);
        if (next <= lastBookable()) return next;
      }
      return monthStart(t);
    }
    view = firstViewMonth();

    function setStep(next, opts) {
      step = next;
      root.setAttribute("data-consult-step", String(step));
      if (step1) step1.hidden = step !== 1;
      if (step2) step2.hidden = step !== 2;
      if (step === 1) {
        announce("Step 1 of 3: choose a day" + (selectedDay ? ". " + formatDay(selectedDay) + " is selected." : "."));
        if (opts && opts.focus && grid) {
          var target = grid.querySelector('.cal-day[aria-pressed="true"]') || grid.querySelector(".cal-day:not(:disabled)");
          if (target) target.focus();
        }
      } else if (step === 2) {
        if (slotIntro && selectedDay) {
          slotIntro.textContent = "Example time slots for " + formatDay(selectedDay) + ". A live calendar would show real openings.";
        }
        announce("Step 2 of 3: choose a time for " + formatDay(selectedDay) + ".");
        if (opts && opts.focus) {
          var slot = form.querySelector('.slot[aria-pressed="true"]') || form.querySelector(".slot");
          if (slot) slot.focus();
        }
      } else {
        announce("Step 3 of 3: enter your details for a visit on " + formatDay(selectedDay) + " at " + selectedTime + ".");
        if (opts && opts.focus) {
          var name = form.querySelector('input[name="name"]');
          if (name) name.focus();
        }
      }
    }

    function pickDay(d, silent) {
      selectedDay = startOfDay(d);
      selectedTime = null;
      if (dayInput) dayInput.value = dateKey(selectedDay);
      if (timeInput) timeInput.value = "";
      form.querySelectorAll(".slot").forEach(function (btn) { btn.setAttribute("aria-pressed", "false"); });
      form.querySelectorAll(".cal-day").forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-date") === dateKey(selectedDay) ? "true" : "false");
      });
      if (!silent) announce(formatDay(selectedDay) + " selected. Continue to choose a time.");
    }

    function pickTime(label, silent) {
      selectedTime = label;
      if (timeInput) timeInput.value = label;
      form.querySelectorAll(".slot").forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-time") === label ? "true" : "false");
      });
      if (!silent) announce(label + " selected. Continue to enter your details.");
    }

    function renderMonth() {
      if (!grid || !monthLabel) return;
      monthLabel.textContent = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      if (prevBtn) prevBtn.disabled = !canPrev();
      if (nextBtn) nextBtn.disabled = !canNext();
      grid.innerHTML = "";
      var first = monthStart(view);
      var startWeekday = first.getDay();
      var daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      var i;
      for (i = 0; i < startWeekday; i += 1) {
        var padEl = document.createElement("span");
        padEl.className = "cal-pad";
        padEl.setAttribute("aria-hidden", "true");
        grid.appendChild(padEl);
      }
      for (i = 1; i <= daysInMonth; i += 1) {
        var d = new Date(view.getFullYear(), view.getMonth(), i);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cal-day";
        btn.textContent = String(i);
        btn.setAttribute("data-date", dateKey(d));
        btn.setAttribute("role", "gridcell");
        var closed = isClosed(d);
        var label = formatDay(d);
        if (closed) {
          btn.disabled = true;
          btn.setAttribute("aria-label", label + (d.getDay() === 0 ? ", closed Sundays" : ", past date"));
        } else {
          btn.setAttribute("aria-label", label);
          btn.setAttribute("aria-pressed", selectedDay && dateKey(selectedDay) === dateKey(d) ? "true" : "false");
        }
        if (dateKey(d) === dateKey(today())) btn.classList.add("is-today");
        grid.appendChild(btn);
      }
    }

    function moveMonth(delta) {
      var next = new Date(view.getFullYear(), view.getMonth() + delta, 1);
      if (delta < 0 && !canPrev()) return;
      if (delta > 0 && !canNext()) return;
      view = next;
      renderMonth();
      announce(monthLabel.textContent + ".");
      var target = grid.querySelector('.cal-day[aria-pressed="true"]') || grid.querySelector(".cal-day:not(:disabled)");
      if (target) target.focus();
    }

    function adjacentDay(from, days) {
      var d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
      var min = today();
      var max = lastBookable();
      if (d < min || d > max) return null;
      return d;
    }

    function focusDate(d) {
      if (!d) return;
      if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) {
        view = monthStart(d);
        renderMonth();
      }
      var btn = grid.querySelector('.cal-day[data-date="' + dateKey(d) + '"]');
      if (btn) btn.focus();
    }

    function stepFromDay(current, delta) {
      var d = current;
      var guard = 0;
      while (guard < 60) {
        d = adjacentDay(d, delta);
        if (!d) return null;
        if (!isClosed(d)) return d;
        guard += 1;
      }
      return null;
    }

    grid.addEventListener("click", function (event) {
      var btn = event.target.closest(".cal-day");
      if (!btn || btn.disabled) return;
      pickDay(parseKey(btn.getAttribute("data-date")));
    });

    grid.addEventListener("keydown", function (event) {
      var btn = event.target.closest(".cal-day");
      if (!btn) return;
      var current = parseKey(btn.getAttribute("data-date"));
      var next = null;
      if (event.key === "ArrowLeft") next = stepFromDay(current, -1);
      else if (event.key === "ArrowRight") next = stepFromDay(current, 1);
      else if (event.key === "ArrowUp") next = stepFromDay(current, -7);
      else if (event.key === "ArrowDown") next = stepFromDay(current, 7);
      else if (event.key === "Home") next = stepFromDay(new Date(current.getFullYear(), current.getMonth(), 0), 1);
      else if (event.key === "End") next = stepFromDay(new Date(current.getFullYear(), current.getMonth() + 1, 1), -1);
      else if (event.key === "PageUp") { event.preventDefault(); moveMonth(-1); return; }
      else if (event.key === "PageDown") { event.preventDefault(); moveMonth(1); return; }
      else return;
      if (next) {
        event.preventDefault();
        focusDate(next);
      }
    });

    if (prevBtn) prevBtn.addEventListener("click", function () { moveMonth(-1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { moveMonth(1); });

    form.querySelectorAll(".slot").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pickTime(btn.getAttribute("data-time"));
      });
    });

    if (nextStepBtn) {
      nextStepBtn.addEventListener("click", function () {
        if (step === 1) {
          if (!selectedDay) { announce("Choose a day to continue."); return; }
          setStep(2, { focus: true });
        } else if (step === 2) {
          if (!selectedTime) { announce("Choose a time to continue."); return; }
          setStep(3, { focus: true });
        }
      });
    }

    if (backBtn) {
      backBtn.addEventListener("click", function () {
        if (step === 2) setStep(1, { focus: true });
        else if (step === 3) setStep(2, { focus: true });
      });
    }

    function validateDetails() {
      var name = form.querySelector('input[name="name"]');
      var email = form.querySelector('input[name="email"]');
      var address = form.querySelector('input[name="address"]');
      var reason = form.querySelector('select[name="reason"]');
      var fields = [name, email, address, reason];
      for (var i = 0; i < fields.length; i += 1) {
        var el = fields[i];
        if (!el || !el.value.trim()) {
          if (el && el.focus) el.focus();
          announce("Please fill in " + (el && el.closest("label") ? el.closest("label").childNodes[0].textContent.trim().toLowerCase() : "the required fields") + ".");
          return false;
        }
        if (el === email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())) {
          el.focus();
          announce("Please enter a valid email address.");
          return false;
        }
      }
      return true;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!root.classList.contains("is-booking")) {
        // no-JS path is not this branch; JS is on, require a full pick
      }
      if (!selectedDay || !selectedTime) {
        if (!selectedDay) setStep(1, { focus: true });
        else setStep(2, { focus: true });
        announce("Choose a day and a time before requesting the visit.");
        return;
      }
      if (step !== 3) {
        setStep(3, { focus: true });
        return;
      }
      if (!validateDetails()) return;
      if (summary) {
        var punct = /[.!?]$/.test(selectedTime) ? "" : ".";
        summary.textContent = "We'll come out to look at the roof on " + formatDay(selectedDay) + " at " + selectedTime + punct;
      }
      root.classList.add("is-consult-done");
      announce("Visit requested for " + formatDay(selectedDay) + " at " + selectedTime + ". This is a demo. Nothing was booked.");
      if (resetBtn) resetBtn.focus();
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        selectedDay = null;
        selectedTime = null;
        if (dayInput) dayInput.value = "";
        if (timeInput) timeInput.value = "";
        form.reset();
        root.classList.remove("is-consult-done");
        form.querySelectorAll(".slot").forEach(function (btn) { btn.setAttribute("aria-pressed", "false"); });
        renderMonth();
        setStep(1, { focus: true });
        announce("Schedule another visit. Choose a day.");
      });
    }

    renderMonth();
    setStep(1);
    root.classList.add("is-booking");
    if (reduceMotion) { /* steps swap instantly via hidden; no motion class needed */ }
  }


  afterImage(document.querySelector(".hero-frame img"), start);

  window.setTimeout(function () {
    if (!started) revealAll();
  }, 2000);
})();
