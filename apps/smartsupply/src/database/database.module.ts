import { Global, Logger, Module, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { knex, Knex } from 'knex';
import { Model } from 'objection';
import { KNEX_CONNECTION } from './knex.token';
import type { AppConfig } from '../config/configuration';

function buildSslConfig(connectionString: string): Knex.PgConnectionConfig['ssl'] {
  const url = new URL(connectionString);
  const sslmode = url.searchParams.get('sslmode');
  const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (isLocal && sslmode !== 'require') return false;
  if (sslmode === 'disable') return false;
  return { rejectUnauthorized: false };
}

@Global()
@Module({
  providers: [
    {
      provide: KNEX_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>): Knex => {
        const databaseUrl = config.get('databaseUrl', { infer: true });
        const schema = config.get('dbSchema', { infer: true });
        const pool = config.get('dbPool', { infer: true });

        const instance = knex({
          client: 'pg',
          connection: {
            connectionString: databaseUrl,
            ssl: buildSslConfig(databaseUrl),
          } as Knex.PgConnectionConfig,
          searchPath: [schema, 'public'],
          pool: {
            min: pool.min,
            max: pool.max,
            afterCreate: (
              conn: { query: (sql: string, cb: (err?: Error) => void) => void },
              done: (err?: Error) => void,
            ) => {
              conn.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`, (err1) => {
                if (err1) return done(err1);
                conn.query(`SET search_path TO "${schema}", public`, (err2) =>
                  done(err2),
                );
              });
            },
          },
        });

        Model.knex(instance);
        Logger.log(
          `Knex initialized (schema "${schema}") and bound to Objection`,
          'DatabaseModule',
        );
        return instance;
      },
    },
  ],
  exports: [KNEX_CONNECTION],
})
export class DatabaseModule implements OnApplicationShutdown {
  async onApplicationShutdown(): Promise<void> {
    const k = (Model as unknown as { knex(): Knex | undefined }).knex();
    if (k) {
      await k.destroy();
      Logger.log('Knex pool destroyed', 'DatabaseModule');
    }
  }
}
