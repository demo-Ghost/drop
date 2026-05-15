import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('products', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('vendor_id').notNullable().references('id').inTable('vendors').onDelete('RESTRICT');
    t.string('name', 200).notNullable();
    t.string('slug', 200).notNullable();
    t.text('description').nullable();
    t.string('status', 20).notNullable().defaultTo('draft');
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    t.unique(['vendor_id', 'slug']);
    t.index(['vendor_id']);
    t.index(['status']);
  });

  await knex.raw(`
    ALTER TABLE products
    ADD CONSTRAINT products_status_check
    CHECK (status IN ('draft','published','archived'));
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('products');
}
