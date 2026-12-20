# Checking email rendering and accessibility without paid tools

Research findings, read and tried on 2026-12-20. Source numbers like [S6] point to the Sources list at the end. Every source was read on 2026-12-20 unless a line says otherwise. "Tried" means it was run that day in a throwaway project outside this repository, on Node 20.20.2 (the same major version CI uses) on macOS.

## The question

The school wants a small set of branded email templates (newsletter, event announcement, schedule change, welcome) that export as plain HTML and plain text. How do we check that those emails render correctly and are accessible without paying for a testing service?

Why this is a real question: an email is not shown by a normal web browser. Each mail program (Gmail, Outlook, Apple Mail) rewrites or ignores parts of the HTML before showing it, and they do not agree with each other. A page that looks right in Chrome can be broken in Outlook. Paid services exist to show screenshots from dozens of real mail programs. This note covers how far free checks can go, and where they stop.

## Answer in brief

No free tool shows what an email looks like in every mail program. A free approach can still catch most mistakes if it is built in layers, where each layer catches a different kind of problem and the last layer is a person looking at real inboxes.

| Layer | What it is | Runs where | What it catches | What it does NOT prove |
| --- | --- | --- | --- | --- |
| 1. Lint against support data | A test feeds the finished HTML to the `caniemail` package, which compares every HTML tag and CSS rule against the public "Can I email" tables | Vitest, every PR | Use of a feature a named client does not support (for example flexbox in classic Outlook) | What the email looks like. The data is a lookup table, partly years old, and knows nothing about how features combine |
| 2. Text snapshots | The rendered HTML and the plain-text version are saved as files in the repo; a test fails when output changes | Vitest, every PR | Any unintended change to markup or wording, on every platform identically | That the saved version was right in the first place |
| 3. Accessibility checks | Simple structural assertions (language, alt text, layout-table roles, font sizes, link text) plus the axe-core engine run on the email in Chromium | Vitest and Playwright, every PR | Missing `lang`, missing alt text, low colour contrast, missing heading, empty links | Whether alt text and link text make sense, how a screen reader reads it inside a mail program, anything a mail program's dark mode does to colours |
| 4. Screenshots (optional) | Playwright photographs the email in Chromium at desktop and 390px widths | Not recommended as a pass/fail gate at first; at most as a picture attached for a human to look at | Gross layout changes in a browser | Anything about Gmail or Outlook. Chromium applies none of their restrictions |
| 5. Manual send to real inboxes | A person sends each template through the real sending service to free test accounts and looks at it on real devices, following a checklist | By hand, before a template is first used and after any layout change | The actual rendering in Gmail, Outlook on the web, new Outlook, Apple Mail, on the devices available | Classic Outlook for Windows (no free route found), clients nobody has a device for |

Recommendation: adopt layers 1, 2, 3 and 5. Skip layer 4 as a gate. This repository deliberately has no screenshot comparisons, because fonts differ between a Mac and the Linux CI runner, and a Chromium picture says nothing about the mail programs anyway. Layers 1 to 3 need two new development packages (named in "Packages a recommendation would add"). Layer 5 needs free accounts and devices, which is a question for the owner.

The gap that stays open without paying: classic Outlook for Windows. It uses Microsoft Word to draw email [S7], it cannot be had for free (it comes with paid licences [S9]), and it is the client most unlike a browser. The free mitigation is to write templates the conservative way (tables for layout, styles written inline) and let layer 1 flag anything classic Outlook is known not to support.

## 1. Client-support data

### Where to look things up

- **Can I email (caniemail.com)** [S1]. Community-maintained support tables for HTML and CSS features in email clients, like "Can I use" for browsers. The site and data are in a public GitHub repository under the MIT licence [S3]. The whole data set is one JSON file at `https://www.caniemail.com/api/data.json` [S2]. Read today it reported API version 1.0.4, last update 2026-09-16, 308 features, and 22 client families (Gmail, Outlook, Apple Mail, Yahoo and others) [S2].
- **Gmail's official CSS page** [S6], last updated 2026-11-24. This is first-party and specific. Key rules it states:
  - Gmail reads `<style>` blocks only from `<head>`, and all style blocks together must stay under 16,384 characters or they are discarded.
  - A CSS syntax error, or newer selector syntax such as `:is()`, discards the entire style block.
  - Gmail removes properties not on its supported list, naming `position`, `flex`, `grid`, `gap`, `box-shadow`, `transform` and CSS variables among them.
  - Gmail removes `@media (prefers-color-scheme: dark)` and says it "doesn't support custom CSS dark-mode rules".
  - In the Gmail mobile app with a non-Google account (IMAP, Exchange), all `<style>` blocks are removed and only inline styles work.
  - Pasting HTML into the Gmail compose window removes `<head>` and `<style>`, so a pasted test is not a valid test.
