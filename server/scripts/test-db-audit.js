import { turso } from '../db/turso.js';

async function auditDatabase() {
  console.log('=== SAMSKRUTHI TURSO DATABASE AUDIT ===');
  
  // 1. Connection check
  const ping = await turso.execute("SELECT 1 as alive, datetime('now') as now;");
  console.log('Ping check:', ping.rows[0]);

  // 2. Tables check
  const tablesResult = await turso.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;");
  const tables = tablesResult.rows.map(r => r.name);
  console.log('Tables found (' + tables.length + '):', tables);

  // 3. Row counts for each table
  for (const t of tables) {
    if (t.startsWith('sqlite_') || t.startsWith('_litestream')) continue;
    try {
      const countRes = await turso.execute(`SELECT COUNT(*) as count FROM "${t}";`);
      console.log(`- Table ${t}: ${countRes.rows[0].count} rows`);
    } catch (e) {
      console.log(`- Table ${t}: ERROR reading count (${e.message})`);
    }
  }

  // 4. Test CRUD operations on a dedicated test row
  console.log('\n=== TESTING CRUD ON Turso ===');
  const testId = `test_crud_${Date.now()}`;
  
  // INSERT
  await turso.execute({
    sql: `INSERT INTO users (id, email, username, full_name, password_hash, role, is_verified, created_at)
          VALUES (?, ?, ?, ?, ?, 'Heritage Member', 1, datetime('now'));`,
    args: [testId, `${testId}@example.com`, testId, 'Test User', 'testhash']
  });
  console.log('✓ INSERT: created test user', testId);

  // SELECT
  const sel = await turso.execute({
    sql: 'SELECT id, email, full_name FROM users WHERE id = ?;',
    args: [testId]
  });
  console.log('✓ SELECT: retrieved test user', sel.rows[0]);

  // UPDATE
  await turso.execute({
    sql: 'UPDATE users SET full_name = ? WHERE id = ?;',
    args: ['Updated Test User', testId]
  });
  const sel2 = await turso.execute({
    sql: 'SELECT full_name FROM users WHERE id = ?;',
    args: [testId]
  });
  console.log('✓ UPDATE: updated full_name to', sel2.rows[0].full_name);

  // DELETE
  await turso.execute({
    sql: 'DELETE FROM users WHERE id = ?;',
    args: [testId]
  });
  const sel3 = await turso.execute({
    sql: 'SELECT COUNT(*) as c FROM users WHERE id = ?;',
    args: [testId]
  });
  console.log('✓ DELETE: verified deleted, count =', sel3.rows[0].c);

  console.log('\n=== TURSO DATABASE AUDIT COMPLETED SUCCESSFULLY ===');
}

auditDatabase().catch(err => {
  console.error('DATABASE AUDIT FAILED:', err);
  process.exit(1);
});
