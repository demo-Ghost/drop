import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('webhook_events', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('provider', 80).notNullable();
    t.string('provider_event_id', 200).notNullable();
    t.string('event_type', 120).nullable();
    t.string('status', 20).notNullable().defaultTo('received');
    t.jsonb('payload').notNullable();
    t.timestamp('processed_at', { useTz: true }).nullable();
    t.text('error').nullable();
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    // Same provider event delivered twice must collapse to one row.
    t.unique(['provider', 'provider_event_id']);
    t.index(['status']);
  });

  await knex.raw(`
    ALTER TABLE webhook_events
    ADD CONSTRAINT webhook_events_status_check
    CHECK (status IN ('received','processed','failed'));
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('webhook_events');
}
