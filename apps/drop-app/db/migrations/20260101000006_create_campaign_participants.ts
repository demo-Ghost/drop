import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('campaign_participants', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('campaign_id')
      .notNullable()
      .references('id')
      .inTable('campaigns')
      .onDelete('CASCADE');
    t.uuid('user_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT');
    t.integer('quantity').notNullable();
    t.string('status', 20).notNullable().defaultTo('joined');
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    // A user can join a given campaign only once.
    t.unique(['campaign_id', 'user_id']);
    t.index(['user_id']);
  });

  await knex.raw(`
    ALTER TABLE campaign_participants
    ADD CONSTRAINT campaign_participants_qty_check CHECK (quantity >= 1),
    ADD CONSTRAINT campaign_participants_status_check CHECK (status IN ('joined','cancelled'));
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('campaign_participants');
}
