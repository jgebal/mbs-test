// Automated self-checks for the MBS Cyprus prototype.
// Run with:  npm test   (builds the site, then runs these checks)
// Each check maps to a finding in docs/assessment-v1.0.md / docs/proposal-v1.0.md (IDs in brackets).
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import * as cheerio from "cheerio";
import matter from "gray-matter";

const ROOT = process.cwd();
const SITE = path.join(ROOT, "_site");
const results = [];
let failures = 0, warnings = 0;

function check(id, name, fn) {
  const problems = [], warns = [];
  try { fn(problems, warns); } catch (e) { problems.push("Check crashed: " + e.message); }
  failures += problems.length ? 1 : 0;
  warnings += warns.length;
  results.push({ id, name, problems, warns });
}

function walk(dir, ext) {
  const out = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) out.push(...walk(p, ext));
    else if (!ext || p.endsWith(ext)) out.push(p);
  }
  return out;
}

const rel = (p) => "/" + path.relative(SITE, p).replace(/\\/g, "/");
const isAdmin = (p) => rel(p).startsWith("/admin/");
const htmlFiles = walk(SITE, ".html").filter((p) => !isAdmin(p));
const pages = htmlFiles.map((p) => ({ file: p, url: rel(p).replace(/index\.html$/, ""), $: cheerio.load(fs.readFileSync(p, "utf8")), raw: fs.readFileSync(p, "utf8") }));
const buildDate = (pages[0].$("body").attr("data-build-date") || "").trim();
const events = fs.readdirSync(path.join(ROOT, "src/events")).filter((f) => f.endsWith(".md")).map((f) => {
  const m = matter(fs.readFileSync(path.join(ROOT, "src/events", f), "utf8"));
  const iso = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));
  return { slug: f.replace(/\.md$/, ""), ...m.data, start: iso(m.data.start), end: iso(m.data.end || m.data.start), body: m.content };
});
const upcoming = events.filter((e) => e.end >= buildDate);
const LANGS = { en: "", el: "/el" };            // language -> URL prefix
const I18N = JSON.parse(fs.readFileSync(path.join(ROOT, "src/_data/i18n.json"), "utf8"));
const T = (lang, key) => (I18N[lang] && I18N[lang][key]) || I18N.en[key];
const langOf = (url) => (url.startsWith("/el/") ? "el" : "en");
const past = events.filter((e) => e.end < buildDate);

// ---------------------------------------------------------------------------
check("N3", "Every page has exactly one H1", (p) => {
  for (const pg of pages) { const n = pg.$("h1").length; if (n !== 1) p.push(`${pg.url}: ${n} H1 elements`); }
});

check("N3", "Every image has alt text", (p) => {
  for (const pg of pages) pg.$("img").each((_, el) => { const a = pg.$(el).attr("alt"); if (a === undefined || !a.trim()) p.push(`${pg.url}: <img src="${pg.$(el).attr("src")}"> has no alt text`); });
});

check("N3", "Pages have lang, viewport, title, skip link and main landmark", (p) => {
  for (const pg of pages) {
    if (!pg.$("html").attr("lang")) p.push(`${pg.url}: missing <html lang>`);
    if (!pg.$('meta[name="viewport"]').length) p.push(`${pg.url}: missing viewport meta`);
    if (!pg.$("title").text().trim()) p.push(`${pg.url}: empty <title>`);
    if (!pg.$("a.skip-link").length) p.push(`${pg.url}: missing skip link`);
    if (pg.$("main#main").length !== 1) p.push(`${pg.url}: missing <main id="main">`);
  }
});