- **Microsoft's documentation of Outlook's rendering** [S7]. The only first-party reference found is a 2006 Microsoft article stating that Outlook 2007 "uses the HTML parsing and rendering engine from Microsoft Office Word 2007", with lists of what Word supports. Its unsupported list includes `float`, `position`, `background-image`, `max-width`, `min-width` and `display`. No newer first-party reference for the classic desktop app was found. The Can I email data has classic Outlook entries tested up to mid 2024 [S2], and they still show the same style of limits.
- **New Outlook for Windows** is a different program. Microsoft states it is "based on WebView2" and that "the experience is provided by Outlook on the web" [S8]. So it behaves like the Outlook.com website, not like Word.
- **Timeline.** Microsoft's migration page (updated 2026-12-04) says classic Outlook installations "will continue to be supported until at least 2029" [S9]. Press reports of an extension to 2035 exist, but that figure was not found on Microsoft's own page: not verified.
- **Apple Mail.** No first-party Apple page listing Mail's supported HTML and CSS was found. Not verified that one exists. Can I email covers Apple Mail on macOS and iOS [S2].

### How far the data can stand in for a real preview

It answers "does client X support feature Y". It does not answer "what does my email look like". Specific limits, measured from the data file [S2]:

- **Age.** Each feature records when it was last tested. Of 308 features, 89 were last tested in 2019 and only 14 in 2025 or 2026. Mail programs change without notice.
- **No entry for new Outlook for Windows.** The data has `outlook.windows` (classic) and `outlook.outlook-com` (the website). Using the website entry for new Outlook is a reasonable reading of Microsoft's own description [S8], but it is an inference.
- **One feature at a time.** The tables say nothing about combinations, client bugs, images being blocked, long emails being clipped, or what a client's dark mode does to colours.

### A free, scriptable lint for CI: yes

The npm package `caniemail` (MIT licence) takes an HTML string and a list of clients and returns the unsupported and partly supported features it finds [S4]. It is a library, not a command-line tool; the README documents no CLI [S4]. It fits inside an ordinary Vitest test.

Tried on a sample schedule-change email, asking about Gmail, Outlook and Apple Mail:

- It ran in about 11 milliseconds.
- It reported errors such as `display:flex` and `border-radius` for classic Outlook, and `:hover` for Gmail on iOS.
- It is noisy. A plain, conventional email produced 15 different "partial support" warnings for classic Outlook alone (`margin`, `padding`, `width`, `font-size` and so on). A gate should fail on errors and keep the warning list as a reviewed file, so a new warning shows up as a change to review instead of a wall of text.

Version constraint that matters here (all tried):

| Version | Needs Node | Data bundled inside | Result on the same sample |
| --- | --- | --- | --- |
| `caniemail` 1.0.5 | 20.19 or newer | dated 2025-09-09, 302 features | Missed `gap` and the `color-scheme` meta tag |
| `caniemail` 2.0.2 (latest) | 22 or newer | dated 2026-05-13, 307 features | Flagged both |

CI in this repository runs Node 20 with strict engine checking switched on (`NPM_CONFIG_ENGINE_STRICT` in `.github/workflows/quality.yml`) [S31]. Tried: installing `caniemail` 2.0.2 under Node 20 with strict checking fails with `EBADENGINE`. So today only 1.0.5 can be installed, with older data. Node 20 itself reached end of life on 2026-04-30 [S30]; raising CI's Node version is a separate decision, noted under open questions.

Other free lint routes found:

- **Mailpit's HTML check** (section 2) uses the same data and has an API endpoint, so it can be scripted, but it needs a Mailpit server running during the test [S16].
- **`@jsx-email/doiuse-email`** 1.0.4 (published 2024-10) and **`doiuse-email`** 0.4.1 (published 2023-11) run the same check with older code and data [S5]. No reason to prefer them.
- **React Email's preview toolbar** has a compatibility checker built on the same data [S23], but it is an interactive screen for a person, not something documented to run in CI [S23].

## 2. Free previews

### Sending a test to real, free inboxes

This is the only free way to see true rendering. The test must go through the real sending path as a proper HTML message, because pasting HTML into a compose window strips the styles [S6]. How the school sends email today is unknown, so the exact steps cannot be written yet.

