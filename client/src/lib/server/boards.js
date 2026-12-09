const globalForBoards = globalThis;

export async function ensureBoardPinsTable(db) {
  if (globalForBoards.__arteryBoardPinsReady) return;
  await db.raw(`
    CREATE TABLE IF NOT EXISTS board_pins (
      id SERIAL PRIMARY KEY,
      board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      pin_id INTEGER NOT NULL REFERENCES pins(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (board_id, pin_id)
    )
  `);
  globalForBoards.__arteryBoardPinsReady = true;
}
