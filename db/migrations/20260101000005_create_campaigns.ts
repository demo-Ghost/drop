import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('campaigns', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('product_variant_id')
      .notNullable()
      .references('id')
      .inTable('product_variants')
      .onDelete('RESTRICT');
    t.string('title', 200).notNullable();
    t.string('status', 20).notNullable().defaultTo('draft');
    t.integer('min_quantity').notNullable();
    t.integer('max_quantity').nullable();
    t.integer('current_quantity').notNullable().defaultTo(0);
    t.timestamp('starts_at', { useTz: true }).notNullable();
    t.timestamp('ends_at', { useTz: true }).notNullable();
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    t.index(['product_variant_id']);
    t.index(['status']);
    t.index(['ends_at']);
  });

  await knex.raw(`
    ALTER TABLE campaigns
    ADD CONSTRAINT campaigns_status_check
      CHECK (status IN ('draft','active','succeeded','failed','cancelled')),
    ADD CONSTRAINT campaigns_min_qty_check CHECK (min_quantity >= 1),
    ADD CONSTRAINT campaigns_max_qty_check CHECK (max_quantity IS NULL OR max_quantity >= min_quantity),
    ADD CONSTRAINT campaigns_current_qty_check CHECK (current_quantity >= 0),
    ADD CONSTRAINT campaigns_window_check CHECK (ends_at > starts_at);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('campaigns');
}
