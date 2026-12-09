## Purpose

This file is read automatically by **OpenAI Codex** and other agents (Cursor, Copilot, Aider). Rules here apply to all agent sessions in this repository.

For Claude Code: this repo also has a [`CLAUDE.md`](./CLAUDE.md) which Claude Code reads automatically and contains the same rules.

Agents must follow these instructions to produce safe, predictable, maintainable, minimal changes.

## Instruction Priority

1. Direct user instruction
2. This AGENTS.md
3. Existing repository patterns

## Engineering Standard

Agents must favor readability, correctness, low coupling, explicit boundaries, behavior-preserving refactors, safe data evolution, and minimal surface area over cleverness or speed of implementation.

## Operating Principles

Agents must behave like a careful engineer.

Always:

- read nearby code before editing
- understand the local pattern before changing it
- identify where similar functionality already exists
- make small focused changes
- prefer minimal diffs
- preserve behavior unless the user asked for behavior changes
- stop and report uncertainty, security risk, or missing context instead of guessing
- validate work with the appropriate commands before marking it complete

Never:

- refactor unrelated code
- introduce large rewrites without instruction
- change architecture without instruction
- create parallel implementations when an existing pattern already solves the problem
- optimize prematurely
- hide uncertainty behind confident-sounding code changes

## Diff Size Guardrail

Agents should keep changes small.

Preferred limits:

- fewer than 200 lines changed
- fewer than 5 files modified

If larger work is required:

- explain why
- define the scope
- propose the plan
- wait for approval

## Project Structure

This repository uses a Next.js App Router layout:

- `app/`
- `app/api/`
- `components/`
- `lib/`
- `tests/`
- `public/`
- `content/`

Guidelines:

- UI belongs in `components`
- business logic belongs in `lib`
- API handlers belong in `app/api`
- tests belong in `tests`
- static assets belong in `public`
- editable site content belongs in `content`

Do not create new top-level folders unless required.

## Commands

Use these commands to validate work:

```bash
npm run dev
npm run build
npm run lint
npm run format
npm run test
npx tsc --noEmit
```

Prettier formatting is part of the quality gate, so run `npm run format` before
marking work complete or CI fails on unformatted files.

## Project Notes

- Headings on this site stand alone: no small-caps eyebrow label above them
  and no decorative sub-line or caption under them. Cody had every one of
  those deleted as filler (the `Eyebrow` component is gone and `Section` takes
  only a title), so do not add a new one to a page, card or banner. Text
  that carries a fact a visitor needs - a form label, a price, an address,
  hours, a plan's age range - is not an eyebrow and stays where it belongs
  (a contact or location section, the footer). A copy of the address or
  hours under a banner heading is a sub-line and goes, because the footer
  already carries both on every page.

- This site has no authentication. Member accounts live in the separate Diaz on
  Demand app; `NEXT_PUBLIC_ONDEMAND_URL` is the single source of that
  destination and nothing hardcodes it. See the "Member Login" section of
  `README.md`. Do not reintroduce an auth provider here without instruction.
- The root `app/loading.tsx` makes every page stream, so a `redirect()` inside a
  page component is downgraded to a client-side redirect (HTTP 200 plus a
  `NEXT_REDIRECT` marker) that crawlers and non-JS clients never follow. When a
  path needs a real HTTP redirect, declare it in `next.config.mjs` instead.
  That file also owns the host-level rule collapsing the Vercel project alias
  onto the custom domain. Without it both hosts answered 200 with
  byte-identical HTML over an open robots.txt, so every page of the site
  existed twice for a crawler; the canonical tag names the right domain but is
  a hint rather than a directive. `tests/unit/duplicateHostRedirect.test.ts` is
  the only thing that would notice that rule going missing, because the symptom
  is visible to a search engine and to nothing else.

