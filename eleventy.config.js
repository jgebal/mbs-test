// Eleventy configuration for the MBS Cyprus prototype.
// Plain JavaScript, no plugins needed. See README.md for how to run it.
import fs from "node:fs";
import { HtmlBasePlugin } from "@11ty/eleventy";
import path from "node:path";

const TZ = "Asia/Nicosia";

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

const fmt = (opts) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts });

export default function (eleventyConfig) {
  const today = todayISO();
  eleventyConfig.addGlobalData("buildDate", today);

  // Hosting under a sub-path (e.g. GitHub Pages project site /mbs-test/):
  //   PATH_PREFIX=/mbs-test/ npx eleventy
  // The HTML Base plugin rewrites all root-relative links in the HTML output.
  const pathPrefix = process.env.PATH_PREFIX || "/";
  eleventyConfig.addGlobalData("basePath", pathPrefix.replace(/\/$/, ""));
  // DEMO=1 marks a public demo build (the local-only editor is replaced by a notice).
  eleventyConfig.addGlobalData("isDemo", process.env.DEMO === "1");
  eleventyConfig.addPlugin(HtmlBasePlugin);

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/admin/vendor": "admin/vendor" });
  eleventyConfig.addPassthroughCopy({ "src/admin/config.yml": "admin/config.yml" });
  eleventyConfig.ignores.add("src/admin/vendor/**");

  // ---- Collections ---------------------------------------------------------
  const events = (api) => api.getFilteredByGlob("src/events/*.md");
  const isPast = (e) => iso(e.data.end || e.data.start) < today;

  eleventyConfig.addCollection("events", (api) => events(api));
  eleventyConfig.addCollection("upcomingEvents", (api) =>
    events(api).filter((e) => !isPast(e)).sort((a, b) => iso(a.data.start).localeCompare(iso(b.data.start)))
  );
  eleventyConfig.addCollection("pastEvents", (api) =>
    events(api).filter(isPast).sort((a, b) => iso(b.data.start).localeCompare(iso(a.data.start)))
  );
  eleventyConfig.addCollection("products", (api) =>
    api.getFilteredByGlob("src/shop/*.md").sort((a, b) => (a.data.order || 0) - (b.data.order || 0))
  );

  // ---- Filters -------------------------------------------------------------
  eleventyConfig.addFilter("iso", iso);
  eleventyConfig.addFilter("isPast", (e) => iso(e.data.end || e.data.start) < today);
  eleventyConfig.addFilter("year", (d) => iso(d).slice(0, 4));
  eleventyConfig.addFilter("longDate", (d) => fmt({ weekday: "short", day: "numeric", month: "long", year: "numeric" }).format(toDate(d)));
  eleventyConfig.addFilter("shortDate", (d) => fmt({ day: "numeric", month: "short", year: "numeric" }).format(toDate(d)));
  eleventyConfig.addFilter("monthYear", (d) => fmt({ month: "long", year: "numeric" }).format(toDate(d)));
  eleventyConfig.addFilter("dateRange", (start, end) => {
    const s = iso(start), e = iso(end || start);
    if (s === e) return fmt({ weekday: "short", day: "numeric", month: "long", year: "numeric" }).format(toDate(s));
    const sd = toDate(s), ed = toDate(e);
    const sameYear = s.slice(0, 4) === e.slice(0, 4);
    const sameMonth = sameYear && s.slice(5, 7) === e.slice(5, 7);
    if (sameMonth) return `${sd.getUTCDate()} - ${fmt({ day: "numeric", month: "long", year: "numeric" }).format(ed)}`;
    if (sameYear) return `${fmt({ day: "numeric", month: "short" }).format(sd)} - ${fmt({ day: "numeric", month: "short", year: "numeric" }).format(ed)}`;
    return `${fmt({ day: "numeric", month: "short", year: "numeric" }).format(sd)} - ${fmt({ day: "numeric", month: "short", year: "numeric" }).format(ed)}`;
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
  eleventyConfig.addFilter("groupByMonth", (arr) => {
    const out = [];
    for (const e of arr || []) {
      const key = iso(e.data.start).slice(0, 7);
      let g = out.find((x) => x.key === key);
      if (!g) out.push((g = { key, label: fmt({ month: "long", year: "numeric" }).format(toDate(key + "-01")), items: [] }));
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
