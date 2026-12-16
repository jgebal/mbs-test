# mbscyprus.com prototype - Verification

| | |
|---|---|
| Version | 1.2 |
| Date | 16 December 2026 |
| Covers | Prototype in `src/` against `docs/assessment-v1.0.md` and `docs/proposal-v1.0.md` |
| How to re-run | `npm test` (and `npm run check:cms`) - report in `test-report.txt` |

---

## 1. Result in brief

- **23 structural checks and 26 behaviour tests pass** (0 failures). The 2 warnings are intentional: two events contain facts that MBS must confirm, shown in yellow on the site.
- The CMS smoke test passes: the local editor backend lists all 21 events and reads them.
- A headless Chrome render of the key pages at desktop (1280 px) and mobile (390 px) widths showed **no console errors and no external network requests**.
- During verification the checks caught and led to fixes for: a timetable link appearing on every event (global data name clash), a fragile form-field lookup in the checkout, booking buttons buried at the bottom of a long Key facts box, Key facts appearing after the description on mobile, an oversized hero image and raw ISO dates in the confirmation. All are fixed and committed.

---

## 2. Findings to implementation

Status: **Done** = implemented and covered by an automated check; **Done (manual)** = implemented and verified by inspection; **Owner** = needs input from MBS (placeholder in place).

| ID | Finding (assessment) | Implementation | Verified by | Status |
|---|---|---|---|---|
| A1 | "Event Tickets" leads only to a donation | Header **Book** button goes to `/whats-on/#book-now`, which lists events on sale (or explains when tickets open) | Check "Header Book button leads to a non-empty list" | Done |
| A2 | Wellbeing Day ticket link returns 404 | Booking status `coming_soon` shows "Notify me"; link checker fails the build on any broken internal link | Check "All internal links and assets resolve" (it caught a real broken link during the build) | Done |
| A3 | Retreats booked via Google Forms labelled "Learn more" | Retreat options have **Book** buttons with a deposit; the interest form is labelled "Register your interest" | Checks "Every upcoming event page has Key facts, a clear call to action...", behaviour test "Checkout shows deposit EUR 150..." | Done |
| A4 | Long forms, email asked twice | Checkout: name, email, optional phone, optional dietary needs | Manual review of `/book/` | Done (manual) |
| A5 | "Email us for the account number" | IBAN and reference shown on confirmation and in the email | Behaviour test "Bank transfer confirmation shows the (demo) IBAN and reference" | Done |
| T1 | Terms page is a placeholder | DRAFT Terms written | Check "Transparency: legal pages..." (fails on placeholder text) | Done (text: Owner) |
| T2 | No refund policy | DRAFT Cancellation & Refund Policy using the rules MBS already publishes; linked next to every Book button and in checkout | Checks on refund-policy links | Done (text: Owner) |
| T3 | Fee appears only at checkout | All-inclusive prices; checkout states "Fees EUR 0 (included)"; total shown before payment | Check "Checkout shows the full price; no hidden fees", behaviour tests | Done |
| T4 | Conflicting venue, meals, times, prices | One data entry per event; conflicts kept visible in yellow "To confirm" notes instead of silently choosing | Check "Event data is complete and consistent" (warns on "to confirm") | Done (facts: Owner) |
| T5 | No company identity | Footer, contact, terms and privacy show legal name, registration, VAT and address fields | Check "footer lacks company registration" | Done (values: Owner) |
| T6 | Contact lacks hours/address; phone mandatory | Contact page with hours, company details; phone optional | Check "/contact/: phone number is mandatory" | Done (hours: Owner) |
| S1-S4 | Outdated plugins, user enumeration, readme.html, no CSP | Static site: no PHP, database, plugins or users API; strict CSP on every page | Checks "No WordPress artefacts...", "Scripts cannot send data anywhere" (CSP) | Done |
| C1 | Trackers before or despite consent | Banner with Accept all / Reject all / Settings, nothing pre-ticked, footer "Cookie settings"; no trackers included | Check "Cookie banner offers...", behaviour tests on Reject all and re-opening settings | Done |
| N1 | Past events on homepage and menu | Upcoming lists generated from dates; archive by year with search; past pages show "This event has ended"; browser safety net for stale builds | Checks "Upcoming lists contain only upcoming events", "Time travel" rebuild, behaviour "Stale build" tests | Done |
| N2 | Overloaded mega menus | Six-item navigation; About sub-pages in the footer | Manual review | Done (manual) |
| N3 | No H1, missing alt text, JS-only links | One H1 per page, alt text, real links, labelled fields, skip link | Accessibility checks (4) | Done |
| N4 | Unicode bold, look-alike Greek letters, typos | Plain text; typos fixed; lint fails on these patterns | Check "Content and tone lint" | Done |
| P1 | 4.4 MB homepage, 226 requests, 2 s TTFB | No web fonts, one CSS and one JS file, compressed WebP images; homepage about 55 KB in total | Check "Page weight budget" (homepage budget 400 KB) | Done |
| PAY | Few payment options | Mock checkout with card, Apple Pay, Google Pay, PayPal, Revolut Pay, Klarna (over EUR 200), bank transfer, QuickPay and deposits | Check "payment method ... missing", behaviour tests | Done |
| MOB | (Found in prototype review) Book button far down on mobile | Key facts with Book buttons shown before the description on small screens | Headless render at 390 px | Done (manual) |
| I18N | Greek version later | Language switcher with EL marked "coming soon" | Check "Language switcher is prepared for Greek" | Done |

