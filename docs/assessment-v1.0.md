# mbscyprus.com - Website Assessment

| | |
|---|---|
| Version | 1.0 |
| Date | 15 December 2026 |
| Scope | Navigation, readability, access to bookings, transparency, payments, technology, security (passive) |
| Method | Manual review in a browser at desktop and mobile (375 px) widths; page source, network and header inspection; booking flow followed up to the final "Place order" step without submitting |

> Security note: only passive checks were made (public pages, response headers, publicly served files, version numbers). No scanning, login attempts or exploitation. Findings marked "verify" should be confirmed in the WordPress admin before acting.

---

## 1. Executive summary

MBS Cyprus has a rich, warm website with a lot of genuine content: 25 years of history, testimonials, a blog, a directory and several event types. The problem is that the site has grown by accumulation. Old and new events, old and new booking methods, and several overlapping plugins now sit side by side. A visitor who wants to answer three simple questions - *what is on, how much is it, how do I book* - has to work for it, and on several pages the answer is wrong or missing.

The most urgent items are not cosmetic:

1. The prominent **"Event Tickets" button does not sell any event ticket**, and the one real ticket link found (Wellbeing Day) returns **404**.
2. **Terms and Conditions is an unedited placeholder** and there is no refund policy, while the site takes money for retreats with deposits.
3. **Tracking (Google Analytics, Google Ads, Facebook Pixel) runs even after a visitor rejects cookies.**
4. **The Events Calendar plugin is at version 6.6.4**, which has publicly known critical vulnerabilities, and an installed ticketing plugin has an unpatched issue with no fix available.

The good news: the core platform (WordPress 6.9, WooCommerce 10.5, Stripe, PayPal) is current, so most fixes are configuration and clean-up work, not a rebuild.

---

## 2. Top 5 improvements (ranked)

### 1. Make booking a single, obvious, working step for every event

**What we found**
- Header button **"Event Tickets"** (shown on every page, desktop and mobile) leads to a shop category containing only one item: *"Support the MBS Movement"*, an optional donation for a past free Nicosia day (5 April). No festival, Wellbeing Day or retreat ticket is in that category.
- Wellbeing Day page: buttons "Get Your Ticket Now!" / "Secure Your Spot Today!" point to `/product/mbs-wellbeing-day/`, which returns **404 Page not found**.
- Retreats (Tantra, Deep Blue Exhale, Vietnam trip) are "booked" through **Google Forms** labelled "Click here to Learn More", "Request more info!" or "Form of Interest". Nothing on the button says this is how you book.
- The Tantra form has about 14 questions (most mandatory) and asks for the email address twice. There is no payment step, so the deposit is handled manually afterwards.
- Payment instructions on the Wellbeing Day page say "email us for Account No. first" for bank transfers.

**Recommendation**
- One primary button per event, with the same label everywhere: **"Book now - from EUR xx"**. If tickets are not on sale yet: **"Notify me when tickets open"** (email capture), never a broken link.
- Rename the header button to **"Book"** or **"Tickets & Bookings"** and point it to a page that lists every currently bookable event with date, venue, price and button. Hide it when nothing is on sale.
- Sell retreats on the site as a **deposit product** (e.g. EUR 150 / EUR 250 deposit with the balance due later). The visitor gets an instant confirmation; the team stops chasing payments by email.
- Keep the Google Form only for a genuine "ask a question first" route, labelled as such.
- Shorten forms to what is needed to book (name, email, phone, room option, dietary needs). Ask the rest after booking.

### 2. Be transparent about prices, terms and who you are

**What we found**
- `/terms-and-conditions/` contains only the placeholder text **"ENTER YOUR SITE TERMS AND CONDITIONS HERE"**.
- There is **no refund or cancellation policy page**. `/refund-policy/` and `/terms/` silently show a blog post (soft 404).
- A **"Platform Fee" (EUR 0.20)** appears only at the checkout step and is not mentioned on the product page.
- **Conflicting information** on the same event:
  - Tantra retreat venue: event page says *Angel's Hills Mountain Resort, Kampia*; the calendar and the booking form say *Tochni, Larnaca*. The event page also says "further venue details will be provided soon".
  - Meals: page says "full board (breakfast, lunch & dinner)", then "2 vegetarian meals", while the form offers "half board & lunch". The schedule lists lunch at 13:00 after a 13:30 break.
  - Payment: deposit, then a "second payment" (cash on arrival possible), then a "final balance paid to the venue". Three payments, three recipients, unclear totals.
  - Festival ticket: FAQ talks about a **EUR 15** ticket; the Wellbeing Day page shows **EUR 25 pre-sale / EUR 30 at the door**. The same page carries both "Tickets Available Soon" and "Tickets Available Now!" blocks (hidden on mobile but still served).
