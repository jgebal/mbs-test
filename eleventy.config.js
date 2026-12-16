// Eleventy configuration for the MBS Cyprus prototype (English + Greek).
// See README.md for how to run it.
import fs from "node:fs";
import path from "node:path";
import { HtmlBasePlugin } from "@11ty/eleventy";
import matter from "gray-matter";
import markdownIt from "markdown-it";

const TZ = "Asia/Nicosia";
const LANGS = ["en", "el"];
const LOCALES = { en: "en-GB", el: "el-GR" };
const I18N = JSON.parse(fs.readFileSync("src/_data/i18n.json", "utf8"));
const md = markdownIt({ html: true, linkify: false, typographer: false });

// "Today" in Cyprus as YYYY-MM-DD. Can be overridden for testing:
//   BUILD_DATE=2027-06-07 npx eleventy
function todayISO() {
  if (process.env.BUILD_DATE) return process.env.BUILD_DATE;
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

// Front matter dates may be parsed by YAML into Date objects; normalise to YYYY-MM-DD.
function iso(d) {
  if (!d) return "";
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
}
function toDate(d) {
  const [y, m, day] = iso(d).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day, 12));
}
const fmt = (opts, lang = "en") => new Intl.DateTimeFormat(LOCALES[lang] || "en-GB", { timeZone: "UTC", ...opts });

function t(key, lang = "en") {
  const v = (I18N[lang] && I18N[lang][key]) ?? I18N.en[key];
  return v === undefined ? key : v;
}

// ---- Translations ---------------------------------------------------------
// Greek translations live in src/translations/el/<type>/<slug>.md and contain ONLY
// text. Dates, prices, deposits and booking status always come from the English
// entry, so the two languages can never disagree on facts.
const trCache = new Map();
function readTranslations(type, lang) {
  const key = type + "/" + lang;
  if (trCache.has(key)) return trCache.get(key);
  const dir = path.join("src", "translations", lang, type);
  const out = {};
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".md")) continue;
    const m = matter(fs.readFileSync(path.join(dir, f), "utf8"));
    out[f.replace(/\.md$/, "")] = { data: m.data, html: m.content.trim() ? md.render(m.content) : "" };
  }
  trCache.set(key, out);
  return out;
}
function sourceBody(inputPath) {
  try { return md.render(matter(fs.readFileSync(inputPath, "utf8")).content); } catch { return ""; }
}
const TEXT_FIELDS = ["title", "summary", "times", "times_note", "price_note", "deposit_note", "cancellation", "included", "not_included", "image_alt", "teaser", "author", "note", "category_label"];
function merged(item, type, lang) {
  const base = { ...item.data, slug: item.fileSlug, url: item.url, date: item.date };
  const out = { ...base, lang, translated: lang === "en", bodyHtml: null };
  if (lang === "en") return out;
  const tr = readTranslations(type, lang)[item.fileSlug];
  if (!tr) { out.bodyHtml = sourceBody(item.inputPath); out.bodyLang = "en"; return out; }
  const d = tr.data;
  for (const k of TEXT_FIELDS) if (d[k] !== undefined && d[k] !== null && d[k] !== "") out[k] = d[k];
  if (d.venue) out.venue = { ...base.venue, ...d.venue };
  if (d.booking_message) out.booking = { ...base.booking, message: d.booking_message };
  if (Array.isArray(d.prices) && Array.isArray(base.prices))
    out.prices = base.prices.map((p, i) => ({ ...p, ...(d.prices[i] ? { label: d.prices[i].label ?? p.label, note: d.prices[i].note ?? p.note } : {}) }));
  if (Array.isArray(d.options) && Array.isArray(base.options))
    out.options = base.options.map((o, i) => ({ ...o, label: (d.options[i] && d.options[i].label) || o.label }));
  if (Array.isArray(d.facilitators) && Array.isArray(base.facilitators))
    out.facilitators = base.facilitators.map((f, i) => ({ ...f, ...(d.facilitators[i] || {}) }));
  out.translated = true;
  if (tr.html) { out.bodyHtml = tr.html; out.bodyLang = lang; }
  else { out.bodyHtml = sourceBody(item.inputPath); out.bodyLang = "en"; }
  return out;
}

