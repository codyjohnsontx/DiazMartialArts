# Research: which way of building emails fits this site

Findings as of 2026-12-20. Every source in the list at the end was read on that date. Statements
marked **Measured** come from running the tools in a clean throwaway install, not from
documentation. Statements marked **Not verified** could not be confirmed from a primary source and
should be treated as open.

## The question

Which way of building the school's emails fits this site: React Email, MJML, or hand-built HTML
tables?

The owner asked for React Email and TypeScript by name. So the real question is whether that choice
holds up against the two alternatives, and what its known limits are. Three constraints shape the
answer:

- How the school sends email today is unknown, so the result must be a finished file that works with
  any sending tool.
- Nothing paid.
- The site's automated checks run on Node 20, and they refuse to install any package that says it
  needs a newer Node.

Some terms used below:

- **Email client**: the program a person reads mail in (Gmail, Outlook, Apple Mail).
- **Rendering**: how a client turns the email's HTML into what the reader sees. Clients differ far
  more than web browsers do.
- **Inline styles**: styling written directly on each element. Many clients ignore or strip styling
  written anywhere else, so email tools copy styles onto every element.
- **Plain-text part**: a text-only copy of the message sent alongside the HTML one. Some readers and
  some spam filters rely on it.
- **Design tokens**: the site's named colours, fonts and spacing values.

## Answer in brief

**React Email holds up. Recommend it, used in its simplest form: write each email as a TypeScript
component, then export a finished static HTML file and a plain-text file that can be pasted or
uploaded into any sending tool.**

Why it wins here:

- It is the only one of the three that is written in TypeScript, which is what the owner asked for,
  and the only one that can import the site's colour values directly so the two cannot drift apart.
- It is the only tool option that installs cleanly under the site's current Node 20 checks.
  **Measured**: the current MJML release fails that install.
- It produces both the static HTML file and the plain-text file with one built-in command, with no
  account and no sending service involved. **Measured.**

The main trade-off: **React Email moves fast and is run by a company that sells an email sending
service.** It shipped 75 releases in the last 12 months and has had a new major version roughly
every 5 to 8 months, the most recent of which retired its older package names. That is manageable by
pinning one exact version, but it is a real upkeep cost that hand-built HTML does not have.

Two things no build approach can fix, so they are limits of email itself rather than of this choice:

- **Dark mode cannot be designed for Gmail.** Gmail strips the dark-mode styling every tool
  produces.
- **Classic Outlook on Windows is supported by Microsoft until at least 2029**, and it is the client
  with the weakest rendering. Emails must stay simple enough to survive it.

## Comparison at a glance

| Criterion                              | React Email                                               | MJML                                                       | Hand-built tables                                |
| -------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------ |
| Authoring language                     | TypeScript components (TSX)                               | Its own XML-like markup (`.mjml`)                          | Raw HTML                                         |
| Gmail, Apple Mail, new Outlook         | Good: table layout, inline styles                         | Good: table layout, inline styles                          | As good as the author                            |
| Classic Outlook (Windows)              | Works; fewer Outlook-specific fallbacks than MJML         | Strongest: adds Outlook-only fallback layout automatically | Only if the author writes the fallbacks by hand  |
| Dark mode help                         | `dark:` classes become a dark-mode style block (measured) | None built in; hand-written style block                    | None; hand-written style block                   |
| Plain-text output                      | Built in (measured)                                       | None; needs a second package                               | None; write it by hand or add a package          |
| Static file, any sender                | Yes, `email export` (measured)                            | Yes, `mjml in -o out.html` (measured)                      | Yes, it already is one                           |
| Installs on Node 20 with strict checks | **Yes (measured)**                                        | **No, latest 5.4.1 fails (measured)**                      | Yes, nothing to install                          |
| Shares the site's colour values        | Yes, direct import (measured, with one caveat)            | No, values copied into markup                              | No, values copied by hand                        |
| Added install weight in this site      | +36 MB, +75 packages (preview tool: +352 MB more)         | +44 MB, +226 packages                                      | 0 (or +3 MB for a text converter)                |
| Licence                                | MIT                                                       | MIT                                                        | Not applicable                                   |
| Latest release                         | 6.11.21, 2026-12-16                                       | 5.4.1, 2026-09-10                                          | Not applicable                                   |
| Upkeep risk                            | Fast release pace, vendor-run                             | Next major needs Node 22                                   | No tool to go stale, all client quirks are yours |