---

## 3. Tone of voice

**Method:** all body text was taken from the live site (events, about, FAQ, exhibitor, volunteer, privacy, testimonials, journal teasers, product descriptions) and kept as written. Edits were limited to:

| Type of edit | Example (live site -> prototype) |
|---|---|
| Typos | "celebreate" -> removed with the old heading; "Elixier" -> "Elixir"; "it's insight" -> "its insight"; "other that packing" -> "other than packing" |
| Unclear link text | "Click here!" -> "Register your interest", "Apply to volunteer", "Dates, tickets and details" |
| Unicode styled text | Bold maths characters in "Other MBS Payment Methods" -> plain text in the Key facts box |
| Contradictions | Kept and flagged in yellow ("To confirm"), for example festival opening times and the Tantra venue |
| Structure | Long paragraphs split into lists where the original was already a list (festival highlights, "9 reasons") |

**New text written for the prototype** (headings, Key facts labels, checkout, confirmation email, legal drafts) follows the same warm, inclusive register. For example, the email opens "Thank you for booking with Mind, Body & Spirit Cyprus - we are so happy you are joining us!" and closes "With warm wishes, The MBS Team". It avoids corporate jargon; the lint fails on words such as "leverage", "utilise" and "seamless".

**Automated support:** the "Brand voice" check requires the home, about, festival and Wellbeing Day pages to keep at least four of the community words used on the live site (community, connect, wellbeing, join, journey, heart, spirit, together, welcome). All four pages pass. The exclamation-mark density is monitored as a warning, so new text cannot drift into a shouty tone.

---

## 4. What MBS still needs to provide or confirm

These items appear on the site in yellow or in [square brackets]:

1. Legal entity name, registration number, VAT number and registered address.
2. Office hours.
3. MBS Wellbeing Festival 2027: visitor opening times (festival page and exhibitor page differ) and ticket prices.
4. Traditional Tantra Retreat: venue (Kampia or Tochni), meals (full board or half board and lunch), daily schedule order.
5. MBSTRAVELS Vietnam: price per person, deposit and payment plan.
6. FAQ: festival ticket price (EUR 15 in the FAQ vs EUR 25/30 on the Wellbeing Day page).
7. Refund rules for tickets, balances and journeys; return process for shop orders; liability and dispute clauses (legal adviser).
8. Real IBAN and BIC (the prototype shows a DEMO placeholder).
9. Whether to absorb the EUR 0.20 platform fee into prices (recommended).
10. Photos for events and shop products, with descriptions.

