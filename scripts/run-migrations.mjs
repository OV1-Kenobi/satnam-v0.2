#!/usr/bin/env node
// Satnam v2 migration runner — plain Neon PostgreSQL, fresh-database safe.
//
// Usage: node scripts/run-migrations.mjs <path-to-drop-file>
//   The drop-file contains ONLY the DATABASE_URL-style connection string.
//   It is read once, never printed, and deleted by the caller immediately
//   after use (standing secrets-drop pattern: /home/ov1kn/.hermes/secrets-drop/).
//
// Robustness contract:
//   - Every migration file runs on its OWN connection, so a failed
//     multi-statement file can never leave a shared pg session in the
//     aborted state that used to cascade errors into every later file.
//   - Each file is executed as one multi-statement query (psql-style).
//     Every shipped file carries BEGIN ... COMMIT; if a file's transaction
//     is still open after the file body (should not happen), we COMMIT it;
//     on any error we ROLLBACK and move on to the next file.
//   - The runner continues past failures (isolated per file) so a single
//     pass reports ALL failing files, and exits non-zero if any failed.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client } from 'pg';

export async function runMigrations(dbUrl, migrationsDir, log = console.log) {
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const results = [];
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    const client = new Client({ connectionString: dbUrl });
    const rec = { file, status: 'ok', error: null };
    try {
      await client.connect();
      await client.query(sql);
      // Belt-and-braces: close any transaction the file left open.
      await client.query('COMMIT');
    } catch (e) {
      const msg = String(e.message || e);
      try {
        // If the file failed mid-transaction, roll it back; if no
        // transaction is open, this is a harmless warning.
        await client.query('ROLLBACK');
      } catch {
        /* connection may be unusable; reconnect path is per-file anyway */
      }
      if (/already exists/i.test(msg)) {
        rec.status = 'skip';
        rec.error = msg;
      } else {
        rec.status = 'error';
        rec.error = msg.slice(0, 300);
      }
    } finally {
      try {
        await client.end();
      } catch {
        /* already closed */
      }
    }
    results.push(rec);
  }

  const tables = await listTables(dbUrl);

  let ok = 0,
    skip = 0,
    err = 0;
  for (const r of results) {
    if (r.status === 'ok') {
      ok++;
      log(`MIGRATION OK   : ${r.file}`);
    } else if (r.status === 'skip') {
      skip++;
      log(`MIGRATION SKIP : ${r.file} | ${r.error}`);
    } else {
      err++;
      log(`MIGRATION ERROR: ${r.file} | ${r.error}`);
    }
  }
  log(
    `migrations: files=${files.length} ok=${ok} skipped=${skip} errors=${err}`
  );
  log(`tables_now(${tables.length}): ${tables.join(', ')}`);

  return { results, ok, skip, err, tables };
}

async function listTables(dbUrl) {
  const client = new Client({ connectionString: dbUrl });
  try {
    await client.connect();
    const r = await client.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       ORDER BY table_name`
    );
    return r.rows.map((row) => row.table_name);
  } finally {
    try {
      await client.end();
    } catch {
      /* ignore */
    }
  }
}

// CLI entry: `node scripts/run-migrations.mjs <drop-file>`
const isMain = process.argv[1] && path.basename(process.argv[1]) === 'run-migrations.mjs';
if (isMain) {
  const dropFile = process.argv[2];
  if (!dropFile || !fs.existsSync(dropFile)) {
    console.error('usage: node scripts/run-migrations.mjs <path-to-drop-file-with-connection-string>');
    process.exit(2);
  }
  const dbUrl = fs.readFileSync(dropFile, 'utf8').trim();
  const here = path.dirname(fileURLToPath(import.meta.url));
  const migrationsDir = path.resolve(here, '..', '..', 'database', 'migrations');
  const { err } = await runMigrations(dbUrl, migrationsDir);
  process.exit(err > 0 ? 1 : 0);
}