## Rendering support by client

### What the clients do, whatever tool is used

These are facts about the clients. They apply equally to all three approaches.

**Gmail (web and mobile apps).** Google's own developer page says Gmail accepts inline styles and a
`<style>` block in the `<head>`, with limits: the style blocks cannot exceed 16,384 characters in
total, one syntax error discards the whole block, and `<link>`, `@import` and `@font-face` rules are
removed. For non-Google accounts read in the Gmail mobile app (for example a work mailbox added to
the app), and when a message is printed, replied to or forwarded, Gmail keeps only inline styles.
Google's advice is to put essential layout and text styles inline. [S1]

**Apple Mail (macOS and iOS).** The most capable of the three. The community-maintained Can I email
data set shows it supporting style blocks, media queries, web fonts, rounded corners and background
images. [S2]

**Classic Outlook for Windows.** Microsoft's own 2006 reference states that Outlook 2007 "uses the
HTML parsing and rendering engine from Microsoft Office Word 2007 to display HTML message bodies",
and lists what that engine does not support, including `float`, `position`, `background-image`,
`max-width` and `text-shadow`. [S3] The Can I email data for Outlook on Windows through version 2019
agrees: no media queries, no rounded corners, no `rem` units, padding only on table cells, font
weights collapsed to normal or bold. [S2] **Not verified**: no current official Microsoft page was
found stating that today's classic Outlook builds still use the Word engine. Microsoft Q&A answers
say so, but those are community answers.

**New Outlook for Windows and Outlook on the web.** Microsoft describes the new Outlook as "a native
application, based on WebView2" where "the experience is provided by Outlook on the web". [S4] So it
renders like a web browser, not like Word. Can I email has no row for the new Outlook; its
Outlook.com row is the closest stand-in, which is an inference, not a tested result.

### Microsoft's timeline for classic Outlook

From Microsoft's page "Stages of migration to new Outlook for Windows", last updated by Microsoft on
2026-12-04 [S5]:

- **Stage 1, opt-in (current).** New Outlook is off by default and people can switch to it and back.
- **Stage 2, opt-out.** "Beginning in March 2027, Microsoft recommends that administrators begin
  using the admin-controlled migration policy" to make new Outlook the default, with people still
  able to switch back. Microsoft says it "won't automatically migrate users".
- **Stage 3, cutover.** No date is given. Administrators get "at least 12 months of notice".
- **End of support.** "Existing installations of classic Outlook through perpetual and subscription
  licensing will continue to be supported until at least 2029." The same sentence appears in
  Microsoft's 2024 announcement. [S6]

What this means: Microsoft has published no date for retiring the Word rendering engine as such. The
engine goes when classic Outlook goes, and classic Outlook is supported until at least 2029. Any
email built now must still survive it.

### How each approach copes

**React Email.** Its components output nested tables with inline styles, which is the structure all
the clients above accept. **Measured**: a sample email exported to a table layout with every style
inlined, and its button carried Outlook-specific padding workarounds (`mso-padding-alt`,
`mso-text-raise`). Its documentation says all components were tested in Gmail, Apple Mail, Outlook,
Yahoo Mail, HEY and Superhuman, without saying which Outlook. [S7] One limit seen in the measured
output: the content column is capped with `max-width`, and there is no Outlook-only fallback table
around it. Can I email records `max-width` as unsupported in Outlook 2007 to 2016 and as working on
tables in Outlook 2019. [S2] So the column may stretch wide in older classic Outlook versions.

**MJML.** Built specifically for this problem. **Measured**: the same sample compiled to HTML
containing six Outlook-only conditional blocks that give classic Outlook a fixed-width table to
follow. Its documentation claims it is "responsive by design on most-popular email clients, even
Outlook". [S8] Its per-component compatibility tables were last updated 2025-09-26, against an MJML
version later than 4.16.1. [S9] Neither tool draws rounded button corners in classic Outlook;
buttons appear square there.

