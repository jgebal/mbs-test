// Behaviour tests: run the real page scripts in a simulated browser (jsdom).
// Covers the mocked checkout, the confirmation email preview, cookie consent
// and the "stale build" safety net. No network access is possible here either.
import fs from "node:fs";
import path from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";

const SITE = path.join(process.cwd(), "_site");
const read = (p) => fs.readFileSync(path.join(SITE, p), "utf8");
let failed = 0; const out = [];
function ok(cond, msg) { out.push(`${cond ? "[PASS]" : "[FAIL]"} ${msg}`); if (!cond) failed++; }

function load(page, url, { session = {}, local = {}, buildDate } = {}) {
  let html = read(page);
  if (buildDate) html = html.replace(/data-build-date="[^"]*"/, `data-build-date="${buildDate}"`);
  const vc = new VirtualConsole();
  const dom = new JSDOM(html, { url, runScripts: "outside-only", virtualConsole: vc });
  const w = dom.window;
  for (const [k, v] of Object.entries(session)) w.sessionStorage.setItem(k, v);
  for (const [k, v] of Object.entries(local)) w.localStorage.setItem(k, v);
  // Any attempt to reach the network fails the test.
  w.fetch = () => { throw new Error("network call attempted"); };
  w.XMLHttpRequest = function () { throw new Error("network call attempted"); };
  // Freeze the visitor clock to the build date so tests are repeatable.
  const fixed = (buildDate || w.document.body.getAttribute("data-build-date")) + "T12:00:00Z";
  const RealDate = w.Date;
  w.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [fixed])); } static now() { return new RealDate(fixed).getTime(); } };
  const scripts = [...w.document.querySelectorAll("script[src]")].map((s) => s.getAttribute("src"));
  for (const s of scripts) w.eval(read(s));
  let navigated = null;
  return { w, d: w.document, scripts, get nav() { return navigated; } };
}

// 1. Checkout for a retreat deposit option
{
  const { w, d } = load("book/index.html", "http://localhost/book/?event=traditional-tantra-retreat-2027&option=1");
  const sum = d.querySelector("[data-order-summary]").textContent;
  ok(/Traditional Tantra Retreat/.test(sum), "Checkout shows the selected event");
  ok(/Deposit to pay now\s*EUR 150/.test(sum) && /Balance, due later\s*EUR 150/.test(sum), "Checkout shows deposit EUR 150 and balance EUR 150 for 'Participation only'");
  ok(/Fees\s*EUR 0 \(included\)/.test(sum), "Checkout states that fees are included");
  ok(d.querySelector("[data-total]").textContent === "EUR 150", "Total to pay now equals the deposit");
  ok(d.querySelector("[data-checkout-form]").hidden === false, "Checkout form is shown for an on-sale event");
  const f = d.querySelector("[data-checkout-form]");
  const F = (n) => f.querySelector(`[name="${n}"]`);
  F("name").value = "Test Person"; F("email").value = "test@example.com"; F("terms").checked = true; F("card").value = "5555 5555 5555 4444";
  f.dispatchEvent(new w.Event("submit", { cancelable: true }));
  ok(!d.querySelector("[data-form-error]").hidden && /test card/.test(d.querySelector("[data-form-error]").textContent), "A non-test card number is refused");
  ok(!w.sessionStorage.getItem("mbs-last-order"), "No order is stored after a refused payment");
  F("card").value = "4242 4242 4242 4242";
  try { f.dispatchEvent(new w.Event("submit", { cancelable: true })); } catch (e) { /* jsdom does not implement navigation */ }
  const order = JSON.parse(w.sessionStorage.getItem("mbs-last-order") || "null");
  ok(order && order.item.payNow === 150 && order.status === "paid", "A test-card payment creates a simulated paid order");
  ok(order && !JSON.stringify(order).includes("4242"), "The card number is never stored");
  // 2. Confirmation page renders the mocked email
  const c = load("book/confirmation/index.html", "http://localhost/book/confirmation/", { session: { "mbs-last-order": JSON.stringify(order) } });
  const body = c.d.querySelector("[data-confirmation-body]").textContent;
  const mail = c.d.querySelector("[data-email-body]").textContent;
  ok(body.includes(order.ref), "Confirmation shows the booking reference");
  ok(/Balance of EUR 150/.test(body), "Confirmation shows the remaining balance");
  ok(c.d.querySelector("[data-email-preview]").hidden === false && mail.includes(order.ref) && /Cancellation:/.test(mail), "Email preview contains reference and cancellation terms");
}

