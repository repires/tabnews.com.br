import orchestrator from 'tests/orchestrator.js';
import RequestBuilder from 'tests/request-builder';

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.dropAllTables();
  await orchestrator.runPendingMigrations();
});

describe('GET /[username]/conteudos-salvos/[page]', () => {
  test('Should not show the saved contents of a user to an anonymous visitor', async () => {
    const contentOwner = await orchestrator.createUser();
    const savedContent = await orchestrator.createContent({
      owner_id: contentOwner.id,
      title: 'Conteúdo salvo que só o dono da lista deveria ver',
      body: 'Corpo do conteúdo salvo.',
      status: 'published',
    });

    const favoritesRequestBuilder = new RequestBuilder('/api/v1/favorites');
    const userWithSavedContents = await favoritesRequestBuilder.buildUser({ with: ['update:user'] });
    await favoritesRequestBuilder.setUser(userWithSavedContents);
    favoritesRequestBuilder.buildHeaders();

    const { response: saveResponse } = await favoritesRequestBuilder.post({ content_id: savedContent.id });
    expect(saveResponse.status).toBe(201);

    const response = await fetch(`${orchestrator.webserverUrl}/${userWithSavedContents.username}/conteudos-salvos/1`);
    const html = await response.text();

    expect(html).not.toContain(savedContent.title);
  });
});
