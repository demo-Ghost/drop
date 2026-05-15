import 'dotenv/config';
import type { Knex } from 'knex';

/**
 * SSL strategy:
 *  - Neon REQUIRES TLS. Their hostnames present a valid public certificate, so
 *    in most setups `ssl: { rejectUnauthorized: true }` works once the system
 *    CA bundle is trusted (Node ships with one). However, on some PaaS images
 *    or when you cannot supply a CA bundle, you may need
 *    `rejectUnauthorized: false`.
 *
 *  - `rejectUnauthorized: false` is acceptable for:
 *      * local dev against a managed DB whose cert chain you trust by hostname,
 *      * one-off scripts, ephemeral previews.
 *    It is NOT acceptable for production traffic that handles secrets when you
 *    can instead pin a CA. Prefer downloading Neon's CA and setting
 *    `ssl: { ca: fs.readFileSync('neon-ca.pem'), rejectUnauthorized: true }`
 *    for hardened production.
 *
 *  - Local docker Postgres has no SSL — we detect that and disable it.
 */
function buildSslConfig(connectionString: string): Knex.PgConnectionConfig['ssl'] {
  const url = new URL(connectionString);
  const sslmode = url.searchParams.get('sslmode');
  const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);

  if (isLocal && sslmode !== 'require') return false;
  if (sslmode === 'disable') return false;

  // Neon-friendly default. Tighten in production by supplying { ca: ... }.
  return { rejectUnauthorized: false };
}

const connectionString =
  process.env.DATABASE_URL ??
  'postgresql://drop:drop@localhost:5432/drop_app';

const config: Record<string, Knex.Config> = {
  development: {
    client: 'pg',
    connection: {
      connectionString,
      ssl: buildSslConfig(connectionString),
    },
    pool: {
      min: Number(process.env.DB_POOL_MIN ?? 2),
      max: Number(process.env.DB_POOL_MAX ?? 10),
    },
    migrations: {
      directory: './db/migrations',
      extension: 'ts',
      loadExtensions: ['.ts'],
      tableName: 'knex_migrations',
    },
    seeds: {
      directory: './db/seeds',
      extension: 'ts',
      loadExtensions: ['.ts'],
    },
  },

  production: {
    client: 'pg',
    connection: {
      connectionString,
      ssl: buildSslConfig(connectionString),
    },
    pool: {
      min: Number(process.env.DB_POOL_MIN ?? 2),
      max: Number(process.env.DB_POOL_MAX ?? 20),
    },
    migrations: {
      directory: './db/migrations',
      extension: 'ts',
      loadExtensions: ['.ts'],
      tableName: 'knex_migrations',
    },
    seeds: {
      directory: './db/seeds',
      extension: 'ts',
      loadExtensions: ['.ts'],
    },
  },
};

export default config;
module.exports = config;
