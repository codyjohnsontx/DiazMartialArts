// Read-only keyboard pass over the live site with real key events. Every
// non-GET request is aborted, Enter is never pressed inside a form field and
// no submit button is ever activated.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const axePkg = require('@axe-core/playwright');
const AxeBuilder = axePkg.default ?? axePkg.AxeBuilder;

const ORIGIN = 'https://www.diazmartialarts.com';
const OUT = path.join(__dirname, 'results');
const SHOTS = path.join(OUT, 'focus');
const ALL_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];
const VIEWPORTS = { desktop: { width: 1280, height: 720 }, mobile: { width: 390, height: 844 } };
const PAGES = [
  '/',
  '/programs',
  '/schedule',
  '/coaches',
  '/announcements',
  '/contact',
  '/faq',
  '/dice',
  '/pricing',
  '/privacy',
  '/programs/brazilian-jiu-jitsu',
];

const blocked = [];

async function open(browser, viewport, p) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.route('**/*', (route) => {
    const request = route.request();
    if (request.method() === 'GET') return route.continue();
    blocked.push(`${request.method()} ${request.url()}`);
    return route.abort();
  });
  await page.goto(ORIGIN + p, { waitUntil: 'load', timeout: 60000 });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(700);
  return { context, page };
}

// Runs in the page: describe the focused element and its focus indicator.
function describeActive() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const parts = m[1].split(/[ ,/]+/).map(Number);
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  };
  // Nearest ancestor (or self) that paints an opaque flat background colour.
  const bgOf = (start) => {
    for (let node = start; node; node = node.parentElement) {
      const s = getComputedStyle(node);
      const c = parse(s.backgroundColor);
      const hasImage = s.backgroundImage && s.backgroundImage !== 'none';
      if (hasImage) return { color: null, image: true, tag: node.tagName.toLowerCase() };
      if (c && c.a >= 0.99) return { color: c, image: false, tag: node.tagName.toLowerCase() };
    }
    return { color: { r: 255, g: 255, b: 255, a: 1 }, image: false, tag: 'canvas' };
  };
  const cx = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
  const cy = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
  const top = document.elementFromPoint(cx, cy);
  const name =
    el.getAttribute('aria-label') ||
    (el.labels && el.labels[0] && el.labels[0].textContent.trim()) ||
    el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60) ||
    el.getAttribute('placeholder') ||
    el.getAttribute('name') ||
    '';
  return {
    tag: el.tagName.toLowerCase(),
    role: el.getAttribute('role'),
    type: el.getAttribute('type'),
    name,
    href: el.getAttribute('href'),
    id: el.id || null,
    region: el.closest('header')
      ? 'header'
      : el.closest('footer')
        ? 'footer'
        : el.closest('[role="dialog"]')
          ? 'dialog'
          : el.closest('main')
            ? 'main'
            : 'other',
    rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
    inViewport: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
    zeroSize: r.width < 1 || r.height < 1,
    focusVisible: el.matches(':focus-visible'),
    outlineStyle: cs.outlineStyle,
    outlineWidth: cs.outlineWidth,
    outlineColor: cs.outlineColor,
    outlineOffset: cs.outlineOffset,
    boxShadow: cs.boxShadow === 'none' ? null : cs.boxShadow.slice(0, 80),
    // The outline is drawn outside the element, so it sits on the parent's surface.
    surround: bgOf(el.parentElement),
    covered: top ? !(el === top || el.contains(top) || top.contains(el)) : null,
    coveredBy: top && !(el === top || el.contains(top) || top.contains(el)) ? top.tagName.toLowerCase() + '.' + String(top.className).slice(0, 50) : null,
    ariaExpanded: el.getAttribute('aria-expanded'),
    ariaPressed: el.getAttribute('aria-pressed'),
    ariaSelected: el.getAttribute('aria-selected'),
    ariaCurrent: el.getAttribute('aria-current'),
    key: el.tagName + '|' + (el.getAttribute('href') || '') + '|' + name + '|' + Math.round(r.left + scrollX) + ',' + Math.round(r.top + scrollY),
  };
}

function focusableInventory() {
  const sel = 'a[href], button, input, select, textarea, summary, [tabindex]';
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const hidden = cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[inert]') || el.closest('[hidden]');
    if (hidden) continue;
    if (!el.checkVisibility || !el.checkVisibility()) continue;
    if (el.disabled) continue;
    if (el.tabIndex < 0) continue;
    const name =
      el.getAttribute('aria-label') ||
      (el.labels && el.labels[0] && el.labels[0].textContent.trim()) ||
      el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60) ||
      el.getAttribute('name') ||
      '';
    out.push(el.tagName + '|' + (el.getAttribute('href') || '') + '|' + name + '|' + Math.round(r.left + scrollX) + ',' + Math.round(r.top + scrollY));
  }
  return out;
}

