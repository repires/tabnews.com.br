import { expect, test } from '@playwright/test';

import { createContent, createUser, uniqueName } from './database';

const firstTitleOnPage = () => document.querySelector('article a')?.textContent.trim();

test.describe('Pagination of the recent contents', () => {
  test.skip(({ isMobile }) => isMobile, 'The page-level cache does not depend on the viewport');

  // Pending until #2084 is merged: the outdated snapshot shows up before the current list.
  test.fixme('opens the next page without showing its outdated list first', async ({ browser, page }) => {
    const owner = await createUser();
    const run = uniqueName('');

    for (let i = 0; i < 35; i++) {
      await createContent({
        ownerId: owner.id,
        title: `Publicação antiga ${run} ${i}`,
        publishedAt: new Date(Date.now() - i * 60_000),
      });
    }

    // Both pages go into the ISR cache before the list changes.
    const warmUp = await browser.newPage();
    await warmUp.goto('/recentes/pagina/1');
    await warmUp.goto('/recentes/pagina/2');
    await warmUp.close();
    await page.waitForTimeout(1_500);

    for (let i = 0; i < 5; i++) {
      await createContent({ ownerId: owner.id, title: `Publicação nova ${run} ${i}` });
    }

    await page.waitForTimeout(1_500);
    await page.goto('/recentes/pagina/1');
    await page.waitForTimeout(3_000); // the reader stays on the first page for a while

    const firstPageTitle = await page.evaluate(firstTitleOnPage);

    await page
      .getByRole('link', { name: /Próxim/ })
      .first()
      .click();
    await page.waitForURL('**/recentes/pagina/2');

    // Every frame drawn on the second page, until it settles.
    const firstTitlesSeen = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const seen = [];
          const record = () => {
            seen.push(document.querySelector('article a')?.textContent.trim());
            if (seen.length < 180) requestAnimationFrame(record);
            else resolve(seen);
          };
          record();
        }),
    );

    // The first page stays on screen until the second one renders; any other title drawn before the
    // final one comes from an outdated snapshot of the second page.
    const secondPageTitles = [...new Set(firstTitlesSeen)].filter((title) => title !== firstPageTitle);

    expect(secondPageTitles).toHaveLength(1);
    expect(secondPageTitles[0]).toBe(await page.evaluate(firstTitleOnPage));
  });
});
