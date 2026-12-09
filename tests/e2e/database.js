import { randomUUID } from 'node:crypto';
import { Client } from 'pg';

// The suite runs against `next start`, outside the Vitest orchestrator, so it writes what each
// scenario needs straight to the database, with names that never collide between runs.
const passwordHash = '$2a$04$v0hvAu/y6pJ17LzeCfcKG.rDStO9x5ficm2HTLZIfeDBG8oR/uQXi'; // "password"

export const password = 'password';

export async function query(text, values = []) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    return (await client.query(text, values)).rows;
  } finally {
    await client.end();
  }
}

export function uniqueName(prefix) {
  return `${prefix}${randomUUID().replaceAll('-', '').slice(0, 12)}`;
}

export async function createUser() {
  const username = uniqueName('e2e');
  const [user] = await query(
    `INSERT INTO users (username, email, password, features)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [
      username,
      `${username}@example.com`,
      passwordHash,
      ['create:session', 'read:session', 'create:content', 'create:content:text_root', 'update:content'],
    ],
  );

  return user;
}

export async function createContent({ ownerId, title = 'Publicação', body = 'Corpo.', publishedAt = new Date() }) {
  const [content] = await query(
    `INSERT INTO contents (owner_id, slug, title, body, status, published_at, created_at, updated_at)
     VALUES ($1, $2, $3, $4, 'published', $5, $5, $5) RETURNING *`,
    [ownerId, uniqueName('e2e-'), title, body, publishedAt],
  );

  return content;
}

export async function setTabCoins(contentId, amount) {
  await query(
    `INSERT INTO content_tabcoin_operations (balance_type, recipient_id, amount, originator_type, originator_id)
     VALUES ($1, $2, $3, 'event', $4)`,
    [amount < 0 ? 'debit' : 'credit', contentId, amount, randomUUID()],
  );
}

export async function logIn(context, user) {
  const response = await context.request.post('/api/v1/sessions', {
    data: { email: user.email, password },
  });

  if (!response.ok()) throw new Error(`Login failed with ${response.status()}`);
}
