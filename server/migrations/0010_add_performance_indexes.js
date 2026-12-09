// server/migrations/0010_add_performance_indexes.js
exports.up = async function (knex) {
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_pins_created_at ON pins (created_at DESC)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_pins_user_id ON pins (user_id)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_pin_likes_pin_user ON pin_likes (pin_id, user_id)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_pin_comments_pin_created ON pin_comments (pin_id, created_at)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_follows_follower_following ON follows (follower_id, following_id)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_notifications_user_read_created ON notifications (user_id, is_read, created_at DESC)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON messages (conversation_id, created_at)');
};

exports.down = async function (knex) {
  await knex.raw('DROP INDEX IF EXISTS idx_pins_created_at');
  await knex.raw('DROP INDEX IF EXISTS idx_pins_user_id');
  await knex.raw('DROP INDEX IF EXISTS idx_pin_likes_pin_user');
  await knex.raw('DROP INDEX IF EXISTS idx_pin_comments_pin_created');
  await knex.raw('DROP INDEX IF EXISTS idx_follows_follower_following');
  await knex.raw('DROP INDEX IF EXISTS idx_notifications_user_read_created');
  await knex.raw('DROP INDEX IF EXISTS idx_messages_conversation_created');
};
