const globalForSocial = globalThis;

export async function ensureSocialTables(db) {
  if (globalForSocial.__arterySocialReady) return;

  await db.raw(`
    ALTER TABLE pin_comments
    ADD COLUMN IF NOT EXISTS parent_id INTEGER NULL REFERENCES pin_comments(id) ON DELETE CASCADE
  `);

  await db.raw(`
    CREATE TABLE IF NOT EXISTS comment_likes (
      id SERIAL PRIMARY KEY,
      comment_id INTEGER NOT NULL REFERENCES pin_comments(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (comment_id, user_id)
    )
  `);

  await db.raw(`
    CREATE TABLE IF NOT EXISTS pin_reposts (
      id SERIAL PRIMARY KEY,
      pin_id INTEGER NOT NULL REFERENCES pins(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      quote_text VARCHAR(280) DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (pin_id, user_id)
    )
  `);

  await db.raw(`
    CREATE TABLE IF NOT EXISTS reports (
      id SERIAL PRIMARY KEY,
      reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_type VARCHAR(20) NOT NULL,
      target_id INTEGER NOT NULL,
      reason VARCHAR(100) NOT NULL,
      details TEXT DEFAULT '',
      status VARCHAR(20) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  globalForSocial.__arterySocialReady = true;
}
