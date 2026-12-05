/**
 * Shared Neon PostgreSQL client for Netlify Functions.
 *
 * Uses `@neondatabase/serverless` (HTTP SQL transport) so short-lived
 * serverless invocations never exhaust TCP connection pools and incur zero
 * cold-start TLS/TCP handshakes.
 *
 * Environment resolution (server-side only — never VITE_*):
 *   1. DATABASE_URL          (canonical Neon pooled connection string)
 *   2. NETLIFY_DATABASE_URL  (Netlify Neon integration default)
 *   3. NEON_DATABASE_URL     (explicit Neon fallback)
 *
 * Security invariants:
 * - Fail-closed: `getNeonClient()` throws when no database URL is configured.
 * - `getSharedNeonClient()` returns `null` when unconfigured so helpers with
 *   explicit outage policies (`_lib/nip98-replay.ts` fail-closed on mutating,
 *   `_lib/rate-limit.ts` fail-open) can apply their policy deterministically.
 * - Every SQL identifier (table, column, RPC name, RPC arg) is validated
 *   against `IDENT_RE` before query compilation; every value is bound via
 *   PostgreSQL positional parameters (`$1`, `$2`, ...).
 */

import { neon } from '@neondatabase/serverless';

const IDENT_RE = /^[a-z_][a-z0-9_]*$/i;

export interface DbError {
  message: string;
  code?: string;
  constraint?: string;
  details?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface DbResult<T = any> {
  data: T | null;
  error: DbError | null;
}

export type RawQueryExecutor = (
  sql: string,
  params?: unknown[],
) => Promise<Record<string, unknown>[]>;

export interface NeonClient {
  query: <T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ) => Promise<T[]>;
  from: (table: string) => NeonQueryBuilder;
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<DbResult>;
}

function assertIdent(name: string, kind: string): string {
  const trimmed = name.trim();
  if (!IDENT_RE.test(trimmed)) {
    throw new Error(`Invalid SQL ${kind}: ${JSON.stringify(name)}`);
  }
  return trimmed;
}

function parseColumns(columns: string): string {
  const parts = columns.split(',').map((c) => c.trim()).filter(Boolean);
  if (parts.length === 0) {
    throw new Error('Empty column list');
  }
  return parts
    .map((col) => (col === '*' ? '*' : assertIdent(col, 'column')))
    .join(', ');
}

function normalizeDbError(err: unknown): DbError {
  if (err && typeof err === 'object') {
    const e = err as Record<string, unknown>;
    const message = typeof e.message === 'string' ? e.message : String(err);
    const out: DbError = { message };
    if (typeof e.code === 'string') out.code = e.code;
    if (typeof e.constraint === 'string') out.constraint = e.constraint;
    if (typeof e.detail === 'string') out.details = e.detail;
    return out;
  }
  return { message: String(err) };
}

type FilterOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'is' | 'in';

interface FilterClause {
  col: string;
  op: FilterOp;
  value: unknown;
}

interface OrderClause {
  col: string;
  ascending: boolean;
}

type OpMode = 'select' | 'insert' | 'upsert' | 'update' | 'delete';

export class NeonQueryBuilder implements PromiseLike<DbResult> {
  private readonly table: string;
  private readonly exec: RawQueryExecutor;
  private mode: OpMode = 'select';
  private selectCols = '*';
  private returningCols: string | null = null;
  private payloadRows: Record<string, unknown>[] = [];
  private updateObj: Record<string, unknown> | null = null;
  private onConflictCols: string[] | null = null;
  private readonly filters: FilterClause[] = [];
  private readonly orders: OrderClause[] = [];
  private limitCount: number | null = null;
  private rowMode: 'many' | 'single' | 'maybeSingle' = 'many';

  constructor(table: string, exec: RawQueryExecutor) {
    this.table = assertIdent(table, 'table');
    this.exec = exec;
  }

  select(columns = '*'): this {
    const parsed = parseColumns(columns);
    if (this.mode === 'select') {
      this.selectCols = parsed;
    } else {
      this.returningCols = parsed;
    }
    return this;
  }

  insert(values: Record<string, unknown> | Record<string, unknown>[]): this {
    this.mode = 'insert';
    this.payloadRows = Array.isArray(values) ? values : [values];
    return this;
  }