- **No company identity**: no legal entity name, registration number or address in the footer, contact page or privacy policy. The privacy policy still refers to the old domain *mindbodyspiritcyprus.com* and names no data controller.
- Contact page has phone and email, but no postal address and no office hours. The contact form makes a mobile number mandatory.

**Recommendation**
- Publish real **Terms & Conditions** and a **Cancellation & Refund Policy** (deposits, transfers, third-party platforms, what happens if an event is cancelled). Link both in the footer and next to every "Book" button and checkout.
- Show the **final price including all fees** on the event and product page, or drop the fee.
- For each event use one **"Key facts" box** at the top: date, times, venue (with map link), what is included, price options, deposit, balance due date, how to pay, cancellation terms. The form, calendar and page should all draw from the same facts.
- Add the legal entity, registration number and address to the footer and privacy policy, and update the privacy policy domain and controller details.

### 3. Close the security and maintenance gaps

**What we found (passive observation)**

| Item | Observation | Risk |
|---|---|---|
| The Events Calendar | Public `readme.txt` reports version **6.6.4** | Versions up to 6.6.4 are affected by CVE-2024-8275 (unauthenticated SQL injection, CVSS 9.8, conditional). Later releases up to 6.17.x also fixed critical unauthenticated issues reported in Aug-Oct 2026. Update urgently (verify). |
| The Events Calendar Pro | readme reports **7.0.3** | About two years behind; must be updated together with TEC (verify). |
| MyTicket Events | readme reports **1.2.4** | Patchstack lists an arbitrary file download issue in versions up to 1.2.4 with **no official patch**. Remove if not essential (verify). |
| WPForms | Assets load with version **1.7.4.2** (2022) | Likely outdated (verify). |
| User enumeration | `/wp-json/wp/v2/users` publicly lists **4 accounts, 3 flagged as administrators**, with login slugs that match staff first names on the team page | Makes credential-stuffing and targeted phishing easier. Restrict the endpoint and use login names that differ from public names. |
| `readme.html` | Publicly accessible | Minor: discloses that the site runs WordPress. Delete it. |
| Headers | HSTS, X-Frame-Options, nosniff, Referrer-Policy and Permissions-Policy are present (good). No Content-Security-Policy. | Add a basic CSP once the third-party scripts are rationalised. |
| Login page | `/wp-login.php` is hidden (404) and `xmlrpc.php` is blocked (403) | Good practice already in place. |
| `security.txt` | Missing | Optional: add `/.well-known/security.txt` with a contact. |

**Recommendation**
- Update all plugins, the theme and the add-ons now, after a full backup. Remove plugins that are not used (see Section 6).
- Turn on **automatic minor and security updates**, and agree a monthly maintenance routine with the developer (Yoomelo Ltd is credited in the footer).
- Enforce **2FA for every administrator account**. Reduce administrators to the minimum (ideally 1-2) and give the rest Editor or Shop Manager roles.
- Add a **firewall/malware plugin or a hosting WAF** (e.g. Cloudflare in front of the site).
- Registration forms collect dietary requirements and allergies (health data under GDPR) in Google Forms. Keep that data minimal, restrict who can see the responses and delete it after the event.

### 4. Fix cookie consent so it actually works (GDPR)

**What we found**
- The banner offers only **"Accept All"** and **"Cookie Settings"**. There is no equally visible "Reject" option.
- Inside settings the **non-necessary toggle is pre-ticked**.
- **Google Analytics, Google Ads (AW-957508495) and the Facebook Pixel load and send page-view events before the visitor makes any choice.**
- After explicitly switching non-necessary cookies **off** and saving, the next page **still sent Google Analytics and Facebook Pixel hits**.
- "Cookie Settings" is low-contrast blue text on dark grey, which is hard to read.

**Recommendation**
- Add a **"Reject all"** button with the same prominence as "Accept all", and leave non-necessary categories unticked by default.
- Block GA, Google Ads and the Pixel until consent is given. Use **Google Consent Mode v2** so ads and analytics still get modelled data. CookieYes (the current plugin, `cookie-law-info`) supports this when the scripts are tagged; MonsterInsights also has to respect it.
- Re-test with the browser's developer tools: no `google-analytics.com/g/collect` or `facebook.com/tr` requests should appear before "Accept".

### 5. Declutter navigation and make pages faster and easier to read

**What we found**

