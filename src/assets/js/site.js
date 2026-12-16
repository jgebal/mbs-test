/* MBS Cyprus prototype - shared behaviour.
   No network requests are made from this file. */
(function () {
  "use strict";
  var doc = document;
  var today = (doc.body && doc.body.getAttribute("data-build-date")) || "";
  // Use the visitor's real date (Cyprus) if it is later than the build date.
  try {
    var real = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Nicosia", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (real > today) today = real;
  } catch (e) {}

  var LANG = doc.documentElement.lang || "en";
  var I = window.MBS_I18N || {};
  function T(k) { return (I[LANG] && I[LANG][k]) || (I.en && I.en[k]) || k; }
  function $all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function store(key, val) { try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; } }

  // ---- Mobile navigation -------------------------------------------------
  var toggle = doc.querySelector(".nav-toggle");
  if (toggle) toggle.addEventListener("click", function () {
    var nav = toggle.closest(".main-nav");
    var open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  // ---- Safety net: hide upcoming items whose date has passed --------------
  // (in case the daily rebuild did not run)
  $all("[data-upcoming-list] .event-card, .next-event").forEach(function (el) {
    var end = el.getAttribute("data-end");
    if (end && end < today) { el.hidden = true; el.setAttribute("data-hidden-past", "true"); }
  });
  $all("[data-upcoming-list]").forEach(function (list) {
    var visible = $all(".event-card", list).filter(function (c) { return !c.hidden; });
    if (!visible.length) {
      var group = list.closest("[data-month-group]");
      if (group) group.hidden = true;
    }
  });
  $all("[data-empty-note]").forEach(function (note) {
    var scope = note.parentElement;
    var visible = $all("[data-upcoming-list] .event-card", scope).filter(function (c) { return !c.hidden; });
    if (!visible.length) note.hidden = false;
  });
  var eventPage = doc.querySelector("[data-event-page]");
  if (eventPage) {
    var end = eventPage.getAttribute("data-end");
    if (end && end < today) {
      var banner = eventPage.querySelector("[data-ended-banner]");
      var box = eventPage.querySelector("[data-booking-box]");
      if (banner) banner.hidden = false;
      if (box) box.hidden = true;
    }
  }

  // ---- What's on filters --------------------------------------------------
  var filters = doc.querySelector("[data-filters]");
  if (filters) {
    filters.hidden = false;
    filters.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-filter]");
      if (!btn) return;
      var val = btn.getAttribute("data-filter");
      $all("[data-filter]", filters).forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      $all("[data-month-group]").forEach(function (g) {
        var any = false;
        $all(".event-card", g).forEach(function (c) {
          if (c.getAttribute("data-hidden-past")) return;
          var show = val === "all" || c.getAttribute("data-category") === val;
          c.hidden = !show; if (show) any = true;
        });
        g.hidden = !any;
      });
      var note = filters.parentElement.querySelector("[data-empty-note]");
      if (note) note.hidden = $all("[data-month-group]").some(function (g) { return !g.hidden; });
    });
  }

  // ---- Archive search -----------------------------------------------------
  var search = doc.querySelector("[data-archive-search]");
  if (search) {
    search.hidden = false;
    var input = search.querySelector("input");
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase();
      var anyAll = false;
      $all("[data-year-group]").forEach(function (g) {
        var any = false;
        $all(".event-card", g).forEach(function (c) {
          var show = !q || c.textContent.toLowerCase().indexOf(q) !== -1;
          c.hidden = !show; if (show) any = true;
        });
        g.hidden = !any; if (any) anyAll = true;
      });
      doc.querySelector("[data-archive-empty]").hidden = anyAll;
    });
  }

  // ---- Timetable filters --------------------------------------------------
  var tt = doc.querySelector("[data-tt-filters]");
  if (tt) {
    tt.hidden = false;
    var day = "all", room = "all";
    function applyTT() {
      $all(".tt-day").forEach(function (sec) {
        sec.hidden = !(day === "all" || sec.getAttribute("data-day") === day);
        $all("tbody tr", sec).forEach(function (tr) { tr.hidden = !(room === "all" || tr.getAttribute("data-room") === room); });
      });
    }
    tt.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-tt-day]"); if (!b) return;
      day = b.getAttribute("data-tt-day");
      $all("[data-tt-day]", tt).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      applyTT();
    });
    tt.querySelector("[data-tt-room]").addEventListener("change", function (ev) { room = ev.target.value; applyTT(); });
  }

  // ---- Mocked forms: show what would be sent, send nothing -----------------
  $all("form[data-mock-form]").forEach(function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var lines = [];
      $all("input, select, textarea", form).forEach(function (f) {
        if (!f.name || f.type === "submit") return;
        if ((f.type === "checkbox" || f.type === "radio") && !f.checked) return;
        lines.push(f.name + ": " + f.value);
      });
      var old = form.querySelector(".mock-result"); if (old) old.remove();
      var box = doc.createElement("div");
      box.className = "mock-result"; box.setAttribute("role", "status");
      var p = doc.createElement("p");
      p.innerHTML = "<strong>" + T("formThanks") + "</strong> " + T("formSent").replace("{form}", form.getAttribute("data-mock-form").replace(/[<>&]/g, ""));
      var pre = doc.createElement("pre"); pre.textContent = lines.join("\n");
      box.appendChild(p); box.appendChild(pre);
      form.appendChild(box);
      form.reset();
    });
  });

  // ---- Cookie consent -----------------------------------------------------
  var banner = doc.getElementById("cookie-banner");
  var KEY = "mbs-consent-v1";
  function loadOptional(choice) {
    // Mock: in the live site, analytics/marketing scripts would be added here
    // ONLY when the visitor has agreed. Nothing is loaded in the prototype.
    if (choice.analytics && window.console) console.info("[prototype] Analytics would load now (mocked, nothing loaded).");
    if (choice.marketing && window.console) console.info("[prototype] Marketing tags would load now (mocked, nothing loaded).");
  }
  function save(choice) {
    choice.date = new Date().toISOString();
    store(KEY, JSON.stringify(choice));
    banner.hidden = true;
    loadOptional(choice);
  }
  if (banner) {
    var saved = null;
    try { saved = JSON.parse(store(KEY) || "null"); } catch (e) {}
    if (!saved) banner.hidden = false; else loadOptional(saved);
    banner.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-consent]"); if (!b) return;
      var c = b.getAttribute("data-consent");
      var settings = doc.getElementById("cookie-settings");
      if (c === "all") save({ analytics: true, marketing: true });
      else if (c === "none") save({ analytics: false, marketing: false });
      else if (c === "settings") { settings.hidden = !settings.hidden; b.setAttribute("aria-expanded", settings.hidden ? "false" : "true"); }
      else if (c === "save") save({ analytics: doc.getElementById("consent-analytics").checked, marketing: doc.getElementById("consent-marketing").checked });
    });
    $all("[data-open-cookie-settings]").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = null; try { s = JSON.parse(store(KEY) || "null"); } catch (e) {}
        doc.getElementById("consent-analytics").checked = !!(s && s.analytics);
        doc.getElementById("consent-marketing").checked = !!(s && s.marketing);
        doc.getElementById("cookie-settings").hidden = false;
        banner.hidden = false;
      });
    });
  }
})();
