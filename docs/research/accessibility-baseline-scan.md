# Baseline accessibility scan of the live site

Findings for the ticket "Baseline accessibility scan of the live site".
Scanned 2026-12-20 between 09:23 and 09:45 UTC against https://www.diazmartialarts.com.

This is a baseline, not an audit. It lists what an automated scan and a quick scripted
keyboard pass find today, before anything is changed. A page that comes back clean here
has not been shown to meet WCAG 2.1 AA. Screen readers were not used, and no form was
submitted.

## Answer in brief

- The site is in good shape for an automated scan. 17 of 24 pages have no axe violations
  at all, at either width.
- axe found two kinds of definite WCAG failure:
  - Low-contrast small grey text on the home page (1 element) and the programs page
    (24 elements). WCAG 1.4.3 Contrast (Minimum), level AA.
  - The seven day tabs on the schedule page have a hidden label that replaces their
    visible text. WCAG 2.5.3 Label in Name, level A.
- axe also raised three best-practice issues about headings (not WCAG failures on their
  own): three pages have no top-level heading, and two pages skip a heading level.
- axe could not decide contrast for 227 elements, most of them on a photo or a gradient.
  The 147 that contain real text were measured from pixels. Two more failures came out of
  that: the "Not rolled yet" text on the dice page and the "Striking" and "Tactical"
  tags on the programs page.
- The keyboard pass found no blockers. Every control can be reached and operated, the
  skip link works, the mobile menu and the flyer viewer behave, and focus is always
  visible. It did find four things worth a decision: the focus ring in the footer is too
  faint against the dark background, the schedule day tabs announce themselves as tabs
  but do not behave like tabs, the programs filter changes the list without telling a
  screen reader, and the contact form's error messages are not tied to their fields.
- No page scrolls sideways at 320 px wide.

## What was run

| Item | Value |
| --- | --- |
| Engine | axe-core 4.14.1 through `@axe-core/playwright` 4.14.1 |
| Browser | Chromium, driven by Playwright 1.60.0 (the version this repository already installs) |
| Rule sets | `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, plus `best-practice` reported separately |
| Pages | 24: the 22 URLs in `sitemap.xml`, plus `/pricing` (live but not in the sitemap) and one address that does not exist, to scan the "page not found" screen |
| Widths | 1280 x 720 (desktop) and 390 x 844 (phone), matching the two Playwright projects in `playwright.config.ts` |
| Extra states | Mobile menu open, an FAQ answer toggled, the flyer viewer open (both widths), a programs filter applied, a second schedule day selected |
| Reflow | Every page loaded at 320 x 640 and checked for sideways scrolling |
| Keyboard | 11 pages at both widths, using real Tab, Enter, Space, Escape and arrow key presses |

Read-only safeguards: the scripts abort every request that is not a GET inside the
browser, never press Enter inside a form field and never activate a submit button. Zero
non-GET requests were attempted during the runs. `/ondemand` was left out because it
redirects to the separate member app, which is out of scope.

Nothing was installed into this repository. The scripts ran from a clean throwaway
folder with `playwright` and `@axe-core/playwright` installed there. They are kept next
to this file in `docs/research/accessibility-baseline-scan/` so the scan can be repeated:
`scan.js` (axe, extra states, reflow), `keyboard.js` (keyboard pass), `measure.js`
(contrast from pixels, image text alternatives) and `pages.json` (the page list).
`violations.json` holds the raw axe violations.

One version note for the plan: the scan ran on Node 22. `@axe-core/playwright` 4.14.1
declares `engines.node >=22.12.0` in the npm registry (read 2026-12-20), and this
repository's CI runs Node 20 with strict engine checking, so that exact version would
not install there. 4.13.0 declares no Node requirement and bundles axe-core 4.13.

## Violations by page, rule and impact

"Elements" is the number of elements axe flagged, at desktop width and at phone width.

| Page | Rule | Impact | Kind | Elements (desktop / phone) |
| --- | --- | --- | --- | --- |
| `/` | `color-contrast` | serious | WCAG 1.4.3 (AA) | 1 / 1 |
| `/programs` | `color-contrast` | serious | WCAG 1.4.3 (AA) | 24 / 24 |
| `/programs` | `heading-order` | moderate | best practice | 1 / 1 |
| `/schedule` | `label-content-name-mismatch` | serious | WCAG 2.5.3 (A) | 7 / 7 |
| `/announcements` | `heading-order` | moderate | best practice | 1 / 1 |
| `/privacy` | `page-has-heading-one` | moderate | best practice | 1 / 1 |
| `/terms` | `page-has-heading-one` | moderate | best practice | 1 / 1 |
| page not found | `page-has-heading-one` | moderate | best practice | 1 / 1 |

Pages with no axe violations at either width (17): `/coaches`, `/contact`, `/faq`,
`/dice`, `/pricing` and all 12 program detail pages under `/programs/`.

The extra states added nothing new. With the mobile menu open, an FAQ answer toggled, a
filter applied or another schedule day selected, axe reported the same violations as the
page at rest. With the flyer viewer open it reported only the page's existing
`heading-order` item.

### 1. Small grey text is too faint (WCAG 1.4.3, serious)

- `/`: the class length ("1h") in the coming-up card. 12 px text in black at 50 percent
  on the light grey card (`#f4f4f5`) measures 3.9:1. The requirement for text this size
  is 4.5:1. The card's content depends on the time of day, so the count can differ on
  another visit.
