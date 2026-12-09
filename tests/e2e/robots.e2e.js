import { expect, test } from '@playwright/test';

import { createContent, createUser, setTabCoins } from './database';

test.describe('Content page', () => {
  // `pendingUntil`: the pull request that makes the case pass, after which it stops being `fixme`.
  for (const [tabcoins, robots, pendingUntil] of [
    [1, 'index follow'],
    [-2, 'noindex, nofollow', '#2093'],
  ]) {
    const declareTest = pendingUntil ? test.fixme : test;

    declareTest(`renders robots "${robots}" for ${tabcoins} TabCoins`, async ({ request }) => {
      const owner = await createUser();
      const content = await createContent({ ownerId: owner.id });
      await setTabCoins(content.id, tabcoins);

      const html = await (await request.get(`/${owner.username}/${content.slug}`)).text();

      expect(html).toContain(`<meta name="robots" content="${robots}"`);
    });
  }
});