**Hand-built tables.** Can match either tool, but only if the author writes every workaround by
hand, including the Outlook-only blocks. Nothing checks the result.

## Dark mode

### What the clients do

- **Gmail.** Google's page is explicit: Gmail "doesn't support custom CSS dark-mode rules". It
  removes `prefers-color-scheme` rules and the `color-scheme` CSS property. In the Android and iOS
  apps, dark theme automatically recolours the email, darkening light backgrounds and lightening
  dark text. On the web, the Gmail interface goes dark but email bodies stay on a light background.
  The one control an author has: a `<meta name="color-scheme" content="light only">` tag keeps the
  email light in the mobile apps for Google accounts. [S1]
- **Apple Mail.** Apple's WebKit team says Mail auto-darkens simple messages, and that a rich
  message stays light unless it declares `color-scheme: light dark`, in which case the email's own
  dark styling is used. `light only` tells Mail not to transform it. [S10] [S11] Can I email shows
  the dark-mode media query supported from macOS 12.4 and iOS 13. [S2]
- **Outlook.** Microsoft's support page says that in dark mode "the reading pane has a dark
  background", and a reader can switch a message back to its original look with a sun/moon button.
  Classic Outlook has a "Never change the message background color" setting and new Outlook has a
  "Light Reading Pane" option. Those are reader settings, not something the sender controls. [S12]
  Can I email shows the dark-mode media query unsupported in classic Outlook on Windows and
  supported in Outlook.com, Outlook for iOS, and Outlook for Android since 2023. [S2]

So a custom dark design reaches Apple Mail and the web-based Outlooks only. Gmail and classic
Outlook recolour the email themselves or leave it light, which means the light design has to stay
readable when a client inverts it.

### What each approach offers

- **React Email.** No dark-mode page in its documentation. [S13] **Measured**: inside its Tailwind
  helper, `dark:` classes become a `@media (prefers-color-scheme:dark)` style block in the head,
  which is the form Apple Mail and Outlook.com understand. Without the helper, the same block can be
  written by hand in the email's head.
- **MJML.** No dark-mode feature in its documentation. [S8] **Measured**: a hand-written media query
  in an `mj-style` block and a `color-scheme` meta tag in an `mj-raw` block both reach the output.
- **Hand-built.** Write the same style block and meta tag directly.

All three end up emitting the same thing. Only React Email generates it from a short class name.

## Plain-text output

- **React Email.** Built in. `email export --plainText` writes a `.txt` file per email, and in code
  `toPlainText(html)` converts rendered HTML. [S14] [S15] **Measured**: the sample produced clean
  text with the heading, body, button label and link address, and an element marked
  `data-skip-in-text="true"` was left out. The older `render(..., { plainText: true })` option still
  works (measured) but the project's changelog marks it deprecated in favour of `toPlainText`. [S16]
- **MJML.** None. Its documentation does not mention plain text [S8], and the command-line help
  lists no such option (measured). A second package is needed. **Measured**: `html-to-text` run over
  MJML's output gave usable text. That is the same converter React Email uses internally.
- **Hand-built.** None. Write the text version by hand, or add `html-to-text`.

Hand-writing the text version is reasonable for a handful of emails, but it is a second copy of the
wording that can fall out of step with the HTML.

## A finished static file, independent of the sending tool

All three can produce one.

- **React Email.** The `email export` command writes plain HTML files of the emails into an output
  folder, with options for the folder, pretty-printing and plain text. [S14] **Measured**: it wrote
  `sample.html` and `sample.txt` with no account, no key and no network service. The tool also has
  optional commands for its maintainer's own sending service; they were not needed or used.
- **MJML.** `mjml input.mjml -o output.html`. [S8] **Measured.**
- **Hand-built.** The file is the source.

Two cautions apply to every approach. Google notes that pasting HTML into Gmail's compose window
removes the `<head>` and style blocks, so the file must go through a tool that sends it as real
HTML. [S1] And any value that changes per recipient (a first name, a class time) is fixed at export
time, so a static file needs the sending tool's own placeholder syntax written into the text.