check("N3", "Form fields have labels; links and buttons have text and real targets", (p) => {
  for (const pg of pages) {
    pg.$("input, select, textarea").each((_, el) => {
      const $el = pg.$(el); const t = $el.attr("type");
      if (t === "hidden" || t === "submit") return;
      const id = $el.attr("id");
      const labelled = (id && pg.$(`label[for="${id}"]`).length) || $el.closest("label").length || $el.attr("aria-label");
      if (!labelled) p.push(`${pg.url}: form field without label (${$el.attr("name") || id || t})`);
    });
    pg.$("a").each((_, el) => {
      const $a = pg.$(el); const href = $a.attr("href");
      if (!href || href === "#" || href.startsWith("javascript:")) p.push(`${pg.url}: link without a real target ("${$a.text().trim()}")`);
      if (!$a.text().trim() && !$a.find("img[alt]").length && !$a.attr("aria-label")) p.push(`${pg.url}: empty link text (${href})`);
    });
    pg.$("button").each((_, el) => { if (!pg.$(el).text().trim()) p.push(`${pg.url}: empty button`); });
  }
});

check("MOCK", "No external URLs are loaded or linked (prototype is offline)", (p) => {
  const attrs = ["src", "href", "action", "srcset", "data", "poster"];
  for (const pg of pages) {
    pg.$("*").each((_, el) => {
      for (const a of attrs) {
        const v = pg.$(el).attr(a);
        if (v && /^(https?:)?\/\//i.test(v.trim())) p.push(`${pg.url}: external ${a}="${v}"`);
        if (v && /^(mailto|tel|sms|whatsapp):/i.test(v.trim())) p.push(`${pg.url}: ${a}="${v}" would start a real action`);
      }
    });
  }
  for (const f of [...walk(path.join(SITE, "assets"), ".css"), ...walk(path.join(SITE, "assets"), ".js")]) {
    const t = fs.readFileSync(f, "utf8");
    if (/url\(\s*['"]?https?:/i.test(t)) p.push(`${rel(f)}: external url() in CSS`);
    if (/@import\s+url\(\s*['"]?https?:/i.test(t)) p.push(`${rel(f)}: external @import`);
  }
});

check("MOCK", "Scripts cannot send data anywhere (no fetch/XHR/beacon/WebSocket)", (p) => {
  for (const f of walk(path.join(SITE, "assets/js"), ".js")) {
    const t = fs.readFileSync(f, "utf8");
    for (const pat of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /new\s+WebSocket/, /EventSource/, /\.submit\(\)/]) if (pat.test(t)) p.push(`${rel(f)}: uses ${pat}`);
  }
  for (const pg of pages) {
    const csp = pg.$('meta[http-equiv="Content-Security-Policy"]').attr("content") || "";
    if (!/connect-src 'none'/.test(csp)) p.push(`${pg.url}: CSP does not block network connections`);
    if (pg.$("script:not([src])").length) p.push(`${pg.url}: inline <script> found`);
  }
});

check("MOCK", "Forms never submit to an external service", (p) => {
  for (const pg of pages) pg.$("form").each((_, el) => {
    const $f = pg.$(el); const action = $f.attr("action") || "";
    const ok = ["/", "/book/", "/el/", "/el/book/"];
    if (action && !ok.includes(action)) p.push(`${pg.url}: form action "${action}"`);
    if ((action === "/" || action === "/el/") && $f.attr("data-mock-form") === undefined) p.push(`${pg.url}: form without data-mock-form handler`);
  });
});

check("MOCK", "Prototype notice is shown on every page, in the page's language", (p) => {
  for (const pg of pages) {
    const want = T(langOf(pg.url), "site.prototypeNotice");
    if (!pg.$(".prototype-notice").text().includes(want)) p.push(`${pg.url}: prototype notice missing or in the wrong language`);
  }
});

check("S1-S4", "No WordPress artefacts, trackers or third-party tags", (p) => {
  const bad = [/googletagmanager/i, /google-analytics/i, /connect\.facebook\.net/i, /fbevents/i, /gtag\(/i, /wp-content/i, /wp-json/i, /doubleclick/i];
  for (const pg of pages) for (const b of bad) if (b.test(pg.raw)) p.push(`${pg.url}: contains ${b}`);
});

check("C1", "Cookie banner offers Accept all, Reject all and Settings; nothing pre-ticked", (p) => {
  for (const pg of pages) {
    const b = pg.$("#cookie-banner");
    if (!b.length) { p.push(`${pg.url}: no cookie banner`); continue; }
    for (const k of ["all", "none", "settings"]) if (!b.find(`[data-consent="${k}"]`).length) p.push(`${pg.url}: cookie banner lacks "${k}" button`);
    b.find('input[type="checkbox"]').each((_, el) => { const $c = pg.$(el); if ($c.attr("checked") !== undefined && $c.attr("disabled") === undefined) p.push(`${pg.url}: optional cookie category is pre-ticked`); });
    if (!pg.$("[data-open-cookie-settings]").length) p.push(`${pg.url}: no way to reopen cookie settings`);
  }
});

check("LINKS", "All internal links and assets resolve", (p) => {
  const exists = (u) => {
    const clean = decodeURIComponent(u.split("#")[0].split("?")[0]);
    if (!clean || clean === "/") return fs.existsSync(path.join(SITE, "index.html"));
    const f = path.join(SITE, clean);
    return fs.existsSync(f) && fs.statSync(f).isFile() || fs.existsSync(path.join(f, "index.html"));
  };
  for (const pg of pages) pg.$("[href], [src]").each((_, el) => {
    const v = pg.$(el).attr("href") || pg.$(el).attr("src");
    if (!v || !v.startsWith("/")) return;
    if (!exists(v)) p.push(`${pg.url}: broken link ${v}`);
  });
});

check("N1", "Upcoming lists contain only upcoming events; past events are in the archive (both languages)", (p) => {
  for (const [lang, pre] of Object.entries(LANGS)) {
    for (const u of ["/", "/whats-on/", "/retreats-and-travel/"].map((x) => (pre ? pre + x : x))) {
      const pg = pages.find((x) => x.url === u); if (!pg) { p.push(`missing page ${u}`); continue; }
      pg.$("[data-upcoming-list] .event-card, .next-event").each((_, el) => {
        const end = pg.$(el).attr("data-end");
        if (!end) p.push(`${u}: card without data-end`);
        else if (end < buildDate) p.push(`${u}: past event in upcoming list (${pg.$(el).find(".card-title").text().trim()}, ended ${end})`);
      });
    }
    const archive = pages.find((x) => x.url === pre + "/past-events/");
    const archived = new Set(); archive.$("[data-past-list] .event-card a").each((_, a) => archived.add(archive.$(a).attr("href")));
    for (const e of past) if (!archived.has(`${pre}/events/${e.slug}/`)) p.push(`${lang} archive is missing past event ${e.slug}`);
    for (const e of upcoming) if (archived.has(`${pre}/events/${e.slug}/`)) p.push(`${lang} archive shows upcoming event ${e.slug}`);
    const wo = pages.find((x) => x.url === pre + "/whats-on/");
    const listed = new Set(); wo.$("[data-month-group] .event-card a").each((_, a) => listed.add(wo.$(a).attr("href")));
    for (const e of upcoming) if (!listed.has(`${pre}/events/${e.slug}/`)) p.push(`${lang} What's on is missing upcoming event ${e.slug}`);
  }
});

check("N1", "Time travel: rebuilding on a later date moves events to the archive", (p) => {
  // Pick the earliest upcoming event and rebuild the day after it ends.
  const first = [...upcoming].sort((a, b) => a.end.localeCompare(b.end))[0];
  if (!first) { p.push("no upcoming events to test with"); return; }
  const d = new Date(first.end + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1);
  const later = d.toISOString().slice(0, 10);
  const out = path.join(ROOT, ".cache", "timetravel");
  fs.rmSync(out, { recursive: true, force: true });
  execSync(`npx @11ty/eleventy --quiet --output="${out}"`, { env: { ...process.env, BUILD_DATE: later }, stdio: "pipe" });
  const wo = cheerio.load(fs.readFileSync(path.join(out, "whats-on/index.html"), "utf8"));
  const ar = cheerio.load(fs.readFileSync(path.join(out, "past-events/index.html"), "utf8"));
  if (wo(`[data-upcoming-list] a[href="/events/${first.slug}/"]`).length) p.push(`on ${later}, ${first.slug} is still in What's on`);
  if (!ar(`a[href="/events/${first.slug}/"]`).length) p.push(`on ${later}, ${first.slug} is not in the archive`);
  const ev = cheerio.load(fs.readFileSync(path.join(out, `events/${first.slug}/index.html`), "utf8"));
  if (ev("[data-ended-banner]").attr("hidden") !== undefined) p.push(`on ${later}, ${first.slug} page does not show "This event has ended"`);
  fs.rmSync(out, { recursive: true, force: true });
});

check("T4", "Event data is complete and consistent", (p, w) => {
  const statuses = ["on_sale", "coming_soon", "enquire", "free", "sold_out"];
  for (const e of events) {
    const id = e.slug;
    for (const k of ["title", "category", "start"]) if (!e[k]) p.push(`${id}: missing ${k}`);
    if (e.end < e.start) p.push(`${id}: end date before start date`);
    if (!e.booking || !statuses.includes(e.booking.status)) p.push(`${id}: invalid booking status`);
    if (e.image && !e.image_alt) p.push(`${id}: image without alt text`);
    if (e.image && !fs.existsSync(path.join(ROOT, "src", e.image))) w.push(`${id}: image file ${e.image} not found (card placeholder used)`);
    if (e.end >= buildDate) {
      if (!e.summary) p.push(`${id}: upcoming event without summary`);
      if (!e.venue || !e.venue.name) p.push(`${id}: upcoming event without venue`);
      if (!e.cancellation) p.push(`${id}: upcoming event without cancellation summary`);
      if (e.booking && e.booking.status === "on_sale") {
        if (!e.prices || !e.prices.length) p.push(`${id}: on sale but no prices`);
        for (const pr of e.prices || []) {
          if (typeof pr.amount !== "number") p.push(`${id}: price "${pr.label}" is not a number`);
          if (pr.deposit && pr.deposit >= pr.amount) p.push(`${id}: deposit not lower than price for "${pr.label}"`);
        }
      }
      if ((!e.prices || !e.prices.length) && !e.price_note && e.booking.status !== "free") p.push(`${id}: no prices and no price note`);
      if (/to be confirmed|to confirm/i.test(JSON.stringify(e))) w.push(`${id}: contains items marked "to confirm" for MBS`);
    }
  }
});

check("A1-A3", "Every upcoming event page has Key facts, a clear call to action and policy links (both languages)", (p) => {
  for (const [lang, pre] of Object.entries(LANGS)) {
    for (const e of upcoming) {
      const pg = pages.find((x) => x.url === `${pre}/events/${e.slug}/`);
      if (!pg) { p.push(`page missing for ${pre}/events/${e.slug}/`); continue; }
      if (!pg.$("[data-key-facts]").length) p.push(`${pg.url}: no Key facts box`);
      if (!pg.$(`a[href="${pre}/refund-policy/"]`).length) p.push(`${pg.url}: no link to refund policy`);
      const box = pg.$("[data-booking-box]");
      if (box.attr("hidden") !== undefined) p.push(`${pg.url}: booking box hidden on an upcoming event`);
      const s = e.booking.status;
      if (s === "on_sale") {
        const n = box.find(`a[href^="${pre}/book/?event="]`).length;
        if (n !== e.prices.length) p.push(`${pg.url}: ${n} Book buttons for ${e.prices.length} price options`);
        if (!box.find(`a[href="${pre}/terms/"]`).length) p.push(`${pg.url}: no Terms link next to Book`);
        for (const pr of e.prices) if (!pg.$("[data-key-facts]").text().includes(`EUR ${pr.amount}`)) p.push(`${pg.url}: price EUR ${pr.amount} not shown in Key facts`);
      }
      if (s === "coming_soon" && !box.text().includes(T(lang, "kf.notifyMe"))) p.push(`${pg.url}: coming soon without "Notify me"`);
      if (s === "enquire" && !box.text().includes(T(lang, "kf.registerInterest"))) p.push(`${pg.url}: enquiry event without "Register your interest"`);
    }
    for (const e of past) {
      const pg = pages.find((x) => x.url === `${pre}/events/${e.slug}/`);
      if (!pg) { p.push(`page missing for ${pre}/events/${e.slug}/`); continue; }
      if (pg.$("[data-booking-box]").attr("hidden") === undefined) p.push(`${pg.url}: past event still shows booking options`);
      if (pg.$("[data-ended-banner]").attr("hidden") !== undefined) p.push(`${pg.url}: past event without "ended" banner`);
    }
  }
});

check("A1", "Header Book button leads to a non-empty list", (p) => {
  for (const pg of pages) { const pre = LANGS[langOf(pg.url)]; if (!pg.$(`a.btn-book[href="${pre}/whats-on/#book-now"]`).length) p.push(`${pg.url}: Book button missing`); }
  for (const pre of Object.values(LANGS)) {
    const wo = pages.find((x) => x.url === pre + "/whats-on/");
    const sec = wo.$("#book-now");
    if (!sec.length) p.push(`${wo.url} has no #book-now section`);
    else if (!sec.find(".event-card").length && sec.text().trim().length < 40) p.push(`${wo.url} #book-now is empty without explanation`);
  }
});

check("T1-T6", "Transparency: legal pages, company identity and contact details (both languages)", (p) => {
  for (const pre of Object.values(LANGS)) {
    for (const u of ["/terms/", "/refund-policy/", "/privacy/", "/contact/", "/faq/"].map((x) => pre + x)) {
      const pg = pages.find((x) => x.url === u);
      if (!pg) { p.push(`missing ${u}`); continue; }
      if (/ENTER YOUR SITE TERMS/i.test(pg.raw)) p.push(`${u}: placeholder text`);
      if (pg.$(".prose, .faq, .contact-grid").text().trim().length < 400) p.push(`${u}: very little content`);
    }
    const c = pages.find((x) => x.url === pre + "/contact/");
    if (c && c.$("#c-phone").attr("required") !== undefined) p.push(`${pre}/contact/: phone number is mandatory`);
    const pr = pages.find((x) => x.url === pre + "/privacy/");
    if (pr && /mindbodyspiritcyprus\.com/.test(pr.raw)) p.push(`${pre}/privacy/: still refers to the old domain`);
  }
  for (const pg of pages) {
    const f = pg.$(".site-footer"); const pre = LANGS[langOf(pg.url)];
    for (const u of ["/terms/", "/refund-policy/", "/privacy/"]) if (!f.find(`a[href="${pre}${u}"]`).length) p.push(`${pg.url}: footer lacks ${pre}${u}`);
    if (!/registration|HE x/i.test(f.text())) p.push(`${pg.url}: footer lacks company registration`);
    if (!f.text().includes("info@mbscyprus.com")) p.push(`${pg.url}: footer lacks email`);
  }
});

check("T3", "Checkout shows the full price; no hidden fees (both languages)", (p) => {
  const js = fs.readFileSync(path.join(SITE, "assets/js/checkout.js"), "utf8");
  if (/platform fee/i.test(js)) p.push("checkout.js adds a platform fee");
  if (!/T\("fees"\) \+ "<\/td><td>EUR 0 " \+ T\("included"\)/.test(js)) p.push("checkout summary does not state fees are included");
  for (const l of ["en", "el"]) if (!I18N.js[l].included) p.push(`no "included" text for ${l}`);
  for (const pre of Object.values(LANGS)) {
    const bk = pages.find((x) => x.url === pre + "/book/");
    for (const m of ["card", "applepay", "googlepay", "paypal", "revolut", "klarna", "bank", "quickpay"]) if (!bk.$(`input[name="method"][value="${m}"]`).length) p.push(`${pre}/book/: payment method ${m} missing`);
    if (!bk.$('input[name="terms"][required]').length) p.push(`${pre}/book/: terms checkbox missing`);
  }
});

check("N4", "Content and tone lint", (p, w) => {
  const mathBold = /[\u{1D400}-\u{1D7FF}]/u;
  // A single word that mixes Latin and Greek/Cyrillic letters (look-alike characters).
  const mixedWord = (text) => text.split(/[^A-Za-z\u0370-\u03FF\u0400-\u04FF]+/).find((w) => /[A-Za-z]/.test(w) && /[\u0370-\u03FF\u0400-\u04FF]/.test(w));
  const banned = [[/click here/i, '"Click here" link text'], [/celebreate/i, "typo celebreate"], [/raodmap/i, "typo raodmap"], [/lorem ipsum/i, "placeholder text"], [/\bTODO\b/, "TODO"], [/ENTER YOUR/i, "template placeholder"], [/\butili[sz]e\b|\bleverage\b|\bsynerg(y|ies)\b|\bseamless\b/i, "corporate jargon"]];
  for (const pg of pages) {
    // Text with a space between elements, so neighbouring list items are not glued together
    const text = cheerio.load((pg.$("main").html() || "").replace(/</g, " <")).text();
    // Journal articles are guest authors' own words, published verbatim: only typography checks apply.
    const guest = /^(\/el)?\/journal\/.+/.test(pg.url);
    if (mathBold.test(text)) p.push(`${pg.url}: Unicode "bold" characters`);
    const mm = mixedWord(text); if (mm) p.push(`${pg.url}: word mixes Latin and Greek/Cyrillic letters ("${mm}")`);
    for (const [re, label] of banned) if (re.test(text) && !(guest && label === "corporate jargon")) p.push(`${pg.url}: ${label}`);
    pg.$("a").each((_, a) => { const t = pg.$(a).text().trim().toLowerCase(); if (["here", "click here", "more", "read more"].includes(t)) w.push(`${pg.url}: vague link text "${t}"`); });
  }
  const home = pages.find((x) => x.url === "/");
  if (/\bprevious\b/i.test(home.$("main").text())) p.push('/: homepage still talks about "previous" content');
});

check("TONE", "Brand voice: warm, inviting wording is kept on key pages (both languages)", (p, w) => {
  const warm = {
    en: ["community", "connect", "wellbeing", "join", "journey", "heart", "spirit", "together", "welcome"],
    el: ["κοινότητ", "σύνδεσ", "ευεξία", "μαζί", "ταξίδ", "καρδιά", "πνεύμα", "καλωσορ", "χαρά"],
  };
  for (const [lang, pre] of Object.entries(LANGS)) {
    for (const u of ["/", "/about/", "/events/the-mind-body-spirit-wellbeing-festival-2027/", "/events/mbs-wellbeing-day-2027/"].map((x) => pre + x)) {
      const pg = pages.find((x) => x.url === u); if (!pg) { p.push(`missing ${u}`); continue; }
      const t = pg.$("main").text().toLowerCase();
      const hits = warm[lang].filter((k) => t.includes(k));
      if (hits.length < 4) p.push(`${u}: only ${hits.length} brand-voice words (${hits.join(", ")})`);
    }
  }
  for (const pg of pages) {
    const words = pg.$("main").text().split(/\s+/).filter(Boolean).length;
    const excl = (pg.$("main").text().match(/!/g) || []).length;
    if (words > 150 && excl / words > 0.02) w.push(`${pg.url}: many exclamation marks (${excl} in ${words} words)`);
  }
});

check("P1", "Page weight budget (first load, and total including lazy-loaded images)", (p, w) => {
  const size = (u) => { const f = path.join(SITE, u.split("?")[0]); return fs.existsSync(f) ? fs.statSync(f).size : 0; };
  for (const pg of pages) {
    let eager = fs.statSync(pg.file).size, lazy = 0;
    const seen = new Set();
    pg.$("link[rel=stylesheet][href], script[src], img[src]").each((_, el) => {
      const $el = pg.$(el); const u = $el.attr("href") || $el.attr("src");
      if (!u || !u.startsWith("/") || seen.has(u)) return;
      seen.add(u);
      if ($el.is("img") && $el.attr("loading") === "lazy") lazy += size(u); else eager += size(u);
    });
    const kb = (n) => Math.round(n / 1024);
    const limit = pg.url === "/" ? 400 : 600;
    if (kb(eager) > limit) p.push(`${pg.url}: first load ${kb(eager)} KB (budget ${limit} KB)`);
    if (kb(eager + lazy) > 1500) p.push(`${pg.url}: ${kb(eager + lazy)} KB in total (ceiling 1500 KB)`);
    if (seen.size > 40) w.push(`${pg.url}: ${seen.size} requests`);
  }
  // Every image below the first screen should be lazy-loaded.
  for (const pg of pages) pg.$("[data-past-list] img, .gallery img, [data-related] img").each((_, el) => { if (pg.$(el).attr("loading") !== "lazy") p.push(`${pg.url}: list/gallery image not lazy-loaded (${pg.$(el).attr("src")})`); });
});

check("PAGES", "Sub-path build for GitHub Pages: every link carries the prefix and resolves", (p) => {
  const prefix = "/mbs-test/";
  const out = path.join(ROOT, ".cache", "prefixed");
  fs.rmSync(out, { recursive: true, force: true });
  execSync(`npx @11ty/eleventy --quiet --output="${out}"`, { env: { ...process.env, PATH_PREFIX: prefix, DEMO: "1" }, stdio: "pipe" });
  const resolves = (u) => {
    const clean = decodeURIComponent(u.slice(prefix.length - 1).split("#")[0].split("?")[0]);
    const f = path.join(out, clean);
    return (fs.existsSync(f) && fs.statSync(f).isFile()) || fs.existsSync(path.join(f, "index.html"));
  };
  for (const f of walk(out, ".html")) {
    const $ = cheerio.load(fs.readFileSync(f, "utf8"));
    const where = "/" + path.relative(out, f).replace(/\\/g, "/");
    $("[href], [src], [action]").each((_, el) => {
      for (const a of ["href", "src", "action"]) {
        const v = $(el).attr(a);
        if (!v || !v.startsWith("/")) continue;
        if (!v.startsWith(prefix)) p.push(`${where}: ${a}="${v}" lacks the ${prefix} prefix`);
        else if (!resolves(v)) p.push(`${where}: ${a}="${v}" does not resolve`);
      }
    });
  }
  const cat = fs.readFileSync(path.join(out, "assets/js/catalog.js"), "utf8");
  if (!cat.includes('base: "/mbs-test"')) p.push("catalog.js does not carry the base path for the checkout");
  const admin = fs.readFileSync(path.join(out, "admin/index.html"), "utf8");
  if (/decap-cms\.js/.test(admin)) p.push("demo build still loads the local-only editor");
  fs.rmSync(out, { recursive: true, force: true });
});

check("CMS", "Decap CMS is configured and served locally", (p) => {
  const cfg = path.join(SITE, "admin/config.yml");
  if (!fs.existsSync(cfg)) p.push("admin/config.yml missing");
  else {
    const t = fs.readFileSync(cfg, "utf8");
    if (!/local_backend:\s*true/.test(t)) p.push("local_backend not enabled");
    for (const c of ["name: events", "name: shop", "name: pages", "name: settings"]) if (!t.includes(c)) p.push(`collection missing: ${c}`);
  }
  const idx = fs.readFileSync(path.join(SITE, "admin/index.html"), "utf8");
  if (/https?:\/\//.test(idx.replace(/<!--[\s\S]*?-->/g, ""))) p.push("admin/index.html loads something from the internet");
  if (!fs.existsSync(path.join(SITE, "admin/vendor/decap-cms.js"))) p.push("vendored decap-cms.js missing");
});

check("I18N", "Greek version: every page exists in both languages and is really in Greek", (p, w) => {
  const urls = new Set(pages.map((x) => x.url));
  for (const pg of pages) {
    const lang = langOf(pg.url);
    if (pg.$("html").attr("lang") !== lang) p.push(`${pg.url}: <html lang> is "${pg.$("html").attr("lang")}", expected "${lang}"`);
    const other = lang === "en" ? "/el" + pg.url : pg.url.replace(/^\/el/, "");
    if (!urls.has(other)) p.push(`${pg.url}: no ${lang === "en" ? "Greek" : "English"} counterpart (${other})`);
    const sw = pg.$('.lang-switch a[hreflang="' + (lang === "en" ? "el" : "en") + '"]').attr("href");
    if (sw !== other) p.push(`${pg.url}: language switcher points to ${sw}, expected ${other}`);
    if (!pg.$('link[rel="alternate"][hreflang="en"]').length || !pg.$('link[rel="alternate"][hreflang="el"]').length) p.push(`${pg.url}: missing hreflang alternates`);
  }
  // Greek pages: count Greek vs Latin letters outside parts marked lang="en" (original-language quotes and articles)
  for (const pg of pages.filter((x) => langOf(x.url) === "el")) {
    const $m = pg.$("main").clone(); $m.find('[lang]:not([lang="el"]), [translate="no"]').remove();
    const text = $m.text();
    const greek = (text.match(/[\u0370-\u03FF\u1F00-\u1FFF]/g) || []).length;
    const latin = (text.match(/[A-Za-z]/g) || []).length;
    if (greek + latin > 200 && greek / (greek + latin) < 0.5) p.push(`${pg.url}: mostly non-Greek text (${Math.round((100 * greek) / (greek + latin))}% Greek letters)`);
    const nav = pg.$(".main-nav a").map((_, a) => pg.$(a).text()).get().join(" ");
    if (/What's on|Contact|About/.test(nav)) p.push(`${pg.url}: English navigation labels`);
  }
  // Translation table complete
  const en = Object.keys(I18N.en), el = Object.keys(I18N.el);
  for (const k of en) if (!el.includes(k)) p.push(`i18n.json: Greek text missing for "${k}"`);
  for (const k of Object.keys(I18N.js.en)) if (!I18N.js.el[k]) p.push(`i18n.json js: Greek text missing for "${k}"`);
  // One source of truth: translations may contain text only, never dates, prices or booking status
  const forbidden = ["start", "end", "amount", "deposit", "status", "booking", "category", "featured", "image", "image_fallback", "order"];
  for (const type of ["events", "shop", "journal"]) {
    const dir = path.join(ROOT, "src/translations/el", type);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
      const d = matter(fs.readFileSync(path.join(dir, f), "utf8")).data;
      const flat = JSON.stringify(d);
      for (const k of forbidden) if (new RegExp('"' + k + '":').test(flat)) p.push(`translations/el/${type}/${f}: contains "${k}" - facts must only live in the English entry`);
    }
  }
  for (const e of upcoming) if (!fs.existsSync(path.join(ROOT, "src/translations/el/events", e.slug + ".md"))) p.push(`upcoming event ${e.slug} has no Greek translation`);
  for (const e of past) if (!e.archive_only && !fs.existsSync(path.join(ROOT, "src/translations/el/events", e.slug + ".md"))) w.push(`past event ${e.slug} has no Greek translation (English text shown)`);
});

// ---------------------------------------------------------------------------
const lines = [];
lines.push(`MBS Cyprus prototype - self-check report`);
lines.push(`Build date used: ${buildDate} | pages checked: ${pages.length} | events: ${events.length} (${upcoming.length} upcoming, ${past.length} past)`);
lines.push("");
for (const r of results) {
  const status = r.problems.length ? "FAIL" : r.warns.length ? "WARN" : "PASS";
  lines.push(`[${status}] (${r.id}) ${r.name}`);
  for (const x of r.problems.slice(0, 15)) lines.push(`        - ${x}`);
  if (r.problems.length > 15) lines.push(`        ... and ${r.problems.length - 15} more`);
  for (const x of r.warns.slice(0, 10)) lines.push(`        ~ ${x}`);
}
lines.push("");
lines.push(`${results.length} checks, ${results.length - failures} passed, ${failures} failed, ${warnings} warnings.`);
const report = lines.join("\n");
console.log(report);
fs.writeFileSync(path.join(ROOT, "test-report.txt"), report + "\n");
process.exit(failures ? 1 : 0);