// 3. Bank transfer shows IBAN and reference
{
  const order = { ref: "MBS-TEST01", method: "bank", name: "A B", email: "a@b.c", status: "awaiting_payment", item: { title: "X", label: "Y", total: 25, payNow: 25, deposit: false } };
  const c = load("book/confirmation/index.html", "http://localhost/book/confirmation/", { session: { "mbs-last-order": JSON.stringify(order) } });
  const t = c.d.querySelector("[data-confirmation-body]").textContent;
  ok(/IBAN: CY00/.test(t) && /MBS-TEST01/.test(t) && /DEMO/.test(t), "Bank transfer confirmation shows the (demo) IBAN and reference");
}

// 4. Checkout refuses events that are not on sale or already past
{
  const a = load("book/index.html", "http://localhost/book/?event=mbs-wellbeing-day-2027&option=0");
  ok(a.d.querySelector("[data-checkout-form]").hidden === true, "Checkout does not sell a 'coming soon' event");
  const b = load("book/index.html", "http://localhost/book/?event=deep-blue-exhale-2026&option=0");
  ok(b.d.querySelector("[data-checkout-form]").hidden === true, "Checkout does not sell a past event");
  const s = load("book/index.html", "http://localhost/book/?product=omelixir-zen&option=1");
  ok(/EUR 43/.test(s.d.querySelector("[data-order-summary]").textContent), "Shop product option price is carried into checkout");
}

// 5. Cookie consent: banner shows, Reject all stores 'no' and loads nothing
{
  const { w, d } = load("index.html", "http://localhost/");
  const banner = d.getElementById("cookie-banner");
  ok(banner.hidden === false, "Cookie banner is shown on first visit");
  const before = d.querySelectorAll("script").length;
  d.querySelector('[data-consent="none"]').click();
  const saved = JSON.parse(w.localStorage.getItem("mbs-consent-v1"));
  ok(banner.hidden === true && saved.analytics === false && saved.marketing === false, "Reject all hides the banner and stores no consent");
  ok(d.querySelectorAll("script").length === before, "No scripts are added after rejecting");
  const again = load("index.html", "http://localhost/", { local: { "mbs-consent-v1": JSON.stringify(saved) } });
  ok(again.d.getElementById("cookie-banner").hidden === true, "Choice is remembered on the next page");
  again.d.querySelector("[data-open-cookie-settings]").click();
  ok(again.d.getElementById("cookie-banner").hidden === false && again.d.getElementById("consent-analytics").checked === false, "Cookie settings can be reopened from the footer");
}

// 6. Safety net: if the site was not rebuilt, past items disappear in the browser
{
  const later = "2027-06-07"; // the day after the Wellbeing Day 2027
  const { d } = load("whats-on/index.html", "http://localhost/whats-on/", { buildDate: later });
  const visible = [...d.querySelectorAll("[data-month-group] .event-card")].filter((c) => !c.hidden && !c.closest("[hidden]")).map((c) => c.querySelector("a").getAttribute("href"));
  ok(!visible.includes("/events/mbs-wellbeing-day-2027/") && !visible.includes("/events/traditional-tantra-retreat-2027/"), "Stale build: past events are hidden from What's on in the browser");
  ok(visible.includes("/events/the-mind-body-spirit-wellbeing-festival-2027/"), "Stale build: future events stay visible");
  const e = load("events/mbs-wellbeing-day-2027/index.html", "http://localhost/events/mbs-wellbeing-day-2027/", { buildDate: later });
  ok(e.d.querySelector("[data-ended-banner]").hidden === false && e.d.querySelector("[data-booking-box]").hidden === true, "Stale build: event page switches to 'This event has ended'");
}