## Fit with this repository

The site runs Next.js 16.5.1, React 19.3.1, TypeScript 5.8.2 and Tailwind 3.4.17, with npm pinned to
11.19.1. Its checks run on Node 20 with npm's strict engine setting on, which makes an install fail
if any package declares it needs a different Node.

### React Email

- **React 19**: supported. The package accepts `react` and `react-dom`
  `^18.0 || ^19.0 || ^19.0.0-rc`. [S17] **Measured**: rendering ran on React 19.3.1.
- **Node 20**: supported. `react-email` and `@react-email/render` both declare `node >=20.19.0`.
  [S17] **Measured**: on Node 20.20.2 with npm 11.19.1 and strict engine checks, both a fresh
  install and a clean lockfile install into a copy of this site's dependency list succeeded, and
  `email export` ran.
- **TypeScript**: templates are `.tsx` files and type-checked cleanly under TypeScript 5.8.2
  (measured).
- **Tailwind**: this is the one mismatch. React Email's Tailwind helper is built on **Tailwind 4**
  (`tailwindcss ^4.1.18`; 4.3.5 was installed). [S17] The site uses 3.4.17. **Measured**: both
  versions install side by side, the site's stays at the top level and version 4 sits privately
  inside `react-email`. Since React Email 5.0 the helper requires Tailwind 4. [S15] The older
  standalone package, `@react-email/tailwind` 2.0.7, has the same `tailwindcss ^4.1.18` requirement
  and is now marked deprecated on npm. [S17] So email templates would use Tailwind 4 class behaviour
  while the site uses Tailwind 3 behaviour.
- **Preview tool**: the live preview is a separate package, `@react-email/ui`. **Measured**:
  `email dev` refuses to start without it, while `email export` does not need it. It depends on its
  own exact copy of Next.js (16.5.0) [S17], so installing it puts a second Next.js beside the site's
  16.5.1. Its default port is 3000 [S14], the same as the site's own dev server, so it would need
  `--port`.
- **Not verified**: a full `next build` of the site with `react-email` installed was not run.

### MJML

- **Node 20: fails the site's install check. Measured.** With strict engine checks on Node 20.20.2,
  installing `mjml@5.4.1` stops with an unsupported-engine error on `nopt@10.0.1`, a package three
  levels down (`mjml-core` needs `js-beautify ^2.0.3`, which needs `nopt ^10.0.1`, which requires
  Node `^22.22.2 || ^24.15.0 || >=26.0.0`). [S18] `mjml@5.4.0` fails the same way on a different
  package. `mjml@4.18.0`, the last release of the previous major version, installs.
- With strict checks off, MJML 5.4.1 does install and run on Node 20 (measured). But the site turns
  strict checks on deliberately, so using MJML would mean weakening that check, forcing an older
  sub-package, or staying on the previous major version. The MJML 6 pre-release states "Node.js 22
  or later is required". [S19]
- **TypeScript and React**: MJML templates are not TypeScript. A third-party package,
  `@faire/mjml-react` 4.0.1, lets MJML be written as React components and accepts React 19 and MJML
  5 [S20], but it stacks a second tool on one that already fails the Node check. Not measured.

### Hand-built tables

Nothing to install, so nothing to conflict. It also uses none of the site's tooling: no TypeScript,
no type checking, no shared values.

## Sharing the site's design tokens

What the site has today (read from the repository):

- **Colours** in `tailwind.config.ts`: `ink #101214`, `ember #B42318`, `sand #F4F4F5`,
  `bronze #8A4B10`, `gold #D4A017`, `charcoal #1A1F26`, `clay #E4E4E7`.
- **Surface and text values** in `app/globals.css` as CSS variables, for example
  `--text-primary: #101214`. The page background is flat white.
- **Font** in `app/layout.tsx`: Manrope, weights 400 to 800, loaded through `next/font`, which
  serves the font file from the site itself.