---

## 5. Test report

The full output of the last run is in `test-report.txt` (not committed; regenerate with `npm test`).

## 6. Additions in 1.1 - more original content and images

| Added | Source on the live site | Notes |
|---|---|---|
| Four journal articles in full (`/journal/...`) | Blog posts by Marilena Angelides, Antigoni Louca and MBS interviews with Christopher Gladwell and Tanya Popovich | Published verbatim apart from typography; in the Laughter Yoga article some long bullet lists are shown as short paragraphs. Guest articles are exempt from the jargon check |
| Travel & accommodation page | "Coming from abroad?" page | Hotel rates are for the 2026 festival; address differs from the events calendar - both flagged "To confirm" |
| Team portraits and a sixth team member (Nataly Neocleous, Art Director) | Meet the team | Missing in 1.0 because the first text extract was cut short |
| Event posters for all upcoming and past events | The Events Calendar images | |
| Product photos | Shop | |
| Festival venue map and photo gallery (15 photos) | Festival and Wellbeing Day pages | One gallery photo was left out because its address was damaged in extraction |

**Image delivery.** This environment cannot download from mbscyprus.com, so the photos are fetched by `npm run fetch-images` during the GitHub Pages build (and on any computer with internet access). The download-and-compress pipeline was tested against a local stand-in server. All 47 original addresses were confirmed to respond as images. The page layouts and the page-weight budget were checked with stand-in images heavier than the real ones (measured real sizes: about 5-45 KB per photo, about 80 KB for the map).

**Page-weight budget, revised.** The budget now counts what loads first (400 KB home, 600 KB other pages) and, separately, everything including lazy-loaded images (1.5 MB ceiling). A new rule requires list and gallery images to be lazy-loaded.

## 7. Additions in 1.2 - Greek language version

**What was added.** A complete Greek version of the prototype at `/el/`: every page, the navigation, all event pages (upcoming and archive), the timetable, shop, journal, checkout, the mocked confirmation email, form messages, cookie banner and the draft legal pages. The header switcher links each page to its counterpart, and every page declares its language (`<html lang>`) and its alternate (`hreflang`).

**How facts stay consistent.** Greek translation files for events, products and journal entries hold text only. Dates, prices, deposits and booking status are always taken from the English entry at build time. A self-check fails if a translation file ever contains a date, price, deposit or status.

**What stays in English.** Journal articles and testimonials are the authors' own words and are shown in the original language, marked `lang="en"` for screen readers, with Greek titles, teasers and an explanatory note. Timetable session titles are shown in the presenter's language. Short archive entries use the original event names.

**Translation quality.** The Greek text was drafted by the prototype author, not by a native speaker. The notice bar on every Greek page says it is a draft translation to be reviewed.

**Verification.**

| Check | Result |
|---|---|
| Every page exists in both languages; switcher and `hreflang` point to the counterpart | Pass (50 pages per language) |
| Greek pages are mostly Greek text (outside quotes, articles and proper names marked as such) | Pass |
| Every interface text has a Greek version (`i18n.json`, 237 texts + 38 script texts) | Pass |
| Translation files contain no dates, prices or booking status | Pass |
| All earlier checks (links, mocks, events, transparency, budgets, sub-path) run on both languages | Pass |
| Behaviour: Greek checkout shows the same deposit and balance as English, Greek errors, Greek confirmation email, Greek form messages, Greek cookie banner, switcher back to English | Pass (9 new tests) |
| Visual check of Greek pages at desktop and mobile widths | Done - fixed an escaped copyright sign and made the active language visible in the switcher |

During this work the checks also caught: links on the Greek 404 page getting the language and sub-path prefixes in the wrong order (fixed), and a false alarm in the mixed-script lint caused by list items being joined without a space (fixed).

## Changelog

- **1.2 (2026-12-16)** - Greek language version.
- **1.1 (2026-12-16)** - More original content and images; image download script; revised page-weight budget.
- **1.0 (2026-12-15)** - Initial verification of prototype.
