# Accessibility test stack: what to automate, what to check by hand, and how to record it

Research findings. Every external claim carries a source number in square brackets that points at the Sources list at the end. All sources were read on 2026-12-20. Where something could not be checked, it says "not verified".

## The question

The site is to get an accessibility check that runs on every pull request, plus a written audit against WCAG 2.1 level AA that lists each problem, its cause and its fix. What should the test stack be, and what can automation not catch?

Two terms used throughout:

- **WCAG 2.1** is the W3C's Web Content Accessibility Guidelines. It is a list of testable statements called **success criteria** (SC), each graded A, AA or AAA. Level AA means meeting every A and every AA criterion. There are 30 at A and 20 at AA, 50 in all [1].
- **axe-core** is an open-source rules engine from Deque that inspects a rendered page and reports elements that break a rule. `@axe-core/playwright` is the small adapter that runs it inside a Playwright test [2][3].

## Answer in brief

Recommended stack, in four layers:

1. **axe-core inside the existing Playwright suite.** One new spec that visits every public page in both existing projects (desktop and the 390px phone), plus the states that only exist after interaction, and fails on any WCAG 2.1 A or AA violation axe can detect. One new direct dev dependency: `@axe-core/playwright`.
2. **Scripted Playwright checks for things axe has no rule for**: keyboard walk, visible focus, no sideways scroll at 320px, text spacing, reduced motion. No new dependency. The repo already has a good start on all of these except text spacing.
3. **A manual pass with VoiceOver in Safari, on macOS and on iOS**, run by one person in one sitting against a fixed checklist.
4. **A written audit** kept in the repo, one record per defect, in a format based on W3C's evaluation methodology.

Limits that must be stated wherever the result is reported:

- A green axe run means "no automatically detectable violations in the pages and states scanned". It is not evidence of WCAG conformance. W3C: "Tools cannot check all accessibility aspects automatically. Human judgement is required" and "no tool alone can determine if a site meets accessibility standards" [4][5]. Playwright's own guide says the same [2].
- By this document's count from axe's own rule list, axe's default rules touch 20 of the 50 criteria, and for 4 of those 20 it can only flag items for a person to review. That leaves 16 where it can report a definite failure, which matches Deque's own published figure of 16 of 50 [6][7]. The other 30 have no default axe rule.
- The automated suite runs Chromium only. Safari and every screen reader are covered only by the manual pass.

One finding blocks a straight install and needs an owner decision: the newest `@axe-core/playwright` (4.14.1) requires Node 22.12.0 or later, and the CI workflow runs Node 20 with npm's `engine-strict` switched on, so `npm ci` refuses it. See "The Node version problem" below.

## 1. axe-core with Playwright

### Versions and requirements

Read live from the npm registry on 2026-12-20 [8]:

| Package | Latest | Published | Depends on | Requires | Unpacked size |
| --- | --- | --- | --- | --- | --- |
| `@axe-core/playwright` | 4.14.1 | 2026-11-24 | `axe-core ~4.14.1` | peer `playwright-core >= 1.0.0`; Node `>=22.12.0` | 48.9 kB |
| `axe-core` | 4.14.1 | 2026-11-16 | nothing | Node `>=4` | 3.44 MB |
| `@axe-core/playwright` | 4.13.0 (previous minor) | 2026-08-11 | `axe-core ~4.13.0` | peer `playwright-core >= 1.0.0`; no Node requirement declared | 47.2 kB |

Both are licensed MPL-2.0 (the adapter's manifest [9]; axe-core's licence as recorded in `package-lock.json`). The adapter's version number is not ordinary semantic versioning: its major and minor numbers track the axe-core version it ships, so a minor bump can bring new rules and therefore new failures [3]. That argues for pinning an exact version and upgrading on purpose.

