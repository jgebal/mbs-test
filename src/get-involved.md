---
layout: layouts/page.njk
title: Get involved
lead: Exhibit, present, volunteer or partner with MBS.
permalink: /get-involved/
---
## Become an exhibitor - MBS Wellbeing Festival 2027

13 & 14 November 2027, St. Raphael Resort, Limassol.

| Option | Price | Valid |
|---|---|---|
| Extended early bird | EUR 290 + VAT | until 15 October 2027 |
| Standard price | EUR 330 + VAT | from 16 October 2027 |
| Shared table, early bird | EUR 320 (EUR 160 per exhibitor) | until 15 October 2027 |
| Shared table | EUR 360 (EUR 180 per exhibitor) | from 16 October 2027 |

**What you get:** a table of about 180 x 90 cm with a tablecloth and 2 chairs provided by the venue, one short listing in the MBS Magazine, a longer listing in the Exhibitors section of the website, and 2 free exhibitor passes. Facebook posts are charged extra. Payment plans are available on request.

**Set-up:** doors for exhibitors open 09:00-11:00 on Saturday only.

**How booking works:** tables are booked on a first-come (pay), first-served basis. Your table is confirmed and secured on payment. The deadline for your information to appear in the magazine is 15 October 2027.

**Cancellations:** there are no refunds for tables cancelled after 15 October 2027. If you find someone suitable to take your table and we approve, it can be transferred without penalty. In case of unforeseen circumstances, bookings are transferred to the next scheduled MBS Wellbeing Festival.

<form class="mock-form card" data-mock-form="Exhibitor table booking" action="/" method="get">
<h3>Book a table</h3>
<label for="ex-name">Your name</label><input id="ex-name" name="name" required autocomplete="name">
<label for="ex-email">Email</label><input id="ex-email" name="email" type="email" required autocomplete="email">
<label for="ex-mobile">Mobile number</label><input id="ex-mobile" name="mobile" type="tel" required autocomplete="tel">
<label for="ex-company">Company name</label><input id="ex-company" name="company" required>
<label for="ex-option">Table option</label>
<select id="ex-option" name="option"><option>Extended early bird - EUR 290 + VAT</option><option>Standard - EUR 330 + VAT</option><option>Shared table early bird - EUR 160 + VAT per exhibitor</option><option>Shared table - EUR 180 + VAT per exhibitor</option></select>
<label for="ex-desc">Short description for the magazine (about 30 words)</label><textarea id="ex-desc" name="desc" rows="3" required></textarea>
<button class="btn btn-primary" type="submit">Request my table</button>
<p class="small">After your request we will send a payment link and help you choose from the remaining tables. Exhibitor terms: see <a href="/terms/">Terms & Conditions</a>.</p>
</form>

## Become a facilitator

Are you interested in presenting or leading a class or session at an MBS event? Tell us about your session and we will be in touch.

<form class="mock-form card" data-mock-form="Facilitator application" action="/" method="get">
<label for="fa-name">Your name</label><input id="fa-name" name="name" required autocomplete="name">
<label for="fa-email">Email</label><input id="fa-email" name="email" type="email" required autocomplete="email">
<label for="fa-title">Session title</label><input id="fa-title" name="title" required>
<label for="fa-desc">Short description</label><textarea id="fa-desc" name="desc" rows="3" required></textarea>
<button class="btn btn-primary" type="submit">Send my proposal</button>
</form>

## Become a volunteer

Become a volunteer and support the #MBSTeam at any of The Mind Body & Spirit Wellbeing Festivals and events, making sure that everything is running smoothly for everyone to enjoy! Are you looking for an unforgettable and fun experience and being part of a larger community? Then this opportunity might be ideal for you!

<form class="mock-form card" data-mock-form="Volunteer application" action="/" method="get">
<label for="vo-name">Your name</label><input id="vo-name" name="name" required autocomplete="name">
<label for="vo-email">Email</label><input id="vo-email" name="email" type="email" required autocomplete="email">
<label for="vo-event">Which event?</label><select id="vo-event" name="event">{% for e in collections.upcomingEvents %}{% if e.data.category == "Festival" or e.data.category == "Day festival" %}<option>{{ e.data.title }}</option>{% endif %}{% endfor %}</select>
<button class="btn btn-primary" type="submit">Apply to volunteer</button>
</form>

## Advertise, partner or promote your event

MBS offers advertising in the MBS Magazine and on the website, yearly ecosystem partnerships, event and initiative partnerships, and listings in the MBS Agenda and Experts Directory. [Contact us](/contact/) and we will send you the MBS Media Pack.