Navigation and content
- The homepage leads with past content: "View the **previous** MBS Exhibition", "View the **previous** Timetable", and agenda items (Reiki 1, Intuitive Medicine) that no longer appear in the calendar. The hero image shows the festival logo but **no date, venue or call to action**.
- The menu still lists **Deep Blue Exhale (28 Nov - 5 Dec 2026)**, which has already taken place.
- "Get involved" mixes facilitator, exhibitor and volunteer links with **two old timetables** ("June", "Nicosia") and partnership pages: 14 links in one mega menu.
- The festival timetable page is about **20,000 words** in a single scroll.
- Small quality issues: typo "celebreate" in a homepage heading, URL `/about-2/raodmap/`, the "Become an Exhibitor" menu label is typed with Greek capital letters for the "B" and "E" (looks normal, but breaks search and screen readers). Some headings are typed with Unicode "bold" characters (e.g. "Other MBS Payment Methods"), which screen readers spell out letter by letter.
- On mobile, the Wellbeing Day ticket prices are hidden; only the description is shown.

Readability and accessibility
- **No `<h1>` heading** on the homepage, festival, Wellbeing Day, About, FAQ or Contact pages. This hurts SEO and screen-reader navigation.
- 13 of 33 homepage images have **no alt text**.
- "Login" and "Register" links have no real URL (JavaScript pop-ups), so they are not keyboard- or screen-reader-friendly.
- Long pages of centred text, with several fonts mixed.

Performance (homepage, desktop, single test)

| Metric | Value | Comment |
|---|---|---|
| Server response (TTFB) | ~2.1 s | Slow; indicates no page caching |
| Requests | 226 | High |
| Page weight | ~4.4 MB | Images ~2.9 MB, JS ~0.8 MB, CSS ~0.25 MB, fonts ~0.29 MB |
| HTML size | ~585 KB uncompressed | Very large; typical of nested Elementor layouts |
| Stylesheets / scripts | 102 / 71 files | Plugin sprawl |
| Google Fonts | 7 families (Lato, Roboto, Roboto Slab, Six Caps, Arimo, ...) loaded with all weights | Use 1-2 families and the weights you need, hosted locally |
| Modern image formats | 0 WebP/AVIF | Convert images |

**Recommendation**
- Homepage order: **next event (date, venue, Book button) -> what's on (upcoming only) -> about MBS -> blog -> testimonials**. Move "previous" material to an *Archive* page.
- Make the menu reflect visitor goals: **What's on | Festival | Retreats & Travel | Shop | About | Contact**, with "Get involved" (exhibit, present, volunteer, partner) as one secondary item.
- Automatically remove past events from menus and lists (The Events Calendar can do this when the menu is built from upcoming events).
- Split the timetable by day and room, with filters.
- Add one H1 per page, alt text on images, real links for Login/Register, plain text instead of Unicode "bold".
- Performance: page caching and a CDN, image conversion to WebP, font reduction, unloading unused plugin assets per page. Target: TTFB < 0.6 s, page < 1.5 MB, fewer than 80 requests.

---

## 3. Area-by-area scorecard

| Area | Rating (1-5) | Main reasons |
|---|---|---|
| Ease of navigation | 2 | Past events in menu and homepage, overloaded mega menus, header CTA leads to the wrong place |
| Readability | 3 | Pleasant colours and imagery; but long centred text blocks, no H1s, mixed fonts, Unicode styling |
| Access to bookings | 1 | Broken ticket link, misleading "Event Tickets", retreats only via Google Forms with no payment |
| Transparency | 2 | Placeholder T&C, no refund policy, fee added at checkout, conflicting venue and price info, no company identity |
| Security & compliance | 2 | Outdated plugins with known CVEs, user enumeration, consent not respected; good headers and hidden login |
| Performance | 2 | ~2 s server response, 4.4 MB homepage, 226 requests |

---

## 4. Booking flow walkthrough (as tested)

1. Home -> header **"Event Tickets"** -> category page with one product: *Support the MBS Movement* (EUR 5-100 donation).
2. Product page: choose amount from a dropdown (EUR 5 ... EUR 100) -> Add to cart.
3. Checkout (`/checkout/`):
   - Fields: "Username or Email Address" (confusing label for a guest), first name, last name, **phone (mandatory)**, coupon.
   - On mobile, the order total sits in a collapsed "Show Order Summary" bar.
   - Totals: subtotal EUR 5.00 + **Platform Fee EUR 0.20** = EUR 5.20 (fee first shown here).
   - Payment methods visible: **Credit / Debit Card (Stripe)** and **PayPal**. Klarna (via Stripe) is configured but hidden. No Apple Pay or Google Pay express buttons were visible in the test browser (may depend on device and browser; verify on an iPhone and an Android phone).
   - A terms checkbox wrapper exists, but the linked terms page is the placeholder.