Where the repo stands today: `@playwright/test` is declared as `^1.58.2` and locked at 1.60.0 (the registry's latest is 1.66.1). `axe-core` 4.11.4 is already in `package-lock.json`, but only as an indirect dependency of the lint plugin `eslint-plugin-jsx-a11y`; nothing in the repo runs it against a page.

### The Node version problem

`@axe-core/playwright` 4.14.0 and 4.14.1 declare `engines: { node: ">=22.12.0" }`; 4.13.0 and earlier declare no Node requirement [8]. The change arrived in the 4.14.0 release through a pull request titled "upgrade dependencies and audit engine floors in CI" [10].

`.github/workflows/quality.yml` sets up Node 20 and sets `NPM_CONFIG_ENGINE_STRICT: 'true'`. Reproduced in a throwaway folder outside the repository, with real Node 20.20.2 and both its bundled npm and the repo's pinned npm 11.19.1:

```
npm error code EBADENGINE
npm error notsup Not compatible with your version of node/npm: @axe-core/playwright@4.14.1
npm error notsup Required: {"node":">=22.12.0"}
```

The same install of 4.13.0 succeeded. So there are two routes, and choosing between them is an open question for the owner:

- **Stay on Node 20 in CI and pin `@axe-core/playwright` 4.13.0**, which brings axe-core 4.13.x. Not verified: whether 4.14.1 would actually run on Node 20 if the engine check were bypassed. Bypassing it is not recommended in any case.
- **Raise the CI Node version to 22 or 24 and use 4.14.1.** Node 20 reached end of life on 2026-04-30 according to the Node.js release schedule [11], and `.nvmrc` already names 24.14.1 for local work. The repository's project notes record that the production runtime is set in the hosting dashboard and must not be moved as a side effect, so this would be a CI-only change to `quality.yml`.

### How it is configured for WCAG 2.1 A and AA

`AxeBuilder` is a chainable builder. The methods that matter here, all from the package README and Playwright's guide [2][3]:

| Method | What it does | Watch out for |
| --- | --- | --- |
| `new AxeBuilder({ page })` | Binds axe to the Playwright page | The page must come from a browser context, which Playwright Test's `page` fixture always does |
| `.withTags([...])` | Runs only rules carrying one of these tags | Tags are not cumulative: `wcag21aa` alone runs only the rules added in 2.1 at AA |
| `.include(selector)` / `.exclude(selector)` | Limits the scan to, or removes from it, part of the page | `exclude` removes the element and everything inside it from every rule, not only the known problem [2] |
| `.disableRules([...])` | Switches named rules off | Applies to the whole page for that scan; hides new failures of the same rule |
| `.options({...})` | Passes raw axe options | Overrides `withTags` and `withRules` [3] |
| `.analyze()` | Runs the scan and returns the results object | Scans the page in the state it is in at that instant [2] |

The tags, from axe-core's API documentation [12]:

| Tag | Meaning | Rules it selects in axe-core 4.14.1 |
| --- | --- | --- |
| `wcag2a`, `wcag2aa` | WCAG 2.0 level A, level AA | 57 at A and 3 at AA (`color-contrast`, `meta-viewport`, `valid-lang`) |
| `wcag21a`, `wcag21aa` | Rules added for WCAG 2.1 at A, at AA | 1 at A (`label-content-name-mismatch`) and 2 at AA (`autocomplete-valid`, `avoid-inline-spacing`) |
| `wcag22aa` | WCAG 2.2 level AA | 1: `target-size`, off by default |
| `best-practice` | "Common accessibility best practices", not required by any WCAG criterion | 27, for example `heading-order`, `region`, `landmark-one-main`, `page-has-heading-one`, `skip-link`, `aria-dialog-name` |
| `experimental` | "Cutting-edge rules, disabled by default" | 6 |

Rule counts were taken by counting the rows of axe-core's own rule list at the v4.14.1 tag [6]; the first two rows add up to 63 rules. To test WCAG 2.1 A and AA, pass all four of `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, which is exactly what Playwright's guide shows [2].

What the best-practice tag adds: checks on heading order, landmarks, a single `h1`, the skip link's target, and a name for dialogs. These catch real structural mistakes, but a failure is not a WCAG failure, so mixing them into a gate that is described as "WCAG 2.1 AA" would blur what the gate means. A reasonable shape is to gate on the four WCAG tags and run best-practice rules as a second, report-only scan. Whether to do that is an open question below.

### How results are reported

`analyze()` returns four lists [12]:

- **`violations`**: elements that definitely fail a rule. axe is designed to report "zero false positives (bugs notwithstanding)" [13], so this is the list to gate on.
- **`incomplete`**: also called "needs review". axe "could neither be determined to definitively pass or definitively fail". These need a person. They do not fail a test that only asserts on `violations`.
- **`passes`**: elements that passed. Useful to confirm a rule actually ran on something.
- **`inapplicable`**: rules that found nothing to test, for example video rules on a page with no video.

Each violation carries the rule `id`, a `help` sentence, a `helpUrl` on Deque University, an `impact` of minor, moderate, serious or critical, and a `nodes` list with a CSS selector (`target`), an HTML snippet and a `failureSummary` [12].

Three reporting points specific to this repo:

- **A readable failure message matters more than the attachment.** `playwright.config.ts` sets no reporter, and Playwright's default on CI is the terse `dot` reporter [14]. `quality.yml` uploads no artifacts. So today the only thing a failing run shows is the assertion message in the CI log. The assertion should print rule id, impact, the selectors and the help URL, as the sketch below does.
- **Attaching the full JSON** uses `testInfo.attach()` and is what Playwright's guide recommends for debugging [2]. To read it after a CI run, the workflow would also need the HTML reporter and an upload step (an extra GitHub Action, pinned by commit hash like the others in that file). That is a workflow change, not an npm package.
- **The same header or footer problem will repeat on every page and in both projects.** Group the message by rule and selector, or scan the shared header and footer once, or the first failure will print dozens of copies.

For known problems that cannot be fixed immediately, Playwright's guide describes three techniques: `exclude`, `disableRules`, and a snapshot of "fingerprints" (rule id plus selectors). The third lets the known items through without hiding new ones, at the cost of a snapshot file to maintain [2].

### Illustrative sketch

This is a sketch to show the shape. It is not final code, has not been run against the site, and leaves the open questions below undecided.

```ts
// SKETCH ONLY - not final code.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { waitForPageContent } from '../fixtures/hydration';
import { PUBLIC_PAGES } from '../fixtures/site';

const WCAG_21_A_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
for (const { path } of PUBLIC_PAGES) {
  test(`${path}: no detectable WCAG 2.1 A or AA violations`, async ({ page }, testInfo) => {
    // Finishes fades at once, so nothing is scanned half-transparent.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await waitForPageContent(page);
    const results = await new AxeBuilder({ page }).withTags(WCAG_21_A_AA).analyze();
    await testInfo.attach('axe-results', {
      body: JSON.stringify(results, null, 2),
      contentType: 'application/json',
    });
    const readable = results.violations.map(
      (v) =>
        `${v.id} [${v.impact}] ${v.help}\n` +
        v.nodes.map((n) => `  ${n.target.join(' ')}`).join('\n') +
        `\n  ${v.helpUrl}`,
    );
    expect(readable, readable.join('\n\n')).toEqual([]);
  });
}
```

### States that only exist after interaction

axe only sees what is rendered and visible at the moment of the scan. Confirmed with a probe: low-contrast text with `visibility: hidden` produced no result until it was made visible, and then failed. Each state below needs its own open-then-scan step, waiting for the opened element before calling `analyze()` [2].

| State | How it is reached | Note from reading the repo |
| --- | --- | --- |
| Mobile menu open | Click "Toggle menu" below 1100px | The closed panel is `invisible`, so a page-load scan never tests its links. Needs `waitForHydration` first. |
| Flyer lightbox open | Activate a flyer on `/announcements` | It is portalled to `document.body`, so a scan limited to `main` would miss it |
| FAQ answer expanded | Click a question on `/faq` | Closed answers are not in the DOM at all; only the first is open on load |
| Contact form errors | Submit `/contact` empty | In CI today this state cannot be reached: `NEXT_PUBLIC_FORMSPREE_ENDPOINT` is not set in `quality.yml`, and the form reports that before it validates. A stand-in value would be needed. |
| Waitlist form errors | Submit `/ondemand` empty | Only exists on the "unconfigured" matrix leg; the other leg redirects |
| Dice rolled, and video player open | Roll, then "Watch" on `/dice` | The player is a third-party YouTube `iframe`. axe injects into every frame [3], so its findings would be about code the site does not control. |
| Schedule day switched, programs filtered | Click a day tab or filter chip | Same components, different content |
| Not-found page | Visit an unknown path | Not in `PUBLIC_PAGES` |

### Colour schemes

Not relevant today. `app/globals.css` declares `color-scheme: light`, and there is no `dark:` class or `prefers-color-scheme` query anywhere in `app/`, `components/` or the Tailwind config. If a dark scheme is added later, `page.emulateMedia({ colorScheme: 'dark' })` or the `colorScheme` option runs the same scan in it [15].

### What it costs

Dependencies: see "Packages a recommendation would add".

Run time: measured only on a synthetic 263-element page on a development laptop, not on the site and not on the CI runner. Each scan with the four WCAG tags took 0.3 to 0.4 seconds. The suite would add roughly 23 pages times 2 projects, plus about 10 interaction states, and CI runs the whole suite twice (two matrix legs). Navigation and hydration waits will dominate, not axe. Not verified: the real added time on the CI runner. Note also that `playwright.config.ts` retries twice in CI, and an axe failure is deterministic, so a failing scan runs three times before it reports.

### Known pitfalls

| Pitfall | Evidence | What to do |
| --- | --- | --- |
| Scanning before the page is ready | `analyze()` scans the current state [2]. Under `next dev` a page streams in after the loading fallback, as `tests/fixtures/hydration.ts` records | Reuse `waitForPageContent` and `waitForHydration`; wait for the opened element before scanning a state |
| Scanning in the middle of a fade | Reproduced: text fading in was reported as a contrast failure of 1.16:1 with a blended foreground colour | Emulate reduced motion for scans. The global block in `app/globals.css` cuts every time-based animation and transition to 0.01ms. Reproduced: the same element then passed. |
| Contrast marked incomplete over gradients and images | Reproduced. axe's messages: "background color could not be determined due to a background gradient" and "...due to a background image" [16]. Deque's rule page: the rule "will not report on text elements that have a background-image, are obscured by other elements or are images of text" [17] | These land in `incomplete`, not `violations`. On this site that covers the home hero photo, the CTA banner, and anything inside `.surface-card`, which paints a gradient. They need the pixel measurement the repository's project notes already describe. |
| Hidden content is skipped | Reproduced (above) | Scan each state |
| Hover and focus colours | axe reads the colours in effect at scan time | Covered by scripted checks and the manual pass, not by axe |
| Dev-server tooling in the page | The installed Next.js creates a `nextjs-portal` element for its dev tools, and axe also scans open shadow roots [12]. Not verified whether this produces findings under `next dev` | Check on the first run; exclude that element, or run this spec against the production build as `test:smoke` does |
| Chromium only | Both projects in `playwright.config.ts` are Chromium | State it in the audit; the Safari manual pass is the only WebKit coverage |
| Suppressions that outlive their reason | `exclude` and `disableRules` are silent [2] | Tie every suppression to an audit record id and an expiry |

## 2. What the repo already covers

The suite already tests a good deal of accessibility behaviour by hand. The new work should extend these files, not duplicate them.

| Behaviour | Where | Criteria it bears on | Gap |
| --- | --- | --- | --- |
| Mobile menu: starts collapsed, opens with Enter, closes with Escape, closed panel is out of the Tab order, open panel is reachable | `tests/e2e/mobile-nav.spec.ts`, `tests/e2e/header-widths.spec.ts` | 2.1.1, 2.4.3, 4.1.2 | Where focus goes when the menu closes is not asserted |
| Lightbox: Tab reaches a flyer, focus moves in, Tab and Shift+Tab stay inside, Escape closes from anywhere, focus returns to the opener, Close button is really clickable at its own pixel | `tests/e2e/announcement-lightbox.spec.ts`, `tests/components/announcement-flyer-gallery.test.tsx` | 2.1.1, 2.1.2, 2.4.3, 4.1.2 | None found; this is the worked example for other widgets |
| Focus ring colour on dark surfaces, read from computed style | `tests/e2e/home.spec.ts`, `tests/e2e/ondemand-route.spec.ts`, `tests/e2e/public-pages.spec.ts`, `tests/components/button.test.tsx` | 2.4.7, 1.4.11 | Three call sites only; no sweep of every focus stop |
| Reduced motion: hero parallax does not run, dice settle at once | `tests/e2e/home.spec.ts`, `tests/e2e/dice.spec.ts`, `tests/components/dice-roller.test.tsx` | 2.2.2, and 2.3.3 which is AAA | None for current animations |
| No sideways scroll at narrow widths | `/` at 320, 360, 390; `/dice` at 320, 360; `/announcements` at 320 to 659; header at 320 to 1440 | 1.4.10 | Every other page is unchecked at 320. The project notes also warn that equal scroll and client widths are "a floor, not proof": clipped text passes that test. |
| Flyer content available as real text; enlarge control named briefly and still described | `tests/e2e/announcement-offer-text.spec.ts`, `tests/e2e/public-pages.spec.ts` | 1.1.1, 1.4.5 | Whether the alternative is accurate is a human judgement |
| Forms: labels visible, an error state appears, messages worded as expected | `tests/e2e/contact.spec.ts`, `tests/components/contact-form.test.tsx`, `tests/components/ondemand-waitlist-form.test.tsx` | 3.3.1, 3.3.2, 3.3.3 | Tests check visible text only, not whether a message is tied to its field or announced |
| Accordion and tabs expose state | `tests/components/faq-accordion.test.tsx`, `tests/components/schedule-content.test.tsx` | 4.1.2 | Keyboard behaviour of the day tabs is not tested |
| Dice result announced through a `role="status"` region | `tests/e2e/dice.spec.ts` | 4.1.3 | The forms' status regions have no equivalent test |
| Six `jsx-a11y` lint rules, as warnings | `eslint-config-next` through `eslint.config.mjs` | 1.1.1, 4.1.2 | Warnings do not fail `npm run lint` |

Not tested anywhere: the "Skip to main content" link in `app/layout.tsx`; page titles other than the home page; text spacing; orientation.

Three things noticed while reading the components. They are leads for the audit, not findings, and each shows the kind of thing axe has no rule for:

- `components/ContactForm.tsx` sets `aria-invalid` on a field in error, but the error paragraph under it is not linked to the field with `aria-describedby`, and only the form-level message sits in a live region. `README.md` says the form has "ARIA associations".
- The "Interest" label in the same form has no `htmlFor` and the chip buttons under it have no group role or name.
- The day tabs in `components/ScheduleContent.tsx` use `role="tablist"` and `role="tab"` with no arrow-key handling and no `tabpanel`.

## 3. What automated tools can and cannot catch

### What the first-party sources say

- **Deque, by volume of issues.** "57.38% of total issues were identified using Deque's automated tests", from "13,000+ pages/page states, and nearly 300,000 issues" in first-time audits (169,242 of 294,958). The figure counts issues, not criteria, and excludes anything needing manual verification and all best-practice items. Contrast alone was 30% of all issues. The page gives no study date (not verified) [7]. axe-core's README repeats it as "on average 57% of WCAG issues" [13].
- **Deque, by criteria.** The same report: "we found automated issues for 16 out of the 50 Success Criteria under WCAG 2.1 Level AA", which it says "supports the 20 to 30% automated coverage claims" [7].
- **axe-core's own rule list.** 63 default rules for WCAG 2.0 and 2.1 A and AA. Counting their criterion tags gives 20 criteria touched, 4 of them only by "needs review" rules, so 16 where axe can report a failure [6]. This count is this document's, and it agrees with Deque's 16.
- **W3C ACT rules.** These are W3C's published test rules for WCAG. They are "informative", "not required for determining conformance". Of the 50 criteria, 18 show "No ACT Rules available for this criterion yet": 1.2.4, 1.3.2, 1.4.1, 1.4.11, 1.4.13, 2.3.1, 2.4.3, 2.4.5, 2.5.1, 2.5.2, 3.2.1, 3.2.2, 3.2.3, 3.2.4, 3.3.2, 3.3.3, 3.3.4, 4.1.3. Several others have only "proposed" rules (2.1.2, 2.2.2, 3.3.1) [18]. axe-core 4.14.1 implements 30 approved WCAG rules consistently, per W3C's implementation report updated 2026-12-05 [19].
- **UK Government Digital Service.** It built a page with 142 deliberate barriers and ran 13 tools. "The best performing tool in this category found 40% of the problems"; axe found 29%. Last updated 13 April 2018 [20]. Its 2017 write-up, with 10 tools and 143 barriers, found that all tools together caught 71% and that 29% were missed by every tool, and concluded tools "are most effective when combined with manual testing" [21]. These numbers are old and tools have improved; use them as an order of magnitude.
- **W3C.** "While most accessibility checks are not fully automatable, evaluation tools can significantly assist evaluators" [22].

### All 50 WCAG 2.1 A and AA criteria

The verdicts are this document's classification, built from axe-core's rule list [6] and the ACT list [18]. They are not a W3C table.

- **Automatable**: a tool decides the whole criterion on a site like this.
- **Partly**: axe catches some failures or flags items for review; a person finishes the check.
- **Manual**: no default axe rule.
- **Script** says whether the check can still become a Playwright test written for this site.

Totals: 2 automatable, 19 partly, 29 manual.

| SC | Lvl | Name | Verdict | What axe checks by default | What a person checks | Script |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1.1 | A | Non-text Content | Partly | A text alternative exists (`image-alt`, `role-img-alt`, `svg-img-alt` and 4 more) | Each alternative is accurate; decorative images are silent | No |
| 1.2.1 | A | Audio-only and Video-only | Manual | None | Any silent or audio-only clip has a text alternative (the dice videos) | No |
| 1.2.2 | A | Captions (Prerecorded) | Partly | `video-caption`, review-only, and only for `video` elements, not an embedded player | Play each video with sound; captions exist | No |
| 1.2.3 | A | Audio Description or Media Alternative | Manual | None | Visual-only information in a video is also given in audio or text | No |
| 1.2.4 | AA | Captions (Live) | Manual | None | No live media: record "not present" | No |
| 1.2.5 | AA | Audio Description (Prerecorded) | Manual | None | As 1.2.3, for each prerecorded video | No |
| 1.3.1 | A | Info and Relationships | Partly | List, table and ARIA parent and child structure (9 rules) | Headings, lists, groups and field labels heard in VoiceOver match what is seen | Partly |
| 1.3.2 | A | Meaningful Sequence | Manual | None | Reading order in VoiceOver matches the visual order, at desktop and phone widths | No |
| 1.3.3 | A | Sensory Characteristics | Manual | None | Copy never relies on colour, shape or position alone ("the red button") | No |
| 1.3.4 | AA | Orientation | Manual | None by default (`css-orientation-lock` is experimental) | Rotate the phone: everything works both ways | Yes |
| 1.3.5 | AA | Identify Input Purpose | Partly | `autocomplete-valid`: values present are valid | Each field for the visitor's own name, email or phone has the right `autocomplete` | Yes |
| 1.4.1 | A | Use of Color | Partly | `link-in-text-block` | Current nav item, selected chips, selected day and field errors are not shown by colour alone | No |
| 1.4.2 | A | Audio Control | Partly | `no-autoplay-audio`, review-only | Nothing plays sound by itself for over 3 seconds | No |
| 1.4.3 | AA | Contrast (Minimum) | Partly | `color-contrast` on flat backgrounds | Text over photos, gradients and overlays; hover and focus colours | Partly |
| 1.4.4 | AA | Resize Text | Partly | `meta-viewport`: zoom is not disabled | Zoom Safari to 200%: nothing clipped or overlapping | Partly |
| 1.4.5 | AA | Images of Text | Manual | None | Each flyer's facts also exist as real text on the page | Partly |
| 1.4.10 | AA | Reflow | Manual | None | At 320 CSS px wide: no sideways scroll, nothing cut off | Yes |
| 1.4.11 | AA | Non-text Contrast | Manual | None | Input borders, focus rings, icons and state marks reach 3:1 against what is beside them | Partly |
| 1.4.12 | AA | Text Spacing | Partly | `avoid-inline-spacing`: only inline `!important` styles | Apply the four spacing values: no text cut off or overlapping | Yes |
| 1.4.13 | AA | Content on Hover or Focus | Manual | None | Anything that appears on hover or focus can be dismissed, hovered and stays put. If nothing appears, "not present" | Yes |
| 2.1.1 | A | Keyboard | Partly | `scrollable-region-focusable`, `frame-focusable-content` | Every control works by keyboard alone: menu, filters, tabs, accordion, dice, lightbox, forms, video | Yes |
| 2.1.2 | A | No Keyboard Trap | Manual | None | Tab forward and back through each page; focus never sticks; the lightbox lets go on Escape | Yes |
| 2.1.4 | A | Character Key Shortcuts | Manual | None | No single-letter shortcuts exist (search the code for key handlers) | Yes |
| 2.2.1 | A | Timing Adjustable | Partly | `meta-refresh` | No time limits anywhere | No |
| 2.2.2 | A | Pause, Stop, Hide | Partly | `blink`, `marquee` | Nothing that starts by itself moves for more than 5 seconds without a way to stop it | Partly |
| 2.3.1 | A | Three Flashes or Below Threshold | Manual | None | Nothing flashes more than three times a second | No |
| 2.4.1 | A | Bypass Blocks | Partly | `bypass`, review-only | First Tab shows the skip link, and it moves focus into the content | Yes |
| 2.4.2 | A | Page Titled | Partly | `document-title`: not empty | Each title names its page | Yes |
| 2.4.3 | A | Focus Order | Manual | None | Tab order follows reading order; focus lands sensibly after the menu or lightbox opens and closes | Yes |
| 2.4.4 | A | Link Purpose (In Context) | Partly | `link-name`: a name exists | In VoiceOver's links list every name makes sense | No |
| 2.4.5 | AA | Multiple Ways | Manual | None | More than one route to each page (navigation, footer, in-page links, sitemap) | No |
| 2.4.6 | AA | Headings and Labels | Manual | None (best-practice `empty-heading` only) | Headings and labels describe what follows | No |
| 2.4.7 | AA | Focus Visible | Manual | None | Every focus stop shows an indicator, on light and dark surfaces | Yes |
| 2.5.1 | A | Pointer Gestures | Manual | None | Nothing needs a multi-finger or drawn gesture | No |
| 2.5.2 | A | Pointer Cancellation | Manual | None | Actions fire on release, not on press (search for press handlers) | Yes |
| 2.5.3 | A | Label in Name | Partly | `label-content-name-mismatch` | Where a control has an `aria-label`, it contains the visible words | Yes |
| 2.5.4 | A | Motion Actuation | Manual | None | Nothing is triggered by shaking or tilting | No |
| 3.1.1 | A | Language of Page | Automatable | `html-has-lang`, `html-lang-valid`, `html-xml-lang-mismatch` | Confirm once that `en` is right | n/a |
| 3.1.2 | AA | Language of Parts | Partly | `valid-lang`: values present are valid | Passages in another language are marked; names and technical terms are exempt [1] | No |
| 3.2.1 | A | On Focus | Manual | None | Moving focus never navigates or opens anything | Yes |
| 3.2.2 | A | On Input | Manual | None | Changing a select or typing never causes a surprise change | Yes |
| 3.2.3 | AA | Consistent Navigation | Manual | None | Navigation is in the same order on every page | Yes |
| 3.2.4 | AA | Consistent Identification | Manual | None | The same action has the same name everywhere | Partly |
| 3.3.1 | A | Error Identification | Manual | None | Submit bad input: the field is identified, the error is in text, and VoiceOver reads it | Partly |
| 3.3.2 | A | Labels or Instructions | Partly | `form-field-multiple-labels`, review-only (the `label` rule is filed under 4.1.2) | Labels are visible where needed; required fields and formats are stated | Partly |
| 3.3.3 | AA | Error Suggestion | Manual | None | Each error message says how to fix the problem | No |
| 3.3.4 | AA | Error Prevention (Legal, Financial, Data) | Manual | None | Decide whether either form counts as a legal, financial or stored-data submission and record why | No |
| 4.1.1 | A | Parsing | Automatable | Nothing needed | WCAG 2.1 now says this "should be considered as always satisfied for any content using HTML" [1] | n/a |
| 4.1.2 | A | Name, Role, Value | Partly | 28 rules: names for buttons, links and fields; valid roles and ARIA | Custom controls announce their role and their state changes (expanded, pressed, selected) | Yes |
| 4.1.3 | AA | Status Messages | Manual | None | Form results and dice results are spoken without focus moving | Partly |

A note on motion, because it is easy to file under the wrong criterion. 2.2.2 Pause, Stop, Hide (level A) covers movement that "starts automatically" and "lasts more than five seconds" [1]. 2.3.3 Animation from Interactions covers motion a visitor triggers, names parallax scrolling as a typical case, and is level AAA [23], so it is outside an AA audit. The site's scroll-driven hero parallax and its `prefers-reduced-motion` handling belong to 2.3.3. That work is worth keeping and testing, but it should be recorded as going beyond AA, not as an AA requirement.

## 4. Scripted checks that axe cannot do

These are ordinary Playwright tests. None needs a new package. Each proves a mechanism in Chromium; none proves what a screen reader says.

| Check | Criteria | How | Already in the repo |
| --- | --- | --- | --- |
| Keyboard walk | 2.1.1, 2.1.2, 2.4.3, 3.2.1 | Press Tab from the top of the page until focus reaches the last control in the footer; record the name of each stop; assert no stop repeats in a loop, every interactive control appears, and the URL never changes | For the menu and lightbox only |
| Focus visible | 2.4.7 | At each stop of the walk, assert `:focus-visible` matches and the computed outline has a non-zero width and a visible style | Three call sites |
| Focus ring and border contrast | 1.4.11 | Compare the computed outline or border colour with the flat background token behind it. Over a photo or gradient this needs the pixel measurement, since a default browser focus ring is exempt but an authored one is not [24] | Three call sites |
| Reflow at 320px | 1.4.10 | For every page: viewport 320 wide, assert document scroll width equals client width. WCAG equates 320 CSS px with a 1280px window at 400% zoom [1] | 3 pages and the header |
| Text spacing | 1.4.12 | Inject a style setting line height 1.5, paragraph spacing 2em, letter spacing 0.12em and word spacing 0.16em [1], then assert no text container clips its content and the page does not scroll sideways. W3C names cut-off and overlapping text as the failures [25] | No |
| Reduced motion | 2.2.2, 2.3.3 (AAA) | `page.emulateMedia({ reducedMotion: 'reduce' })` [15], then assert the animation is absent. Scroll-driven animations need their own guard, as the project notes record | Yes |
| Skip link | 2.4.1 | Tab once, assert the link is visible, press Enter, assert focus is inside `main` | No |
| Page titles | 2.4.2 | Assert a distinct, descriptive title per page | Home only |
| Orientation | 1.3.4 | Repeat a smoke check at a landscape phone viewport | No |
| Names, roles and states | 4.1.2, 2.5.3 | Playwright's built-in `toHaveAccessibleName`, `toHaveAccessibleDescription`, `toHaveAccessibleErrorMessage`, `toHaveRole` and `toMatchAriaSnapshot` (all present in the installed 1.60.0) [26] | Uses `getByRole` and `toHaveAttribute` |
| Error wiring | 3.3.1, 4.1.3 | After a bad submit, assert each field in error has an accessible description or error message, and that the status text sits inside a live region that existed before the text arrived | No |

## 5. Manual protocol: VoiceOver with Safari

### Why this pairing, and what it leaves out

- It is what the owner has: VoiceOver ships with macOS and iOS at no cost.
- It is how VoiceOver users browse. In WebAIM's 2026 survey of 1,780 screen reader users, "VoiceOver with Safari" was 4.3% of desktop combinations against 1.6% for VoiceOver with Chrome. On phones, 73.3% named an Apple device as their main platform, 72.2% commonly use VoiceOver, and 56.0% use Safari as their main mobile browser [27]. The iPhone half of this protocol is the more representative half.
- It is the only WebKit coverage. The automated suite is Chromium only.
- W3C's methodology asks for the browser and assistive technology combinations to be written down as the "accessibility support baseline" [22]. This protocol's baseline is: Safari with VoiceOver on macOS, Safari with VoiceOver on iOS.

Not covered: JAWS (55.0% of respondents' main desktop screen reader) and NVDA (32.9%) on Windows, against 6.5% for VoiceOver on desktop; and TalkBack on Android (24.0% of main mobile platforms) [27]. Screen readers differ in how they read the same markup, so a clean VoiceOver pass does not show the site works in those.

Optional extension: NVDA is free and its download page says it "is only available for PCs running Microsoft Windows 10 and later" [28]. A Mac-only owner would need a Windows PC or a Windows virtual machine. Not verified: whether current NVDA runs in a Windows-on-ARM virtual machine on an Apple silicon Mac.

### Setup (once)

- [ ] Write down: date, macOS and iOS versions, Safari version, device, the site URL or commit tested, and any VoiceOver setting changed from default.
- [ ] macOS: in Safari, open Settings, Advanced, and tick "Press Tab to highlight each item on a webpage" so Tab reaches links as well as form fields [29].
- [ ] macOS: turn VoiceOver on with Command-F5, or hold Command and press Touch ID three times quickly [30]. "VO" below means Control and Option held together, or Caps Lock [30].
- [ ] macOS: show the caption panel with VO-Fn-Command-F10. It "shows what VoiceOver is speaking" [31], so announcements can be copied down exactly.
- [ ] iOS: Settings, Accessibility, VoiceOver. Turn on Caption Panel so that "the text spoken by VoiceOver is displayed at the bottom of the screen" [32]. Try the gestures first in VoiceOver Practice on the same screen [33].

Key commands on macOS [30][34][35][36][37]:

| To do this | Press |
| --- | --- |
| Next or previous item | VO-Right Arrow, VO-Left Arrow |
| Activate the item | VO-Space bar |
| Read from here to the end of the page | VO-A |
| Open the rotor (lists such as headings, links and landmarks) | VO-U, then Left or Right Arrow to change list, Up or Down to move, Return to jump, Escape to close |
| Next heading, link, form control, graphic | VO-Command-H, VO-Command-L, VO-Command-J, VO-Command-G (add Shift for previous) |
| Hear page statistics (counts of headings, links and so on) | VO-Shift-Vertical Line |
| Step into or out of a group | VO-Shift-Down Arrow, VO-Shift-Up Arrow |
| Learn a key without acting | VO-K for keyboard help |
| Plain keyboard | Tab, Shift-Tab, Return, Space bar, Escape, arrow keys |

Gestures on iOS [38][39]:

| To do this | Gesture |
| --- | --- |
| Next or previous item | Swipe right, swipe left |
| Activate the selected item | Double tap |
| Read the whole screen from the top, or from the selected item | Two-finger swipe up, two-finger swipe down |
| Pause or continue speech | Two-finger tap |
| Scroll down or up a page | Three-finger swipe up, three-finger swipe down |
| Rotor: choose a setting such as Headings, then move | Rotate two fingers, then swipe down or up |
| Dismiss or go back | Two-finger scrub (a quick "z") |
| Jump to the first item | Four-finger tap near the top |

### Pages to cover

Sampling follows W3C's methodology: common pages, each distinct template, and every complete process [22]. Thirteen stops fit one sitting; the twelve program pages share a template, so two stand for all:

Home; Programs, including a filter; one adult program page and one kids program page; Schedule, including changing the day; Announcements, including a filter and the lightbox; Contact, including the whole trial-request form (the complete process); FAQ; Dice, including a roll and one video; Pricing; Coaches; On Demand, including the waitlist form if it is shown; Privacy or Terms; the not-found page.

### On each page, in this order (macOS)

- [ ] **Load.** Note what is announced first.
- [ ] **Skip link.** Press Tab once. Is "Skip to main content" announced and visible? Press Return. Does reading continue from the main content?
- [ ] **Headings.** VO-U, Headings list. Is there one level-1 heading that names the page? Do the levels form an outline with no gaps? Does the list alone tell someone what is on the page?
- [ ] **Landmarks.** VO-U, Landmarks list. Expect banner, navigation (with names where there is more than one), main, content information.
- [ ] **Links.** VO-U, Links list. Does every name make sense out of context? Note any bare "Contact", arrow characters read aloud, or repeated names that go to different places.
- [ ] **Read through.** VO-A from the top. Is the order sensible? Is anything read that is not visible, or visible but skipped? Are images described usefully and decorative ones silent? Are symbols such as the menu icon, plus sign or arrows read as noise?
- [ ] **Keyboard only, VoiceOver still on.** Tab from the top to the footer. Is focus always visible? Does the order match the layout? Does anything trap focus?
- [ ] **Each interactive thing on the page.** Before activating, note the name, role and state announced (for example "collapsed, button"). Activate it. Is the change announced? Where is focus? Close or reverse it. Where is focus now?
- [ ] **Forms (Contact, On Demand).** Tab into each field: is its label announced, and "required" where it applies? Submit empty: is the error spoken without being hunted for? Tab to a field in error: is its own message read with it? Fix and submit: is success spoken?
- [ ] **Zoom.** Safari's Page Zoom to 200% [40]: is anything cut off, overlapping, or scrolling sideways?

Once per session, not per page: turn on Reduce Motion in System Settings, Accessibility, Motion [41], reload Home and Dice, and confirm the parallax and the dice tumble are gone.

### On each page (iOS)

- [ ] Swipe right from the top through the whole page. Same questions as "Read through".
- [ ] Rotor to Headings, swipe down through them. Do the same with Links if the rotor offers it (rotor settings are chosen under VoiceOver, Rotor [39]).
- [ ] Open the menu by double tap. Is the state announced? Can every link be reached and can the menu be closed?
- [ ] Operate each interactive thing by double tap. Is the result announced?
- [ ] Complete the contact form with the on-screen keyboard. Are the errors and the success message spoken?
- [ ] Rotate to landscape once on Home and Contact. Does everything still work?
- [ ] Once: turn on Reduce Motion in Settings, Accessibility, Motion [42] and reload Home and Dice.

### What to write down

One line per step per page: pass, fail or cannot tell, and for anything but a pass the exact words VoiceOver spoke (from the caption panel), what was expected, and the element. Each fail becomes a defect record in the format below. Estimated time, not measured: two to three hours for both devices.

## 6. How to record the audit

### The recognised format this is based on

W3C's WCAG Evaluation Methodology, WCAG-EM 2.0 (W3C Group Note, 23 July 2026, which follows the 2014 version), requires a report to document: the evaluator and date, the scope, the conformance target, the accessibility support baseline, the technologies relied upon, the sample of pages, and the outcome for each. It adds that "clear issue descriptions, steps to reproduce, severity of the findings, screenshots and/or videos can help teams resolve issues more quickly", that a report should "include at least one example for each" criterion not met, and that tool names and versions should be recorded [22]. W3C's shorter report template uses the same skeleton: summary, background, scope, reviewers, review process, results, references, appendices [43].

For the per-criterion outcome, W3C's Evaluation and Report Language defines five values: passed, failed, cannot tell, inapplicable, untested [44]. Using those five words keeps "we did not look" distinct from "we looked and it is fine".

The product-procurement report format known as an Accessibility Conformance Report or VPAT was not read for this research and is not proposed here.

### Proposed template

```markdown
# Accessibility audit - YYYY-MM
## About this audit
- Evaluator:
- Dates:
- Version audited: (commit, and URL if deployed)
- Standard and target: WCAG 2.1, levels A and AA
- This audit does not claim conformance. It records what was checked and what was found.
## Scope
- Pages and states included: (list)
- Pages and states excluded, and why:
- Third-party content on these pages: (for example the embedded video player)
- Complete processes covered: (for example the trial-request form, start to finish)
## How it was tested
- Automated: tool, version, rule tags, browser, viewports
- Scripted checks: which specs
- Manual: browser and screen reader versions, device, protocol followed
- Not tested: (for example Windows screen readers, Android)
## Results by success criterion
| SC | Name | Outcome (passed / failed / cannot tell / inapplicable / untested) | How checked | Issues |
| --- | --- | --- | --- | --- |
## Issues
### A11Y-001: short title
- Status: open / fix decided / fixed / verified / accepted with reason
- Found: date, and how (axe rule id, scripted check, or manual step)
- Page and state:
- Element: (selector, component file, and a screenshot or the exact words spoken)
- Success criterion: (number, name, level)
- Impact: critical / serious / moderate / minor - who is affected and how
- Problem: what a visitor experiences
- Steps to reproduce:
- Cause: what in the code or content produces it
- Fix decided: what will change, and any alternative that was rejected
- Verified: date, by whom, how (the test that now guards it, or the manual step repeated)
```

Impact uses axe's four words [12] so automated and manual findings sort together. Suggested meanings, which are this document's wording and not Deque's: critical blocks a task for some visitors; serious makes it very hard; moderate causes friction; minor is a nuisance.

Where it could live: `docs/accessibility/`, for example `docs/accessibility/audit-2026-12.md` for the audit and `docs/accessibility/voiceover-protocol.md` for the checklist. `docs/` already exists, so this adds no top-level folder. A later re-audit becomes a new dated file, which keeps the history readable.

### What W3C says a site may and may not claim

- **Claims are optional.** "Conformance claims are not required. Authors can conform to WCAG 2.1 without making a claim" [1].
- **A claim is all or nothing.** Conformance at a level means the page "satisfies all" criteria at that level; it "cannot be achieved if part of a web page is excluded"; every responsive variation of the page must conform; and every page in a multi-step process must conform [1].
- **A claim has required parts**: date, the guidelines' title, version and address, the level, the exact pages covered, and the technologies relied upon. "If a conformance logo is used, it would constitute a claim" [1].
- **A sample cannot support a whole-site claim.** "WCAG 2 conformance claims cannot be made for entire websites based upon the evaluation of a selected sub-set of web pages" [22].
- **"Partial conformance" has a narrow meaning in WCAG.** It is a statement that a page "does not conform, but would conform" if named third-party content were removed, or if a language were supported [1]. It is the relevant form for a page whose only failures are inside an embedded third-party player.
- **An accessibility statement is a different thing.** W3C: statements "are not technical assessments or declarations of conformity". A statement should contain at least a commitment to accessibility, the standard applied, and contact details for reporting problems; it is advisable to add known limitations, measures taken, and the environments tested [45]. W3C's statement generator offers the statuses "Fully conformant", "Partially conformant: some parts of the content do not fully conform", "Non conformant" and "Not assessed" [46].

Since full conformance is ruled out as a claim, the consistent position is: no conformance logo, no "WCAG compliant" wording, and, if anything is published, an accessibility statement that names the standard aimed at, says what was tested and how, lists known limitations, and gives a contact route. Whether any law requires more is outside this research.

## 7. Alternatives considered

| Option | What it is | Verdict here |
| --- | --- | --- |
| `pa11y` 10.0.0 and `pa11y-ci` 5.0.0 [8][47] | A command-line scanner that can crawl a sitemap. Default engine is HTML_CodeSniffer; axe is optional. Depends on `puppeteer ^25.9.0`. | Not recommended. It brings a second browser automation stack beside Playwright and a second way to start the site, to run the same engine axe already provides. |
| Lighthouse CI: `@lhci/cli` 0.18.0, which pins `lighthouse` 13.9.0 [8] | Lighthouse's accessibility category runs axe-core (the `lighthouse` package depends on `axe-core`) and turns the results into a weighted score in which "each accessibility audit is pass or fail" [48]. Its own description: "Automatic detection can only detect a subset of issues" [49]. | Not recommended as the gate. By default it audits each URL as loaded, reports a score where a list of failing elements is needed, and is a large dependency (19.6 MB unpacked for `lighthouse`). |
| `eslint-plugin-jsx-a11y` 6.10.2 [50] | Static lint rules for JSX. Its README: "it only catches errors in static code", so pair it with a runtime tool. | Already half here. `eslint-config-next` 16.5.1 installs it and turns on 6 of its 39 rules as warnings: `alt-text`, `aria-props`, `aria-proptypes`, `aria-unsupported-elements`, `role-has-required-aria-props`, `role-supports-aria-props`. `npm run lint` does not fail on warnings. More rules can be switched on by name in `eslint.config.mjs` with no new package. A read-only trial of the plugin's recommended set found 3 findings, all on the lightbox overlay in `components/AnnouncementFlyerGallery.tsx`, whose design the project notes explain. Optional, cheap, and worth a separate decision. |
| `vitest-axe` 0.1.0 or `jest-axe` 11.0.0 in jsdom [8][51] | Runs axe on a component rendered in the simulated DOM the unit tests use. | Not recommended for now. jsdom "does not do any layout or rendering" [52], so axe-core says colour contrast "is known not to work with JSDOM" [13] and jest-axe turns it off [51]. Playwright already renders every component in a real browser, where every rule works. The registry entry for `vitest-axe` was last modified in January 2025. |
| `@guidepup/playwright` 0.22.0 [8] | Drives a real screen reader from a test. | Not evaluated. Its peer requirement is `@playwright/test >=1.62.1`, above the locked 1.60.0, and how it would run on the Linux CI runner was not verified. |
| Accessibility Insights for Web | A free browser extension that Playwright's guide recommends for guided manual assessment [2]. | Optional aid for the manual pass. Not a repo dependency. Not read in detail. |

## 8. Packages a recommendation would add

One direct dev dependency, exact-pinned:

- `@axe-core/playwright`, at 4.13.0 or 4.14.1 depending on the Node decision.

What that does to `package-lock.json`, simulated on a copy outside the repository with the pinned npm 11.19.1:

| Entry | Change |
| --- | --- |
| `@axe-core/playwright` | Added |
| `axe-core` | Already present at 4.11.4 for the lint plugin; moves to 4.13.0 or 4.14.1. Still one copy. |
| `playwright-core` | A second copy is added at the top level, at 1.66.1, to satisfy the peer requirement, because the existing 1.60.0 copy is nested under `@playwright/test`. The adapter does not load it at run time (it imports only `assert` and `axe-core`), so it is dead weight, but it is a second version of the browser driver in the lockfile. Adding `playwright-core` at exactly 1.60.0 as a second direct dev dependency was also simulated: the result is a single copy at 1.60.0. |

The lockfile's 45 `libc` entries were unchanged in the simulation, so the guard in `tests/unit/lockfileMetadata.test.ts` should be unaffected.

Not npm packages, and only if the owner wants them: an artifact-upload action in `quality.yml` to keep the HTML report, and a stand-in `NEXT_PUBLIC_FORMSPREE_ENDPOINT` in the same file so the contact form's error state can be reached.

Nothing else is recommended. The scripted checks, the manual protocol and the audit file need no dependency.

## 9. Open questions for the owner

1. Should CI stay on Node 20 with `@axe-core/playwright` 4.13.0, or move to Node 22 or 24 and use 4.14.1?
2. Should the gate fail on any violation, or only on those axe rates serious or critical?
3. If the first run finds existing violations, should they be fixed before the gate lands, or should the gate land with a recorded list of known issues that each carry an audit id?
4. Should `incomplete` results only be reported, or should a change in their number fail the run until someone reviews it?
5. Should best-practice rules be part of the gate, a separate report, or left out?
6. Should the WCAG 2.2 rule for touch target size be run as well, given the audit is scoped to 2.1?
7. Should every one of the 23 public pages be scanned in both projects, or one page per template? Should both CI matrix legs run the scan?
8. Should the scan run against the dev server like the rest of the suite, or against the production build?
9. Is the embedded video player in scope, or excluded from scans and recorded as third-party content?
10. Is a stand-in form endpoint acceptable in CI so the contact form's validation state can be scanned?
11. For the extra `playwright-core` copy: accept it, pin it to the runner's version, or upgrade Playwright first?
12. Should CI keep the HTML report as a downloadable artifact?
13. Who runs the manual pass, how often, and before which kinds of change?
14. Is an NVDA pass on Windows wanted, now or later?
15. Should the audit live under `docs/accessibility/`? Should a public accessibility statement be published at all, and if so which WCAG version should it name?
16. Should more `jsx-a11y` lint rules be turned on, and as errors or warnings?

## What could not be verified

- The added run time on the CI runner, and against the real site. Only a synthetic page was timed.
- Whether Next.js dev tooling shows up in axe results under `next dev`.
- Whether `@axe-core/playwright` 4.14.1 works on Node 20 when the engine check is bypassed.
- The date of Deque's coverage study; the page does not state one.
- Whether current NVDA runs in a Windows-on-ARM virtual machine on an Apple silicon Mac.
- Which OS edition Apple's guide text belongs to. The pages offer several (macOS 27 and 26, iOS 27 and 26 among them) without marking the one served. Commands on older systems were not checked.
- Whether VoiceOver's rotor offers a form controls list on a given page; the guides read name headings, links and landmarks.
- No scan of the live site was made for this research. Nothing here says how many violations the site has.

## Sources

Every source below was read on 2026-12-20.

1. W3C, Web Content Accessibility Guidelines (WCAG) 2.1, W3C Recommendation, 06 May 2025 edition - https://www.w3.org/TR/WCAG21/ (read 2026-12-20)
2. Playwright, "Accessibility testing" - https://playwright.dev/docs/accessibility-testing (source: https://github.com/microsoft/playwright/blob/main/docs/src/accessibility-testing-js.md) (read 2026-12-20)
3. Deque, `@axe-core/playwright` README and source - https://github.com/dequelabs/axe-core-npm/blob/develop/packages/playwright/README.md and https://github.com/dequelabs/axe-core-npm/blob/develop/packages/playwright/src/index.ts (read 2026-12-20)
4. W3C WAI, "Selecting Web Accessibility Evaluation Tools" - https://www.w3.org/WAI/test-evaluate/tools/selecting/ (read 2026-12-20)
5. W3C WAI, "Evaluating Web Accessibility Overview" - https://www.w3.org/WAI/test-evaluate/ (read 2026-12-20)
6. Deque, axe-core rule descriptions at v4.14.1 - https://github.com/dequelabs/axe-core/blob/v4.14.1/doc/rule-descriptions.md (read 2026-12-20)
7. Deque, "Automated Accessibility Coverage Report" - https://www.deque.com/automated-accessibility-coverage-report/ (read 2026-12-20)
8. npm registry, queried with `npm view` for `@axe-core/playwright`, `axe-core`, `@playwright/test`, `pa11y`, `pa11y-ci`, `@lhci/cli`, `lighthouse`, `eslint-plugin-jsx-a11y`, `vitest-axe`, `jest-axe`, `@guidepup/playwright` - https://www.npmjs.com/package/@axe-core/playwright (read 2026-12-20)
9. Deque, `@axe-core/playwright` package manifest - https://github.com/dequelabs/axe-core-npm/blob/develop/packages/playwright/package.json (read 2026-12-20)
10. Deque, axe-core-npm release v4.14.0 notes - https://github.com/dequelabs/axe-core-npm/releases/tag/v4.14.0 (read 2026-12-20)
11. Node.js Release working group, release schedule - https://github.com/nodejs/Release/blob/main/schedule.json (read 2026-12-20)
12. Deque, axe-core API documentation (tags, results object) - https://github.com/dequelabs/axe-core/blob/develop/doc/API.md (read 2026-12-20)
13. Deque, axe-core README - https://github.com/dequelabs/axe-core/blob/develop/README.md (read 2026-12-20)
14. Playwright, "Reporters" - https://playwright.dev/docs/test-reporters (read 2026-12-20)
15. Playwright, `page.emulateMedia` - https://playwright.dev/docs/api/class-page#page-emulate-media (read 2026-12-20)
16. Deque, axe-core colour contrast check messages at v4.14.1 - https://github.com/dequelabs/axe-core/blob/v4.14.1/lib/checks/color/color-contrast.json (read 2026-12-20)
17. Deque University, rule page for `color-contrast` - https://dequeuniversity.com/rules/axe/4.11/color-contrast (read 2026-12-20)
18. W3C WAI, "All ACT Rules" - https://www.w3.org/WAI/standards-guidelines/act/rules/ (read 2026-12-20)
19. W3C WAI, "Axe-core ACT Implementation" - https://www.w3.org/WAI/standards-guidelines/act/implementations/axe-core/ (read 2026-12-20)
20. UK Government Digital Service, "Accessibility tool audit" - https://alphagov.github.io/accessibility-tool-audit/ (read 2026-12-20)
21. UK Government Digital Service accessibility blog, "What we found when we tested tools on the world's least-accessible webpage", 24 February 2017 - https://accessibility.blog.gov.uk/2017/02/24/what-we-found-when-we-tested-tools-on-the-worlds-least-accessible-webpage/ (read 2026-12-20)
22. W3C, WCAG Evaluation Methodology (WCAG-EM) 2.0, W3C Group Note 23 July 2026 - https://www.w3.org/TR/WCAG-EM/ (read 2026-12-20)
23. W3C, Understanding SC 2.3.3 Animation from Interactions - https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html (read 2026-12-20)
24. W3C, Understanding SC 1.4.11 Non-text Contrast - https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html (read 2026-12-20)
25. W3C, Understanding SC 1.4.12 Text Spacing - https://www.w3.org/WAI/WCAG21/Understanding/text-spacing.html (read 2026-12-20)
26. Playwright, "Snapshot testing" (ARIA snapshots) - https://playwright.dev/docs/aria-snapshots (read 2026-12-20)
27. WebAIM, Screen Reader User Survey #11 Results (July to August 2026) - https://webaim.org/projects/screenreadersurvey11/ (read 2026-12-20)
28. NV Access, NVDA download page - https://www.nvaccess.org/download/ (read 2026-12-20)
29. Apple, Safari User Guide, "Change Advanced settings in Safari on Mac" - https://support.apple.com/guide/safari/advanced-ibrw1075/mac (read 2026-12-20)
30. Apple, VoiceOver User Guide, "VoiceOver general commands" and "Turn VoiceOver on or off" - https://support.apple.com/guide/voiceover/general-commands-cpvokys01/mac and https://support.apple.com/guide/voiceover/turn-voiceover-on-or-off-vo2682/mac (read 2026-12-20)
31. Apple, VoiceOver User Guide, "Use the VoiceOver braille panel and caption panel on Mac" - https://support.apple.com/guide/voiceover/use-the-braille-and-caption-panel-unac078/mac (read 2026-12-20)
32. Apple, iPhone User Guide, "Change your VoiceOver settings on iPhone" - https://support.apple.com/guide/iphone/change-your-voiceover-settings-iphfa3d32c50/ios (read 2026-12-20)
33. Apple, iPhone User Guide, "Turn on and practice VoiceOver on iPhone" - https://support.apple.com/guide/iphone/turn-on-and-practice-voiceover-iph3e2e415f/ios (read 2026-12-20)
34. Apple, VoiceOver User Guide, "VoiceOver navigation commands" - https://support.apple.com/guide/voiceover/navigation-commands-cpvokys04/mac (read 2026-12-20)
35. Apple, VoiceOver User Guide, "VoiceOver web commands" - https://support.apple.com/guide/voiceover/web-commands-vo27972/mac (read 2026-12-20)
36. Apple, VoiceOver User Guide, "VoiceOver search commands" and "VoiceOver interaction commands" - https://support.apple.com/guide/voiceover/search-commands-cpvokys08/mac and https://support.apple.com/guide/voiceover/interaction-commands-cpvokys07/mac (read 2026-12-20)
37. Apple, VoiceOver User Guide, "Use the VoiceOver rotor on Mac" and "Use VoiceOver to navigate webpages using landmarks on Mac" - https://support.apple.com/guide/voiceover/use-the-voiceover-rotor-mchlp2719/mac and https://support.apple.com/guide/voiceover/by-landmarks-vo35709/mac (read 2026-12-20)
38. Apple, iPhone User Guide, "Use VoiceOver gestures on iPhone" - https://support.apple.com/guide/iphone/use-voiceover-gestures-iph3e2e2281/ios (read 2026-12-20)
39. Apple, iPhone User Guide, "Control VoiceOver using the rotor on iPhone" - https://support.apple.com/guide/iphone/control-voiceover-using-the-rotor-iph3e2e3a6d/ios (read 2026-12-20)
40. Apple, Safari User Guide, "Zoom in on webpages in Safari on Mac" - https://support.apple.com/guide/safari/zoom-in-on-webpages-ibrw1068/mac (read 2026-12-20)
41. Apple, Mac User Guide, "Customize onscreen motion on Mac" - https://support.apple.com/guide/mac-help/mchlc03f57a1/mac (read 2026-12-20)
42. Apple Support, "Reduce screen motion on your iPhone, iPad, or iPod touch" - https://support.apple.com/en-us/111781 (read 2026-12-20)
43. W3C WAI, "Template for Accessibility Evaluation Reports" - https://www.w3.org/WAI/test-evaluate/report-template/ (read 2026-12-20)
44. W3C, Evaluation and Report Language (EARL) 1.0 Schema - https://www.w3.org/TR/EARL10-Schema/ (read 2026-12-20)
45. W3C WAI, "Developing an Accessibility Statement" - https://www.w3.org/WAI/planning/statements/ (read 2026-12-20)
46. W3C WAI, "Generate an Accessibility Statement" - https://www.w3.org/WAI/planning/statements/generator/ (read 2026-12-20)
47. Pa11y, README for `pa11y` and `pa11y-ci` - https://github.com/pa11y/pa11y and https://github.com/pa11y/pa11y-ci (read 2026-12-20)
48. Chrome for Developers, "Lighthouse accessibility score" - https://developer.chrome.com/docs/lighthouse/accessibility/scoring (read 2026-12-20)
49. Google, Lighthouse default configuration (accessibility category description) - https://github.com/GoogleChrome/lighthouse/blob/main/core/config/default-config.js (read 2026-12-20)
50. `eslint-plugin-jsx-a11y` README - https://github.com/jsx-eslint/eslint-plugin-jsx-a11y (read 2026-12-20)
51. `jest-axe` README and `vitest-axe` README - https://github.com/NickColley/jest-axe and https://github.com/chaance/vitest-axe (read 2026-12-20)
52. jsdom README - https://github.com/jsdom/jsdom (read 2026-12-20)
