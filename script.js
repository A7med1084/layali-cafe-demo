// Reloads start from the top of the page
(function () {
  var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (nav && nav.type === "reload") {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    window.scrollTo(0, 0);
    window.addEventListener("load", function () { window.scrollTo(0, 0); });
  }
})();

// Layali Café — interactions: mobile nav, menu tabs, reveal-on-scroll
(function () {
  "use strict";

  /* ---------- Mobile nav toggle ---------- */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("mainNav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.classList.toggle("open", open);
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    // Close the menu after tapping a link
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("open");
        toggle.classList.remove("open");
        document.body.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Menu: rendered from menu.json ---------- */
  var isAr = document.documentElement.lang === "ar";
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function initMenuTabs() {
    var tabs = document.querySelectorAll(".menu-tabs .tab");
    var panels = document.querySelectorAll(".menu-panel");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        var cat = tab.getAttribute("data-cat");
        panels.forEach(function (panel) {
          var show = panel.getAttribute("data-panel") === cat;
          panel.hidden = !show;
          panel.classList.toggle("active", show);
        });
      });
    });
  }
  function preloadMenuPhotos() {
    var srcs = [];
    document.querySelectorAll(".menu-panel img").forEach(function (img) {
      var s = img.getAttribute("src");
      if (s && srcs.indexOf(s) === -1) srcs.push(s);
    });
    var i = 0;
    (function batch() {
      for (var n = 0; n < 6 && i < srcs.length; n++, i++) { new Image().src = srcs[i]; }
      if (i < srcs.length) setTimeout(batch, 350);
    })();
  }
  function renderMenu(data) {
    var tabsEl = document.getElementById("menuTabs");
    var panelsEl = document.getElementById("menuPanels");
    if (!tabsEl || !panelsEl || !data || !data.categories) return;
    var tabsHtml = "", panelsHtml = "", first = true;
    data.categories.forEach(function (cat) {
      var items = (cat.items || []).filter(function (it) { return it.available !== false; });
      if (!items.length) return;
      var label = isAr ? cat.name_ar : cat.name_en;
      tabsHtml += '<button class="tab' + (first ? " active" : "") + '" data-cat="' + esc(cat.id) + '">' + esc(label) + "</button>";
      panelsHtml += '<div class="menu-panel' + (first ? " active" : "") + '" data-panel="' + esc(cat.id) + '"' + (first ? "" : " hidden") + '><div class="menu-list">';
      items.forEach(function (it) {
        var name = isAr ? (it.name_ar || it.name) : (it.name_en || it.name);
        var desc = isAr ? it.desc_ar : it.desc_en;
        var price = isAr ? it.price + " \u062c.\u0645" : "EGP " + it.price;
        var img = it.img ? '<img class="mi-img" src="' + esc(it.img) + '" alt="' + esc(name) + '" loading="lazy">' : "";
        panelsHtml += '<div class="mi' + (it.img ? "" : " no-img") + '">' + img + '<div class="mi-body"><div class="mi-top"><h4 dir="auto">' + esc(name) + '</h4><span class="mi-price">' + price + '</span></div><p>' + esc(desc) + "</p></div></div>";
      });
      panelsHtml += "</div></div>";
      first = false;
    });
    tabsEl.innerHTML = tabsHtml;
    panelsEl.innerHTML = panelsHtml;
    initMenuTabs();
    setTimeout(preloadMenuPhotos, 900);
  }
  fetch("menu.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(renderMenu)
    .catch(function () {});

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }
})();

// Back to top — progress ring fills as you scroll (like Adwaty)
(function () {
  var btn = document.getElementById('toTop');
  if (!btn) return;
  var ring = document.getElementById('bttRing');
  var CIRC = 2 * Math.PI * 23;
  var ticking = false;
  function update() {
    ticking = false;
    var st = window.scrollY || document.documentElement.scrollTop;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(st / max, 1) : 0;
    if (ring) ring.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(1);
    btn.classList.toggle('show', st > 400);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('resize', update);
  btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  update();
})();

// Smart header: hide when scrolling down, show when scrolling up
(function () {
  var header = document.querySelector('.header');
  if (!header) return;
  var refY = window.scrollY, hidden = false;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    var navOpen = document.querySelector('.nav.open');
    if (!hidden) {
      if (y < refY) refY = y;
      if (y > 140 && y > refY + 4 && !navOpen) { header.classList.add('hide'); hidden = true; refY = y; }
    } else {
      if (y > refY) refY = y;
      if (y < refY - 4 || y <= 140) { header.classList.remove('hide'); hidden = false; refY = y; }
    }
  }, { passive: true });
})();

// Drawer overlay click closes; leaving mobile width clears the state
(function () {
  var overlay = document.getElementById("navOverlay");
  var nav = document.getElementById("mainNav");
  var toggle = document.getElementById("navToggle");
  function close() {
    if (nav) nav.classList.remove("open");
    if (toggle) { toggle.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
    document.body.classList.remove("nav-open");
  }
  if (overlay) overlay.addEventListener("click", close);
  window.addEventListener("resize", function () { if (window.innerWidth > 640) close(); });
})();

// Scroll lock while the mobile menu is open: freeze html+body overflow
// (no body repositioning, so closing never repaints or jumps)
(function () {
  var locked = false;
  function lock() {
    if (locked) return; locked = true;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
  }
  function unlock() {
    if (!locked) return; locked = false;
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  }
  new MutationObserver(function () {
    if (document.body.classList.contains("nav-open")) lock(); else unlock();
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