// Elements that look clickable but cannot take keyboard focus.
function pointerOnlyCandidates() {
  const out = [];
  for (const el of document.querySelectorAll('main *, header *, footer *')) {
    const cs = getComputedStyle(el);
    if (cs.cursor !== 'pointer') continue;
    if (el.closest('a[href], button, input, select, textarea, label, summary, [tabindex]')) continue;
    if (!el.checkVisibility()) continue;
    out.push(el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 60) + ' "' + el.textContent.trim().slice(0, 40) + '"');
  }
  return out.slice(0, 10);
}

async function tabWalk(page, label, shots) {
  const inventory = await page.evaluate(focusableInventory);
  const pointerOnly = await page.evaluate(pointerOnlyCandidates);
  const stops = [];
  const seen = new Set();
  for (let i = 0; i < 220; i += 1) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(describeActive);
    if (!info) break;
    if (seen.has(info.key)) break;
    seen.add(info.key);
    stops.push(info);
    if (shots && shots.includes(i)) {
      await page.screenshot({ path: path.join(SHOTS, `${label}-stop${String(i).padStart(2, '0')}.png`) });
    }
  }
  const reached = new Set(stops.map((s) => s.key));
  return { stops, unreached: inventory.filter((k) => !reached.has(k)), inventoryCount: inventory.length, pointerOnly };
}

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const out = { startedAt: new Date().toISOString(), walks: [], interactions: [], states: [] };

  for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
    for (const p of PAGES) {
      const { context, page } = await open(browser, viewport, p);
      const label = `${vpName}${p.replace(/\//g, '_') || '_home'}`;
      const walk = await tabWalk(page, label, p === '/' || p === '/contact' ? [0, 1, 2, 8, 9, 12, 20, 30, 40] : null);
      out.walks.push({ path: p, viewport: vpName, ...walk });
      console.log(`${vpName} ${p} stops=${walk.stops.length} inventory=${walk.inventoryCount} unreached=${walk.unreached.length} pointerOnly=${walk.pointerOnly.length}`);
      await context.close();
    }
  }

  const record = async (name, viewport, p, fn) => {
    const { context, page } = await open(browser, VIEWPORTS[viewport], p);
    try {
      const result = await fn(page);
      out.interactions.push({ name, viewport, path: p, result });
      console.log(`interaction "${name}" ${viewport}: ${JSON.stringify(result).slice(0, 600)}`);
    } catch (error) {
      out.interactions.push({ name, viewport, path: p, error: String(error).slice(0, 500) });
      console.log(`interaction "${name}" ${viewport} ERROR ${String(error).slice(0, 300)}`);
    }
    await context.close();
  };
  const active = (page) => page.evaluate(describeActive).then((a) => (a ? { tag: a.tag, name: a.name, region: a.region, expanded: a.ariaExpanded, pressed: a.ariaPressed, selected: a.ariaSelected } : null));
  const axe = async (page, name, viewport, p) => {
    const results = await new AxeBuilder({ page }).withTags(ALL_TAGS).analyze();
    out.states.push({
      name,
      viewport,
      path: p,
      violations: results.violations.map((v) => ({ id: v.id, impact: v.impact, tags: v.tags, help: v.help, nodes: v.nodes.map((n) => ({ target: n.target, html: n.html.slice(0, 240), summary: n.failureSummary })) })),
      incomplete: results.incomplete.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.html.slice(0, 200), message: v.nodes[0]?.any?.[0]?.message })),
    });
    return results.violations.map((v) => `${v.id} x${v.nodes.length}`);
  };

  // Skip link.
  for (const vp of ['desktop', 'mobile']) {
    await record('skip link', vp, '/programs', async (page) => {
      await page.keyboard.press('Tab');
      const first = await page.evaluate(describeActive);
      await page.screenshot({ path: path.join(SHOTS, `${vp}-skip-link.png`) });
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      const afterEnter = await active(page);
      const hash = await page.evaluate(() => location.hash);
      await page.keyboard.press('Tab');
      const next = await active(page);
      return { first: { name: first?.name, rect: first?.rect, inViewport: first?.inViewport, zeroSize: first?.zeroSize }, hash, afterEnter, nextTabStop: next };
    });
  }

  // Mobile menu.
  await record('mobile menu', 'mobile', '/', async (page) => {
    const toggle = page.getByRole('button', { name: 'Toggle menu' });
    const hiddenLinksFocusable = await page.evaluate(() => [...document.querySelectorAll('#mobile-nav a')].filter((a) => a.checkVisibility() && a.tabIndex >= 0).length);
    await toggle.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    const expanded = await toggle.getAttribute('aria-expanded');
    const order = [];
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab');
      const a = await active(page);
      order.push(a ? `${a.region}:${a.name}` : 'none');
    }
    const axeOpen = await axe(page, 'mobile menu open', 'mobile', '/');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    const afterEscape = { expanded: await toggle.getAttribute('aria-expanded'), focus: await active(page) };
    // Does the page behind the open menu stay reachable and scrollable?
    return { closedMenuLinksFocusable: hiddenLinksFocusable, expandedAfterEnter: expanded, tabOrderWhileOpen: order, axeOpen, afterEscape };
  });

  // FAQ accordion.
  await record('FAQ accordion', 'desktop', '/faq', async (page) => {
    const button = page.locator('main button[aria-expanded]').first();
    await button.focus();
    const before = await button.getAttribute('aria-expanded');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    const afterEnter = await button.getAttribute('aria-expanded');
    const axeOpen = await axe(page, 'FAQ answer expanded', 'desktop', '/faq');
    const controls = await button.getAttribute('aria-controls');
    const headingWrapped = await button.evaluate((b) => Boolean(b.closest('h1,h2,h3,h4,h5,h6')));
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    const afterSpace = await button.getAttribute('aria-expanded');
    const topicNav = await page.evaluate(() => [...document.querySelectorAll('nav[aria-label="FAQ topics"] *')].filter((e) => e.matches('a,button')).map((e) => `${e.tagName.toLowerCase()} ${e.textContent.trim()} pressed=${e.getAttribute('aria-pressed')} current=${e.getAttribute('aria-current')}`));
    return { before, afterEnter, afterSpace, ariaControls: controls, questionInsideHeading: headingWrapped, axeOpen, topicNav };
  });

  // Schedule day tabs.
  await record('schedule tabs', 'desktop', '/schedule', async (page) => {
    const tabs = page.locator('[role="tab"]');
    const count = await tabs.count();
    const first = tabs.first();
    await first.focus();
    const start = await active(page);
    await page.keyboard.press('ArrowRight');
    const afterArrow = await active(page);
    await page.keyboard.press('Tab');
    const afterTab = await active(page);
    const second = tabs.nth(1);
    await second.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    const secondSelected = await second.getAttribute('aria-selected');
    const structure = await page.evaluate(() => ({
      tabpanels: document.querySelectorAll('[role="tabpanel"]').length,
      tabsWithControls: document.querySelectorAll('[role="tab"][aria-controls]').length,
      tabindexes: [...document.querySelectorAll('[role="tab"]')].map((t) => t.tabIndex),
      names: [...document.querySelectorAll('[role="tab"]')].map((t) => `${t.getAttribute('aria-label')} / visible: ${t.textContent.trim().replace(/\s+/g, ' ')}`),
    }));
    return { count, start, afterArrowRight: afterArrow, afterTab, secondSelectedAfterEnter: secondSelected, structure };
  });

  // Flyer lightbox.
  for (const vp of ['desktop', 'mobile']) {
    await record('flyer lightbox', vp, '/announcements', async (page) => {
      const trigger = page.locator('button[aria-label^="Enlarge"]').first();
      const triggerName = await trigger.getAttribute('aria-label');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await page.locator('[role="dialog"]').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForTimeout(300);
      const focusOnOpen = await active(page);
      const cycle = [];
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press('Tab');
        const a = await active(page);
        cycle.push(a ? `${a.region}:${a.name.slice(0, 30)}` : 'none');
      }
      const axeOpen = await axe(page, 'flyer lightbox open', vp, '/announcements');
      await page.screenshot({ path: path.join(SHOTS, `${vp}-lightbox.png`) });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      const dialogs = await page.locator('[role="dialog"]').count();
      const focusAfterClose = await active(page);
      return { triggerName, focusOnOpen, tabCycle: cycle, axeOpen, dialogsAfterEscape: dialogs, focusAfterClose };
    });
  }

  // Programs filter.
  await record('programs filter', 'desktop', '/programs', async (page) => {
    const button = page.locator('main button[aria-pressed="false"]').first();
    const name = (await button.textContent()).trim();
    await button.focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(600);
    const focus = await active(page);
    const url = page.url();
    const live = await page.evaluate(() => [...document.querySelectorAll('[aria-live], [role="status"], [role="alert"]')].map((e) => `${e.getAttribute('aria-live') || e.getAttribute('role')}: ${e.textContent.trim().slice(0, 60)}`));
    const cards = await page.locator('main a[href^="/programs/"]').count();
    return { pressedFilter: name, focusAfter: focus, url, cardsShown: cards, liveRegions: live };
  });

  // Dice roller.
  await record('dice roller', 'desktop', '/dice', async (page) => {
    const buttons = await page.evaluate(() => [...document.querySelectorAll('main button')].map((b) => `${(b.getAttribute('aria-label') || b.textContent.trim().replace(/\s+/g, ' ')).slice(0, 50)} disabled=${b.disabled} aria-disabled=${b.getAttribute('aria-disabled')}`));
    const statusBefore = await page.locator('main [role="status"]').first().textContent();
    const first = page.locator('main button').first();
    await first.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2500);
    const statusAfter = await page.locator('main [role="status"]').first().textContent();
    const focus = await active(page);
    return { buttons, statusBefore, statusAfter, focusAfter: focus };
  });

  // Contact form: structure only. Nothing is typed, nothing is submitted.
  for (const vp of ['desktop']) {
    await record('contact form structure', vp, '/contact', async (page) => {
      return page.evaluate(() => {
        const form = document.querySelector('main form');
        if (!form) return { form: false };
        const fields = [...form.querySelectorAll('input, select, textarea')].map((el) => ({
          tag: el.tagName.toLowerCase(),
          type: el.getAttribute('type'),
          name: el.getAttribute('name'),
          label: el.labels && el.labels[0] ? el.labels[0].textContent.trim() : null,
          ariaLabel: el.getAttribute('aria-label'),
          required: el.required,
          ariaRequired: el.getAttribute('aria-required'),
          autocomplete: el.getAttribute('autocomplete'),
          describedby: el.getAttribute('aria-describedby'),
          invalid: el.getAttribute('aria-invalid'),
          hidden: el.type === 'hidden' || !el.checkVisibility(),
        }));
        return {
          form: true,
          noValidate: form.noValidate,
          fields,
          buttons: [...form.querySelectorAll('button')].map((b) => `${b.type}: ${b.textContent.trim().slice(0, 40)} pressed=${b.getAttribute('aria-pressed')}`),
          groups: [...form.querySelectorAll('fieldset, [role="group"]')].map((g) => `${g.tagName.toLowerCase()} legend/label=${g.querySelector('legend')?.textContent.trim() || g.getAttribute('aria-label') || g.getAttribute('aria-labelledby')}`),
          live: [...form.querySelectorAll('[aria-live], [role="status"], [role="alert"]')].map((e) => `${e.getAttribute('aria-live') || e.getAttribute('role')}: "${e.textContent.trim().slice(0, 60)}"`),
          requiredMarkers: form.textContent.includes('*') || /required/i.test(form.textContent),
        };
      });
    });
  }

  // Reduced motion: which animations still run with the preference set.
  await record('reduced motion', 'desktop', '/', async (page) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1500);
    return page.evaluate(() => {
      const running = document.getAnimations().filter((a) => a.playState === 'running');
      return {
        runningAnimations: running.length,
        sample: running.slice(0, 6).map((a) => {
          const t = a.effect && a.effect.target;
          return `${a.animationName || a.transitionProperty || a.constructor.name} on ${t ? t.tagName.toLowerCase() + '.' + String(t.className).slice(0, 40) : '?'} duration=${a.effect?.getComputedTiming().duration} timeline=${a.timeline?.constructor.name}`;
        }),
        media: { videos: document.querySelectorAll('video').length, autoplay: document.querySelectorAll('video[autoplay]').length, marquee: document.querySelectorAll('marquee').length },
        scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      };
    });
  });
  await record('motion with no preference', 'desktop', '/', async (page) => {
    await page.waitForTimeout(1500);
    return page.evaluate(() => {
      const all = document.getAnimations();
      return {
        animations: all.length,
        infinite: all.filter((a) => a.effect?.getComputedTiming().iterations === Infinity).length,
        sample: all.slice(0, 8).map((a) => {
          const t = a.effect && a.effect.target;
          return `${a.animationName || a.transitionProperty || a.constructor.name} on ${t ? t.tagName.toLowerCase() + '.' + String(t.className).slice(0, 40) : '?'} state=${a.playState} iterations=${a.effect?.getComputedTiming().iterations} timeline=${a.timeline?.constructor.name}`;
        }),
      };
    });
  });

  out.blockedNonGet = blocked;
  out.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'keyboard.json'), JSON.stringify(out, null, 2));
  await browser.close();
  console.log(`blocked non-GET requests: ${blocked.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