- `/programs`: the "Ages" and "Level" labels on each of the 12 program cards. 12 px text
  in black at 50 percent on white measures 3.94:1.

Cause: the Tailwind class `text-black/50`. Half-transparent black over white is the grey
`#808080`, which cannot reach 4.5:1 on a white or near-white surface at any size below
large text. The class appears 3 times in `app/` and `components/`.

### 2. Schedule day tabs: the hidden label replaces the visible text (WCAG 2.5.3, serious)

Each of the seven day buttons on `/schedule` shows text such as "Mon", "Kids A-Day",
"14", "Classes", but carries `aria-label="Monday schedule"`. An `aria-label` replaces
the content, so:

- A screen reader user hears "Monday schedule" and never hears the class count, the
  "Kids A-Day" or "Kids B-Day" note, or that Sunday is closed.
- Someone using voice control who says what they see may not activate the button,
  because the visible words are not in the name. That is what 2.5.3 protects.

Cause: the `aria-label` on the tab button in `components/ScheduleContent.tsx`.

### 3. Headings (best practice, moderate)

- `/privacy`, `/terms` and the "page not found" screen have no `h1`. Their titles
  ("Privacy Policy", "Page Not Found") are rendered as `h2`.
- `/programs` goes from the `h1` straight to `h3` for the 12 program cards, then back to
  an `h2` further down. `/announcements` goes from the `h1` to `h3` for each flyer.

These are not WCAG failures by themselves. They matter because screen reader users
navigate by heading level, and they relate to WCAG 1.3.1 (Info and Relationships) and
2.4.6 (Headings and Labels).

## Contrast that axe could not decide

axe marks a contrast check "incomplete" when it cannot work out the colour behind the
text. Across all pages and both widths that happened 227 times:

- 146 because the text sits on a gradient or a photo,
- 80 because the element holds only a symbol (the decorative arrows),
- 1 because another element overlaps it.

Every page has at least one at phone width. The pages with the most are `/` (21 desktop,
23 phone), `/pricing` (18, 19), `/schedule` (14, 15) and `/dice` (9, 10).

The 147 text elements were measured from pixels, using the method this repository's
`CLAUDE.md` already describes: make every glyph transparent, screenshot the element's
box, and find the background pixel that gives the lowest ratio. 135 pass. The other 12
results come down to three distinct cases:

| Page | Text | Style | Measured | Needed | Verdict |
| --- | --- | --- | --- | --- | --- |
| `/dice` | "Not rolled yet" (3 dice) | 24 to 26 px extra bold, black at 35 percent, on near-white | 2.44:1 | 3:1 (large text) | Fails |
| `/programs` | "Striking" and "Tactical" tags on the two cards that use a striped placeholder instead of a photo | 11 px, ink at 55 percent, on grey stripes | 3.51:1 | 4.5:1 | Fails |
| `/` | "View Schedule" button in the hero | 14 px bold, near-white | 2.8:1 | 4.5:1 | False alarm: the light pixel is the button's own border. The text sits on the dark photo. Worth one look by eye in the manual pass. |

Closest passes, for reference: "2 classes per week" and "Ages 6-14" on `/pricing` at
4.75:1, and the "Meet the Coaches" button on each program page at 4.86:1.

These measurements are a machine estimate at one scroll position. The hero photo moves
with scrolling, so the manual pass should confirm the text over it.

## Reflow at 320 px

All 24 pages were loaded at 320 px wide. On every page the document is exactly as wide
as the viewport and no element reaches past the right edge. This checks sideways
scrolling only (part of WCAG 1.4.10). It does not show that nothing is clipped, and it
does not cover 200 percent text zoom (1.4.4) or text spacing (1.4.12).

## Keyboard pass

Pages walked at both widths: `/`, `/programs`, `/schedule`, `/coaches`,
`/announcements`, `/contact`, `/faq`, `/dice`, `/pricing`, `/privacy` and
`/programs/brazilian-jiu-jitsu`.

### What works

- Every focusable control was reached with Tab on every page (18 to 50 stops per page),
  in an order that follows the layout: skip link, header, main content, footer. Focus
  never got stuck and never landed on something hidden. The closed mobile menu's links
  are correctly out of the tab order.
- No element was found that reacts to the mouse but cannot take keyboard focus.
- The first Tab stop on every page is a visible "Skip to main content" link. Pressing
  Enter moves to the main content, and the next Tab lands on the first control there.
- Focus is always visible. Every stop shows a 2 px solid outline: red (`#B42318`) on
  light surfaces, and white or dark ink where a button sits on a dark or coloured
  surface.
