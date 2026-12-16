# MBS Cyprus: live site vs demo

Checked 16 December 2026.

- Live: https://mbscyprus.com/
- Demo: https://jgebal.github.io/mbs-test/ (marked as a prototype, set to noindex)

Scope: both home pages on desktop (1280px) and mobile (375px), the Wellbeing Day page on both, and the demo's What's on, Contact, Shop, Greek home and Tantra Retreat pages. Forms, booking, checkout and login were not tested.

## Summary

The demo is clearer, lighter and much better at telling a visitor what is on, when, where and for how much. The live site has far more life in it (photos, sponsors, agenda, guide) and more features. The demo mostly needs imagery, a few bug fixes and some cleanup of internal notes before the owner or the public sees it.

## Side by side

| Area | Live | Demo |
|---|---|---|
| First screen | Festival banner, little text, no date on the banner | Headline, next event with date and venue |
| Navigation | Deep menus; wraps to two rows at 800px and "Event Tickets" breaks mid-word | Six flat links and one Book button |
| Imagery | Rich, real event photos | One anniversary graphic repeated, flat colour blocks |
| Event information | Wellbeing Day page: date and venue, I saw no price | Price, hours, inclusions, payment, cancellation |
| Home page weight (one load) | 228 requests, about 8.5 MB uncompressed | 6 requests, about 46 KB as reported by the browser |
| Headings | No H1 on the home page | One H1, logical structure |
| Search and sharing tags | Open Graph, structured data, canonical | None of the three |
| Tracking and consent | Google and Facebook trackers load; I saw no banner | Consent banner, nothing optional before choice |
| Language | English only seen (flag icon) | English and Greek |

## Live site

Strengths
- Real photography that shows the atmosphere of the events.
- Social proof: testimonials, sponsors, past event snapshots, 25 year history.
- Broad features: shop, cart, accounts, directory, agenda, festival guide, WhatsApp button.
- Good sharing and search metadata.

Weaknesses
- Cluttered home page with repeated "Click here" blocks and several that point to the previous event.
- Heavy: about 2,100 page elements and 6,850px tall on desktop.
- Typos: "celebreate" (heading), "St. Raphel", "manged" (testimonial).
- 19 of 41 images have empty alt text (fine only if purely decorative).
- The Vietnam 2027 page address still says 2026.

## Demo site

Strengths
- Visitor gets the next event immediately.
- Event cards share one format with type, date, venue and booking state.
- Detail pages answer practical questions in one place.
- Fast, no third-party requests seen, skip link, Greek version, sticky header.

Weaknesses
- Looks plain and empty compared with the live site.
- Internal notes and placeholders are visible to visitors.
- A few rendering and content bugs (below).
- No Directory or Agenda in the menu or footer.

## Proposed changes to the demo

### 1. Quick fixes

1. **Double escaping.** The browser tab shows `What&#39;s on`, and the description contains `&amp;`. Probably a value escaped twice in the Eleventy templates or stored pre-encoded in front matter.
2. **"From free" on Wellbeing Day.** The key facts box says "From free" while tickets are EUR 25 online and EUR 30 at the door. Use "EUR 25 online / EUR 30 at the door; children under 10 free".
3. **Internal notes on the Tantra Retreat page** ("The live site lists...", "To confirm: venue", "MBS to confirm meals"). Move them to a list for the owner, or show them only behind a review flag.
4. **Bracketed placeholders** in the footer and Contact page (legal name, registration number, VAT, address, office hours). Fill in, or hide each line while empty.
5. **Book button.** It leads to a "Book now" list holding only the Tantra Retreat. Rename it to "What's on", or also show the next festival there with "Tickets opening soon".

### 2. Visual improvements (biggest effect)

6. **Sharper hero image.** `mbs-25-years.webp` is 300x300 and shown at 537x537, so it is blurry. Use a larger original.
7. **Real photos.** Replace the hero graphic and the "Travel" and "Retreat" colour blocks with event photos from the live site, with the owner's permission.
8. **Use the anniversary graphic once.** It appears three times on the home page.
9. **Add a photo strip and a sponsors row** to the home page, between testimonials and the journal.
10. **Tighter mobile header.** Put Menu on the same row as the logo, Book and language switch. The header is 122px tall and stays on screen.

### 3. Carry over from the live site

11. **Open Graph tags, canonical link and Event structured data.** Generate them from the event front matter. Keep noindex on the demo and remove it only at launch.
12. **WhatsApp button**, which is currently just a text link on event and contact pages.
13. **Festival guide link** and a small "Coming from abroad?" block on the home page.
14. **Decide with the owner** whether Directory, Agenda and accounts stay. This is more than a quick change.

## To confirm with the owner

- Source of the EUR 25 and EUR 30 Wellbeing Day prices, since I did not see them on the live event page.
- Retreat venue (Angel's Hills, Kampia or Tochni) and meal plan.
- Legal and company details for the footer.