export default function (eleventyConfig) {
  const today = todayISO();
  eleventyConfig.addGlobalData("buildDate", today);
  eleventyConfig.on("eleventy.before", () => trCache.clear());
  eleventyConfig.addGlobalData("languages", LANGS);

  // Hosting under a sub-path (e.g. GitHub Pages project site /mbs-test/):
  //   PATH_PREFIX=/mbs-test/ npx eleventy
  const pathPrefix = process.env.PATH_PREFIX || "/";
  const basePath = pathPrefix.replace(/\/$/, "");
  eleventyConfig.addGlobalData("basePath", basePath);
  // DEMO=1 marks a public demo build (the local-only editor is replaced by a notice).
  eleventyConfig.addGlobalData("isDemo", process.env.DEMO === "1");

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/admin/vendor": "admin/vendor" });
  eleventyConfig.addPassthroughCopy({ "src/admin/config.yml": "admin/config.yml" });
  eleventyConfig.ignores.add("src/admin/vendor/**");
  eleventyConfig.ignores.add("src/translations/**");
  eleventyConfig.addWatchTarget("src/translations/");

  // Greek pages: point internal links to the Greek version of each page.
  // Runs before the HTML Base plugin adds the sub-path prefix.
  eleventyConfig.addTransform("lang-links", function (content) {
    const out = this.page.outputPath || "";
    if (!out.endsWith(".html") || !String(this.page.url || "").startsWith("/el/")) return content;
    // Works whether or not the HTML Base plugin has already added the sub-path prefix.
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const seg = basePath ? esc(basePath.slice(1)) + "/|" : "";
    const re = new RegExp(`\\b(href|action)="(${esc(basePath) || "(?!)"})?/(?!${seg}el/|assets/|admin/|#)([^"]*)"`);
    return content.replace(/<(a|form)\b[^>]*>/g, (tag) => {
      if (tag.includes("data-lang-switch")) return tag;
      return tag.replace(re, (m, attr, bp, rest) => `${attr}="${bp || ""}/el/${rest}"`);
    });
  });
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // ---- Collections ---------------------------------------------------------
  const events = (api) => api.getFilteredByGlob("src/events/*.md");
  const isPast = (e) => iso(e.data.end || e.data.start) < today;
  eleventyConfig.addCollection("events", (api) => events(api));
  eleventyConfig.addCollection("upcomingEvents", (api) =>
    events(api).filter((e) => !isPast(e)).sort((a, b) => iso(a.data.start).localeCompare(iso(b.data.start))));
  eleventyConfig.addCollection("pastEvents", (api) =>
    events(api).filter(isPast).sort((a, b) => iso(b.data.start).localeCompare(iso(a.data.start))));
  eleventyConfig.addCollection("products", (api) =>
    api.getFilteredByGlob("src/shop/*.md").sort((a, b) => (a.data.order || 0) - (b.data.order || 0)));
  eleventyConfig.addCollection("journal", (api) =>
    api.getFilteredByGlob("src/journal/*.md").sort((a, b) => a.date - b.date));

  // ---- i18n filters --------------------------------------------------------
  eleventyConfig.addFilter("t", (key, lang) => t(key, lang || "en"));
  // Link to a page in a given language: "/whats-on/" -> "/el/whats-on/"
  eleventyConfig.addFilter("lurl", (url, lang) => (lang && lang !== "en" && url.startsWith("/") && !url.startsWith("/" + lang + "/") ? "/" + lang + url : url));
  // Same page in the other language, for the language switcher
  eleventyConfig.addFilter("altUrl", (url, target) => {
    const plain = url.replace(/^\/el(\/|$)/, "/");
    return target === "en" ? plain : "/" + target + plain;
  });
  eleventyConfig.addFilter("eventData", (item, lang) => merged(item, "events", lang || "en"));
  eleventyConfig.addFilter("productData", (item, lang) => merged(item, "shop", lang || "en"));
  eleventyConfig.addFilter("journalData", (item, lang) => merged(item, "journal", lang || "en"));
  eleventyConfig.addFilter("bySlug", (arr, slug) => (arr || []).find((x) => x.fileSlug === slug));
  eleventyConfig.addFilter("pick", (obj, lang) => (obj && typeof obj === "object" && !Array.isArray(obj) ? (obj[lang] ?? obj.en) : obj));

  // ---- Other filters -------------------------------------------------------
  eleventyConfig.addFilter("iso", iso);
  eleventyConfig.addFilter("isPast", (e) => iso(e.data.end || e.data.start) < today);
  eleventyConfig.addFilter("year", (d) => iso(d).slice(0, 4));
  eleventyConfig.addFilter("longDate", (d, lang) => fmt({ weekday: "short", day: "numeric", month: "long", year: "numeric" }, lang).format(toDate(d)));
  eleventyConfig.addFilter("shortDate", (d, lang) => fmt({ day: "numeric", month: "short", year: "numeric" }, lang).format(toDate(d)));
  eleventyConfig.addFilter("monthYear", (d, lang) => fmt({ month: "long", year: "numeric" }, lang).format(toDate(d)));
  eleventyConfig.addFilter("dateRange", (start, end, lang) => {
    lang = lang || "en";
    const s = iso(start), e = iso(end || start);
    if (s === e) return fmt({ weekday: "short", day: "numeric", month: "long", year: "numeric" }, lang).format(toDate(s));
    const sd = toDate(s), ed = toDate(e);
    const sameYear = s.slice(0, 4) === e.slice(0, 4);
    const sameMonth = sameYear && s.slice(5, 7) === e.slice(5, 7);
    if (sameMonth) return `${sd.getUTCDate()} - ${fmt({ day: "numeric", month: "long", year: "numeric" }, lang).format(ed)}`;
    if (sameYear) return `${fmt({ day: "numeric", month: "short" }, lang).format(sd)} - ${fmt({ day: "numeric", month: "short", year: "numeric" }, lang).format(ed)}`;
    return `${fmt({ day: "numeric", month: "short", year: "numeric" }, lang).format(sd)} - ${fmt({ day: "numeric", month: "short", year: "numeric" }, lang).format(ed)}`;
  });
  eleventyConfig.addFilter("eur", (n) => {
    if (n === undefined || n === null || n === "") return "";
    const v = Number(n);
    return "EUR " + (Number.isInteger(v) ? v.toString() : v.toFixed(2));
  });
  eleventyConfig.addFilter("minPrice", (prices) => {
    const a = (prices || []).map((p) => Number(p.amount)).filter((x) => !isNaN(x));
    return a.length ? Math.min(...a) : null;
  });
  // External links never leave the prototype: they go to a notice page.
  eleventyConfig.addFilter("ext", (url) => "/external/?to=" + encodeURIComponent(url));
  eleventyConfig.addFilter("imageExists", (src) => !!src && fs.existsSync(path.join("src", src)));
  // First image in the list that exists on disk (live-site photos are optional downloads).
  eleventyConfig.addFilter("bestImage", (...srcs) => srcs.flat().find((s) => s && fs.existsSync(path.join("src", s))) || "");
  eleventyConfig.addFilter("startsWith", (arr, key, prefix) => (arr || []).filter((x) => String(x[key]).startsWith(prefix)));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("limit", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("where", (arr, key, val) => (arr || []).filter((x) => (x.data ? x.data[key] : x[key]) === val));
  eleventyConfig.addFilter("whereIn", (arr, key, vals) => (arr || []).filter((x) => vals.includes(x.data ? x.data[key] : x[key])));
  eleventyConfig.addFilter("groupByYear", (arr) => {
    const out = {};
    for (const e of arr || []) (out[iso(e.data.start).slice(0, 4)] ||= []).push(e);
    return Object.entries(out).sort((a, b) => b[0].localeCompare(a[0]));
  });
  eleventyConfig.addFilter("groupByMonth", (arr, lang) => {
    const out = [];
    for (const e of arr || []) {
      const key = iso(e.data.start).slice(0, 7);
      let g = out.find((x) => x.key === key);
      if (!g) out.push((g = { key, label: fmt({ month: "long", year: "numeric" }, lang).format(toDate(key + "-01")), items: [] }));
      g.items.push(e);
    }
    return out;
  });

  return {
    pathPrefix,
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["njk", "md", "html"],
  };
}