  upsert(
    values: Record<string, unknown> | Record<string, unknown>[],
    options?: { onConflict?: string },
  ): this {
    this.mode = 'upsert';
    this.payloadRows = Array.isArray(values) ? values : [values];
    if (options?.onConflict) {
      this.onConflictCols = options.onConflict
        .split(',')
        .map((c) => assertIdent(c, 'conflict column'));
    }
    return this;
  }

  update(values: Record<string, unknown>): this {
    this.mode = 'update';
    this.updateObj = values;
    return this;
  }

  delete(): this {
    this.mode = 'delete';
    return this;
  }

  eq(col: string, value: unknown): this {
    this.filters.push({ col: assertIdent(col, 'column'), op: 'eq', value });
    return this;
  }

  neq(col: string, value: unknown): this {
    this.filters.push({ col: assertIdent(col, 'column'), op: 'neq', value });
    return this;
  }

  gt(col: string, value: unknown): this {
    this.filters.push({ col: assertIdent(col, 'column'), op: 'gt', value });
    return this;
  }

  gte(col: string, value: unknown): this {
    this.filters.push({ col: assertIdent(col, 'column'), op: 'gte', value });
    return this;
  }

  lt(col: string, value: unknown): this {
    this.filters.push({ col: assertIdent(col, 'column'), op: 'lt', value });
    return this;
  }

  lte(col: string, value: unknown): this {
    this.filters.push({ col: assertIdent(col, 'column'), op: 'lte', value });
    return this;
  }

  is(col: string, value: null | boolean): this {
    this.filters.push({ col: assertIdent(col, 'column'), op: 'is', value });
    return this;
  }

  in(col: string, values: unknown[]): this {
    this.filters.push({ col: assertIdent(col, 'column'), op: 'in', value: values });
    return this;
  }

  order(col: string, options?: { ascending?: boolean }): this {
    this.orders.push({
      col: assertIdent(col, 'column'),
      ascending: options?.ascending !== false,
    });
    return this;
  }

  limit(count: number): this {
    if (!Number.isInteger(count) || count < 0) {
      throw new Error(`Invalid LIMIT: ${count}`);
    }
    this.limitCount = count;
    return this;
  }

  single(): Promise<DbResult> {
    this.rowMode = 'single';
    return this.execute();
  }

  maybeSingle(): Promise<DbResult> {
    this.rowMode = 'maybeSingle';
    return this.execute();
  }

