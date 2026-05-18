import 'dotenv/config';
import type { Knex } from 'knex';

function buildSslConfig(connectionString: string): Knex.PgConnectionConfig['ssl'] {
  const url = new URL(connectionString);
  const sslmode = url.searchParams.get('sslmode');
  const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (isLocal && sslmode !== 'require') return false;
  if (sslmode === 'disable') return false;
  return { rejectUnauthorized: false };
}

const connectionString =
  process.env.DATABASE_URL ?? 'postgresql://drop:drop@localhost:5432/drop_app';
const schema = process.env.DB_SCHEMA ?? 'smartsupply';

const base: Knex.Config = {
  client: 'pg',
  connection: {
    connectionString,
    ssl: buildSslConfig(connectionString),
  },
  searchPath: [schema, 'public'],
  pool: {
    min: Number(process.env.DB_POOL_MIN ?? 2),
    max: Number(process.env.DB_POOL_MAX ?? 10),
    afterCreate: (
      conn: { query: (sql: string, cb: (err?: Error) => void) => void },
      done: (err?: Error) => void,
    ) => {
      conn.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`, (err1) => {
        if (err1) return done(err1);
        conn.query(`SET search_path TO "${schema}", public`, (err2) => done(err2));
      });
    },
  },
  migrations: {
    directory: './db/migrations',
    extension: 'ts',
    loadExtensions: ['.ts'],
    tableName: 'knex_migrations',
    schemaName: schema,
  },
  seeds: {
    directory: './db/seeds',
    extension: 'ts',
    loadExtensions: ['.ts'],
  },
};

const config: Record<string, Knex.Config> = {
  development: base,
  production: base,
};

export default config;
module.exports = config;
