(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -------------------------------------------- 1. Teaser Edge-to-Edge Lightbox */
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".teaser-tile"));
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lb-img");
  var lbCap = document.getElementById("lb-caption");
  var lbClose = document.getElementById("lb-close");
  var lbPrev = document.getElementById("lb-prev");
  var lbNext = document.getElementById("lb-next");
  var activeIdx = 0;
  var lastFocus = null;

  function renderLightbox(idx) {
    if (!tiles.length) return;
    activeIdx = (idx + tiles.length) % tiles.length;
    var tile = tiles[activeIdx];
    var img = tile.querySelector("img");
    lbImg.src = tile.getAttribute("href");
    lbImg.alt = img ? img.alt : "";
    lbCap.textContent = "0" + (activeIdx + 1) + " / 0" + tiles.length + " · " + (tile.getAttribute("data-lb-title") || "");
  }

  function openLightbox(idx, trigger) {
    if (!lb) return;
    lastFocus = trigger || document.activeElement;
    renderLightbox(idx);
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  tiles.forEach(function (tile, i) {
    tile.addEventListener("click", function (e) {
      e.preventDefault();
      openLightbox(i, tile);
    });
  });

  if (lb) {
    lbClose.addEventListener("click", closeLightbox);
    lbPrev.addEventListener("click", function () { renderLightbox(activeIdx - 1); });
    lbNext.addEventListener("click", function () { renderLightbox(activeIdx + 1); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") renderLightbox(activeIdx - 1);
      else if (e.key === "ArrowRight") renderLightbox(activeIdx + 1);
    });
  }

  /* -------------------------------------------- 2. Print Edition Configurator */
  var plates = {
    alpenglow: {
      name: "Alpenglow Ridge",
      src: "assets/full/alpenglow-ridge.webp",
      badge: "ALPENGLOW RIDGE · 2.82:1 PANORAMA",
      alt: "Panoramic winter sunset casting coral and magenta alpenglow over snow-covered spruce mountain ridges."
    },
    teton: {
      name: "Teton Basin",
      src: "assets/full/teton-basin.webp",
      badge: "TETON BASIN · 3.14:1 PANORAMA",
      alt: "Wide autumn panorama of the Grand Teton mountain range rising above golden sagebrush and cottonwoods."
    },
    timberline: {
      name: "Golden Timberline",
      src: "assets/full/golden-timberline.webp",
      badge: "GOLDEN TIMBERLINE · 2.15:1 PANORAMA",
      alt: "Sweeping panoramic view of golden autumn aspen groves stretching across a high-country valley."
    }
  };
  var sizes = {
    "24x8": { label: "24 × 8 in", base: 420, run: "EDITION OF 25" },
    "36x12": { label: "36 × 12 in", base: 680, run: "EDITION OF 25" },
    "60x20": { label: "60 × 20 in", base: 1450, run: "EDITION OF 15" }
  };
  var finishes = {
    rag: { label: "310 gsm Cotton Rag", add: 0, lead: "Ships flat in 7–10 business days" },
    framed: { label: "Museum Hardwood Frame", add: 340, lead: "Custom framed, ships in 2–3 weeks" },
    aluminum: { label: "Brushed Aluminum Mount", add: 260, lead: "Ready to hang, ships in 2 weeks" }
  };

  var state = { plate: "alpenglow", size: "36x12", finish: "rag" };
  var panoImg = document.getElementById("pano-img");
  var panoBadge = document.getElementById("pano-badge");
  var estPrice = document.getElementById("est-price");
  var estRun = document.getElementById("est-run");
  var estPlate = document.getElementById("est-plate");
  var estFormat = document.getElementById("est-format");
  var estLead = document.getElementById("est-lead");
  var estReq = document.getElementById("est-request");

  function syncEdition() {
    var p = plates[state.plate];
    var s = sizes[state.size];
    var f = finishes[state.finish];
    if (!p || !s || !f) return;
    if (panoImg && panoImg.getAttribute("src") !== p.src) {
      panoImg.src = p.src;
      panoImg.alt = p.alt;
    }
    if (panoBadge) panoBadge.textContent = p.badge;
    if (estPrice) estPrice.textContent = "$" + (s.base + f.add).toLocaleString();
    if (estRun) estRun.textContent = s.run;
    if (estPlate) estPlate.textContent = p.name;
    if (estFormat) estFormat.textContent = s.label + " · " + f.label;
    if (estLead) estLead.textContent = f.lead;
  }

  function bindGroup(attr, key) {
    var btns = Array.prototype.slice.call(document.querySelectorAll("[data-" + attr + "]"));
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state[key] = btn.getAttribute("data-" + attr);
        btns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        syncEdition();
      });
    });
  }
  bindGroup("plate", "plate");
  bindGroup("size", "size");
  bindGroup("finish", "finish");

  if (estReq) {
    estReq.addEventListener("click", function () {
      var p = plates[state.plate];
      var s = sizes[state.size];
      var f = finishes[state.finish];
      var sel = document.getElementById("inq-interest");
      var msg = document.getElementById("inq-message");
      if (sel) sel.value = "Fine Art Print";
      if (msg) {
        msg.value = "Interested in " + p.name + " (" + s.label + ", " + f.label + " — est. $" + (s.base + f.add).toLocaleString() + ").";
      }
      var target = document.getElementById("inquire");
      if (target) target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      if (msg) setTimeout(function () { msg.focus({ preventScroll: true }); }, 400);
    });
  }

  /* -------------------------------------------- 3. Pre-fill from Portfolio ?plate= */
  try {
    var params = new URLSearchParams(window.location.search);
    var plateParam = params.get("plate");
    if (plateParam) {
      var msgEl = document.getElementById("inq-message");
      var selEl = document.getElementById("inq-interest");
      if (selEl) selEl.value = "Fine Art Print";
      if (msgEl && !msgEl.value) {
        msgEl.value = "Inquiring about print availability for plate: " + plateParam.replace(/-/g, " ") + ".";
      }
    }
  } catch (e) {}

  /* -------------------------------------------- 4. Smooth FAQ Accordion */
  var faqs = Array.prototype.slice.call(document.querySelectorAll(".faq-item"));
  faqs.forEach(function (item) {
    var summary = item.querySelector("summary");
    var body = item.querySelector(".faq-body");
    if (!summary || !body || reduce) return;
    summary.addEventListener("click", function (e) {
      e.preventDefault();
      if (item.open) {
        var h = body.scrollHeight;
        body.style.overflow = "hidden";
        body.style.height = h + "px";
        requestAnimationFrame(function () {
          body.style.transition = "height 0.24s ease, opacity 0.2s ease";
          body.style.height = "0px";
          body.style.opacity = "0";
        });
        setTimeout(function () {
          item.open = false;
          body.style.height = "";
          body.style.opacity = "";
          body.style.overflow = "";
          body.style.transition = "";
        }, 250);
      } else {
        item.open = true;
        var targetH = body.scrollHeight;
        body.style.overflow = "hidden";
        body.style.height = "0px";
        body.style.opacity = "0";
        requestAnimationFrame(function () {
          body.style.transition = "height 0.26s ease, opacity 0.24s ease";
          body.style.height = targetH + "px";
          body.style.opacity = "1";
        });
        setTimeout(function () {
          body.style.height = "";
          body.style.opacity = "";
          body.style.overflow = "";
          body.style.transition = "";
        }, 270);
      }
    });
  });

  /* -------------------------------------------- 5. Concept Form */
  var form = document.querySelector(".inquiry-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var note = document.getElementById("concept-note");
      if (note) {
        note.textContent = "Inquiry noted. Concept form only — a live site would deliver this to your studio inbox.";
        note.classList.add("is-on");
      }
      form.reset();
    });
  }

  /* -------------------------------------------- 6. GSAP 3.15 + ScrollTrigger */
  if (!reduce && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    gsap.from(".hero-copy > *", {
      opacity: 0,
      y: 16,
      duration: 0.65,
      stagger: 0.08,
      ease: "power2.out",
      clearProps: "opacity,transform"
    });
    gsap.from(".hero-frame", {
      y: 14,
      duration: 0.65,
      ease: "power2.out",
      clearProps: "transform"
    });

    gsap.utils.toArray(".band").forEach(function (band) {
      var items = band.querySelectorAll(".section-head, .teaser-tile, .svc-card, .editions-shell, .notes-copy, .notes-photo, .faq-item, .contact-copy, .inquiry-form");
      if (!items.length) return;
      gsap.from(items, {
        opacity: 0,
        y: 20,
        duration: 0.6,
        stagger: 0.07,
        ease: "power2.out",
        clearProps: "opacity,transform",
        scrollTrigger: {
          trigger: band,
          start: "top 86%",
          once: true
        }
      });
    });
  }
})();
