// server/migrations/0011_add_board_pins_and_privacy.js
exports.up = async function (knex) {
  await knex.raw(`
    CREATE TABLE IF NOT EXISTS board_pins (
      id SERIAL PRIMARY KEY,
      board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      pin_id INTEGER NOT NULL REFERENCES pins(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (board_id, pin_id)
    )
  `);
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_board_pins_board_id ON board_pins (board_id)');
  await knex.raw('CREATE INDEX IF NOT EXISTS idx_board_pins_pin_id ON board_pins (pin_id)');
};

exports.down = async function (knex) {
  await knex.raw('DROP TABLE IF EXISTS board_pins');
};