  then<TResult1 = DbResult, TResult2 = never>(
    onfulfilled?: ((value: DbResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  /** Compile to parameterized PostgreSQL SQL + bound params (exposed for unit tests). */
  toSql(): { sql: string; params: unknown[] } {
    const params: unknown[] = [];
    const bind = (val: unknown): string => {
      params.push(val);
      return `$${params.length}`;
    };

    const buildWhere = (): string => {
      if (this.filters.length === 0) return '';
      const clauses = this.filters.map((f) => {
        switch (f.op) {
          case 'eq':
            return `${f.col} = ${bind(f.value)}`;
          case 'neq':
            return `${f.col} <> ${bind(f.value)}`;
          case 'gt':
            return `${f.col} > ${bind(f.value)}`;
          case 'gte':
            return `${f.col} >= ${bind(f.value)}`;
          case 'lt':
            return `${f.col} < ${bind(f.value)}`;
          case 'lte':
            return `${f.col} <= ${bind(f.value)}`;
          case 'is':
            if (f.value === null) return `${f.col} IS NULL`;
            if (f.value === true) return `${f.col} IS TRUE`;
            if (f.value === false) return `${f.col} IS FALSE`;
            throw new Error(`Invalid IS value: ${String(f.value)}`);
          case 'in': {
            const arr = Array.isArray(f.value) ? f.value : [];
            if (arr.length === 0) return 'FALSE';
            return `${f.col} IN (${arr.map((v) => bind(v)).join(', ')})`;
          }
        }
      });
      return ` WHERE ${clauses.join(' AND ')}`;
    };

    if (this.mode === 'select') {
      let sql = `SELECT ${this.selectCols} FROM ${this.table}${buildWhere()}`;
      if (this.orders.length > 0) {
        const orderStr = this.orders
          .map((o) => `${o.col} ${o.ascending ? 'ASC' : 'DESC'}`)
          .join(', ');
        sql += ` ORDER BY ${orderStr}`;
      }
      if (this.limitCount !== null) {
        sql += ` LIMIT ${this.limitCount}`;
      }
      return { sql, params };
    }

    if (this.mode === 'insert' || this.mode === 'upsert') {
      if (this.payloadRows.length === 0) {
        throw new Error(`Cannot ${this.mode} zero rows into ${this.table}`);
      }
      const colSet = new Set<string>();
      for (const row of this.payloadRows) {
        for (const key of Object.keys(row)) {
          if (row[key] !== undefined) {
            colSet.add(assertIdent(key, 'column'));
          }
        }
      }
      const cols = Array.from(colSet);
      if (cols.length === 0) {
        throw new Error(`Cannot ${this.mode} empty row into ${this.table}`);
      }
      const valueTuples = this.payloadRows.map(
        (row) => `(${cols.map((c) => bind(row[c] ?? null)).join(', ')})`,
      );
      let sql = `INSERT INTO ${this.table} (${cols.join(', ')}) VALUES ${valueTuples.join(', ')}`;
      if (this.mode === 'upsert') {
        if (!this.onConflictCols || this.onConflictCols.length === 0) {
          throw new Error(`Cannot upsert into ${this.table} without onConflict columns`);
        }
        const conflictSet = new Set(this.onConflictCols);
        const updateCols = cols.filter((c) => !conflictSet.has(c));
        if (updateCols.length > 0) {
          const setClause = updateCols.map((c) => `${c} = EXCLUDED.${c}`).join(', ');
          sql += ` ON CONFLICT (${this.onConflictCols.join(', ')}) DO UPDATE SET ${setClause}`;
        } else {
          sql += ` ON CONFLICT (${this.onConflictCols.join(', ')}) DO NOTHING`;
        }
      }
      if (this.returningCols) {
        sql += ` RETURNING ${this.returningCols}`;
      }
      return { sql, params };
    }

    if (this.mode === 'update') {
      const obj = this.updateObj ?? {};
      const entries = Object.entries(obj).filter(([, v]) => v !== undefined);
      if (entries.length === 0) {
        throw new Error(`Cannot update ${this.table} with zero columns`);
      }
      const setClause = entries
        .map(([k, v]) => `${assertIdent(k, 'column')} = ${bind(v)}`)
        .join(', ');
      let sql = `UPDATE ${this.table} SET ${setClause}${buildWhere()}`;
      if (this.returningCols) {
        sql += ` RETURNING ${this.returningCols}`;
      }
      return { sql, params };
    }

    // delete
    let sql = `DELETE FROM ${this.table}${buildWhere()}`;
    if (this.returningCols) {
      sql += ` RETURNING ${this.returningCols}`;
    }
    return { sql, params };
  }

  private async execute(): Promise<DbResult> {
    try {
      const { sql, params } = this.toSql();
      const rows = await this.exec(sql, params);
      if (this.rowMode === 'single') {
        if (rows.length !== 1) {
          return {
            data: null,
            error: {
              code: 'PGRST116',
              message: `Expected 1 row from ${this.table}, received ${rows.length}`,
            },
          };
        }
        return { data: rows[0], error: null };
      }
      if (this.rowMode === 'maybeSingle') {
        if (rows.length > 1) {
          return {
            data: null,
            error: {
              code: 'PGRST116',
              message: `Expected at most 1 row from ${this.table}, received ${rows.length}`,
            },
          };
        }
        return { data: rows[0] ?? null, error: null };
      }
      return { data: rows, error: null };
    } catch (err) {
      return { data: null, error: normalizeDbError(err) };
    }
  }
}

/**
 * Normalize live Postgres driver values so callers receive PostgREST-compatible
 * JSON types: `@neondatabase/serverless` parses TIMESTAMPTZ/TIMESTAMP columns
 * into JS `Date` instances, whereas callers expect ISO 8601 strings.
 */
function normalizeRowDates(row: Record<string, unknown>): Record<string, unknown> {
  let changed = false;
  for (const key of Object.keys(row)) {
    if (row[key] instanceof Date) {
      changed = true;
      break;
    }
  }
  if (!changed) return row;
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(row)) {
    out[key] = val instanceof Date ? val.toISOString() : val;
  }
  return out;
}

/**
 * Create a NeonClient backed by any raw SQL executor (production `neon()` or
 * a test spy).
 */
export function createNeonClientFromExecutor(exec: RawQueryExecutor): NeonClient {
  const normalizedExec: RawQueryExecutor = async (sql, params) => {
    const rows = await exec(sql, params);
    return rows.map(normalizeRowDates);
  };
  return {
    async query<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      params?: unknown[],
    ): Promise<T[]> {
      return (await normalizedExec(sql, params)) as T[];
    },
    from(table: string): NeonQueryBuilder {
      return new NeonQueryBuilder(table, normalizedExec);
    },
    async rpc(
      fn: string,
      args: Record<string, unknown> = {},
    ): Promise<DbResult> {
      try {
        const fnIdent = assertIdent(fn, 'function');
        const params: unknown[] = [];
        const argParts = Object.entries(args)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => {
            const argIdent = assertIdent(k, 'rpc parameter');
            params.push(v);
            return `${argIdent} => $${params.length}`;
          });
        const sql = `SELECT * FROM ${fnIdent}(${argParts.join(', ')})`;
        const rows = await normalizedExec(sql, params);
        // Unwrap scalar-returning PostgreSQL functions (e.g. `RETURNS uuid`)
        // while keeping `RETURNS TABLE(...)` results as row arrays.
        const firstRow = rows[0];
        if (rows.length === 1 && firstRow) {
          const keys = Object.keys(firstRow);
          if (keys.length === 1 && keys[0] === fnIdent) {
            return { data: firstRow[fnIdent], error: null };
          }
        }
        return { data: rows, error: null };
      } catch (err) {
        return { data: null, error: normalizeDbError(err) };
      }
    },
  };
}