| Client | Free way to see it | What you need | Notes |
| --- | --- | --- | --- |
| Gmail on the web | Free Google account in any browser | Nothing else | Dark theme on the web keeps the email body on a light background [S6] |
| Gmail app, iOS and Android | Same account in the free app | A phone of each kind | In dark theme the apps automatically darken light backgrounds and lighten dark text [S6]. Non-Google accounts in the app lose all `<style>` blocks [S6] |
| Outlook on the web | Free Outlook.com account in any browser | Nothing else | |
| New Outlook for Windows | Free app; Microsoft says "No subscription needed" [S10] | A Windows PC | Same experience as Outlook on the web per Microsoft [S8], so the browser is a close stand-in if no Windows PC is available |
| Outlook for Mac | "free to use with your personal Outlook.com, Gmail, iCloud, Yahoo, and IMAP accounts" [S12] | A Mac | Tracked separately from Windows in the support data [S2] |
| Outlook mobile | App for iOS and Android; works with Outlook.com and Gmail accounts [S13] | A phone | That the app is free is not stated on the page read: not verified |
| Classic Outlook for Windows | No free route found | A Windows PC and a paid licence ("perpetual and subscription licensing" [S9]) | The biggest gap. See "Answer in brief" |
| Apple Mail, macOS | Built into the Mac | A Mac | |
| Apple Mail, iOS | Built into iPhone and iPad | A physical device | Apple's iOS Simulator "does not ship with the native Mail or Phone apps", per an Apple support engineer [S15] |

What this leaves unchecked: classic Outlook for Windows; any client nobody on the team owns a device for; older versions of each app; other clients (Yahoo, Samsung Email); and whatever the sending service itself changes in the HTML (link rewriting, added footers), which only shows up when the real service is used.

### Free tiers of testing tools (as listed by each vendor today; none was signed up for)

- **Testi@** has a free plan: 1 user, "2 email clients", "1,000 Email Previews / month" [S18]. Its FAQ says the free account covers "Only Gmail and Yahoo - Chrome", plus six extra previews (including Outlook 2007 and two iPhones) generated "after 24hours for random project" [S18]. It needs an account. This is the only free route found that mentions a classic Outlook screenshot at all, and on the vendor's own description it is delayed and not on demand.
- **Mailtrap Email Sandbox** has a free plan: 50 test emails a month, 1 sandbox, 1 user, with "HTML check, spam analysis, blacklist report" on all plans [S17]. Its HTML check is the same kind of lookup as layer 1: "We collect the data on support for particular rules from Caniemail.com" [S17]. It is not a screenshot service.
- **Parcel** has a free "Community" plan listing HTML problem checking, test sends and accessibility testing; real inbox previews are a paid add-on [S19].
- **Litmus PutsMail**, once a free test-send tool, "has now been retired" [S21].
- **Email on Acid (now Mailgun Inspect)** and **Mailosaur** list free trials only, no free plan [S20][S22].

### Free local SMTP catcher: Mailpit

Mailpit is a free, MIT-licensed program that pretends to be a mail server on your own computer: anything "sent" to it is caught and shown in a web page instead of being delivered [S16]. Latest release v1.35.1 (2026-12-13). It installs with Homebrew (`brew install mailpit`), Docker, or a single downloaded file; it listens on port 1025 for mail and 8025 for its web page [S16].

What it actually tests:

- **That the message is built correctly**: both the HTML part and the plain-text part are present, headers are right, and nothing can reach a real person by accident.
- **HTML check**: scores the HTML against "over 175 HTML and CSS checks" that "map to a test on caniemail.com" [S16]. Same data as layer 1, with the same limits. Its own page says "HTML check does not detect if the original HTML is valid" and "There is also no way to programmatically determine the relevance of a single test to the entire email" [S16].
- **Link check**: tests links and linked images in the message [S16].
- **Spam check**: only if you also run SpamAssassin or Rspamd yourself [S16].
- **Screenshots and a mobile/tablet width toggle**: drawn by your own web browser from the Mailpit page, and they cannot be automated through the API [S16]. They are a browser's view, not a mail program's.

It has a REST API, including `GET /api/v1/message/{id}/html-check` [S16], so the HTML check could run in CI. That means starting an extra server in the workflow for a result the `caniemail` package gives in-process, so it is not the recommended lint route. Mailpit is most useful if the site ever sends email itself and needs a safe local target.

## 3. Local preview while writing a template

- **Open the HTML file in a browser.** Costs nothing and adds nothing. It shows the email under a modern browser engine with full CSS, which is the most forgiving view there is. Good for wording and overall layout; not evidence of client rendering.
- **React Email preview server.** React Email lets a template be written as a React component and turned into HTML and plain text [S23]. Since version 6 (2026-04-16) everything is in one package, `react-email`, and the preview screen is a second package, `@react-email/ui` [S23]. `email dev` starts a local preview that reloads on save; it defaults to port 3000, the same port this site's own dev server uses, so it would need `--port` [S23]. `email export` writes HTML files, or text files with `--plainText` [S23]. The preview has a toolbar with three checks [S23]:
  - Linter: tests every link and image, and checks image alt text.
  - Compatibility: looks up the CSS used against Can I email data, by default for Gmail, Apple Mail, Outlook and Yahoo. Runs locally.
  - Spam score: uses SpamAssassin. The source code shows this check sends the email's HTML and text to `https://react.email/api/check-spam`, a server run by the project's maintainers. Draft content leaves the computer when it runs.
  - Tried: `react-email` 6.11.21 with React 19.3.1 rendered a sample template to HTML and to plain text under Vitest 4.1.12 on Node 20.20.2. The preview server itself was not started.
  - Cost of adoption: `@react-email/ui` is about 49 MB unpacked and brings its own copy of Next.js (16.5.0); `react-email` depends on Tailwind 4 while this site uses Tailwind 3.4 [S5]. Whether those sit comfortably beside the site's own versions was not tested in this repository.