// 7. Mock forms show the data instead of sending it
{
  const { w, d } = load("contact/index.html", "http://localhost/contact/");
  const f = d.querySelector("form[data-mock-form]");
  f.querySelector("#c-name").value = "Maria"; f.querySelector("#c-email").value = "m@example.com"; f.querySelector("#c-msg").value = "Hello";
  f.dispatchEvent(new w.Event("submit", { cancelable: true }));
  const r = f.querySelector(".mock-result");
  ok(r && /nothing was sent/.test(r.textContent) && /Maria/.test(r.textContent), "Contact form shows the message on screen and sends nothing");
}

// 8. Filters on What's on
{
  const { w, d } = load("whats-on/index.html", "http://localhost/whats-on/");
  d.querySelector('[data-filter="Travel"]').click();
  const vis = [...d.querySelectorAll("[data-month-group] .event-card")].filter((c) => !c.hidden && !c.closest("[hidden]"));
  ok(vis.length >= 1 && vis.every((c) => c.getAttribute("data-category") === "Travel"), "Category filter shows only matching events");
}

// 9. Greek version: checkout, confirmation email and forms speak Greek and stay under /el/
{
  const { w, d } = load("el/book/index.html", "http://localhost/el/book/?event=traditional-tantra-retreat-2027&option=1");
  const sum = d.querySelector("[data-order-summary]").textContent;
  ok(/Retreat Παραδοσιακής Τάντρα/.test(sum) && /Μόνο συμμετοχή/.test(sum), "Greek checkout shows the Greek event title and option");
  ok(/Προκαταβολή τώρα\s*EUR 150/.test(sum) && /Υπόλοιπο, πληρωτέο αργότερα\s*EUR 150/.test(sum), "Greek checkout shows the same deposit and balance as English");
  ok([...d.querySelectorAll("[data-order-summary] a")].pop().getAttribute("href") === "/el/events/traditional-tantra-retreat-2027/", "Greek checkout links back to the Greek event page");
  const f = d.querySelector("[data-checkout-form]");
  const F = (n) => f.querySelector(`[name="${n}"]`);
  F("name").value = "Μαρία Δοκιμή"; F("email").value = "maria@example.com"; F("terms").checked = true; F("card").value = "1111";
  f.dispatchEvent(new w.Event("submit", { cancelable: true }));
  ok(/δοκιμαστική κάρτα/.test(d.querySelector("[data-form-error]").textContent), "Greek checkout shows Greek error messages");
  F("card").value = "4242 4242 4242 4242";
  try { f.dispatchEvent(new w.Event("submit", { cancelable: true })); } catch (e) {}
  const order = JSON.parse(w.sessionStorage.getItem("mbs-last-order") || "null");
  ok(order && order.lang === "el" && order.item.payNow === 150, "Greek booking creates the same simulated order, marked as Greek");
  const c = load("el/book/confirmation/index.html", "http://localhost/el/book/confirmation/", { session: { "mbs-last-order": JSON.stringify(order) } });
  const mail = c.d.querySelector("[data-email-body]").textContent;
  ok(/Αγαπητή\/έ Μαρία/.test(mail) && /Η ομάδα του MBS/.test(mail) && mail.includes(order.ref), "Greek confirmation email preview is in Greek");
}
{
  const { w, d } = load("el/contact/index.html", "http://localhost/el/contact/");
  const f = d.querySelector("form[data-mock-form]");
  f.querySelector("#c-name").value = "Μαρία"; f.querySelector("#c-email").value = "m@example.com"; f.querySelector("#c-msg").value = "Γεια";
  f.dispatchEvent(new w.Event("submit", { cancelable: true }));
  ok(/δεν στάλθηκε τίποτα/.test(f.querySelector(".mock-result").textContent), "Greek contact form shows a Greek confirmation and sends nothing");
  ok(d.getElementById("cookie-banner").textContent.includes("Απόρριψη όλων"), "Greek cookie banner offers 'Reject all' in Greek");
  ok(d.querySelector('.lang-switch a[hreflang="en"]').getAttribute("href") === "/contact/", "Language switcher on a Greek page links to the English counterpart");
}

console.log("\nBehaviour tests\n" + out.join("\n") + `\n\n${out.length} behaviour tests, ${out.length - failed} passed, ${failed} failed.`);
fs.appendFileSync(path.join(process.cwd(), "test-report.txt"), "\nBehaviour tests\n" + out.join("\n") + "\n");
process.exit(failed ? 1 : 0);
