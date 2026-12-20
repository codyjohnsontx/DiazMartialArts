// Read-only axe scan of the live site. Every non-GET request is aborted in the
// browser, so nothing here can submit a form or post an analytics beacon.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const axePkg = require('@axe-core/playwright');
const AxeBuilder = axePkg.default ?? axePkg.AxeBuilder;

const ORIGIN = 'https://www.diazmartialarts.com';
const OUT = path.join(__dirname, 'results');
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const ALL_TAGS = [...WCAG_TAGS, 'best-practice'];

const VIEWPORTS = {
  desktop: { width: 1280, height: 720 },
  mobile: { width: 390, height: 844 },
};

const blocked = [];

async function newPage(browser, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.route('**/*', (route) => {
    const request = route.request();
    if (request.method() === 'GET') return route.continue();
    blocked.push(`${request.method()} ${request.url()}`);
    return route.abort();
  });
  return { context, page };
}

async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(700);
}

function slim(results) {
  const pick = (list) =>
    list.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      helpUrl: v.helpUrl,
      tags: v.tags,
      wcag: v.tags.some((t) => WCAG_TAGS.includes(t)),
      nodes: v.nodes.map((n) => ({
        target: n.target,
        html: n.html.slice(0, 300),
        summary: n.failureSummary,
        data: n.any?.[0]?.data ?? n.all?.[0]?.data ?? n.none?.[0]?.data ?? null,
        message: n.any?.[0]?.message ?? n.all?.[0]?.message ?? n.none?.[0]?.message ?? null,
      })),
    }));
  return {
    violations: pick(results.violations),
    incomplete: pick(results.incomplete),
    passes: results.passes.length,
    inapplicable: results.inapplicable.length,
    engine: results.testEngine,
  };
}

async function pageFacts(page) {
  return page.evaluate(() => ({
    title: document.title,
    lang: document.documentElement.getAttribute('lang'),
    h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()),
    headings: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(
      (h) => `${h.tagName.toLowerCase()}: ${h.textContent.trim().slice(0, 60)}`,
    ),
    landmarks: {
      main: document.querySelectorAll('main').length,
      nav: document.querySelectorAll('nav').length,
      header: document.querySelectorAll('header').length,
      footer: document.querySelectorAll('footer').length,
    },
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
}

async function main() {
  const paths = JSON.parse(fs.readFileSync(path.join(__dirname, 'pages.json'), 'utf8'));
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const summary = { startedAt: new Date().toISOString(), pages: [], states: [], reflow: [] };

  for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
    const { context, page } = await newPage(browser, viewport);
    for (const p of paths) {
      const response = await page.goto(ORIGIN + p, { waitUntil: 'load', timeout: 60000 });
      await settle(page);
      const results = await new AxeBuilder({ page }).withTags(ALL_TAGS).analyze();
      const entry = {
        path: p,
        viewport: vpName,
        status: response?.status(),
        url: page.url(),
        facts: await pageFacts(page),
        axe: slim(results),
      };
      summary.pages.push(entry);
      console.log(
        `${vpName} ${p} status=${entry.status} violations=${entry.axe.violations.length} incomplete=${entry.axe.incomplete.length}`,
      );
    }
    await context.close();
  }

  // States that exist only after an interaction. Clicks only, no submit.
  const states = [
    {
      name: 'mobile menu open',
      path: '/',
      viewport: 'mobile',
      act: async (page) => {
        await page.getByRole('button', { name: 'Toggle menu' }).click();
        await page.locator('#mobile-nav').waitFor({ state: 'visible' });
      },
    },
    {
      name: 'FAQ answer expanded',
      path: '/faq',
      viewport: 'desktop',
      act: async (page) => {
        await page.locator('button[aria-expanded="false"]').first().click();
      },
    },
    {
      name: 'flyer lightbox open',
      path: '/announcements',
      viewport: 'desktop',
      act: async (page) => {
        const before = await page.locator('[role="dialog"]').count();
        const card = page.locator('main button').first();
        await card.click();
        await page.locator('[role="dialog"]').waitFor({ state: 'visible', timeout: 10000 });
        return { dialogsBefore: before };
      },
    },
    {
      name: 'flyer lightbox open',
      path: '/announcements',
      viewport: 'mobile',
      act: async (page) => {
        await page.locator('main button').first().click();
        await page.locator('[role="dialog"]').waitFor({ state: 'visible', timeout: 10000 });
      },
    },
    {
      name: 'programs filter applied',
      path: '/programs',
      viewport: 'desktop',
      act: async (page) => {
        await page.locator('button[aria-pressed="false"]').first().click();
        await page.waitForTimeout(500);
      },
    },
    {
      name: 'schedule second day tab selected',
      path: '/schedule',
      viewport: 'mobile',
      act: async (page) => {
        const tabs = page.locator('[role="tab"][aria-selected="false"]');
        if ((await tabs.count()) > 0) await tabs.first().click();
        await page.waitForTimeout(300);
      },
    },
  ];
  for (const state of states) {
    const { context, page } = await newPage(browser, VIEWPORTS[state.viewport]);
    try {
      await page.goto(ORIGIN + state.path, { waitUntil: 'load', timeout: 60000 });
      await settle(page);
      const note = await state.act(page);
      await page.waitForTimeout(500);
      const results = await new AxeBuilder({ page }).withTags(ALL_TAGS).analyze();
      summary.states.push({
        name: state.name,
        path: state.path,
        viewport: state.viewport,
        note: note ?? null,
        axe: slim(results),
      });
      console.log(`state "${state.name}" ${state.viewport} violations=${results.violations.length}`);
    } catch (error) {
      summary.states.push({
        name: state.name,
        path: state.path,
        viewport: state.viewport,
        error: String(error).slice(0, 400),
      });
      console.log(`state "${state.name}" ${state.viewport} ERROR ${String(error).slice(0, 200)}`);
    }
    await context.close();
  }

  // Reflow: WCAG 1.4.10 asks for no two-dimensional scrolling at 320 CSS px.
  {
    const { context, page } = await newPage(browser, { width: 320, height: 640 });
    for (const p of paths) {
      await page.goto(ORIGIN + p, { waitUntil: 'load', timeout: 60000 });
      await settle(page);
      const m = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const wide = [];
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.right > vw + 1) {
            wide.push(
              `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${String(el.className).slice(0, 60)} right=${Math.round(r.right)}`,
            );
          }
        }
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: vw,
          wide: wide.slice(0, 8),
          wideCount: wide.length,
        };
      });
      summary.reflow.push({ path: p, ...m });
      console.log(`320 ${p} scrollWidth=${m.scrollWidth} clientWidth=${m.clientWidth} wide=${m.wideCount}`);
    }
    await context.close();
  }

  summary.blockedNonGet = blocked;
  summary.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 2));
  await browser.close();
  console.log(`blocked non-GET requests: ${blocked.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