- **Button shape** in `components/Button.tsx`: fully rounded, `ember` fill, white bold text, 13px or
  14px type.

### Colours: yes with React Email, by a small shared module

**Measured**, three ways:

1. Importing the site's whole `tailwind.config.ts` into an email **renders correctly but fails the
   type check**, because the site's config is typed for Tailwind 3 and the email helper expects
   Tailwind 4's type.
2. Pulling only `theme.extend.colors` out of that config fails the type check for the same reason.
3. Moving the seven colours into a plain TypeScript object that both `tailwind.config.ts` and the
   email import **passes the type check and renders correctly**.

So the colours can have one home that feeds both the site and the emails, at the cost of a small
change to `tailwind.config.ts`. That is a decision for the owner, noted below.

With MJML or hand-built HTML the hex values are typed into the markup. MJML's `mj-attributes` block
at least keeps them in one place per file. [S8] Neither can import from TypeScript without extra
build scripting.

CSS variables do not carry over under any approach: Can I email shows CSS variables unsupported in
Gmail and Outlook. [S2] Emails need the literal hex values.

### Spacing and shadows: only loosely

Email layout is tables with pixel padding. `rem` units are unsupported in classic Outlook [S2],
which is why React Email ships a `pixelBasedPreset` that converts them to pixels. [S21] Box shadows
are unsupported in Gmail on the web and classic Outlook [S2], so the site's shadow tokens should
simply be left out of emails.

### The web font: mostly not

- Google's page states Gmail removes `@font-face` rules. [S1]
- Can I email shows web fonts working in Apple Mail, not in Gmail, not in Outlook.com, and only
  partly in classic Outlook, where a declared web font can make text fall back to Times New Roman
  unless an Outlook-specific fallback is named. [S2]

So Manrope would appear only for Apple Mail readers. Everyone else sees the fallback font, which
should be chosen deliberately (for example Helvetica or Arial). React Email's `Font` component takes
a fallback list and warns that "not all email clients supports web fonts" [S22]; **measured**, its
output includes the Outlook-specific fallback (`mso-font-alt`). One obstacle: `next/font` serves
Manrope at an address generated by the build, so an email could not point at it. Using Manrope in
email would need a stable public copy of the font file.

## Maintenance health

|                                           | React Email                                                                | MJML                                                                |
| ----------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Maintainer                                | Resend, an email sending company ("Brought to you by Resend") [S7]         | Created by Mailjet, an email sending company [S23]                  |
| Latest stable                             | 6.11.21 on 2026-12-16 [S17]                                                | 5.4.1 on 2026-09-10 [S18]                                           |
| Stable releases, last 12 months           | 75 [S17]                                                                   | 9 [S18]                                                             |
| Major versions                            | 2.0 Jan 2024, 3.0 Aug 2024, 4.0 Mar 2025, 5.0 Nov 2025, 6.0 Apr 2026 [S17] | 4.0 Feb 2018, 5.0 Apr 2026, 6.0 in alpha since Oct 2026 [S18] [S19] |
| Open issues / open pull requests          | 14 / 39 [S24]                                                              | 42 / 27 [S25]                                                       |
| Issues opened and closed since 2026-09-20 | 61 opened, 51 closed [S24]                                                 | 10 opened, 13 closed [S25]                                          |
| GitHub stars                              | about 20,100 [S24]                                                         | about 18,300 [S25]                                                  |

**React Email, recent breaking changes** [S15] [S26]:

- **6.0 (2026-04-16)**: everything moved into the single `react-email` package. The release notes
  say the older split packages would be deprecated. **Measured on npm**: `@react-email/components`,
  `@react-email/tailwind` and `@react-email/preview-server` now carry a deprecation notice. The
  preview tool was renamed `@react-email/ui`. Any tutorial that installs `@react-email/components`
  is out of date.
- **5.0 (2025-11-07)**: the Tailwind helper moved to Tailwind 4, and `renderAsync` was removed.

**React Email, signals to weigh:**

- The pace is high: several releases a month. Issues are being closed at about the rate they are
  opened, which is healthy, but each upgrade is a chance for output to change.
