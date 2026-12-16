/* MBS Cyprus prototype - MOCKED checkout.
   Everything happens in the browser. No fetch, no XHR, no beacons:
   nothing is charged and nothing is sent. Card numbers are never stored. */
(function () {
  "use strict";
  var C = window.MBS_CATALOG || { events: {}, products: {}, payments: {} };
  var doc = document;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function eur(n) { n = Number(n); return "EUR " + (Number.isInteger(n) ? n : n.toFixed(2)); }
  function $(sel) { return doc.querySelector(sel); }
  var BASE = C.base || "";
  function u(path) { return BASE + path; }
  function field(form, n) { return form.querySelector("[name=\"" + n + "\"]"); }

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
                 dates: ev.dateText, venue: ev.venue,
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
        rows += "<tr><td>Deposit to pay now</td><td><strong>" + eur(item.payNow) + "</strong></td></tr>" +
                "<tr><td>Balance, due later</td><td>" + eur(item.total - item.payNow) + "</td></tr>";
      }
      rows += "<tr><td>Fees</td><td>EUR 0 (included)</td></tr></tbody></table>";
      if (item.depositNote) rows += "<p class='small'>" + esc(item.depositNote) + "</p>";
      if (item.cancellation) rows += "<p class='small'><strong>Cancellation:</strong> " + esc(item.cancellation) + " <a href='" + u("/refund-policy/") + "'>Full policy</a></p>";
      if (item.note) rows += "<p class='small'>" + esc(item.note) + "</p>";
      rows += "<p><a href='" + esc(u(item.url)) + "'>Change selection</a></p>";
      $("[data-order-summary]").innerHTML = rows;
      var form = $("[data-checkout-form]");
      form.hidden = false;
      $("[data-total]").textContent = eur(item.payNow);
      if (item.payNow > 200) $("[data-klarna]").hidden = false;
      if (item.kind === "event" && /Retreat|Travel/.test(item.title + " " + (item.label || "")) || item.deposit) $("[data-diet-field]").hidden = false;

      var panels = Array.prototype.slice.call(doc.querySelectorAll("[data-pay-panel]"));
      function showPanel() {
        var m = form.querySelector("input[name=method]:checked").value;
        var key = m === "card" ? "card" : m === "bank" ? "bank" : m === "quickpay" ? "quickpay" : "wallet";
        panels.forEach(function (p) { p.hidden = p.getAttribute("data-pay-panel") !== key; });
        $("[data-pay-button]").textContent = (m === "bank" || m === "quickpay") ? "Confirm booking (demo)" : "Confirm and pay " + eur(item.payNow) + " (demo)";
      }
      form.addEventListener("change", showPanel); showPanel();

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var err = $("[data-form-error]"); err.hidden = true;
        var name = field(form, "name").value.trim(), email = field(form, "email").value.trim(), method = form.querySelector("input[name=method]:checked").value;
        var problems = [];
        if (!name) problems.push("Please enter your name.");
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) problems.push("Please enter a valid email address.");
        if (!field(form, "terms").checked) problems.push("Please confirm that you have read the Terms and the Cancellation & Refund Policy.");
        if (method === "card") {
          var num = (field(form, "card").value || "").replace(/\s+/g, "");
          if (num !== "4242424242424242") problems.push("This prototype only accepts the test card 4242 4242 4242 4242. Never enter a real card here.");
        }
        if (problems.length) { err.textContent = problems.join(" "); err.hidden = false; return; }
        var ref = "MBS-" + Math.random().toString(36).slice(2, 8).toUpperCase();
        var order = { ref: ref, item: item, method: method, name: name, email: email, phone: field(form, "phone").value.trim(),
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
      var methodNames = { card: "Card", applepay: "Apple Pay", googlepay: "Google Pay", paypal: "PayPal", revolut: "Revolut Pay", klarna: "Klarna", bank: "Bank transfer", quickpay: "QuickPay" };
      var it = o.item;
      var payInfo = "";
      if (o.method === "bank") payInfo = "<p><strong>Please transfer " + eur(it.payNow) + " within 3 days to:</strong><br>IBAN: " + esc(C.payments.iban) + "<br>BIC: " + esc(C.payments.bic) + "<br>Reference: <strong>" + esc(o.ref) + "</strong></p>";
      else if (o.method === "quickpay") payInfo = "<p><strong>Please send " + eur(it.payNow) + " by QuickPay within 3 days to " + esc(C.payments.quickpay) + "</strong>, with the reference <strong>" + esc(o.ref) + "</strong>.</p>";
      else payInfo = "<p>Paid now: <strong>" + eur(it.payNow) + "</strong> by " + esc(methodNames[o.method] || o.method) + " (simulated).</p>";
      var html = "<div class='card'><p>Booking reference: <strong>" + esc(o.ref) + "</strong></p>" +
        "<p><strong>" + esc(it.title) + "</strong><br>" + esc(it.label) + (it.dates ? "<br>" + esc(it.dates) : "") + (it.venue ? "<br>" + esc(it.venue) : "") + "</p>" +
        payInfo +
        (it.deposit ? "<p>Balance of " + eur(it.total - it.payNow) + " to pay later. " + esc(it.depositNote || "") + "</p>" : "") +
        "<p>A confirmation has been sent to <strong>" + esc(o.email) + "</strong> (simulated - see preview below).</p></div>";
      $("[data-confirmation-body]").innerHTML = html;
      var mail = "<p><strong>From:</strong> MBS Cyprus &lt;info@mbscyprus.com&gt;<br><strong>To:</strong> " + esc(o.email) + "<br><strong>Subject:</strong> Your MBS booking " + esc(o.ref) + " - " + esc(it.title) + "</p><hr>" +
        "<p>Dear " + esc(o.name.split(" ")[0]) + ",</p>" +
        "<p>Thank you for booking with Mind, Body &amp; Spirit Cyprus - we are so happy you are joining us!</p>" +
        "<p><strong>" + esc(it.title) + "</strong><br>" + esc(it.label) + (it.dates ? "<br>Dates: " + esc(it.dates) : "") + (it.venue ? "<br>Venue: " + esc(it.venue) : "") + "</p>" +
        payInfo +
        (it.deposit ? "<p>Remaining balance: " + eur(it.total - it.payNow) + ". " + esc(it.depositNote || "") + "</p>" : "") +
        (it.cancellation ? "<p><strong>Cancellation:</strong> " + esc(it.cancellation) + "</p>" : "") +
        "<p>Terms &amp; Conditions and our Cancellation &amp; Refund Policy: mbscyprus.com/terms and mbscyprus.com/refund-policy</p>" +
        "<p>Questions? Reply to this email or call us on +357 96 382333.</p><p>With warm wishes,<br>The MBS Team</p>";
      $("[data-email-body]").innerHTML = mail;
      $("[data-email-preview]").hidden = false;
    }
  }
})();
