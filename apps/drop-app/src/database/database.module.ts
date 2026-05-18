import { Global, Module, OnApplicationShutdown, Logger } from '@nestjs/common';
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
        const pool = config.get('dbPool', { infer: true });

        const instance = knex({
          client: 'pg',
          connection: {
            connectionString: databaseUrl,
            ssl: buildSslConfig(databaseUrl),
          },
          pool: { min: pool.min, max: pool.max },
        });

        // Bind every Objection model to this Knex instance.
        Model.knex(instance);
        Logger.log('Knex initialized and bound to Objection Model', 'DatabaseModule');
        return instance;
      },
    },
  ],
  exports: [KNEX_CONNECTION],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(private readonly knexConn?: Knex) {}

  async onApplicationShutdown(): Promise<void> {
    // Resolved Knex instance is the same one we bound to Model.
    const k = (Model as unknown as { knex(): Knex | undefined }).knex();
    if (k) {
      await k.destroy();
      Logger.log('Knex pool destroyed', 'DatabaseModule');
    }
  }
}