- Mobile menu: Enter on the menu button opens it and sets `aria-expanded="true"`, the
  eight links follow in order, and Escape closes it.
- FAQ: each question is a button with `aria-expanded`. Enter and Space both toggle it.
- Flyer viewer on `/announcements`, at both widths: Enter opens it, focus moves to the
  Close button, Tab stays inside the viewer, Escape closes it, and focus returns to the
  flyer that opened it.
- Dice: each die and "Roll the dice" work from the keyboard, and the result is written
  to a `role="status"` region, so a screen reader is told ("Position: Back control
  (attacking).").
- Each flyer image has a text description, and the December calendar's dates and notes
  are also written out as text on its card, so the flyer content does not live only in
  the picture.

### Things that need a decision

These are observations from the keyboard pass and from reading the markup. Each one
needs a person to judge it. None of them was flagged by axe.

1. **Footer focus ring is faint.** All 15 footer links keep the red outline on the
   near-black footer (`#101214`). Red on that background is 2.86:1. WCAG 1.4.11
   (Non-text Contrast, AA) asks for 3:1 for the visual cue that shows a control's
   state. Buttons on other dark surfaces already switch to a white outline, so the
   footer was most likely missed. Cause: the site-wide `:focus-visible` rule in
   `app/globals.css` uses one colour for every surface.
2. **Schedule day tabs say "tab" but do not act like tabs.** The seven buttons use
   `role="tab"` inside a `role="tablist"`, but there is no `role="tabpanel"`, no
   `aria-controls`, all seven are separate Tab stops, and the arrow keys do nothing. A
   screen reader user is told to expect the standard tabs behaviour and does not get
   it. They still work with Tab and Enter. Relates to WCAG 4.1.2 (Name, Role, Value).
   The fix can go either way: build the full tabs pattern, or drop the tab roles and
   use plain toggle buttons.
3. **Programs filter is silent.** Choosing a filter such as "Grappling" keeps focus on
   the button, sets `aria-pressed`, and changes the list from 12 cards to 1, but no
   live region announces the change. Relates to WCAG 4.1.3 (Status Messages, AA).
4. **Contact form errors are not tied to their fields.** Read from
   `components/ContactForm.tsx`, not exercised live, because triggering validation
   needs a submit. The form turns off the browser's own validation (`noValidate`) and
   shows its own messages. Each message is a plain paragraph under its field: the
   field gets `aria-invalid`, but there is no `aria-describedby` linking the message to
   the field and the per-field messages are not in a live region. Only the form-level
   message at the bottom is. Relates to WCAG 3.3.1 (Error Identification) and 4.1.3.
   This needs a real test against a local copy of the site, where submitting is safe.
5. **The "Interest" buttons have no group label.** The seven toggle buttons ("BJJ
   Gi/No-Gi", "Muay Thai" and so on) sit under a visible "Interest" label that is not
   connected to them in the markup (no `fieldset` and `legend`, no `role="group"`).
   Relates to WCAG 1.3.1.
6. **FAQ questions are not headings.** The question buttons work, but they are not
   wrapped in headings and have no `aria-controls`, so a screen reader user cannot jump
   between questions by heading. Advisory, not a failure.

## Other facts collected

- Every page has `lang="en"`, a unique and descriptive title, and one `main` landmark.
  The "page not found" screen's title is just "Diaz Martial Arts".
- 81 images across the 24 pages. None is missing an `alt` attribute. 49 have an empty
  `alt`, which marks them as decoration: the header logo (its link has its own label),
  the hero photo, and the pictures on the program pages.
- The two schedule pictures on `/schedule` have short alt text ("Diaz Martial Arts kids
  class schedule"). The same timetable is on the page as text, so the pictures are not
  the only source.
- Motion: one animation on the home page, the hero photo drift, tied to scrolling. With
  "reduce motion" set, no animation runs. No video, no autoplay.

## What this scan did not check

- Anything with a screen reader. Nothing here says how the site sounds in VoiceOver.
- Form behaviour: validation messages, the success and failure messages, and focus
  after submitting. No form was submitted.
- Text resized to 200 percent, text spacing, content that appears on hover or focus,
  and target sizes.
- Whether link and button names make sense out of context, whether alt text is good
  rather than merely present, and whether the reading order makes sense.
- Dark mode, high contrast mode, and any browser other than Chromium.
- The member app behind `/ondemand`.

## What this changes for the plan

- The automated gate can start strict. With 17 of 24 pages already clean and only two
  WCAG rules failing, a "no axe violations" rule on every page is within reach after a
  small fix list (two contrast tokens, one `aria-label`, three headings).
- axe's "incomplete" contrast results hid two real failures. The gate should not treat
  "incomplete" as "fine". Text over photos and gradients needs either a pixel
  measurement like the one here or a manual check.
- Most of what needs a human decision came from the keyboard pass and from reading the
  markup, not from axe. That supports keeping a written manual protocol beside the
  automated check.
- The contact form's error handling is the largest untested area, and it can only be
  tested against a local copy of the site.
