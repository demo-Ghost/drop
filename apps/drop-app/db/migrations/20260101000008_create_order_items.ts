import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('order_items', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('order_id').notNullable().references('id').inTable('orders').onDelete('CASCADE');
    t.uuid('product_variant_id')
      .notNullable()
      .references('id')
      .inTable('product_variants')
      .onDelete('RESTRICT');
    t.integer('quantity').notNullable();
    t.integer('unit_price_cents').notNullable();
    t.string('currency', 3).notNullable();
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    t.index(['order_id']);
    t.index(['product_variant_id']);
  });

  await knex.raw(`
    ALTER TABLE order_items
    ADD CONSTRAINT order_items_qty_check CHECK (quantity >= 1),
    ADD CONSTRAINT order_items_price_check CHECK (unit_price_cents >= 0),
    ADD CONSTRAINT order_items_currency_check CHECK (char_length(currency) = 3);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('order_items');
}