- That same `app/loading.tsx` is the nearest Suspense boundary to every page,
  which decides how much of a route one `useSearchParams()` call destroys. The
  call opts a statically rendered route out of prerendering up to that
  boundary, so a client component calling it with no boundary of its own does
  not ship a smaller page - it ships none of `<main>` at all, and the route
  serves HTML containing the word "Loading...". `/programs` did exactly that:
  601 characters, no `<h1>`, and none of the twelve links to the program pages,
  which left every one of them with no internal inbound link anywhere on the
  site. Give the `useSearchParams` call a component of its own and wrap that in
  `<Suspense>` with the real unfiltered page as the fallback, so the fallback is
  what prerenders; `app/programs/page.tsx` is the worked example. The fallback
  is markup and nothing else: React discards the prerendered fallback DOM and
  client-renders the boundary's children rather than hydrating it, measured by
  marking the twelve server-rendered cards before React ran and finding 0 of
  them left in the live DOM afterwards. So the mounted component is always the
  one that reads the search params, it receives a fresh value from every
  `router.push`, and an interactive control in the fallback needs no local state
  of its own - state set alongside the push is a second writer for a value the
  navigation already delivers.
  `next dev` renders every request dynamically and so cannot see any of this.
  On the broken tree the two /programs guards PASSED against `next dev` and
  only failed against `npm run build` plus `PLAYWRIGHT_USE_START=1`, which is
  why `tests/e2e/program-discoverability.spec.ts` is in the `test:smoke` list.
  Read the served HTML through Playwright's `request` fixture rather than the
  rendered DOM: the component hydrates and fills the page in, so every DOM
  assertion passed throughout the period the markup was empty. Grepping a built
  page for `BAILOUT_TO_CLIENT_SIDE_RENDERING` is the quickest check.

- Structured data here can be present, validator-clean and still unreadable.
  schema.org types `openingHours` as Text, so the display strings this site
  emitted into it ("Mon-Fri: 7:00 AM - 9:00 PM") pass validator.schema.org with
  zero errors and zero warnings while carrying nothing a consumer can parse -
  the documented format is `Mo-Fr 07:00-21:00`. A clean validator run is
  therefore not evidence that markup works; read the emitted values. Hours now
  come from one list in `content/site.ts` through `lib/openingHours.ts`, which
  renders both the visible lines and the `openingHoursSpecification`, so what
  the page says and what the markup says cannot drift;
  `tests/unit/openingHours.test.ts` guards both halves.
- A Tailwind utility whose value misses its theme scale generates no CSS rule
  and no build error, so the element silently keeps its old styling. A colour
  opacity modifier resolves against `theme.opacity`, whose scale is 0, 5, 10 ...
  100, so `text-white/72` is inert; `saturate-125` is inert the same way because
  the saturate scale is 0/50/100/150/200. Use a scale value or the arbitrary
  form (`text-white/[0.72]`, `saturate-[1.25]`), and confirm a new utility
  actually emits by grepping the generated CSS under `.next/static` (the
  filename is a content hash and changes every build) or the stylesheet URL the
  page loads. `tests/unit/tailwindOpacity.test.ts` fails on any off-scale
  opacity value. When the guard trips, fix the class, not the config: adding the
  off-scale value to `theme.opacity` in `tailwind.config.ts` legalises that one
  typo and leaves the next one silent.
  An arbitrary value fails the same silent way when Tailwind cannot tell which
  property it belongs to. `font-` is both `font-family` and `font-weight`, so
  `font-[var(--font-body)]` compiles to `font-weight: var(--font-body)` - a
  rule that emits, applies, and does nothing - and the page keeps rendering in
  whatever the browser picks for `ui-sans-serif`. The body in `app/layout.tsx`
  carried exactly that from the first commit, so every page on the site
  rendered in the browser's fallback face and no test noticed. Give an
  ambiguous arbitrary value its data-type hint
  (`font-[family-name:var(--font-body)]`), and read the compiled declaration,
  not just the presence of the class. Reading the class list, the source, or a
  React render proves nothing here; `tests/e2e/body-font.spec.ts` reads the
  computed `font-family` off `body` in a real browser, which is the only place
  the mistake shows.
