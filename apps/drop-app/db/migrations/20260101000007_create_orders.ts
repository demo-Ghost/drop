import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('orders', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    t.uuid('campaign_id').nullable().references('id').inTable('campaigns').onDelete('SET NULL');
    t.string('status', 20).notNullable().defaultTo('pending');
    t.integer('total_cents').notNullable().defaultTo(0);
    t.string('currency', 3).notNullable();
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    t.index(['user_id']);
    t.index(['campaign_id']);
    t.index(['status']);
  });

  await knex.raw(`
    ALTER TABLE orders
    ADD CONSTRAINT orders_status_check
      CHECK (status IN ('pending','authorized','paid','fulfilled','cancelled','refunded')),
    ADD CONSTRAINT orders_total_check CHECK (total_cents >= 0),
    ADD CONSTRAINT orders_currency_check CHECK (char_length(currency) = 3);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('orders');
}