4. Stopped before "Place order". The test item was removed from the cart.

Retreat flow: event page -> "Click here to Learn More" -> Google Form (about 14 questions, email asked twice) -> submit -> manual follow-up by email for deposit. No price confirmation, no instant confirmation, no payment.

Wellbeing Day flow: event page -> "Get Your Ticket Now!" -> **404**.

---

## 5. Payment methods - recommendations for Cyprus

**Current state:** Stripe card payments and PayPal on the site; Klarna configured but off. Offline: Bank of Cyprus QuickPay to a mobile number, PayPal to the info@ address, bank transfer "email us for account number".

**Recommended set (simple to flexible)**

| Priority | Method | Why | How |
|---|---|---|---|
| Must | **Cards via Stripe** (keep) | Covers locals and visitors from abroad | Already installed |
| Must | **Apple Pay and Google Pay** | Most purchases come from phones; one-tap payment raises conversion | Enable "Express checkout" in the existing Stripe plugin and verify the domain in Stripe. No new provider needed. |
| Must | **PayPal** (keep, on-site only) | Trusted by international visitors | Already installed; stop asking for manual PayPal transfers to the email address |
| Should | **Deposits / pay in parts** for retreats and travel | EUR 300-655 retreats and the Vietnam trip are a big one-time commitment | WooCommerce deposits/partial-payment plugin: deposit now, balance charged or invoiced automatically on a due date |
| Should | **Bank transfer (IBAN) shown automatically** on the order confirmation and email | Some Cypriot customers prefer transfers; removes the "email us first" step | Enable WooCommerce "Direct bank transfer"; the order stays on hold until marked paid |
| Should | **QuickPay / mobile-number payment** at the door and as a listed option | Familiar to Bank of Cyprus customers; instant | Show the number and QR code with the order reference. Cyprus is planning interbank payments by mobile number from 2027, so this route will reach customers of other banks too. |
| Could | **Revolut Pay** | Popular with expats and younger visitors in Cyprus | Can be switched on from the Stripe dashboard |
| Could | **Klarna** (already configured) | Pay-later for higher-value retreats | Only show it above a threshold (e.g. > EUR 200) |
| Could | **Card terminal or tap-to-pay at the door** | At-door ticket sales and marketplace | Stripe Terminal / Tap to Pay, or a local acquirer such as Viva.com (supports Cyprus, tap-to-pay on a phone) |

Notes
- Also show the accepted payment logos on event pages, not only at checkout.
- The EUR 0.20 "Platform Fee": in the EU, surcharges on consumer card payments are generally prohibited, and price rules require the total to be shown up front. Worth checking with the accountant or legal adviser whether to absorb it into the ticket price.

---

## 6. Technology assessment

### What the site is built on

| Layer | Component |
|---|---|
| Server | nginx, HTTP/2 and HTTP/3, Brotli compression |
| CMS | WordPress 6.9.12 |
| Theme | Astra 4.11 + Astra Pro add-on 4.13 + custom child theme "mbs-cyprus" |
| Page builder | Elementor 3.35 + Elementor Pro + Premium Addons for Elementor |
| Shop / checkout | WooCommerce 10.5.4, Stripe gateway, WooCommerce PayPal Payments, Conditional Extra Fees, Side Cart Premium, Easy Login for WooCommerce (pop-up login) |
| Events | The Events Calendar 6.6.4 + Events Calendar Pro 7.0.3 + venues/organizers extension, MyTicket Events 1.2.4, Timetable plugin |
| Directory | Listdom 3.8 |
| Forms | WPForms + Elementor forms + Google Forms (external) |
| Ads / banners | AdRotate 5.19 |
| Translation | GTranslate 5.0 (machine translation) |
| SEO | Yoast SEO 28.6 |
| Analytics / ads | MonsterInsights (Google Analytics 4), Google Ads tag, Meta (Facebook) Pixel |
| Consent | CookieYes / Cookie Law Info 3.5 |
| Other | jQuery 3.7, WhatsApp chat button |

### Legacy or modern?

**Modern core, legacy-style assembly.** WordPress, WooCommerce and Elementor are current, actively developed products, so the site is not obsolete. But the way it is put together carries typical "grown over years" debt:
- **Overlapping tools**: two page-builder layers (Elementor Pro + Premium Addons) on top of a theme with its own pro add-on; three event/ticket systems (TEC, MyTicket Events, Timetable) plus Google Forms; three form systems.
- **Neglected updates** on exactly the plugins that face the public (events, ticketing).
- **Weight**: Elementor's nested layouts and global loading of every plugin's CSS/JS produce the ~585 KB HTML, 170+ asset files and slow responses.

