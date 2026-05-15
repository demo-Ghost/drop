import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('payment_events', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('order_id').nullable().references('id').inTable('orders').onDelete('SET NULL');
    t.string('provider', 80).notNullable();
    t.string('provider_event_id', 200).nullable();
    // The idempotency key is the source of truth for "have we processed this op yet?".
    t.string('idempotency_key', 200).notNullable();
    t.string('type', 80).notNullable();
    t.integer('amount_cents').nullable();
    t.string('currency', 3).nullable();
    t.jsonb('payload').notNullable().defaultTo(knex.raw("'{}'::jsonb"));
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    t.unique(['idempotency_key']);
    t.index(['order_id']);
    t.index(['provider', 'provider_event_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('payment_events');
}
