/* MBS Cyprus prototype - MOCKED checkout (English and Greek).
   Everything happens in the browser. No fetch, no XHR, no beacons:
   nothing is charged and nothing is sent. Card numbers are never stored. */
(function () {
  "use strict";
  var C = window.MBS_CATALOG || { events: {}, products: {}, payments: {} };
  var doc = document;
  var LANG = C.lang || doc.documentElement.lang || "en";
  var I = (window.MBS_I18N || {});
  function T(k) { return (I[LANG] && I[LANG][k]) || (I.en && I.en[k]) || k; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function eur(n) { n = Number(n); return "EUR " + (Number.isInteger(n) ? n : n.toFixed(2)); }
  function $(sel) { return doc.querySelector(sel); }
  function field(form, n) { return form.querySelector("[name=\"" + n + "\"]"); }
  var BASE = (C.base || "") + (LANG === "en" ? "" : "/" + LANG);
  function u(path) { return BASE + path; }

  // ---- Checkout page -------------------------------------------------------
  var root = $("[data-checkout]");
  if (root) {
    var q = new URLSearchParams(location.search);
    var item = null;
    var optIndex = parseInt(q.get("option") || "0", 10) || 0;
    if (q.get("event") && C.events[q.get("event")]) {
      var ev = C.events[q.get("event")];
      var opt = ev.options[optIndex];
      if (ev.status === "on_sale" && opt && ev.end >= C.buildDate) {
        item = { kind: "event", slug: q.get("event"), title: ev.title, url: ev.url, label: opt.label, total: Number(opt.amount),
                 payNow: opt.deposit ? Number(opt.deposit) : Number(opt.amount), deposit: !!opt.deposit,
                 dates: ev.dateText, venue: ev.venue, category: ev.category,
                 cancellation: ev.cancellation, depositNote: ev.depositNote };
      }
    } else if (q.get("product") && C.products[q.get("product")]) {
      var pr = C.products[q.get("product")];
      var po = pr.options[optIndex];
      if (po) item = { kind: "product", slug: q.get("product"), title: pr.title, url: pr.url, label: po.label, total: Number(po.amount), payNow: Number(po.amount), deposit: false, note: pr.note };
    }

    if (item) {
      var rows = "<table class='order-table'><tbody>" +
        "<tr><td><strong>" + esc(item.title) + "</strong><br><span class='small'>" + esc(item.label) + (item.dates ? " &middot; " + esc(item.dates) : "") + "</span></td><td>" + eur(item.total) + "</td></tr>";
      if (item.deposit) {
        rows += "<tr><td>" + T("depositNow") + "</td><td><strong>" + eur(item.payNow) + "</strong></td></tr>" +
                "<tr><td>" + T("balanceLater") + "</td><td>" + eur(item.total - item.payNow) + "</td></tr>";
      }
      rows += "<tr><td>" + T("fees") + "</td><td>EUR 0 " + T("included") + "</td></tr></tbody></table>";
      if (item.depositNote) rows += "<p class='small'>" + esc(item.depositNote) + "</p>";
      if (item.cancellation) rows += "<p class='small'><strong>" + T("cancellation") + ":</strong> " + esc(item.cancellation) + " <a href='" + u("/refund-policy/") + "'>" + T("fullPolicy") + "</a></p>";
      if (item.note) rows += "<p class='small'>" + esc(item.note) + "</p>";
      rows += "<p><a href='" + esc(u(item.url)) + "'>" + T("changeSelection") + "</a></p>";
      $("[data-order-summary]").innerHTML = rows;
      var form = $("[data-checkout-form]");
      form.hidden = false;
      $("[data-total]").textContent = eur(item.payNow);
      if (item.payNow > 200) $("[data-klarna]").hidden = false;
      if (item.kind === "event" && /Retreat|Travel/.test(item.category || "") || item.deposit) $("[data-diet-field]").hidden = false;

      var panels = Array.prototype.slice.call(doc.querySelectorAll("[data-pay-panel]"));
      function showPanel() {
        var m = form.querySelector("input[name=method]:checked").value;
        var key = m === "card" ? "card" : m === "bank" ? "bank" : m === "quickpay" ? "quickpay" : "wallet";
        panels.forEach(function (p) { p.hidden = p.getAttribute("data-pay-panel") !== key; });
        $("[data-pay-button]").textContent = (m === "bank" || m === "quickpay") ? T("confirmBooking") : T("confirmPay").replace("{amount}", eur(item.payNow));
      }
      form.addEventListener("change", showPanel); showPanel();

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var err = $("[data-form-error]"); err.hidden = true;
        var name = field(form, "name").value.trim(), email = field(form, "email").value.trim(), method = form.querySelector("input[name=method]:checked").value;
        var problems = [];
        if (!name) problems.push(T("errName"));
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) problems.push(T("errEmail"));
        if (!field(form, "terms").checked) problems.push(T("errTerms"));
        if (method === "card") {
          var num = (field(form, "card").value || "").replace(/\s+/g, "");
          if (num !== "4242424242424242") problems.push(T("errCard"));
        }
        if (problems.length) { err.textContent = problems.join(" "); err.hidden = false; return; }
        var ref = "MBS-" + Math.random().toString(36).slice(2, 8).toUpperCase();
        var order = { ref: ref, lang: LANG, item: item, method: method, name: name, email: email, phone: field(form, "phone").value.trim(),
                      diet: field(form, "diet") ? field(form, "diet").value.trim() : "", news: field(form, "news").checked, created: new Date().toISOString(),
                      status: (method === "bank" || method === "quickpay") ? "awaiting_payment" : "paid" };
        try { sessionStorage.setItem("mbs-last-order", JSON.stringify(order)); } catch (x) {}
        field(form, "card").value = ""; field(form, "cvc").value = "";
        location.href = u("/book/confirmation/");
      });
    }
  }

  // ---- Confirmation page ----------------------------------------------------
  var conf = $("[data-confirmation]");
  if (conf) {
    var o = null;
    try { o = JSON.parse(sessionStorage.getItem("mbs-last-order") || "null"); } catch (x) {}
    if (o) {
      var methodNames = { card: T("mCard"), applepay: "Apple Pay", googlepay: "Google Pay", paypal: "PayPal", revolut: "Revolut Pay", klarna: "Klarna", bank: T("mBank"), quickpay: "QuickPay" };
      var it = o.item;
      var payInfo = "";
      if (o.method === "bank") payInfo = "<p><strong>" + T("transferWithin").replace("{amount}", eur(it.payNow)) + "</strong><br>IBAN: " + esc(C.payments.iban) + "<br>BIC: " + esc(C.payments.bic) + "<br>" + T("reference") + ": <strong>" + esc(o.ref) + "</strong></p>";
      else if (o.method === "quickpay") payInfo = "<p><strong>" + T("quickpayWithin").replace("{amount}", eur(it.payNow)).replace("{number}", esc(C.payments.quickpay)) + "</strong> " + T("withReference") + " <strong>" + esc(o.ref) + "</strong>.</p>";
      else payInfo = "<p>" + T("paidNow") + ": <strong>" + eur(it.payNow) + "</strong> " + T("by") + " " + esc(methodNames[o.method] || o.method) + " " + T("simulated") + "</p>";
      var balance = it.deposit ? T("balanceOf").replace("{amount}", eur(it.total - it.payNow)) + " " + esc(it.depositNote || "") : "";
      var html = "<div class='card'><p>" + T("bookingRef") + ": <strong>" + esc(o.ref) + "</strong></p>" +
        "<p><strong>" + esc(it.title) + "</strong><br>" + esc(it.label) + (it.dates ? "<br>" + esc(it.dates) : "") + (it.venue ? "<br>" + esc(it.venue) : "") + "</p>" +
        payInfo + (balance ? "<p>" + balance + "</p>" : "") +
        "<p>" + T("sentTo").replace("{email}", "<strong>" + esc(o.email) + "</strong>") + "</p></div>";
      $("[data-confirmation-body]").innerHTML = html;
      var mail = "<p><strong>" + T("mailFrom") + ":</strong> MBS Cyprus &lt;info@mbscyprus.com&gt;<br><strong>" + T("mailTo") + ":</strong> " + esc(o.email) + "<br><strong>" + T("mailSubject") + ":</strong> " + T("subject").replace("{ref}", esc(o.ref)).replace("{title}", esc(it.title)) + "</p><hr>" +
        "<p>" + T("dear").replace("{name}", esc(o.name.split(" ")[0])) + "</p>" +
        "<p>" + T("thanks") + "</p>" +
        "<p><strong>" + esc(it.title) + "</strong><br>" + esc(it.label) + (it.dates ? "<br>" + T("dates") + ": " + esc(it.dates) : "") + (it.venue ? "<br>" + T("venue") + ": " + esc(it.venue) : "") + "</p>" +
        payInfo + (balance ? "<p>" + balance + "</p>" : "") +
        (it.cancellation ? "<p><strong>" + T("cancellation") + ":</strong> " + esc(it.cancellation) + "</p>" : "") +
        "<p>" + T("termsLine") + "</p>" +
        "<p>" + T("questions") + "</p><p>" + T("signoff") + "</p>";
      $("[data-email-body]").innerHTML = mail;
      $("[data-email-preview]").hidden = false;
    }
  }
})();
