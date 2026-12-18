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
  var cards = document.querySelector(".cards");
  if (season && cards) {
    var pill = season.querySelector(".season-pill");
    var buttons = Array.prototype.slice.call(season.querySelectorAll("button"));
    season.hidden = false;
    season.setAttribute("data-active", "all");

    var movePill = function (btn) {
      pill.style.width = btn.offsetWidth + "px";
      pill.style.transform = "translateX(" + btn.offsetLeft + "px)";
    };
    var setSeason = function (value) {
      buttons.forEach(function (b) {
        var on = b.getAttribute("data-season") === value;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) movePill(b);
      });
      season.setAttribute("data-active", value);
      cards.classList.toggle("is-heat", value === "heat");
      cards.classList.toggle("is-cool", value === "cool");
    };
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { setSeason(b.getAttribute("data-season")); });
    });
    setSeason("all");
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
      "south meadows": { key: "", name: "South Meadows", state: "outside" }
    };
    areaForm.hidden = false;

    var highlight = function (key) {
      document.querySelectorAll(".pin, .route").forEach(function (el) {
        var k = el.getAttribute("data-pin") || el.getAttribute("data-route");
        el.classList.toggle("is-active", !!key && k === key);
        if (el.classList.contains("pin")) el.classList.toggle("is-dim", !!key && k !== key);
      });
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
  gsap.utils.toArray(".svc").forEach(function (card, i) {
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

  // Area: zones bloom from the shop, routes draw outward, pins pop in.
  var map = document.querySelector(".area-map");
  if (map) {
    var tl = gsap.timeline({ scrollTrigger: band(map, "top 94%", "top 40%") });
    tl.from(map.querySelector(".map-bg"), { opacity: 0, ease: "none", duration: 0.2 }, 0);
    tl.from(map.querySelectorAll(".zone"), { scale: 0.2, transformOrigin: "176px 150px", opacity: 0, ease: "none", duration: 0.45, stagger: 0.1 }, 0.05);
    tl.from(map.querySelector(".shop"), { scale: 0, transformOrigin: "176px 150px", ease: "none", duration: 0.25 }, 0.15);
    map.querySelectorAll(".route path").forEach(function (p, i) {
      var len = p.getTotalLength();
      tl.fromTo(p, { strokeDasharray: len + " " + len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: "none", duration: 0.35 }, 0.3 + i * 0.07);
    });
    tl.from(map.querySelectorAll(".pin"), { scale: 0, opacity: 0, transformOrigin: "center", ease: "none", duration: 0.2, stagger: 0.07 }, 0.5);
    tl.from(map.querySelector(".map-legend"), { opacity: 0, y: 8, ease: "none", duration: 0.2 }, 0.8);
    // Restore the dotted route look after drawing.
    tl.set(map.querySelectorAll(".route path"), { clearProps: "strokeDasharray,strokeDashoffset" });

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