- **MJML.** A separate markup language that compiles to email HTML: `mjml input.mjml -o output.html`, `-w` to watch for changes, `--validate` to check a file [S24]. Current version 5.4.1 [S24]. Live preview comes from an online editor and a VS Code plugin [S24]. Its documentation describes HTML output only; no plain-text output was found, so the text version would need another tool. Not verified that none exists.
- Which authoring tool to use is a separate decision. Layers 1 to 5 work on any finished HTML and text, whichever tool produces them.

### Dark mode simulation limits

A browser (and Playwright) can pretend the system is in dark mode. That switches on only the email's own `@media (prefers-color-scheme: dark)` rules. Tried: with Playwright's dark colour scheme set, the sample's own dark rule applied. Real clients do different things:

- Gmail removes those rules entirely, and its mobile apps recolour the email themselves [S6]. No local tool reproduces Gmail's recolouring.
- Outlook.com adds its own attributes to the email in dark mode instead of simply honouring the rule (note in the Can I email data [S2]).
- Apple Mail honours the rule (Can I email data, last tested 2023 [S2]).

So a local dark-mode preview shows roughly the Apple Mail case and nothing else. React Email's preview has a dark toggle whose own tooltip says it "inverts colors in the preview emulating what email clients do in dark mode" [S23]. That is an approximation written by the tool's authors, not a client. Real dark-mode behaviour needs layer 5.

## 4. CI: snapshots in GitHub Actions with what the repository already has

The repository already runs Vitest (`^4.1.12`) and Playwright (`^1.58.2`; 1.60.0 was the installed version when read) on every PR on an `ubuntu-24.04` runner with Node 20, with two Chromium projects: "Desktop Chrome" and a 390px "Mobile" [S31]. It has no snapshot tests of any kind today [S31].

### Text snapshots with Vitest (recommended)

`toMatchFileSnapshot` compares a string with a named file, so the email's HTML can live in the repo as a real `.html` file and the text version as a `.txt` file that anyone can open and read [S25]. In CI, Vitest does not write snapshots, and "any snapshot mismatches, missing snapshots, and obsolete snapshots fail the run"; `vitest -u` updates them on purpose [S25].

Tried: the HTML and text of a sample template were written as two files on the first run, passed on the second, and failed with `CI=1` when the files were deleted. This works identically on macOS and Linux because it compares text, not pixels.

Three practical points found while trying it:

- **Prettier.** The quality gate runs `prettier --check .` [S31]. The saved HTML file failed that check under this repository's Prettier settings, so the snapshot folder must be added to `.prettierignore` or CI fails for a reason unrelated to email.
- **Test location.** `vitest.config.ts` only picks up `tests/unit/**/*.test.ts` and `tests/components/**/*.test.tsx` [S31]. A test that renders a React component needs the `.tsx` location.
- **Stable output.** Anything that changes per run (today's date, random ids) must be passed in as fixed sample data, or the snapshot fails every day.

Finding from the plain-text output: the converter dropped the logo image entirely, including its alt text, wrote the heading in capitals, and printed the button as its label followed by the address. Reading the `.txt` snapshot in review is how someone notices that information living only in an image is missing from the text version.

### Screenshots with Playwright (possible, not recommended as a gate)

How it works: `page.setContent(html)` loads the email with no web server, `page.emulateMedia({ colorScheme: 'dark' })` sets dark mode, and `expect(page).toHaveScreenshot()` compares a picture with a saved baseline picture [S26]. All three were tried and work on 1.60.0.

The known weakness is that pixels are not the same on different machines. Playwright says so directly: "Browser rendering can vary based on the host OS, version, settings, hardware, power source (battery vs. power adapter), headless mode, and other factors. For consistent screenshots, run tests in the same environment where the baseline screenshots were generated" [S26]. Fonts are the main cause. Playwright therefore puts the platform in the file name. Tried on a Mac: the baselines were named `email-Desktop-darwin.png` and `email-Mobile-darwin.png`. On the Linux runner Playwright looks for `-linux` files instead, so a baseline made on a Mac is never compared in CI, and a missing baseline makes the test fail [S26].

This repository has already met this problem and chose to avoid it. The workflow deliberately skips installing Playwright's extra font packages and notes that "No test rasterises a glyph: the suite asserts on the DOM and has no screenshot comparisons"; and `tests/e2e/header-widths.spec.ts` records text that wrapped on the Linux CI runner while fitting on one line on macOS [S31]. The workflow names Liberation and DejaVu as the runner's Latin fonts [S31], so an email's usual font stack (Arial, Helvetica) would be drawn with different actual fonts on a Mac and on that runner. That last step is an inference; it was not measured.

Options for coping, if screenshots are wanted later:

1. **Baselines made on Linux only, in CI.** A manually started workflow (`workflow_dispatch` [S29]) runs `playwright test --update-snapshots` on the runner and hands back the pictures to commit. Cost: nobody can reproduce a failure on their own Mac, and every intended design change needs that extra round trip.
2. **A container on both sides.** Playwright publishes a Docker image (`mcr.microsoft.com/playwright:v<version>-noble`), and its CI guide says containers give "a consistent environment for e.g. screenshots/visual regression testing across different operating systems" [S26]. The image version must match the installed Playwright version [S26]. The screenshot job in CI would have to run inside the same image, because the image carries fonts the plain runner here deliberately lacks. That is a reading of the workflow's own comments [S31]; it was not tested.
3. **Prefer text snapshots, and treat pictures as something to look at, not to compare.** Save a Chromium picture of each template as a build attachment for a human reviewer, with no pass/fail. Nothing can flake.

Recommendation: option 3 at most. It matches the repository's existing rule, and the next paragraph explains why a gated picture buys little.

**What a Chromium screenshot proves and does not prove.** It proves the HTML lays out as intended in a modern browser engine at two widths. It applies none of Gmail's rewriting (removed properties, the style-block size limit, removed dark-mode rules [S6]), nothing of Word's engine in classic Outlook [S7], no image blocking, and no client dark mode. An email built with flexbox would photograph perfectly in Chromium and fall apart in classic Outlook; layer 1 catches that, a screenshot cannot. A screenshot is a detector of accidental change in a browser. It is not a compatibility test.

Vitest has its own picture comparison (`toMatchScreenshot`), but it runs through Vitest's browser mode, which this repository does not use, and its guide carries the same warning about fonts and operating systems [S25]. Not recommended.

## 5. Email accessibility checks

There is no separate W3C standard for email; the general Web Content Accessibility Guidelines (WCAG) and their documented techniques apply to the HTML, and W3C also documents techniques for plain text. The table lists each check, the source that defines it, and what can automate it. The "axe" column is what the axe-core engine did when tried on a sample email loaded into Playwright's Chromium, with one defect introduced at a time.

| Check | Source | Did axe-core catch it? | Other automation |
| --- | --- | --- | --- |
| `lang` on `<html>` | W3C technique H57, criterion 3.1.1 [S28] | Yes (`html-has-lang`) | |
| `role="presentation"` on layout tables | W3C tables tutorial: "do add `role="presentation"` to the `<table>` element"; failure F46: no `th`, `caption` or `summary` in layout tables [S28] | No. Removing every role produced no violation | Own assertion: every `<table>` has the role |
| Alt text on images | H37; empty `alt=""` for decorative images, H67 [S28] | Yes (`image-alt`) | Whether the words are useful needs a person |
| Colour contrast | Criterion 1.4.3: 4.5:1, or 3:1 for large text (18pt, or 14pt bold) [S28] | Yes (`color-contrast`; grey `#999999` on white was flagged) | Run a second time in dark scheme for the email's own dark rules |
| Heading structure | H42, criterion 1.3.1 [S28] | Partly (`page-has-heading-one`, `heading-order`, `empty-heading`; all "best practice" rules [S27]) | |
| Link text | Criterion 2.4.4; failure F84 names "click here" [S28] | No for vague text: a "Click here" link passed. Yes for a link with no text at all (`link-name`) | Own assertion against a short list of banned phrases, plus review |
| Readable plain text | W3C plain-text techniques T1 (blank line between paragraphs), T2 (lists), T3 (headings) [S28] | Not applicable (not HTML) | The `.txt` file snapshot, read by a person |
| Minimum font size | WCAG sets no minimum; 1.4.4 only requires text to survive 200% zoom [S28]. Microsoft's guidance says "Use a larger font size (11pt or larger)" [S14], about 14.7 CSS pixels | No. 10px body text passed | Own assertion on declared font sizes, with a threshold the owner picks |

### Can axe-core run against an email file in Playwright? Yes

Playwright's own accessibility guide uses the `@axe-core/playwright` package [S26]. Tried with `page.setContent(html)`: it works with no web server and took about two seconds for the whole trial.

Which rules fit an email document:

- With every default rule on, a sample email that was otherwise sound got two violations that are about web pages, not emails: `landmark-one-main` ("Ensure the document has a main landmark") and `region` ("Ensure all page content is contained by landmarks"). Both are tagged "best practice", not WCAG [S27]. An email is shown inside the mail program's own page, which supplies the landmarks, so these two should be disabled. That reasoning is a judgement, not something a source states.
- Limiting the run to WCAG A and AA rules, as Playwright's guide shows with `withTags` [S26], left only the genuine contrast problem.
- `document-title` applies and passed, because the sample had a `<title>`. Whether mail programs use the title was not verified; keeping one costs nothing.

Version constraint: `@axe-core/playwright` 4.14.0 and later require Node 22.12 or newer; 4.13.0 is the last version without that requirement [S5]. Tried: 4.14.1 fails to install under Node 20 with strict engine checking, 4.13.0 installs and runs.

What automation cannot do. Playwright's guide says it plainly: "many accessibility problems can only be discovered through manual testing" [S26]. For email that means: reading the message with a screen reader inside a real mail program, viewing it with images switched off, and zooming to 200%. Those belong on the layer 5 checklist.

First-party email guidance found: Microsoft's "Make your Outlook email accessible to people with disabilities" [S14], which asks for alt text on all visuals, meaningful link text, sufficient contrast, headings in logical order without skipped levels, 11pt or larger sans serif text, and avoiding tables where possible. No equivalent author-facing page from Google or Apple was found: not verified that none exists.

## 6. What the paid services cost (for the trade-off only; out of scope)

Prices read from each vendor's own public pricing page on 2026-12-20, without signing up, starting a trial or submitting a form.

| Service | What it sells | Public price | Free tier | Source |
| --- | --- | --- | --- | --- |
| Litmus (now part of Validity Engage) | Real-client screenshots and more | Not published. `litmus.com/pricing` redirects to a contact-sales form; Validity's pricing page says "Enterprise pricing, built to fit" | None listed. PutsMail retired | [S21] |
| Email on Acid (plans now branded Mailgun Inspect) | Real-client screenshots, "100+ email preview clients & devices" | Basic $99/month (1,000 previews); Premium $199/month (2,000 previews, adds accessibility tests); extra previews $0.15 each; Contract: "Custom pricing" | Free trial only | [S20] |
| Testi@ | Real-client screenshots, "130 email clients" | Pro Testing: 16 GBP per user for 31 days, a single payment (the page markup also carries a 20 USD figure); Internal API: 199 GBP for 31 days | Yes: 2 email clients, 1,000 previews a month | [S18] |
| Mailtrap Email Sandbox | Mail catcher with rule-based HTML check (not screenshots) | Basic $17/month ($168 billed annually); Team $42; Business $123; Enterprise $498 | Yes: 50 test emails a month, HTML check included | [S17] |
| Parcel | Email code editor; inbox previews as an add-on | Pro $29 per user per month; Business $56; previews add-on $49 for the first 500 | Yes ("Community"), without inbox previews | [S19] |
| Mailosaur | Email testing for software teams; previews | Email Previews plan "From $75 per month, billed annually"; as an add-on "from $25 per month" | 14-day trial only | [S22] |

Reading the table: the cheapest way to get real classic Outlook screenshots, if the owner ever wants them, appears to be a single month of Testi@ at 16 GBP, bought when templates are first built or redesigned. That is an observation from listed prices, not a recommendation to buy; the service was not tried.

## Packages a recommendation would add

For layers 1 to 3 (development dependencies only, nothing shipped to visitors):

| Package | Version to pin now | Why that version | Licence | Used for |
| --- | --- | --- | --- | --- |
| `caniemail` | 1.0.5 | Newest that installs on CI's Node 20. Move to 2.x when CI runs Node 22 or newer | MIT | Layer 1 lint |
| `@axe-core/playwright` (brings `axe-core`) | 4.13.0 | Newest that installs on Node 20 | MPL-2.0 | Layer 3 contrast and structure checks |

Nothing new is needed for text snapshots, structural assertions or optional screenshots: Vitest, jsdom and Playwright are already installed [S31].

Not part of this recommendation, listed so nothing is a surprise:

- An authoring tool, decided separately: `react-email` (and `@react-email/ui` for its preview screen), or `mjml` plus a text converter such as `html-to-text` [S5].
- Mailpit, if wanted, is a program installed on a computer, not an npm package.
- Free test accounts (Google, Outlook.com) for layer 5 are accounts, not packages, and need the owner's say-so.

## Suggested manual checklist (layer 5)

Send each template through the real sending service to the test accounts, then on each client available:

1. Layout holds at desktop width and on a phone; nothing overflows sideways.
2. Images load; with images blocked, the alt text still makes sense.
3. Every link goes where it says.
4. Light and dark mode are both readable (Gmail mobile apps and Outlook especially).
5. Text is still usable zoomed to 200%.
6. The plain-text version reads sensibly on its own.
7. A screen reader reads the content in a sensible order, with headings announced.
8. Note which clients were NOT checked, every time, so the gap stays visible.

## Open questions for the owner

1. **How does the school send email today?** The real sending path decides what layer 5 looks like, whether the service rewrites the HTML, and whether it already includes a free test-send or preview feature.
2. **Which devices and accounts are available for manual checks?** In particular: an iPhone, an Android phone, a Windows PC, and whether anyone has a licensed classic Outlook.
3. **Does classic Outlook for Windows matter for this audience?** If yes, and nobody has it, the choice is between accepting that gap (conservative templates plus lint) and a small one-off purchase.
4. **May two development packages be added** (`caniemail`, `@axe-core/playwright`)?
5. **Should CI move off Node 20?** It reached end of life on 2026-04-30 and holds both packages at older versions. This is a wider decision than email.
6. **What minimum font size should the tests enforce?** WCAG gives none; Microsoft suggests 11pt.
7. **Screenshots:** skip entirely, attach for viewing only, or gate with Linux-made baselines?
8. **If React Email is chosen for authoring:** is it acceptable that its preview's spam check sends draft content to the maintainers' server, or should that check simply not be used?
9. **May free test accounts be created** for Gmail and Outlook.com, and who holds the passwords?

## Not verified

- Whether a Microsoft page states classic Outlook support extends to 2035 (press reports only; Microsoft's page says "at least 2029").
- Whether Apple or Google publish author-facing guidance on accessible HTML email, or Apple a list of Mail's supported CSS. None found.
- That the Outlook mobile app is free (the support page read does not state a price).
- The exact size at which Gmail clips a long message. Google's page says only "Keep HTML emails compact to avoid clipping" [S6].
- Anything about the free tiers beyond what vendors list; no account was created.
- Whether MJML can produce plain text.
- Whether `react-email` and `@react-email/ui` install cleanly beside this site's own Next.js and Tailwind versions, and which Node version the production build host uses when installing development packages.
- Whether Playwright's Docker image and the plain CI runner draw the sample fonts identically.
- The length of Email on Acid's free trial, and what Mailtrap's "Device Previews" feature includes.

## Sources

All read 2026-12-20.

- [S1] Can I email, site: https://www.caniemail.com/
- [S2] Can I email, data file (API version 1.0.4, last update 2026-09-16): https://www.caniemail.com/api/data.json
- [S3] Can I email, repository README and MIT licence: https://github.com/hteumeuleu/caniemail
- [S4] `caniemail` npm package, README: https://github.com/shellscape/caniemail
- [S5] npm registry entries (versions, publish dates, Node requirements, dependencies, licences): https://registry.npmjs.org/caniemail , https://registry.npmjs.org/@axe-core%2Fplaywright , https://registry.npmjs.org/axe-core , https://registry.npmjs.org/react-email , https://registry.npmjs.org/@react-email%2Fui , https://registry.npmjs.org/@react-email%2Frender , https://registry.npmjs.org/mjml , https://registry.npmjs.org/html-to-text , https://registry.npmjs.org/vitest , https://registry.npmjs.org/@playwright%2Ftest , https://registry.npmjs.org/doiuse-email , https://registry.npmjs.org/@jsx-email%2Fdoiuse-email
- [S6] Google, "CSS support in HTML emails" (last updated 2026-11-24): https://developers.google.com/workspace/gmail/design/css
- [S7] Microsoft, "Word 2007 HTML and CSS Rendering Capabilities in Outlook 2007 (Part 1 of 2)": https://learn.microsoft.com/en-us/previous-versions/office/developer/office-2007/aa338201(v=office.12)
- [S8] Microsoft Learn, "Overview of the new Outlook for Windows" (updated 2026-09-11): https://learn.microsoft.com/en-us/microsoft-365-apps/outlook/overview-new-outlook
- [S9] Microsoft Learn, "Stages of migration to new Outlook for Windows" (updated 2026-12-04): https://learn.microsoft.com/en-us/microsoft-365-apps/outlook/get-started/guide-product-availability
- [S10] Microsoft Support, "Outlook for Windows: The Future of Mail, Calendar, and People on Windows 11": https://support.microsoft.com/en-us/outlook/outlook-for-windows-the-future-of-mail-calendar-and-people-on-windows-11
- [S11] Microsoft Support, "Getting started with the new Outlook for Windows": https://support.microsoft.com/en-us/office/getting-started-with-the-new-outlook-for-windows-656bb8d9-5a60-49b2-a98b-ba7822bc7627
- [S12] Microsoft Support, "How licensing and access works in Outlook for Mac": https://support.microsoft.com/en-us/outlook/how-licensing-and-access-works-in-outlook-for-mac
- [S13] Microsoft Support, "Outlook for iOS and Android Help": https://support.microsoft.com/en-us/office/outlook-for-ios-and-android-help-cd84214e-a5ac-4e95-9ea3-e07f78d0cde6
- [S14] Microsoft Support, "Make your Outlook email accessible to people with disabilities": https://support.microsoft.com/en-us/office/make-your-outlook-email-accessible-to-people-with-disabilities-71ce71f4-7b15-4b7a-a2e3-cf91721bbacb
- [S15] Apple Developer Forums, reply by an Apple DTS Engineer (Sep 2026): https://developer.apple.com/forums/thread/844361
- [S16] Mailpit: docs home https://mailpit.axllent.org/docs/ ; install https://mailpit.axllent.org/docs/install/ ; HTML check https://mailpit.axllent.org/docs/usage/html-check/ ; screenshots https://mailpit.axllent.org/docs/usage/html-screenshots/ ; repository, licence and release v1.35.1 https://github.com/axllent/mailpit ; API description https://github.com/axllent/mailpit/blob/develop/server/ui/api/v1/openapi.json
- [S17] Mailtrap: pricing https://mailtrap.io/pricing/ ; HTML Check documentation https://docs.mailtrap.io/email-sandbox/testing/html-check
- [S18] Testi@ pricing and FAQ (prices are drawn by script; read from the rendered public page and its markup): https://testi.at/pricing
- [S19] Parcel pricing: https://parcel.io/pricing
- [S20] Email on Acid / Mailgun Inspect pricing: https://www.emailonacid.com/pricing/
- [S21] Litmus: https://www.litmus.com/pricing (redirects to https://www.litmus.com/contact-sales ); Validity pricing https://www.validity.com/pricing/ ; PutsMail retirement notice https://putsmail.com/
- [S22] Mailosaur pricing: https://mailosaur.com/pricing
- [S23] React Email: CLI https://react.email/docs/cli ; render utility https://react.email/docs/utilities/render ; manual setup https://react.email/docs/getting-started/manual-setup ; changelog https://react.email/docs/changelog ; updating guide https://react.email/docs/getting-started/updating-react-email ; version 4 announcement (toolbar) https://resend.com/blog/react-email-4 ; version 5 announcement https://resend.com/blog/react-email-5 ; source of the spam check, default client list and dark toggle https://github.com/resend/react-email/tree/canary/packages/ui/src
- [S24] MJML documentation https://documentation.mjml.io/ ; release v5.4.1 https://github.com/mjmlio/mjml/releases
- [S25] Vitest 4 snapshot guide https://v4.vitest.dev/guide/snapshot ; Vitest visual regression guide https://vitest.dev/guide/browser/visual-regression-testing
- [S26] Playwright: visual comparisons https://playwright.dev/docs/test-snapshots ; test configuration (`snapshotPathTemplate`, `updateSnapshots`) https://playwright.dev/docs/api/class-testconfig ; `toHaveScreenshot` https://playwright.dev/docs/api/class-pageassertions ; `page.setContent` and `page.emulateMedia` https://playwright.dev/docs/api/class-page ; Docker https://playwright.dev/docs/docker ; CI https://playwright.dev/docs/ci ; accessibility testing https://playwright.dev/docs/accessibility-testing
- [S27] axe-core rule descriptions: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
- [S28] W3C WAI: tables tutorial tips https://www.w3.org/WAI/tutorials/tables/tips/ ; F46 https://www.w3.org/WAI/WCAG22/Techniques/failures/F46 ; H57 https://www.w3.org/WAI/WCAG22/Techniques/html/H57 ; H37 https://www.w3.org/WAI/WCAG22/Techniques/html/H37 ; H67 https://www.w3.org/WAI/WCAG22/Techniques/html/H67 ; H42 https://www.w3.org/WAI/WCAG22/Techniques/html/H42 ; contrast 1.4.3 https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html ; resize text 1.4.4 https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html ; link purpose 2.4.4 https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html ; F84 https://www.w3.org/WAI/WCAG22/Techniques/failures/F84 ; plain text T1 https://www.w3.org/WAI/WCAG22/Techniques/text/T1 , T2 https://www.w3.org/WAI/WCAG22/Techniques/text/T2 , T3 https://www.w3.org/WAI/WCAG22/Techniques/text/T3
- [S29] GitHub Docs, "Manually running a workflow": https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow
- [S30] Node.js release schedule: https://github.com/nodejs/Release/blob/main/schedule.json
- [S31] This repository: `.github/workflows/quality.yml`, `playwright.config.ts`, `vitest.config.ts`, `package.json`, `.prettierignore`, `.prettierrc`, `tests/e2e/header-widths.spec.ts`