- `site.url` (from `readSiteUrl` in `lib/env.ts`) never carries a trailing
  slash, so on a bare-origin base both `${site.url}/sitemap.xml` and
  `new URL(path, site.url)` are safe. The two idioms diverge once the base
  carries a path, because `new URL('/programs', base)` resolves against the
  origin and drops that path. Keep the normalisation in `readSiteUrl` rather
  than teaching each call site to cope: nothing fails the build when the base
  is wrong, so a bad value only surfaces as doubled slashes in the rendered
  sitemap and robots URLs. Only an operator-set NEXT_PUBLIC_SITE_URL is
  validated (http/https, no query or fragment); the derived bases are just
  slash-stripped, because `readSiteUrl` also runs in the client bundle through
  `components/ContactForm.tsx` and `components/OndemandWaitlistForm.tsx`, and
  must not throw on a base no visitor can correct.
  The `normaliseConfiguredSiteUrl` docblock in `lib/env.ts` holds the rationale
  and `tests/unit/siteUrl.test.ts` guards it.
- `next/image` optimises on request in `next dev` and `next start` alike -
  `next build` does not pre-generate those variants. The measurements below
  date from Next 14, which had no `sharp` and fell back to a WebAssembly
  encoder whose worker pool is only `min(cpus - 1, 6)` wide, so a small CI
  runner encoded a page's variants roughly one at a time - tens of seconds cold
  for a feed of a dozen flyers. Next 16 installs `sharp`, which is much faster,
  but the encode is still per request and still the box's cost. An
  end-to-end test that waits for an image to decode therefore asserts how busy
  the box is: deadlines of 5s, 20s and 90s each failed in CI,
  every time on all three attempts. Assert instead that the referenced file is
  served and is a readable image - the note in `tests/e2e/public-pages.spec.ts`
  owns the measurement and the reasoning, and the header reader is
  `tests/fixtures/imageSize.ts`. Note also that Playwright discards the
  webServer's output, so the dev server's own errors never reach the CI log.
  That cost also reaches specs that never mention an image, because
  Playwright's `page.goto` defaults to `waitUntil: 'load'` and `load` does not
  fire until the optimiser has answered: the default navigation quietly puts a
  decode deadline on every test in the file. On `/` the hero photo was 1179ms
  of an 1181ms `load` at load average 18 and 4134ms of 4206ms at 39, against a
  `domcontentloaded` of 131ms either way - which is the cold-start `goto`
  timeout PR #35 saw and re-ran rather than fixed. Navigate with
  `waitUntil: 'domcontentloaded'` and let each assertion wait for the thing it
  actually needs, by name; `tests/e2e/home.spec.ts` owns that reasoning.
  Most of the suite still navigates with the default, so that cost is live
  wherever a spec has not been converted. Checking the served file also leaves
  nothing asserting that `/_next/image` itself answers, so one spec asks that
  alone and cheaply: `tests/e2e/image-optimizer.spec.ts` loads no page at all
  and is in the `test:smoke` list, and its docblock owns why it is separate.
  Note too that an extension does not decide a format here - `public/bjj.jpg`
  and `public/lil-dragon.jpg` are both WebP - so `tests/fixtures/imageSize.ts`
  reads JPEG, PNG and WebP, pinned by `tests/unit/imageSize.test.ts`.
- The `prefers-reduced-motion: reduce` block in `app/globals.css` does not stop
  a scroll-driven animation. It only neutralises `animation-duration`, and an
  `animation-timeline` animation takes its position from the scroller, so
  forcing the duration to 0.01ms merely compresses the whole motion into the
  start of the scroll range - more abrupt, not stiller. Every scroll-driven
  animation therefore needs its own `prefers-reduced-motion: no-preference`
  guard; the hero parallax in `app/globals.css` is the worked example.
