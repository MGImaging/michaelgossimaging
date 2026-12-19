(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var allTiles = Array.prototype.slice.call(document.querySelectorAll(".tile"));
  var filtersWrap = document.getElementById("filters");
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll(".f-btn"));
  var countEl = document.getElementById("plate-count");

  var viewer = document.getElementById("viewer");
  var viewerImg = document.getElementById("viewer-img");
  var vClose = document.getElementById("v-close");
  var vPrev = document.getElementById("v-prev");
  var vNext = document.getElementById("v-next");
  var vMeta = document.getElementById("v-meta");
  var vInquire = document.getElementById("v-inquire");

  var visibleTiles = allTiles.slice();
  var currentIndex = 0;
  var lastFocus = null;

  /* -------------------------------------------- 1. Series Filter */
  if (filtersWrap) filtersWrap.hidden = false;

  function applyFilter(series) {
    visibleTiles = [];
    allTiles.forEach(function (tile) {
      var show = series === "all" || tile.getAttribute("data-series") === series;
      tile.hidden = !show;
      if (show) visibleTiles.push(tile);
    });
    if (countEl) {
      countEl.textContent = visibleTiles.length + (visibleTiles.length === 1 ? " Plate" : " Plates");
    }
    if (!reduce && window.gsap) {
      gsap.fromTo(
        visibleTiles,
        { opacity: 0, scale: 0.985 },
        { opacity: 1, scale: 1, duration: 0.36, stagger: 0.02, ease: "power2.out", clearProps: "opacity,transform" }
      );
    }
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var s = btn.getAttribute("data-filter");
      filterBtns.forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      applyFilter(s);
    });
  });

  /* -------------------------------------------- 2. Edge-to-Edge Full-Screen Viewer */
  function pad2(n) { return n < 10 ? "0" + n : String(n); }

  function showAt(idx) {
    if (!visibleTiles.length) return;
    currentIndex = (idx + visibleTiles.length) % visibleTiles.length;
    var tile = visibleTiles[currentIndex];
    var img = tile.querySelector("img");
    var title = tile.getAttribute("data-title") || "";
    var slug = tile.getAttribute("data-slug") || "";
    viewerImg.src = tile.getAttribute("href");
    viewerImg.alt = img ? img.alt : title;
    if (vMeta) {
      vMeta.textContent = pad2(currentIndex + 1) + " / " + pad2(visibleTiles.length) + " · " + title;
    }
    if (vInquire) {
      vInquire.href = "../?plate=" + encodeURIComponent(slug) + "#inquire";
    }
    // Preload adjacent full-res images for instant swipe/arrow transitions
    [-1, 1].forEach(function (delta) {
      var neighbor = visibleTiles[(currentIndex + delta + visibleTiles.length) % visibleTiles.length];
      if (neighbor) {
        var pre = new Image();
        pre.src = neighbor.getAttribute("href");
      }
    });
  }

  function openViewer(tile) {
    if (!viewer) return;
    var idx = visibleTiles.indexOf(tile);
    if (idx === -1) return;
    lastFocus = tile;
    showAt(idx);
    viewer.hidden = false;
    document.body.style.overflow = "hidden";
    if (!reduce && window.gsap) {
      gsap.fromTo(viewer, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: "power2.out", clearProps: "opacity" });
    }
    if (vClose) vClose.focus();
  }

  function closeViewer() {
    if (!viewer || viewer.hidden) return;
    viewer.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  allTiles.forEach(function (tile) {
    tile.addEventListener("click", function (e) {
      e.preventDefault();
      openViewer(tile);
    });
  });

  if (viewer) {
    vClose.addEventListener("click", closeViewer);
    vPrev.addEventListener("click", function () { showAt(currentIndex - 1); });
    vNext.addEventListener("click", function () { showAt(currentIndex + 1); });
    viewer.addEventListener("click", function (e) {
      if (e.target === viewer) closeViewer();
    });

    document.addEventListener("keydown", function (e) {
      if (viewer.hidden) return;
      if (e.key === "Escape") closeViewer();
      else if (e.key === "ArrowLeft") showAt(currentIndex - 1);
      else if (e.key === "ArrowRight") showAt(currentIndex + 1);
    });

    // Mobile touch swipe left / right
    var touchX = 0;
    var touchY = 0;
    viewer.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });
    viewer.addEventListener("touchend", function (e) {
      if (!e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchX;
      var dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        if (dx < 0) showAt(currentIndex + 1);
        else showAt(currentIndex - 1);
      }
    }, { passive: true });
  }

  /* -------------------------------------------- 3. Subtle Entrance Motion */
  if (!reduce && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    allTiles.slice(9).forEach(function (tile) {
      gsap.from(tile, {
        opacity: 0,
        y: 14,
        duration: 0.45,
        ease: "power2.out",
        clearProps: "opacity,transform",
        scrollTrigger: {
          trigger: tile,
          start: "top 92%",
          once: true
        }
      });
    });
  }
})();
