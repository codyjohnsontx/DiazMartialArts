// Follow-up to scan.js, read-only. Two things axe cannot settle on its own:
// 1. Contrast it reported as "incomplete" because the text sits on a gradient
//    or a photo. Measured here from pixels: hide every glyph, screenshot the
//    element's box, and find the background pixel that minimises the ratio.
// 2. What the text alternative of each image actually says.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ORIGIN = 'https://www.diazmartialarts.com';
const OUT = path.join(__dirname, 'results');
const VIEWPORTS = { desktop: { width: 1280, height: 720 }, mobile: { width: 390, height: 844 } };

async function main() {
  const summary = JSON.parse(fs.readFileSync(path.join(OUT, 'summary.json'), 'utf8'));
  const paths = JSON.parse(fs.readFileSync(path.join(__dirname, 'pages.json'), 'utf8'));
  const browser = await chromium.launch();
  const out = { contrast: [], images: [] };

  const helper = await (await browser.newContext()).newPage();
  const minRatio = (base64, fg) =>
    helper.evaluate(
      async ({ base64, fg }) => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + base64;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, img.width, img.height).data;
        const lin = (v) => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
        let worst = Infinity;
        let worstBg = null;
        let best = 0;
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
          const fr = fg.a * fg.r + (1 - fg.a) * r;
          const fgG = fg.a * fg.g + (1 - fg.a) * g;
          const fb = fg.a * fg.b + (1 - fg.a) * b;
          const l1 = lum(fr, fgG, fb);
          const l2 = lum(r, g, b);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          if (ratio < worst) {
            worst = ratio;
            worstBg = [r, g, b];
          }
          if (ratio > best) best = ratio;
        }
        return { worst, best, worstBg };
      },
      { base64, fg },
    );

  for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
    for (const p of paths) {
      const entry = summary.pages.find((e) => e.path === p && e.viewport === vpName);
      const nodes = [];
      for (const rule of entry.axe.incomplete) {
        if (rule.id !== 'color-contrast') continue;
        for (const n of rule.nodes) {
          if (!/gradient|overlapped/.test(n.message || '')) continue;
          nodes.push(n);
        }
      }
      await page.goto(ORIGIN + p, { waitUntil: 'load', timeout: 60000 });
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(700);

      if (vpName === 'desktop') {
        const images = await page.evaluate(() =>
          [...document.querySelectorAll('img, svg[role="img"], [role="img"]')].map((el) => ({
            tag: el.tagName.toLowerCase(),
            src: (el.currentSrc || el.getAttribute('src') || '').replace(/^.*url=/, '').slice(0, 70),
            alt: el.getAttribute('alt'),
            ariaLabel: el.getAttribute('aria-label'),
            ariaHidden: el.getAttribute('aria-hidden') || el.closest('[aria-hidden="true"]') ? 'true' : null,
            inLink: Boolean(el.closest('a, button')),
            region: el.closest('header') ? 'header' : el.closest('footer') ? 'footer' : 'main',
          })),
        );
        out.images.push({ path: p, images });
      }

      if (nodes.length === 0) continue;
      const facts = [];
      for (const n of nodes) {
        const selector = n.target[n.target.length - 1];
        const fact = await page
          .evaluate((sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            el.scrollIntoView({ block: 'center' });
            const cs = getComputedStyle(el);
            const m = cs.color.match(/rgba?\(([^)]+)\)/);
            const parts = m[1].split(/[ ,/]+/).map(Number);
            // Opacity on the element or an ancestor also thins the text.
            let opacity = 1;
            for (let node = el; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
            const size = parseFloat(cs.fontSize);
            const weight = Number(cs.fontWeight);
            return {
              color: { r: parts[0], g: parts[1], b: parts[2], a: (parts.length > 3 ? parts[3] : 1) * opacity },
              fontSize: size,
              fontWeight: weight,
              large: size >= 24 || (size >= 18.66 && weight >= 700),
              text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 50),
              ownText: [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim().length > 0),
            };
          }, selector)
          .catch(() => null);
        facts.push({ selector, fact, html: n.html });
      }
      await page.addStyleTag({ content: '* { color: transparent !important; text-shadow: none !important; -webkit-text-fill-color: transparent !important; caret-color: transparent !important; }' });
      await page.waitForTimeout(200);
      for (const f of facts) {
        if (!f.fact) continue;
        try {
          const locator = page.locator(f.selector).first();
          await locator.scrollIntoViewIfNeeded();
          const shot = await locator.screenshot({ timeout: 8000 });
          const r = await minRatio(shot.toString('base64'), f.fact.color);
          const need = f.fact.large ? 3 : 4.5;
          out.contrast.push({
            path: p,
            viewport: vpName,
            text: f.fact.text,
            html: f.html.slice(0, 140),
            fontSize: f.fact.fontSize,
            fontWeight: f.fact.fontWeight,
            color: f.fact.color,
            need,
            worst: Number(r.worst.toFixed(2)),
            best: Number(r.best.toFixed(2)),
            worstBg: r.worstBg,
            fails: r.worst < need,
          });
        } catch (error) {
          out.contrast.push({ path: p, viewport: vpName, text: f.fact.text, html: f.html.slice(0, 140), error: String(error).slice(0, 120) });
        }
      }
      console.log(`${vpName} ${p} measured=${facts.length}`);
    }
    await context.close();
  }
  fs.writeFileSync(path.join(OUT, 'measure.json'), JSON.stringify(out, null, 2));
  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
