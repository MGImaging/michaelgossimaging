(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------- form */
  var form = document.querySelector(".visit-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var note = document.getElementById("concept-note");
      if (note) note.classList.add("is-on");
      form.reset();
    });
  }

  /* --------------------------------------------- seasonal service toggle */
  var season = document.querySelector(".season");
  var panels = Array.prototype.slice.call(document.querySelectorAll(".svc-panels .cards"));
  var cards = document.querySelector('.cards[data-panel="all"]');
  var status = document.getElementById("season-status");
  var current = "all";
  if (season && panels.length) {
    var pill = season.querySelector(".season-pill");
    var buttons = Array.prototype.slice.call(season.querySelectorAll("button"));
    var statusText = {
      all: "Showing all services: Heating, Cooling, Heat Pumps, and Airflow.",
      heat: "Showing heating services: Furnace Repair & Replacement, Heat Pumps, Boilers & Radiant Heat, and Winter Tune-Ups.",
      cool: "Showing cooling services: Central AC Repair & Install, Heat Pumps, Ductless Mini-Splits, and Summer Tune-Ups."
    };
    season.hidden = false;
    season.setAttribute("data-active", "all");
    if (status) status.hidden = false;
    panels.forEach(function (panel) {
      var key = panel.getAttribute("data-panel");
      panel.id = "svc-panel-" + key;
    });
    buttons.forEach(function (b) {
      b.setAttribute("aria-controls", "svc-panel-" + b.getAttribute("data-season"));
    });

    var movePill = function (btn) {
      pill.style.width = btn.offsetWidth + "px";
      pill.style.transform = "translateX(" + btn.offsetLeft + "px)";
    };

    // Scroll reveals only ever touch the All panel. Any card that ends up in a
    // shown panel is forced back to its resting state so nothing stays faded.
    var settle = function (panel) {
      var items = panel.querySelectorAll(".svc, .svc-icon");
      if (window.gsap) gsap.set(items, { clearProps: "opacity,visibility,transform" });
      Array.prototype.forEach.call(items, function (el) {
        el.style.opacity = "";
        el.style.visibility = "";
      });
    };

    var swap = null;
    var showPanel = function (value, animate) {
      var next = panels.filter(function (p) { return p.getAttribute("data-panel") === value; })[0];
      if (!next) return;
      if (swap) { swap.kill(); swap = null; }
      panels.forEach(function (p) {
        if (window.gsap) gsap.killTweensOf(p.querySelectorAll(".svc, .svc-icon"));
        p.hidden = p !== next;
        settle(p);
      });
      if (animate && !reduce && window.gsap) {
        var items = next.querySelectorAll(".svc");
        swap = gsap.fromTo(items,
          { opacity: 0, y: 18 },
          {
            opacity: 1, y: 0, duration: 0.45, stagger: 0.07, ease: "power2.out",
            onComplete: function () { settle(next); swap = null; },
            onInterrupt: function () { settle(next); }
          });
      }
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };

    var setSeason = function (value, animate) {
      buttons.forEach(function (b) {
        var on = b.getAttribute("data-season") === value;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) movePill(b);
      });
      season.setAttribute("data-active", value);
      if (status) status.querySelector(".status-text").textContent = statusText[value] || statusText.all;
      if (status) status.setAttribute("data-active", value);
      if (value !== current || animate) showPanel(value, animate);
      current = value;
    };
    buttons.forEach(function (b, i) {
      b.addEventListener("click", function () { setSeason(b.getAttribute("data-season"), true); });
      b.addEventListener("keydown", function (event) {
        var dir = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!dir) return;
        event.preventDefault();
        var target = buttons[(i + dir + buttons.length) % buttons.length];
        target.focus();
        setSeason(target.getAttribute("data-season"), true);
      });
    });
    setSeason("all", false);
    window.addEventListener("resize", function () {
      var active = season.querySelector('button[aria-pressed="true"]');
      if (active) movePill(active);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        var active = season.querySelector('button[aria-pressed="true"]');
        if (active) movePill(active);
      });
    }
  }

  /* --------------------------------------- example service-area checker */
  var areaForm = document.getElementById("area-form");
  if (areaForm) {
    var input = document.getElementById("area-query");
    var result = document.getElementById("area-result");
    var chips = Array.prototype.slice.call(areaForm.querySelectorAll(".chip"));
    var places = {
      "north end": { key: "north-end", name: "North End", state: "core" },
      "kiln row": { key: "kiln-row", name: "Kiln Row", state: "core" },
      "maple court": { key: "maple-court", name: "Maple Court", state: "core" },
      "cedar bend": { key: "cedar-bend", name: "Cedar Bend", state: "edge" },
      "orchard flats": { key: "orchard-flats", name: "Orchard Flats", state: "edge" },
      "south meadows": { key: "south-meadows", name: "South Meadows", state: "outside" }
    };
    areaForm.hidden = false;

    var highlight = function (key) {
      document.querySelectorAll(".pin").forEach(function (el) {
        var k = el.getAttribute("data-pin");
        el.classList.toggle("is-active", !!key && k === key);
        el.classList.toggle("is-dim", !!key && k !== key);
      });
      if (window.kindlingMapFocus) window.kindlingMapFocus(key);
    };

    var runCheck = function (raw) {
      var q = String(raw || "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", c.getAttribute("data-place").toLowerCase() === q ? "true" : "false");
      });
      if (!q) {
        result.removeAttribute("data-state");
        result.textContent = "Pick an example neighborhood or type one.";
        highlight("");
        return;
      }
      var hit = places[q];
      if (!hit) {
        result.setAttribute("data-state", "unknown");
        result.textContent = "That name is not on the example map. Try one of the example neighborhoods above.";
        highlight("");
        return;
      }
      result.setAttribute("data-state", hit.state);
      if (hit.state === "core") {
        result.textContent = "Yes. " + hit.name + " is in the north neighborhoods, inside the example service area.";
      } else if (hit.state === "edge") {
        result.textContent = "Maybe. " + hit.name + " is on the nearby streets, at the edge of the example area. Call and we will say if the drive works that day.";
      } else {
        result.textContent = "Sorry, " + hit.name + " is outside the example service area. We say so on the phone before anyone is booked.";
      }
      highlight(hit.key);
    };

    areaForm.addEventListener("submit", function (event) {
      event.preventDefault();
      runCheck(input.value);
    });
    chips.forEach(function (c) {
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () {
        input.value = c.getAttribute("data-place");
        runCheck(input.value);
      });
    });
  }

  /* ------------------------------------------------------ smooth FAQ */
  var faqs = Array.prototype.slice.call(document.querySelectorAll(".faqs details"));
  faqs.forEach(function (d) {
    var summary = d.querySelector("summary");
    var body = d.querySelector(".faq-body");
    if (!summary || !body) return;
    var anim = null;
    summary.addEventListener("click", function (event) {
      if (reduce) return; // native instant toggle
      event.preventDefault();
      if (anim) anim.cancel();
      var opening = !d.open || d.classList.contains("is-closing");
      if (opening) {
        d.classList.remove("is-closing");
        d.open = true;
        anim = body.animate(
          [{ height: "0px", opacity: 0 }, { height: body.scrollHeight + "px", opacity: 1 }],
          { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" }
        );
      } else {
        d.classList.add("is-closing");
        anim = body.animate(
          [{ height: body.scrollHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }],
          { duration: 260, easing: "ease-in" }
        );
      }
      anim.onfinish = function () {
        if (!opening) d.open = false;
        d.classList.remove("is-closing");
        anim = null;
      };
    });
  });


  /* ------------------------------------------------------ map zoom */
  var zoomGroup = document.getElementById("map-zoom");
  var controls = document.querySelector(".map-controls");
  if (zoomGroup && controls) {
    var levels = [1, 1.35, 1.8];
    var level = 0;
    var focus = { x: 356, y: 290 };
    var zin = controls.querySelector('[data-zoom="in"]');
    var zout = controls.querySelector('[data-zoom="out"]');
    controls.hidden = false;
    var applyZoom = function (animate) {
      var k = levels[level];
      var tx = 360 - k * focus.x;
      var ty = 300 - k * focus.y;
      // Keep the zoomed view inside the map edges.
      tx = Math.min(0, Math.max(720 - 720 * k, tx));
      ty = Math.min(0, Math.max(600 - 600 * k, ty));
      var target = { attr: { transform: "translate(" + tx.toFixed(2) + " " + ty.toFixed(2) + ") scale(" + k + ")" } };
      if (animate && !reduce && window.gsap) gsap.to(zoomGroup, Object.assign({ duration: 0.45, ease: "power2.out" }, target));
      else {
        if (window.gsap) gsap.killTweensOf(zoomGroup);
        zoomGroup.setAttribute("transform", target.attr.transform);
      }
      zin.disabled = level === levels.length - 1;
      zout.disabled = level === 0 && focus.x === 356 && focus.y === 290;
    };
    controls.addEventListener("click", function (event) {
      var btn = event.target.closest("button");
      if (!btn) return;
      var what = btn.getAttribute("data-zoom");
      if (what === "in" && level < levels.length - 1) level++;
      if (what === "out" && level > 0) level--;
      if (what === "reset") { level = 0; focus = { x: 356, y: 290 }; }
      applyZoom(true);
    });
    window.kindlingMapFocus = function (key) {
      var pinEl = key && document.querySelector('.pin[data-pin="' + key + '"]');
      if (pinEl) {
        var m = /translate\(\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(pinEl.getAttribute("transform") || "");
        if (m) { focus = { x: parseFloat(m[1]), y: parseFloat(m[2]) - 14 }; level = Math.max(level, 1); }
      } else {
        focus = { x: 356, y: 290 };
        level = 0;
      }
      applyZoom(true);
    };
    applyZoom(false);
  }

  /* ---------------------------------------------------------- motion */
  if (reduce || !window.gsap) return;

  // Hero load intro (unchanged from the first version).
  gsap.from(".hero-copy > *", {
    y: 16,
    autoAlpha: 0,
    duration: 0.75,
    stagger: 0.07,
    ease: "power2.out",
    clearProps: "opacity,visibility,transform"
  });
  gsap.from(".hero-photo img", {
    scale: 1.06,
    duration: 1.15,
    ease: "power2.out",
    clearProps: "transform"
  });
  gsap.from(".thermostat", {
    y: 12,
    autoAlpha: 0,
    duration: 0.7,
    delay: 0.45,
    ease: "power2.out",
    clearProps: "opacity,visibility,transform"
  });
  // Thermostat dial warms up, then settles to a cool arc.
  var ARC = 122;
  gsap.timeline({ delay: 0.6 })
    .fromTo(".thermo-arc-heat", { strokeDasharray: "0 164" }, { strokeDasharray: ARC * 0.72 + " 164", duration: 1.1, ease: "power2.out" })
    .to(".thermo-arc-heat", { strokeDasharray: "0 164", duration: 0.8, ease: "power2.inOut" }, "+=0.5")
    .fromTo(".thermo-arc-cool", { strokeDasharray: "0 164" }, { strokeDasharray: ARC * 0.55 + " 164", duration: 0.9, ease: "power2.out" }, "<0.2");

  if (!window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  var SCRUB = 0.5;
  function band(trigger, start, end) {
    return { trigger: trigger, start: start || "top 94%", end: end || "top 58%", scrub: SCRUB, invalidateOnRefresh: true };
  }

  // Headings: an ember rule draws in, the label rises, the heading warms up from a soft blur.
  document.querySelectorAll(".band .section-head").forEach(function (head) {
    var eyebrow = head.querySelector(".eyebrow");
    var h2 = head.querySelector("h2");
    var rest = Array.prototype.filter.call(head.children, function (el) { return el !== eyebrow && el !== h2; });
    var tl = gsap.timeline({ scrollTrigger: band(head, "top 94%", "top 62%") });
    if (eyebrow) tl.from(eyebrow, { y: 10, opacity: 0, ease: "none", duration: 0.35 }, 0);
    if (h2) tl.from(h2, { y: 22, opacity: 0, filter: "blur(6px)", ease: "none", duration: 0.6 }, 0.08);
    if (rest.length) tl.from(rest, { y: 14, opacity: 0, ease: "none", duration: 0.5, stagger: 0.1 }, 0.3);
  });

  // Seasonal toggle rises in.
  if (season) {
    gsap.from(season, { y: 14, opacity: 0, ease: "none", scrollTrigger: band(season, "top 96%", "top 74%") });
  }

  // Service cards: rise like warm air, icon settles with a small turn.
  gsap.utils.toArray('.cards[data-panel="all"] .svc').forEach(function (card, i) {
    var tl = gsap.timeline({ scrollTrigger: band(card, "top 98%", "top 66%") });
    tl.from(card, { y: 46, opacity: 0, ease: "none", duration: 0.8 }, 0);
    var icon = card.querySelector(".svc-icon");
    if (icon) tl.from(icon, { scale: 0.6, rotation: i % 2 ? 18 : -18, ease: "none", duration: 0.6 }, 0.2);
  });

  // Visit steps: the ember rail fills with the scroll, each step lights as the fill reaches it.
  var steps = document.querySelector(".steps");
  if (steps) {
    var fill = steps.querySelector(".steps-fill");
    var items = gsap.utils.toArray(".steps li");
    var vertical = function () { return window.matchMedia("(max-width: 799px)").matches; };
    var railTl = gsap.timeline({
      scrollTrigger: {
        trigger: steps,
        start: "top 88%",
        end: "bottom 62%",
        scrub: SCRUB,
        invalidateOnRefresh: true
      }
    });
    if (fill) {
      railTl.fromTo(fill,
        { scaleX: function () { return vertical() ? 1 : 0; }, scaleY: function () { return vertical() ? 0 : 1; } },
        { scaleX: 1, scaleY: 1, ease: "none", duration: 1 }, 0);
    }
    items.forEach(function (li, i) {
      var at = items.length > 1 ? (i / items.length) * 0.8 : 0;
      railTl.from(li, { y: 18, ease: "none", duration: 0.25 }, at);
      var num = li.querySelector(".step-num");
      if (num) railTl.from(num, { scale: 0.7, transformOrigin: "left center", ease: "none", duration: 0.2 }, at);
    });
  }

  // Area: parks and water fade up, the service boundary blooms from the shop,
  // then the pins drop in one after another.
  var map = document.querySelector(".area-map");
  if (map) {
    var tl = gsap.timeline({ scrollTrigger: band(map, "top 94%", "top 40%") });
    tl.from(map.querySelector(".map-bg"), { opacity: 0, ease: "none", duration: 0.2 }, 0);
    tl.from(map.querySelectorAll(".map-parks, .map-water, .map-water-edge, .street-case, .streets, .hwy-case, .hwy, .shield"), { opacity: 0, ease: "none", duration: 0.3 }, 0);
    var shopEl = map.querySelector(".shop");
    tl.from(map.querySelectorAll(".zone"), { scale: 0.2, svgOrigin: "356 290", opacity: 0, ease: "none", duration: 0.45, stagger: 0.1 }, 0.1);
    if (shopEl) tl.from(shopEl.querySelector(".pin-drop"), { scale: 0, svgOrigin: "356 290", ease: "none", duration: 0.25 }, 0.25);
    map.querySelectorAll(".pin").forEach(function (pinEl, i) {
      var x = 0, y = 0;
      var m = /translate\(\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(pinEl.getAttribute("transform") || "");
      if (m) { x = parseFloat(m[1]); y = parseFloat(m[2]); }
      tl.from(pinEl.querySelector(".pin-drop"), { scale: 0, svgOrigin: x + " " + y, ease: "none", duration: 0.18 }, 0.45 + i * 0.06);
      tl.from(pinEl.querySelector(".pin-label"), { opacity: 0, ease: "none", duration: 0.18 }, 0.5 + i * 0.06);
    });
    if (shopEl) tl.from(shopEl.querySelector(".shop-label"), { opacity: 0, ease: "none", duration: 0.2 }, 0.4);
    tl.from(map.querySelectorAll(".map-labels, .map-pill, .map-controls"), { opacity: 0, ease: "none", duration: 0.2 }, 0.75);
    tl.from(map.querySelector(".map-legend"), { opacity: 0, y: 8, ease: "none", duration: 0.2 }, 0.8);

    var checker = document.querySelector(".area-check");
    if (checker) gsap.from(checker.children, { y: 22, opacity: 0, ease: "none", stagger: 0.12, scrollTrigger: band(checker, "top 96%", "top 66%") });
  }

  // FAQ rows slide in one after another.
  gsap.utils.toArray(".faqs details").forEach(function (d) {
    gsap.from(d, { y: 26, opacity: 0, ease: "none", scrollTrigger: band(d, "top 98%", "top 76%") });
  });

  // Visit section.
  var contact = document.querySelector(".contact");
  if (contact) {
    var copy = contact.querySelector(".contact-copy");
    var visitForm = contact.querySelector(".visit-form");
    if (copy) gsap.from(copy.children, { y: 22, opacity: 0, ease: "none", stagger: 0.08, scrollTrigger: band(contact, "top 92%", "top 52%") });
    if (visitForm) gsap.from(visitForm, { y: 34, opacity: 0, ease: "none", scrollTrigger: band(visitForm, "top 96%", "top 60%") });
  }

  var foot = document.querySelector(".foot");
  if (foot) gsap.from(foot.children, { opacity: 0, y: 10, ease: "none", stagger: 0.1, scrollTrigger: band(foot, "top 99%", "top 86%") });

  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