### Would another stack be better?

For an organisation of this size, with a non-technical team that edits content often, **a full re-platform is not recommended as the first step**. The real problems (booking flow, policies, consent, updates) would follow the content to any new system. Options in order of value for effort:

| Option | What it means | Pros | Cons | Fit |
|---|---|---|---|---|
| **A. Clean up WordPress (recommended)** | Keep WP + WooCommerce. Use one event system (The Events Calendar + its ticketing add-on, or WooCommerce products as tickets). Remove MyTicket Events, Timetable, AdRotate and the duplicate builder add-ons if unused. Over time, move page layouts from Elementor to the native block editor with a lightweight theme (Astra already supports this; GeneratePress and Kadence are alternatives). Add managed hosting with page caching and a CDN. | Team keeps the editor they know; lowest cost; fixes performance and security | Needs discipline on updates; a gradual rebuild of templates | Best |
| **B. WordPress for content + dedicated ticketing platform** | Keep the site for information, and sell all events through a ticketing service (embedded checkout or links), e.g. Ticket Tailor, Eventbrite, or a Cyprus/Greece ticketing platform | Mature booking, QR tickets, door check-in app, reports, refunds handled; less plugin risk | Per-ticket fees; less control of the look; customer data partly on a third-party platform | Good if the team does not want to maintain WooCommerce |
| **C. Rebuild (e.g. Astro or Next.js + headless CMS + Stripe)** | Custom front end, content in a headless CMS | Very fast, secure, modern | Needs a developer for every non-trivial change; higher cost; booking logic must be rebuilt | Not justified now |

---

## 7. Action plan

**This week (quick wins)**
- Fix or remove the 404 ticket links; repoint or hide the header "Event Tickets" button.
- Remove past events from the menu and homepage.
- Back up, then update all plugins; remove MyTicket Events if unused; delete `readme.html`.
- Enable 2FA for administrators; restrict the users REST endpoint.
- Fix the cookie banner (Reject button, no pre-ticked boxes, block trackers until consent).

**Next 2-4 weeks**
- Write and publish Terms & Conditions, a Cancellation & Refund Policy, and legal entity details; update the privacy policy.
- Create the "Key facts" box template for events; reconcile the Tantra retreat information.
- Set up deposit products for retreats; enable Apple Pay / Google Pay; show the IBAN automatically for bank transfers.
- Restructure the menu and homepage; add H1s and alt text.

**Next 1-3 months**
- Performance work: caching and CDN, WebP images, font reduction, plugin consolidation.
- Decide between Option A and Option B for ticketing.
- Monthly maintenance routine and uptime/security monitoring.

---

## 8. Sources

- Wordfence - The Events Calendar <= 6.6.4 Unauthenticated SQL Injection (CVE-2024-8275): https://www.wordfence.com/threat-intel/vulnerabilities/wordpress-plugins/the-events-calendar/the-events-calendar-664-unauthenticated-sql-injection
- Wordfence blog - critical unauthenticated RCE chains in The Events Calendar (Aug 2026): https://www.wordfence.com/blog/2026/09/wordfence-argus-identifies-two-critical-unauthenticated-vulnerability-chains-leading-to-remote-code-execution-in-the-events-calendar-plugin/
- Wordfence - Events Calendar Pro vulnerabilities: https://wordfence.com/threat-intel/vulnerabilities/wordpress-plugins/events-calendar-pro
- Patchstack - MyTicket Events <= 1.2.4 (no official patch): https://patchstack.com/database/wordpress/plugin/myticket-events/vulnerability/wordpress-myticket-events-plugin-1-2-4-non-arbitrary-file-read-vulnerability
- Bank of Cyprus - QuickPay: https://bankofcyprus.com/en-gb/Personal/Digital_Channels/digital-banking/QuickPay
- Cyprus Mail - bank transfers by mobile number planned from 2027: https://cyprus-mail.com/2026/09/01/cyprus-eyes-bank-transfers-by-mobile-number-from-2027
- Revolut Pay (enable from Stripe): https://www.revolut.com/en-FR/business/revolut-pay/
- Viva.com Smart Checkout for WooCommerce: https://woocommerce.com/products/viva-wallet-for-woocommerce/

---

## Changelog

- **1.0 (2026-12-15)** - Initial assessment.
