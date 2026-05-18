import type { Knex } from 'knex';

/**
 * Tiny sample seed for local dev. Idempotent via ON CONFLICT.
 */
export async function seed(knex: Knex): Promise<void> {
  await knex('vendors')
    .insert([{ name: 'Acme', slug: 'acme', status: 'active' }])
    .onConflict('slug')
    .ignore();

  await knex('users')
    .insert([{ email: 'demo@example.com', display_name: 'Demo', status: 'active' }])
    .onConflict('email')
    .ignore();
}
