/** Shared Playwright waits for React rendering and hydration. No Next.js imports. */

import type { Page } from '@playwright/test';

/**
 * These specs run against `next dev`, where hydration trails the load event.
 * Playwright's actionability checks cover visibility and stability but not
 * whether React has attached a handler yet, so an interaction that arrives
 * first is swallowed with nothing to retry - which is how `pressing Enter on
 * toggle opens menu` flaked in CI, `focus()` and `keyboard.press()` having no
 * actionability check at all. React tags each host node it hydrates with its
 * own `__react*` keys, so their arrival on a node is the moment its handlers
 * exist.
 */
export async function waitForHydration(page: Page, selector: string) {
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      return Boolean(el && Object.keys(el).some((key) => key.startsWith('__react')));
    },
    selector,
    { polling: 'raf' },
  );
}

export async function waitForMenuToggleHydration(page: Page) {
  await waitForHydration(page, 'button[aria-label="Toggle menu"]');
}

/**
 * Waits for the page's own content to replace the root app/loading.tsx
 * fallback. Under `next dev` a page streams in after that fallback has painted,
 * and React 19 holds a streamed Suspense boundary back for about 300ms after
 * the previous reveal (until 2.3s when it lands just after the 2s mark). Until
 * then the content sits in a hidden node appended to <body>, outside <main>, so
 * a `main` locator counts nothing, an unscoped one finds the hidden copy, and a
 * layout measurement reads zeros or passes vacuously. A production build
 * reveals these pages before first paint, so only the dev server needs this.
 */
export async function waitForPageContent(page: Page) {
  await page.locator('main h1').first().waitFor();
}