- The public pages are prerendered at build time (`○` in the `next build`
  route table), so a client component that reads the clock while rendering
  (`new Date()` in a `useState` initialiser or the render body) ships the
  build's clock in the HTML and hydrates against the visitor's. React then
  reports a hydration mismatch as a recoverable error, the root
  `app/loading.tsx` Suspense boundary gives up, and the whole page re-renders
  on the client. Read the clock only
  after mount and render the same time-free markup on both sides;
  `components/HomeUpcomingClasses.tsx` is the worked example. Testing Library's
  `render()` never sees a mismatch: prove it the way
  `tests/components/home-upcoming-classes.test.tsx` does, server-rendering at
  one time with `react-dom/server` and calling `hydrateRoot` at another with
  `onRecoverableError` spied. `next dev` renders per request on the dev
  server's clock, which agrees with the browser's at the moment of the visit,
  so in the e2e suite the mismatch only appears with the browser clock moved,
  which `tests/e2e/home.spec.ts` does through `page.clock`. Since Next 16,
  `next dev` writes to `.next/dev` rather than sharing `.next` with
  `next build`/`next start`, so a dev server no longer breaks a production
  server running beside it.

- Class times are the gym's, on America/Chicago, and `lib/schoolTime.ts` holds
  that zone and its wall-clock arithmetic. The coming-up class
  (`lib/classSchedule.ts`) is computed on it: the card runs in the visitor's
  browser, and it picked classes on the visitor's own clock until that was
  fixed. New schedule code should read days
  and hours through it, never through `getDay`/`getHours`/`setDate` or a
  formatter with no `timeZone`. Timed events on /schedule
  (`components/ScheduleContent.tsx`) read the same way, through
  `readSchoolClock` for their calendar day and clock time, and the Event
  markup writes their instants through `formatSchoolIso` so the emitted
  `startDate` carries the gym's offset rather than a `Z`.
  `vitest.config.ts` pins the suite to Chicago, where local time and gym time
  agree, so a test of such a rule proves nothing unless it also runs in
  another zone;
  `tests/unit/classScheduleVisitorZone.test.ts` switches `process.env.TZ` at
  runtime and asserts that the switch took effect.

- Gate a wide layout on the width the layout measurably needs, not on the
  nearest standard breakpoint above it. The header's desktop navigation is
  gated at `min-[1100px]`, and 1100 is a measurement, as 1035 was before the
  Dice link made the row seven links: it was read off a rendered browser with
  the wide layout forced visible, rather than guessed at the next Tailwind
  size up. `md` and `lg` were each wrong here for the same
  underlying reason - flex children shrink, so the row stops overflowing long
  before it fits, and "Book Free Trial" was crushed into a three-line pill at
  892px and onto two lines across 1024-1034 with no overflow to show for it.
  So `documentElement.scrollWidth === clientWidth` is a floor, not proof the
  layout is right; check what the text does, not just the box.
  `tests/e2e/header-widths.spec.ts` pins both boundaries and owns the rest of
  that reasoning, including why it carries no assertion on text width at all:
  a wrap boundary is a text measurement, Chromium shapes text through the
  platform's own stack, and the same page is single-line on macOS but came
  back wrapped at 1035 on the Linux CI runner.
  An assertion widened until it passes everywhere is one that can no longer
  fail, so no guard is the honest answer here. When a width or text assertion
  fails on another platform, remove or report that assertion rather than
  moving the breakpoint or restyling the header to make the measurement pass:
  changing the product to satisfy a machine-local number is how 1035 became
  1152 and had to be put back.
  Classic-scrollbar platforms are covered by margin, not fixed: a CSS
  `@media (min-width: ...)` is evaluated against `window.innerWidth`, which
  counts a classic scrollbar, while the row lays out in
  `documentElement.clientWidth`, which does not, so the row is handed about
  15px less than the query promised. At the six-link 1035 gate that wrapped
  the call to action at roughly 1035-1049; the seven-link row needs 1073, so
  1100 still hands it about 1085. Every width here was measured under overlay
  scrollbars, which is what headless Chromium and macOS give you, which is
  exactly why the old residual went unnoticed. Sizing this header from its own
  content instead of from a number somebody measured is filed as
  dma-header-size-from-content, which owns both that margin and the
  machine-local pixel.
  Read those widths knowing they predate the body font working at all. Until
  `font-[family-name:var(--font-body)]` landed, the header laid out in
  `ui-sans-serif`, which is by definition a different typeface on every
  platform - San Francisco on macOS, whatever fontconfig hands Chromium on the
  Linux runner - so the disagreement the note above records was measured
  between two different fonts, not two rendering stacks. Manrope is a
  self-hosted file that is byte-identical everywhere, which should narrow that
  gap considerably. Measured with the query forced on, the six-link row fit
  at 985px in Manrope against 1003px in the fallback face; those are history
  now. The seven-link row with Dice fits at 1073px in Manrope, and that is the
  number to re-take when picking that work up. Each figure is the narrowest
  viewport at which the desktop row keeps "Book Free Trial" on a single line
  and leaves neither the row nor the document overflowing, so the call to
  action's wrap was measured there, not just the box.

