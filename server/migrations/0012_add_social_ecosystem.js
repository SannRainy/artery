// server/migrations/0012_add_social_ecosystem.js
exports.up = async function (knex) {
  await knex.raw(`
    ALTER TABLE pin_comments
    ADD COLUMN IF NOT EXISTS parent_id INTEGER NULL REFERENCES pin_comments(id) ON DELETE CASCADE
  `);

  await knex.raw(`
    CREATE TABLE IF NOT EXISTS comment_likes (
      id SERIAL PRIMARY KEY,
      comment_id INTEGER NOT NULL REFERENCES pin_comments(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (comment_id, user_id)
    )
  `);

  await knex.raw(`
    CREATE TABLE IF NOT EXISTS pin_reposts (
      id SERIAL PRIMARY KEY,
      pin_id INTEGER NOT NULL REFERENCES pins(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      quote_text VARCHAR(280) DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (pin_id, user_id)
    )
  `);

  await knex.raw(`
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
};

exports.down = async function (knex) {
  await knex.raw('DROP TABLE IF EXISTS reports');
  await knex.raw('DROP TABLE IF EXISTS pin_reposts');
  await knex.raw('DROP TABLE IF EXISTS comment_likes');
  await knex.raw('ALTER TABLE pin_comments DROP COLUMN IF EXISTS parent_id');
};
