import type { Knex } from 'knex';

/**
 * Vendure becomes the catalog source of truth.
 *
 *  - drop local `products` and `product_variants` tables
 *  - replace `campaigns.product_variant_id` (uuid FK) with `vendure_variant_id` (text)
 *  - replace `order_items.product_variant_id` (uuid FK) with `vendure_variant_id` (text)
 *
 * `vendure_variant_id` stores Vendure's ProductVariant ID as a string so we
 * don't care whether Vendure runs with numeric or UUID strategy.
 */
export async function up(knex: Knex): Promise<void> {
  // 1) order_items: swap FK column for a text reference.
  await knex.schema.alterTable('order_items', (t) => {
    t.text('vendure_variant_id').nullable();
  });
  await knex.raw('UPDATE order_items SET vendure_variant_id = product_variant_id::text');
  await knex.schema.alterTable('order_items', (t) => {
    t.dropForeign(['product_variant_id']);
    t.dropColumn('product_variant_id');
  });
  await knex.schema.alterTable('order_items', (t) => {
    t.text('vendure_variant_id').notNullable().alter();
    t.index(['vendure_variant_id']);
  });

  // 2) campaigns: same swap.
  await knex.schema.alterTable('campaigns', (t) => {
    t.text('vendure_variant_id').nullable();
  });
  await knex.raw('UPDATE campaigns SET vendure_variant_id = product_variant_id::text');
  await knex.schema.alterTable('campaigns', (t) => {
    t.dropForeign(['product_variant_id']);
    t.dropColumn('product_variant_id');
  });
  await knex.schema.alterTable('campaigns', (t) => {
    t.text('vendure_variant_id').notNullable().alter();
    t.index(['vendure_variant_id']);
  });

  // 3) drop the local catalog tables — Vendure owns this now.
  await knex.schema.dropTableIfExists('product_variants');
  await knex.schema.dropTableIfExists('products');
}

export async function down(knex: Knex): Promise<void> {
  // Best-effort revert. We can't reconstruct dropped catalog rows, so we
  // recreate empty tables and leave the variant id columns NULLable.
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
  });

  await knex.schema.createTable('product_variants', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('product_id').notNullable().references('id').inTable('products').onDelete('CASCADE');
    t.string('sku', 120).notNullable().unique();
    t.string('name', 200).notNullable();
    t.integer('price_cents').notNullable();
    t.string('currency', 3).notNullable();
    t.string('status', 20).notNullable().defaultTo('active');
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.alterTable('campaigns', (t) => {
    t.uuid('product_variant_id').nullable();
    t.dropColumn('vendure_variant_id');
  });

  await knex.schema.alterTable('order_items', (t) => {
    t.uuid('product_variant_id').nullable();
    t.dropColumn('vendure_variant_id');
  });
}