- The home page's coming-up card is the narrowest layout on the site. It is
  `w-[min(92vw,390px)]`, so at a 320px viewport its "Later" rows have very
  little width to split between a class name and a time, and a `truncate` (or
  any `nowrap`) child does not quietly clip there. A grid track sized `auto` and
  an `li` with the default `min-width: auto` may not shrink below their
  min-content, so the nowrap text becomes a floor that pushes
  `document.scrollWidth` past the viewport and scrolls the whole page sideways -
  350 against 320, before the fix. Clipping is not the answer either: an earlier
  attempt clipped this and cut times to `Tuesday 7:0`, AM/PM gone with no way to
  reveal it, which is worse than a scrollbar. Make the row fit instead - wrap
  the name, shorten the visible day label to three letters while an `sr-only`
  span keeps the full day for screen readers, and add `min-w-0` to release the
  content-based minimums so the next long class name wraps rather than widening
  the page. Check 320px explicitly: the `Mobile` Playwright project is 390px
  wide and sees none of this. `components/HomeUpcomingClasses.tsx` and the
  "Coming-up card fits the narrowest phones" block in `tests/e2e/home.spec.ts`
  own that reasoning, including why that block measures against the card's edge
  as well as the viewport. Neither states a per-cell pixel width, deliberately:
  those are machine-local in exactly the way `header-widths.spec.ts` records, so
  a number belongs only where a test reproduces it and everything else is prose
  about mechanism.

- `npx tsc --noEmit` also checks `.next/types/**/*.ts` and
  `.next/dev/types/**/*.ts` (see `tsconfig.json`). `next build` rewrites only
  the first and `next dev` only the second, each when it starts. After
  deleting or renaming a route, `tsc` therefore fails on a `types/app/...` file
  in either directory that "cannot find module" the removed page. That is not
  a source error: run `npm run build` for a stale `.next/types`, restart
  `npm run dev` for a stale `.next/dev/types`, or delete both before treating
  it as one. CI never sees it because each run starts from a clean checkout.

- Text contrast on a flat surface here is a nominal check: `body` is flat
  `#ffffff` and the light panels are flat tokens (`sand`, `clay`,
  `--surface-muted`), so the colour behind a run of text is the token's. That
  is recent. Until the white background landed, `body` painted a tan gradient
  with two radial glows, no ancestor carried an opaque `backgroundColor`, and
  `sand` was near but not equal to any given pixel, so every ratio recorded
  before it was measured off the rendered page. Surfaces that still paint a
  gradient or a photo (the home hero, the CTA banner card) still need that
  measurement: hide every glyph with `* { color: transparent !important }`,
  re-screenshot, and scan the whole box behind each run of text for the pixel
  that MINIMISES the ratio, which for dark type on a light surface is the
  darkest one, not the lightest. The `Rank and certification` list on
  `/coaches` was sized that way on the old gradient; its tightest runs
  measured 5.52:1 (bronze rank line) and 5.98:1 (bronze group headings)
  against AA's 4.5:1, and bronze on flat white is 6.79:1.

