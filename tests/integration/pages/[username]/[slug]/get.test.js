import orchestrator from 'tests/orchestrator.js';

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.dropAllTables();
  await orchestrator.runPendingMigrations();
});

describe('GET /[username]/[slug]', () => {
  describe('Meta tag "robots"', () => {
    test.each([
      ['positive', 1, 'index follow'],
      ['zero', 0, 'index follow'],
      ['negative', -2, 'noindex, nofollow'],
    ])('Content with %s TabCoins (%i) should have "%s"', async (_, tabcoins, robots) => {
      const owner = await orchestrator.createUser();
      const content = await orchestrator.createContent({
        owner_id: owner.id,
        title: `Conteúdo com saldo ${tabcoins}`,
        status: 'published',
      });

      await orchestrator.createRate(content, tabcoins);

      const response = await fetch(`${orchestrator.webserverUrl}/${owner.username}/${content.slug}`);
      const html = await response.text();

      expect.soft(response.status).toBe(200);
      expect(html).toContain(`<meta name="robots" content="${robots}"`);
    });
  });
});