- The Tailwind helper is a recurring source of bugs. Recent reports include shadow utilities
  producing colour functions that made Gmail drop an element's whole style (issue 3950, closed), and
  responsive border and shadow classes not rendering (issue 3995, open, confirmed). [S27] [S28]
- The documentation's changelog page stops at 2026-04-16 while releases continue; the GitHub release
  list is the current record. [S16] [S24]

**MJML, signals to weigh:**

- Slower and steadier, with a ten-year history. But 5.0 was its first major version in eight years
  and 6.0 followed in alpha within six months, bringing changed defaults (font size, fallback fonts,
  markup structure) and the Node 22 requirement. [S19] [S29]
- Node 20 itself reached end of life on 2026-04-30 according to the Node.js release schedule [S30],
  which is why tools are dropping it. That affects the site's checks whatever is decided here.

## Exact dependency list and measured weight

Two measurements were taken for each option, both by a clean throwaway install outside the
repository: **(a)** into an empty project, and **(b)** into a copy of this site's exact dependency
list, which shows the true added cost because shared packages are not counted twice. Sizes are for
macOS on Apple silicon; packages that ship a different binary per platform will differ slightly on
the Linux check runner. Measurement (b) used npm 10 on Node 22; the Node 20 results above used the
site's pinned npm 11.19.1.

### Option A: React Email

| Package                                        | Version | Role                               | Peer requirements                                          | Node          | Licence |
| ---------------------------------------------- | ------- | ---------------------------------- | ---------------------------------------------------------- | ------------- | ------- |
| `react-email`                                  | 6.11.21 | Components, render, export command | `react` and `react-dom` `^18.0 \|\| ^19.0 \|\| ^19.0.0-rc` | `>=20.19.0`   | MIT     |
| `@react-email/ui` (optional, development only) | 6.11.21 | Live preview in a browser          | none declared                                              | none declared | MIT     |

Already in the site and reused: `react` 19.3.1, `react-dom` 19.3.1, `prettier` 3.5.3, `esbuild`
0.28.2. Brought in underneath: `@react-email/render` 2.3.2, `tailwindcss` 4.3.5 (private copy),
`html-to-text` 10.0.1, and the preview's `next` 16.5.0.

| Measurement                                                 | Packages | Size    |
| ----------------------------------------------------------- | -------- | ------- |
| (a) Empty project: `react-email` + `react` + `react-dom`    | 109      | 70 MB   |
| (a) Same plus `@react-email/ui`                             | 130      | 468 MB  |
| (b) Added to this site: `react-email`                       | +75      | +36 MB  |
| (b) Added to this site: `react-email` and `@react-email/ui` | +80      | +388 MB |

Almost all of the preview tool's weight is its own copy of Next.js.

### Option B: MJML

| Package        | Version | Role                           | Peer requirements | Node                                                                             | Licence |
| -------------- | ------- | ------------------------------ | ----------------- | -------------------------------------------------------------------------------- | ------- |
| `mjml`         | 5.4.1   | Compiler and command-line tool | none              | none declared, but a sub-package requires `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` | MIT     |
| `html-to-text` | 10.0.1  | Plain-text version             | none              | `>=20.19.0`                                                                      | MIT     |

| Measurement                                     | Packages | Size   |
| ----------------------------------------------- | -------- | ------ |
| (a) Empty project: `mjml`                       | 234      | 55 MB  |
| (a) Empty project: `mjml` + `html-to-text`      | 241      | 56 MB  |
| (b) Added to this site: `mjml` + `html-to-text` | +226     | +44 MB |

### Option C: hand-built tables

No package is required. Optional helpers:

| Package        | Version | Role                                   | Node        | Licence | Measured (a)                            |
| -------------- | ------- | -------------------------------------- | ----------- | ------- | --------------------------------------- |
| `html-to-text` | 10.0.1  | Plain-text version                     | `>=20.19.0` | MIT     | 14 packages, 3 MB                       |
| `juice`        | 11.1.1  | Copies a style block onto each element | `>=18.17`   | MIT     | with `html-to-text`: 42 packages, 12 MB |