- A `.display` heading is one long word away from scrolling the whole page
  sideways, and no test on this site sees it until one is written for that
  page. `/announcements` did it at every width from 300 to 439px and again
  from 640 to 658px, because ANNOUNCEMENTS has no break opportunity of its
  own. The fix is a soft hyphen in the word (`&shy;` in the JSX), not a
  smaller type step: it costs nothing until the word does not fit, so it
  needs no measured pixel constant, and `hyphens: manual` being the CSS
  default means it breaks the same way in every browser. `hyphens: auto` is
  not an alternative - it does nothing in a browser carrying no hyphenation
  dictionary, which headless Chromium is - and `overflow-wrap: break-word`
  breaks mid-syllable with no hyphen drawn. `app/announcements/page.tsx`
  holds the reasoning and the measurements.
  Guard such a heading with the scrollWidth/clientWidth relation, which is
  platform-independent, and NOT with `toHaveText`: Playwright normalises
  U+00AD away, so `toHaveText('Announce\u00ADments')` passes just as happily
  on the unhyphenated word. Read `textContent` raw instead. Chromium strips
  U+00AD from the accessible name too, which is what keeps `getByRole` name
  lookups working - and is why only the raw read can fail.
  `tests/e2e/public-pages.spec.ts` owns both guards.

- A dialog's key handling must not be bound to the dialog element. A handler
  there only runs while focus is inside it, and focus is not guaranteed to be:
  `tabIndex={0}` on an overlay means a click on non-focusable content inside it
  lands on the overlay ROOT, because Chrome gives such a click to the nearest
  focusable ancestor - and a trap built from `querySelectorAll`, which returns
  descendants only, does not list that root. The flyer lightbox shipped exactly
  that pair. Clicking the flyer (the one click in the overlay that deliberately
  does not close it) left focus on the root, which was neither the trap's first
  stop nor its last, so Tab fell through to the browser and one Shift+Tab put
  focus on the card behind an opaque scrim - where Escape, bound to the
  overlay, reached nothing and the lightbox could not be closed from the
  keyboard at all. Listen on the document for as long as the dialog is open,
  and wrap the trap from any position that is not one of its own stops, not
  only from its first and last. `components/AnnouncementFlyerGallery.tsx` is
  the worked example; `tests/e2e/announcement-lightbox.spec.ts` owns the
  reproduction and drives it with a real keyboard, which is the only place the
  fall-through shows - jsdom does not model that focus rule, so a component
  test has to place focus on the root itself.
  Move that focus synchronously as well. The same lightbox opened with
  `requestAnimationFrame(() => close.focus())` inside a `useEffect`, which
  leaves a whole frame in which the dialog is in the DOM, opaque and
  `aria-modal`, with focus still behind it; and because that grab is
  unconditional it then overrides whatever moved focus during the frame. React
  runs the mutation phase and layout effects in one synchronous block, so a
  `useLayoutEffect` with a direct `.focus()` cannot be caught half-done by a
  paint, a keystroke or a test's DOM read. The scroll lock belongs in the same
  place for the same reason. The `useLayoutEffect` docblock in
  `components/AnnouncementFlyerGallery.tsx` owns the measured window and the
  mechanism, and issue #44 the full record of which tests flaked and how. The
  wrong turn is worth carrying here: both flaking tests shared the
  `waitForHydration` beforeEach so the shared wait looked like the cause, but
  all six tests in that file share it and only two ever flaked - what failing
  tests have in common is a candidate, not a finding, until it also explains
  why their neighbours pass.
  Any e2e that reaches for `focus()` or `keyboard.press()` must first wait for
  hydration. Neither carries an actionability check, so against `next dev` a
  press can land before React has attached the handler and is swallowed with
  nothing to retry. `waitForHydration` in `tests/fixtures/hydration.ts` is the
  shared wait.
  An overlay must also be portalled out of the page content it is written
  in. `main { isolation: isolate }` in `app/globals.css` makes `<main>` a
  stacking context, so a z-index inside it is only ever compared with its
  siblings there and the whole of `<main>` paints as one layer beneath the
  header, which is `sticky top-0 z-40` at the root. The lightbox declared
  `z-[100]` and was painted under the header regardless: its Close button
  sat inside the header's box, and `document.elementFromPoint` at that
  button's centre returned the `<header>` at a desktop width and the
  header's "Toggle menu" button at 390px. Escape and a backdrop click still
  closed it, so the only symptom was one inert control. Raising the number
  cannot help - 100 and 40 are never compared - and dropping the `isolation`
  would fix one overlay by letting every page's content compete with the
  header site-wide. `createPortal` to `document.body` is the fix, and it
  also survives a future ancestor growing a `transform`, `filter` or
  `will-change`. Nothing that reads the DOM can see this: the control is
  present, visible, enabled, correctly named and at the right coordinates,
  and only the pixel is wrong, so guard it with `document.elementFromPoint`
  at the control's own centre rather than any DOM assertion - and guard it
  at both Playwright projects, because the covering element differs across
  `min-[1100px]` exactly as the header's own contents do. The portal
  docblock in `components/AnnouncementFlyerGallery.tsx` and the "pointer"
  block in `tests/e2e/announcement-lightbox.spec.ts` own the mechanism, and
  issue #46 the record.

