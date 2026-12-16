# MBS Cyprus - website prototype

A working prototype of the redesigned **mbscyprus.com**, built from the findings in
[`docs/assessment-v1.0.md`](docs/assessment-v1.0.md) and the plan in
[`docs/proposal-v1.0.md`](docs/proposal-v1.0.md). How each finding was implemented and
checked is in [`docs/verification-v1.2.md`](docs/verification-v1.2.md).

> **Everything external is mocked.** Payments, emails, forms, maps and social links do not
> connect to anything. The prototype makes no network requests (enforced by a Content
> Security Policy and by the automated checks).

## What is in this folder

| Path | What it is |
|---|---|
| `docs/` | Assessment, proposal and verification documents (versioned) |
| `src/events/` | One file per event. **This is where most editing happens.** |
| `src/shop/` | Shop products |
| `src/_data/` | Company details, contact, FAQ, team, testimonials, timetable |
| `src/*.njk`, `src/*.md` | Pages (home, what's on, past events, legal pages, ...) |
| `src/_includes/` | Page templates (developer area) |
| `src/assets/` | Stylesheet, scripts, images |
| `src/admin/` | The staff editor (Decap CMS, served locally) |
| `tests/` | Automated self-checks |

## Run it on your computer (Windows, macOS or Linux)

1. Install **Node.js LTS** (version 20 or newer) from nodejs.org.
2. Open a terminal in this folder and run once:
   ```
   npm install
   ```
3. Start the site **and** the editor:
   ```
   npm run dev
   ```
4. Open **http://localhost:8080** for the website and **http://localhost:8080/admin/** for the editor.

Only the website, without the editor: `npm start`. Build the static files into `_site/`: `npm run build`.

## For MBS staff: how to add or change an event

1. Open http://localhost:8080/admin/ and choose **Events**.
2. Click **New Event** (or open an existing one).
3. Fill in the form: title, category, dates, venue, short summary, prices (one line per option,
   with an optional deposit), what's included, cancellation summary, booking status, photo and
   photo description.
4. Click **Publish**. The website updates within a second or two.

Things you never need to do any more:
- Remove past events from menus or the homepage. Once an event's end date has passed it moves
  to **Past events** automatically (in production, a daily rebuild does this; the browser also
  hides anything out of date).
- Create a separate shop product for tickets. The **Book** buttons come from the prices you entered.
- Copy prices into several places. Each price lives in one field.

Booking status options:
- **On sale** - shows a Book button for each price option.
- **Coming soon** - shows "Notify me when tickets open".
- **Register interest** - shows a short interest form.
- **Free** - no booking; optional contribution link.
- **Sold out** - shows a waiting-list note.

Text marked in yellow on the site ("To confirm") is information that MBS still needs to check.
See the list at the end of `docs/verification-v1.2.md`.

## Languages (English and Greek)

English pages live at `/`, Greek pages at `/el/`. The EN / EL switcher in the header opens the
same page in the other language.

| What | Where | Notes |
|---|---|---|
| Interface texts (menus, buttons, checkout, emails, cookie banner) | `src/_data/i18n.json` | One entry per text, with an `en` and an `el` version. A check fails if a Greek text is missing |
| Event, shop and journal texts in Greek | `src/translations/el/` (editor: "Events - Greek text", "Shop - Greek text", "Journal - Greek title and teaser") | **Text only.** Dates, prices, deposits and booking status always come from the English entry, so the languages cannot disagree. A check fails if a translation file contains a date or price |
| Pages in Greek (Our story, Get involved, travel, legal pages) | `src/el/` (editor: "Pages - Greek") | Full Greek pages |
| FAQ and team roles | `src/_data/faq.json`, `src/_data/team.json` | Each question and answer has `en` and `el` |

If a Greek translation is missing, the page shows the English text with a short note in Greek.
Journal articles and testimonials are shown in their original language (English), with Greek
titles and teasers. The Greek text is a **draft translation** and should be reviewed by a native
speaker before launch; the site says so in the notice bar.

## Automated self-checks

```
npm test            # build, then run all checks (structure, mocks, events, transparency, tone, budgets, behaviour)
npm run check:cms   # check that the editor backend can read the content
```

`npm test` writes a report to `test-report.txt`. It fails if, for example, a past event appears
in an upcoming list, a page has a broken link, an image lacks a description, a script tries to
contact the internet, the cookie banner loses its "Reject all" button, or an event on sale has
no price or cancellation summary. It also rebuilds the site "in the future" to prove that events
move to the archive on their own.

## Mocked services (prototype only)

| In the live site | In this prototype |
|---|---|
| Stripe / PayPal / Revolut Pay / Klarna checkout | `/book/` simulates the payment; only the test card 4242 4242 4242 4242 is accepted; nothing is stored or sent |
| Confirmation emails | Shown as a preview on `/book/confirmation/` |
| Forms (contact, newsletter, exhibitor, notify me) | The entered values are shown on screen, nothing is sent |
| Maps, social media, WhatsApp | Links go to `/external/`, which shows where they would lead |
| Analytics | Not included. The consent banner records the choice in the browser only |
| Bank details | `CY00 ... (DEMO)` placeholder IBAN |

## Images

Six images (logo, festival banner, 25-years logo, Deep Blue Exhale, Nicosia day) are stored in
the repository. Around 47 more photos from the live mbscyprus.com site - event posters, journal
photos, team portraits, shop products, the festival map and a gallery of festival photos - are
listed in `src/_data/liveImages.json` and downloaded on demand:

```
npm run fetch-images            # downloads missing photos into src/assets/img/live/
npm run fetch-images -- --force # downloads all of them again
```

The script compresses each photo to a small WebP file. The GitHub Pages workflow runs it on every
build, so the public demo always has them. Locally, run it once on a computer with internet
access; you can commit `src/assets/img/live/` if you want the repository to be complete. Pages
show a placeholder card (or leave out the gallery) for any photo that is not there.

## Technology

Eleventy 3 (static site generator), Decap CMS 3 (editor, vendored in `src/admin/vendor`, MIT
licence), plain HTML/CSS/JavaScript with no framework. Tests use cheerio, gray-matter and jsdom.

## Public demo on GitHub Pages

The workflow `.github/workflows/pages.yml` builds the site, runs `npm test`, and publishes the
demo to GitHub Pages. It only publishes when every check passes.

One-time setup on GitHub:
1. Repository **Settings > Pages > Build and deployment > Source**: choose **GitHub Actions**.
   (Pages for a private repository needs a paid plan such as GitHub Pro; the published demo
   itself is public.)
2. Push to `main`, or run the workflow from the **Actions** tab ("Demo on GitHub Pages" > Run workflow).

The demo is published at `https://<owner>.github.io/<repository>/`, for this repository
`https://jgebal.github.io/mbs-test/`.

How it works:
- The demo is built with `PATH_PREFIX=/<repository>/` so all links work under the sub-path,
  and with `DEMO=1`, which replaces the local-only editor at `/admin/` with a short notice.
- The workflow also runs **every day at 01:17 UTC**, so events whose end date has passed move to
  *Past events* without anyone touching the site. (GitHub may pause scheduled workflows in
  repositories with no activity for 60 days; re-enable it from the Actions tab.)
- Pages are marked `noindex`, so search engines should not list the demo.

Build the demo locally: `PATH_PREFIX=/mbs-test/ DEMO=1 npx eleventy` (on Windows PowerShell:
`$env:PATH_PREFIX="/mbs-test/"; $env:DEMO="1"; npx eleventy`).
