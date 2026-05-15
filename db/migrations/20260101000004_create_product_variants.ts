import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('product_variants', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('product_id').notNullable().references('id').inTable('products').onDelete('CASCADE');
    t.string('sku', 120).notNullable();
    t.string('name', 200).notNullable();
    t.integer('price_cents').notNullable();
    t.string('currency', 3).notNullable();
    t.string('status', 20).notNullable().defaultTo('active');
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    t.unique(['sku']);
    t.index(['product_id']);
  });

  await knex.raw(`
    ALTER TABLE product_variants
    ADD CONSTRAINT product_variants_price_check CHECK (price_cents >= 0),
    ADD CONSTRAINT product_variants_status_check CHECK (status IN ('active','disabled')),
    ADD CONSTRAINT product_variants_currency_check CHECK (char_length(currency) = 3);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('product_variants');
}
