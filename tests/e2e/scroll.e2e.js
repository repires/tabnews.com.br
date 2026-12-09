import { expect, test } from '@playwright/test';

import { createContent, createUser } from './database';

test.describe('Content page', () => {
  // Pending until #2081 is merged: the Next.js router leaves the reload at the top.
  test.fixme('keeps the scroll position when reloaded', async ({ page }) => {
    const owner = await createUser();
    const body = Array.from({ length: 120 }, (_, i) => `## Seção ${i}\n\nParágrafo ${i} para rolar a página.`).join(
      '\n\n',
    );
    const content = await createContent({ ownerId: owner.id, title: 'Publicação longa', body });

    await page.goto(`/${owner.username}/${content.slug}`);
    await page.evaluate(() => window.scrollTo(0, 3000));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(3000);

    await page.reload();

    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(3000);
  });
});
