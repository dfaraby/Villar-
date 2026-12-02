import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

const TRANSIENT_PG_CODES = new Set([
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  'ECONNREFUSED',
  '57P01', // admin_shutdown
  '57P02', // crash_shutdown
  '57P03', // cannot_connect_now
  '08000', // connection_exception
  '08003', // connection_does_not_exist
  '08006', // connection_failure
]);

function isTransientConnectionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const pgErr = err as { message?: unknown; code?: unknown };
  const code = typeof pgErr.code === 'string' ? pgErr.code : '';
  const msg = typeof pgErr.message === 'string' ? pgErr.message : '';
  return (
    TRANSIENT_PG_CODES.has(code) ||
    /connection terminated|econnreset|socket hang up|client has encountered a connection error|terminating connection due to administrator command/i.test(
      msg
    )
  );
}

export const createPool = () => {
  if (!global._postgresPool) {
    const pool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      min: 0,
      idleTimeoutMillis: 10000,
      maxLifetimeSeconds: 300,
      connectionTimeoutMillis: 20000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 5000,
      allowExitOnIdle: false,
    });

    pool.on('error', (err: Error & { code?: string }) => {
      if (isTransientConnectionError(err)) {
        // pg-pool automatically evicts the broken idle client and opens a fresh one on demand
        console.warn('[DB Pool] Idle SQL client disconnected and evicted:', err.message);
        return;
      }
      console.error('[DB Pool] Unexpected SQL pool error:', err?.message || String(err));
    });

    const originalQuery = pool.query.bind(pool) as (...args: unknown[]) => Promise<unknown>;
    pool.query = (async (...args: unknown[]) => {
      const hasCallback = typeof args[args.length - 1] === 'function';
      if (hasCallback) {
        return originalQuery(...args);
      }
      try {
        return await originalQuery(...args);
      } catch (err) {
        if (isTransientConnectionError(err)) {
          await new Promise((resolve) => setTimeout(resolve, 250));
          return await originalQuery(...args);
        }
        throw err;
      }
    }) as typeof pool.query;

    global._postgresPool = pool;
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
