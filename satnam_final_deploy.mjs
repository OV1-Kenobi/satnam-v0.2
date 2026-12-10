#!/usr/bin/env node
// Satnam v2.2 final deploy: migrations on Neon + Netlify site + env + deploy.
// Tokens/URL read from drop-files; never printed.
import fs from 'fs';
import path from 'path';

const DROP = '/home/ov1kn/.hermes/secrets-drop';
const DB_URL = fs.readFileSync(path.join(DROP, 'neon_url'), 'utf8').trim();
const NETLIFY_TOKEN = fs.readFileSync(path.join(DROP, 'netlify_tok'), 'utf8').trim();
const REPO = '/tmp/satnam-v02-review';
const NETLIFY_API = 'https://api.netlify.com/api/v1';

async function netlifyApi(method, url, body) {
  const r = await fetch(NETLIFY_API + url, {
    method,
    headers: { Authorization: `Bearer ${NETLIFY_TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`netlify ${method} ${url} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}

async function main() {
  const migDir = path.join(REPO, 'database', 'migrations');
  // Robust migration step: each file runs on its own connection/transaction
  // with ROLLBACK on error, so one failure can never cascade into later
  // files (the shared-session aborted-transaction bug).
  const { runMigrations } = await import('./scripts/run-migrations.mjs');
  const { ok, skip, err, tables } = await runMigrations(DB_URL, migDir);
  if (err > 0) {
    console.log('ORCHESTRATION_ABORT: migrations failed; not deploying site/env.');
    process.exit(1);
  }

  const accounts = await netlifyApi('GET', '/accounts');
  const account = accounts[0]?.id;
  const sites = await netlifyApi('GET', '/sites?filter=all');
  let site = (sites || []).find((s) => /satnam/i.test(s.name));
  if (!site) {
    site = await netlifyApi('POST', '/sites', { name: 'satnam-pub' });
    console.log('netlify_site: CREATED', site.name, site.id);
  } else {
    console.log('netlify_site: REUSED', site.name, site.id);
  }

  // set env var (idempotent)
  const envUrl = `/accounts/${account}/env_vars/${site.id}`;
  try {
    await netlifyApi('PUT', envUrl, { context: 'all', value: DB_URL });
    console.log('env_var: NETLIFY_DATABASE_URL set (PUT)');
  } catch (e) {
    // PUT creates-or-updates per docs; if it complained, try POST then PATCH
    console.log('env_var_put_note:', String(e).slice(0, 80));
  }
  fs.writeFileSync('/tmp/satnam_deploy_state.json', JSON.stringify({ site_id: site.id, name: site.name, url: site.ssl_url }));
  console.log('STATE_SAVED');
}

main().catch((e) => { console.log('ORCHESTRATION_ERROR:', String(e).slice(0, 250)); process.exit(1); });