/**
 * Resolve the Neon Postgres connection string from server-side environment
 * variables. Never reads `VITE_*` client-exposed variables.
 */
export function getDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL ||
    process.env.NETLIFY_DATABASE_URL ||
    process.env.NEON_DATABASE_URL ||
    ''
  ).trim();
}

function buildLiveNeonClient(connectionString: string): NeonClient {
  const sqlFn = neon(connectionString);
  const exec: RawQueryExecutor = async (sql, params) => {
    const result = await sqlFn.query(sql, params ?? []);
    return result as Record<string, unknown>[];
  };
  return createNeonClientFromExecutor(exec);
}

let cachedClient: NeonClient | null = null;
let cachedUrl = '';
let testFactory: ((url: string) => NeonClient) | null = null;

/**
 * Strict fail-closed Neon client accessor for functions that require a live DB.
 * Throws if `DATABASE_URL` (or Netlify/Neon fallback) is not configured.
 */
export function getNeonClient(): NeonClient {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error('Database not configured: DATABASE_URL is required');
  }
  if (cachedClient && cachedUrl === url) {
    return cachedClient;
  }
  cachedClient = testFactory ? testFactory(url) : buildLiveNeonClient(url);
  cachedUrl = url;
  return cachedClient;
}

/**
 * Nullable Neon client accessor for shared infrastructure helpers
 * (`_lib/nip98-replay.ts`, `_lib/rate-limit.ts`) that implement explicit
 * fail-closed / fail-open outage policies when DB credentials are absent.
 */
export function getSharedNeonClient(): NeonClient | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (cachedClient && cachedUrl === url) {
    return cachedClient;
  }
  cachedClient = testFactory ? testFactory(url) : buildLiveNeonClient(url);
  cachedUrl = url;
  return cachedClient;
}

/** Reset cached client (for unit tests). */
export function __resetSharedNeonClientForTests(): void {
  cachedClient = null;
  cachedUrl = '';
  testFactory = null;
}

/** Inject a client factory (for unit tests). */
export function __setNeonClientFactoryForTests(
  factory: ((url: string) => NeonClient) | null,
): void {
  cachedClient = null;
  cachedUrl = '';
  testFactory = factory;
}