- The npm the lockfile is written with is pinned, because without a pin any
  npm rewrites `package-lock.json` into its own format, and one already did:
  commit `a55222b` (2026-08-03) stripped `libc` from all 24 platform-specific
  optional dependencies and left a stray `dev: true`, both restored here from
  `6a982e4`. `libc` marks which C library a prebuilt binary targets, which is
  how npm tells a glibc artifact from a musl one.
  The floor for writing `libc` is npm 11.11.0. That number was measured rather
  than assumed - bisected by regenerating this lockfile from scratch with each
  release - and v24.14.1 is the first Node release of any line that bundles a
  compliant npm, which is why `.nvmrc` pins that exact version and not a bare
  `24`, whose earlier releases all bundle a below-floor npm. The pin stops at
  the newest 11.x because npm 12 requires Node
  `^22.22.2 || ^24.15.0 || >=26.0.0` and cannot run on the Node 20 that
  `.github/workflows/quality.yml` uses, so raising the npm pin past 11 means
  raising CI's Node first.
  Corepack, not the Node version, is what supplies the pinned npm, and
  `corepack enable` on its own does not: it links yarn and pnpm and writes no
  npm shim at all. It has to be `corepack enable npm`, which the workflow runs
  before installing and `README.md` tells a contributor to run before
  `npm install`. `engines.npm` states the floor, and `NPM_CONFIG_ENGINE_STRICT`
  on the CI job - deliberately not a committed `.npmrc` - is what enforces it.
  `engines.node` is deliberately absent, and re-adding any range, bounded or
  not, is the one change this fix must not make: it takes precedence over the
  Vercel dashboard's Node setting, and this repository deploys a live site and
  has no `vercel.json`, so a range here would move the production runtime as a
  side effect of a lockfile fix. This dependency tree's real Node floor is
  `>=20.19.0`, and `.nvmrc` is where it is expressed, because `.nvmrc` only
  advises version managers and overrides nothing on Vercel.
  Note that `libc` does not heal on its own. npm reuses locked metadata, so no
  version re-adds it on a plain `npm install` - the pinned npm 11.19.1 left
  b2f2045's stripped lockfile stripped - and it stays that way until restored
  by hand. That is why there are two CI guards and why neither subsumes the
  other: the lockfile-drift step in `.github/workflows/quality.yml` catches a
  good lockfile being CHANGED, and `tests/unit/lockfileMetadata.test.ts`
  catches a damaged one being INTRODUCED, which drift cannot see because an
  already-stripped lockfile is a fixed point it passes green over. Those two
  files own the detail.

## Maintaining this file

Keep this file for knowledge useful to almost every future agent session in this project.
Do not repeat what the codebase already shows; point to the authoritative file or command instead.
Prefer rewriting or pruning existing entries over appending new ones.
When updating this file, preserve this bar for all agents and keep entries concise.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