The current `juice` (12.2.9) requires Node `>=22.12.0` and fails the Node 20 install check
(measured), so only the previous major version is usable today. [S31]

## Known limits and risks of the recommended option

1. **Version churn.** Pin `react-email` to one exact version and treat upgrades as deliberate work
   with the exported HTML compared before and after. A saved copy of each exported email makes any
   change in output visible.
2. **Vendor direction.** The maintainer sells sending. The export path needs none of their services
   today (measured), but that is their choice to keep.
3. **Tailwind 4 beside Tailwind 3.** If the Tailwind helper is used, the same class name can behave
   differently in an email than on the site, the config types do not match, and the helper is where
   most recent bugs are. It does not support multi-class selectors such as `space-*` and does not
   inline `hover:` styles. [S21]
4. **Classic Outlook is weaker than with MJML.** No Outlook-only layout fallback is generated.
   Layouts should stay single-column and simple, and be checked in a real classic Outlook before the
   first send.
5. **No client testing exists yet.** Nothing here tested a real inbox. Tool output looking right in
   a browser preview is not evidence it looks right in Outlook or Gmail. Free checking means sending
   to real accounts the school already has.
6. **Dark mode is partial and the brand font will not show for most readers.** Both are client
   limits described above, not something a tool choice changes.
7. **The preview tool is heavy** (+352 MB and a second Next.js). It is optional. The export command
   alone is enough to produce files, and those can be opened in a browser.
8. **Node 20 is past end of life.** React Email supports it today (`>=20.19.0`), but its recent
   major versions changed what it requires (5.0 moved to Tailwind 4, 6.0 changed the package names).
   A future release may drop Node 20, as the MJML 6 pre-release and `juice` 12 already have.

## Open questions for the owner

1. **Approve the new dependency?** `react-email` 6.11.21, MIT, +36 MB and +75 packages.
   Recommendation: yes.
2. **Install the preview tool too?** `@react-email/ui`, +352 MB and a second copy of Next.js,
   development only. Recommendation: start without it; add it only if exporting and opening the file
   proves too slow.
3. **Tailwind helper or plain styles?** Recommendation: plain inline styles fed from the shared
   colour values, with a small hand-written dark-mode block. That avoids running Tailwind 4 beside
   the site's Tailwind 3 and sidesteps the helper's bugs, at the cost of wordier templates. Revisit
   if the site itself moves to Tailwind 4.
4. **Move the colour values into a shared module?** A small edit to `tailwind.config.ts` so the site
   and the emails read one list. Recommendation: yes; the alternative is two copies of each value.
5. **How does the school send email today, and does that tool accept an uploaded HTML file plus a
   plain-text version?** This decides the placeholder syntax and whether a static file is enough.
6. **Which emails, and are they one-to-many announcements or one-to-one messages?** Announcements
   raise questions such as how people unsubscribe, which the sending tool answers, not the template.
7. **Dark mode: design for it, or opt out?** A `color-scheme` value of `light only` keeps the email
   light in Apple Mail and the Gmail mobile apps. Recommendation: a simple dark variant for Apple
   Mail and the web Outlooks, and a light design robust enough to survive Gmail's recolouring.
8. **Manrope in email?** It would reach Apple Mail readers only and needs a stable public font file.
   Recommendation: skip it and pick a deliberate fallback.
9. **Who checks real inboxes before the first send, and in which clients?** At minimum Gmail on the
   web, Gmail on a phone, Apple Mail on an iPhone, and one Outlook.
10. **Should exported HTML files be committed to the repository?** Committing them makes every
    change reviewable; not committing keeps generated files out of history.

## Sources

All read 2026-12-20.

- [S1] Google, "CSS support" for Gmail (Google Workspace developer documentation):
  https://developers.google.com/workspace/gmail/design/css
- [S2] Can I email, community-maintained data set of email client support, data file last updated
  2026-09-16: https://www.caniemail.com/api/data.json (feature pages under
  https://www.caniemail.com/features/). Not an official source for any client.
- [S3] Microsoft, "Word 2007 HTML and CSS Rendering Capabilities in Outlook 2007 (Part 1 of 2)",
  August 2006:
  https://learn.microsoft.com/en-us/previous-versions/office/developer/office-2007/aa338201(v=office.12)
- [S4] Microsoft Learn, "Overview of the new Outlook for Windows", updated 2026-09-11:
  https://learn.microsoft.com/en-us/microsoft-365-apps/outlook/overview-new-outlook-windows
- [S5] Microsoft Learn, "Stages of migration to new Outlook for Windows", updated 2026-12-04:
  https://learn.microsoft.com/en-us/microsoft-365-apps/outlook/get-started/guide-product-availability
- [S6] Microsoft Tech Community, Outlook blog, "The new Outlook for Windows is ready when you are",
  2024-08-01:
  https://techcommunity.microsoft.com/blog/outlook/built-for-today-designed-for-the-future---the-new-outlook-for-windows-is-ready-w/4205635
- [S7] React Email documentation, introduction: https://react.email/docs/introduction
- [S8] MJML documentation: https://documentation.mjml.io/
- [S9] MJML compatibility tables: https://mjml.io/compatibility and
  https://mjml.io/compatibility/mj-button
- [S10] WebKit blog (Apple), "Dark Mode Support in WebKit", 2019-05-07:
  https://webkit.org/blog/8840/dark-mode-support-in-webkit/
- [S11] Apple, WWDC 2019 session 511, "Supporting Dark Mode in Your Web Content":
  https://developer.apple.com/videos/play/wwdc2019/511/
- [S12] Microsoft Support, "Dark Mode in Outlook":
  https://support.microsoft.com/en-us/office/dark-mode-in-outlook-3e2446e0-9a7b-4189-9af9-57fb94d02ae3
- [S13] React Email documentation index (no dark-mode page listed):
  https://react.email/docs/llms.txt
- [S14] React Email documentation, CLI: https://react.email/docs/cli and render utility:
  https://react.email/docs/utilities/render
- [S15] React Email documentation, "Updating React Email":
  https://react.email/docs/getting-started/updating-react-email and manual setup:
  https://react.email/docs/getting-started/manual-setup
- [S16] React Email documentation, changelog: https://react.email/docs/changelog
- [S17] npm registry records for `react-email`, `@react-email/render`, `@react-email/ui`,
  `@react-email/components`, `@react-email/tailwind`, `@react-email/preview-server` (versions,
  dates, engines, peer dependencies, deprecation notices): https://www.npmjs.com/package/react-email
- [S18] npm registry records for `mjml`, `mjml-core`, `js-beautify`, `nopt`:
  https://www.npmjs.com/package/mjml and https://www.npmjs.com/package/nopt
- [S19] MJML release v6.0.0-alpha.1 and the pull request that raised its Node floor:
  https://github.com/mjmlio/mjml/releases/tag/v6.0.0-alpha.1 and
  https://github.com/mjmlio/mjml/pull/3141
- [S20] npm registry record for `@faire/mjml-react`: https://www.npmjs.com/package/@faire/mjml-react
- [S21] React Email documentation, Tailwind component: https://react.email/docs/components/tailwind
- [S22] React Email documentation, Font component: https://react.email/docs/components/font
- [S23] MJML repository README: https://github.com/mjmlio/mjml
- [S24] React Email repository, releases and issue counts: https://github.com/resend/react-email
- [S25] MJML repository, releases and issue counts: https://github.com/mjmlio/mjml/releases and
  https://github.com/mjmlio/mjml/issues
- [S26] React Email release 6.0.0:
  https://github.com/resend/react-email/releases/tag/react-email%406.0.0
- [S27] React Email issue 3950: https://github.com/resend/react-email/issues/3950
- [S28] React Email issue 3995: https://github.com/resend/react-email/issues/3995
- [S29] MJML release v5.0.0: https://github.com/mjmlio/mjml/releases/tag/v5.0.0
- [S30] Node.js release schedule: https://github.com/nodejs/Release/blob/main/schedule.json
- [S31] npm registry records for `juice` and `html-to-text`: https://www.npmjs.com/package/juice and
  https://www.npmjs.com/package/html-to-text
