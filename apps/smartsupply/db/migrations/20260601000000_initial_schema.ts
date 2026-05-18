import type { Knex } from 'knex';

const SCHEMA = process.env.DB_SCHEMA ?? 'smartsupply';

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`CREATE SCHEMA IF NOT EXISTS "${SCHEMA}"`);
  await knex.raw(`SET search_path TO "${SCHEMA}", public`);
  await knex.raw('CREATE EXTENSION IF NOT EXISTS pgcrypto');

  await knex.schema.withSchema(SCHEMA).createTable('suppliers', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name', 200).notNullable();
    t.string('code', 80).unique();
    t.timestamps(true, true);
  });

  await knex.schema.withSchema(SCHEMA).createTable('merchants', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name', 200).notNullable();
    t.string('code', 80).unique();
    t.timestamps(true, true);
  });

  await knex.schema.withSchema(SCHEMA).createTable('canonical_products', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('normalized_name', 300).notNullable();
    t.string('brand', 120);
    t.string('category', 120);
    t.string('product_type', 120);
    t.string('variant', 120);
    t.string('unit_size', 60);
    t.string('package_type', 60);
    t.integer('package_quantity');
    t.jsonb('attributes').notNullable().defaultTo('{}');
    t.timestamps(true, true);

    t.index(['brand']);
    t.index(['product_type']);
  });

  await knex.schema.withSchema(SCHEMA).createTable('supplier_products', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('supplier_id')
      .notNullable()
      .references('id')
      .inTable(`${SCHEMA}.suppliers`)
      .onDelete('CASCADE');
    t.string('sku', 120).notNullable();
    t.string('raw_name', 400).notNullable();
    t.string('normalized_name', 400);
    t.string('brand', 120);
    t.string('category', 120);
    t.string('product_type', 120);
    t.string('variant', 120);
    t.string('unit_size', 60);
    t.string('package_type', 60);
    t.integer('package_quantity');
    t.string('unit', 40);
    t.decimal('price', 12, 2);
    t.string('currency', 3);
    t.boolean('available').notNullable().defaultTo(true);
    t.jsonb('attributes').notNullable().defaultTo('{}');
    t.uuid('canonical_product_id')
      .references('id')
      .inTable(`${SCHEMA}.canonical_products`)
      .onDelete('SET NULL');
    t.timestamps(true, true);

    t.unique(['supplier_id', 'sku']);
    t.index(['brand']);
    t.index(['product_type']);
    t.index(['canonical_product_id']);
  });

  await knex.schema.withSchema(SCHEMA).createTable('merchant_products', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('merchant_id')
      .notNullable()
      .references('id')
      .inTable(`${SCHEMA}.merchants`)
      .onDelete('CASCADE');
    t.string('raw_name', 400).notNullable();
    t.string('display_name', 400);
    t.string('merchant_alias', 400);
    t.decimal('usual_quantity', 12, 3);
    t.string('unit', 40);
    t.uuid('supplier_product_id')
      .references('id')
      .inTable(`${SCHEMA}.supplier_products`)
      .onDelete('SET NULL');
    t.uuid('canonical_product_id')
      .references('id')
      .inTable(`${SCHEMA}.canonical_products`)
      .onDelete('SET NULL');
    t.boolean('active').notNullable().defaultTo(true);
    t.timestamps(true, true);

    t.index(['merchant_id']);
    t.index(['supplier_product_id']);
  });

  await knex.schema.withSchema(SCHEMA).createTable('product_match_suggestions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('merchant_product_id')
      .references('id')
      .inTable(`${SCHEMA}.merchant_products`)
      .onDelete('CASCADE');
    t.uuid('supplier_product_id')
      .references('id')
      .inTable(`${SCHEMA}.supplier_products`)
      .onDelete('CASCADE');
    t.uuid('canonical_product_id')
      .references('id')
      .inTable(`${SCHEMA}.canonical_products`)
      .onDelete('CASCADE');
    t.text('raw_input').notNullable();
    t.string('candidate_type', 40).notNullable(); // supplier_product | canonical_product
    t.uuid('candidate_id').notNullable();
    t.decimal('confidence', 5, 4).notNullable();
    t.string('match_type', 40).notNullable().defaultTo('identical'); // identical|equivalent|substitute
    t.string('status', 20).notNullable().defaultTo('pending'); // pending|accepted|rejected
    t.text('reason');
    t.jsonb('extracted_attributes').notNullable().defaultTo('{}');
    t.timestamps(true, true);

    t.check(
      "candidate_type IN ('supplier_product','canonical_product')",
      [],
      'product_match_suggestions_candidate_type_chk',
    );
    t.check(
      "status IN ('pending','accepted','rejected')",
      [],
      'product_match_suggestions_status_chk',
    );
    t.check(
      "match_type IN ('identical','equivalent','substitute')",
      [],
      'product_match_suggestions_match_type_chk',
    );

    t.index(['status']);
    t.index(['merchant_product_id']);
    t.index(['supplier_product_id']);
  });

  await knex.schema.withSchema(SCHEMA).createTable('confirmed_product_matches', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('merchant_product_id')
      .references('id')
      .inTable(`${SCHEMA}.merchant_products`)
      .onDelete('CASCADE');
    t.uuid('supplier_product_id')
      .references('id')
      .inTable(`${SCHEMA}.supplier_products`)
      .onDelete('CASCADE');
    t.uuid('canonical_product_id')
      .references('id')
      .inTable(`${SCHEMA}.canonical_products`)
      .onDelete('CASCADE');
    t.text('raw_input');
    t.uuid('confirmed_by_user_id');
    t.string('match_type', 40).notNullable(); // merchant_to_supplier|supplier_to_canonical|merchant_to_canonical
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    t.check(
      "match_type IN ('merchant_to_supplier','supplier_to_canonical','merchant_to_canonical')",
      [],
      'confirmed_product_matches_match_type_chk',
    );

    t.index(['merchant_product_id']);
    t.index(['supplier_product_id']);
    t.index(['canonical_product_id']);
  });

  await knex.schema.withSchema(SCHEMA).createTable('uploaded_documents', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('merchant_id').references('id').inTable(`${SCHEMA}.merchants`).onDelete('SET NULL');
    t.uuid('supplier_id').references('id').inTable(`${SCHEMA}.suppliers`).onDelete('SET NULL');
    t.uuid('uploaded_by_user_id');
    t.string('type', 40).notNullable(); // invoice|excel|csv|supplier_catalog|other
    t.string('file_name', 300);
    t.string('status', 30).notNullable().defaultTo('uploaded');
    t.text('raw_text');
    t.jsonb('parsed_rows');
    t.timestamps(true, true);

    t.check(
      "type IN ('invoice','excel','csv','supplier_catalog','other')",
      [],
      'uploaded_documents_type_chk',
    );
    t.check(
      "status IN ('uploaded','parsed','needs_review','completed','failed')",
      [],
      'uploaded_documents_status_chk',
    );
  });

  await knex.schema.withSchema(SCHEMA).createTable('product_parsed_rows', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('uploaded_document_id')
      .notNullable()
      .references('id')
      .inTable(`${SCHEMA}.uploaded_documents`)
      .onDelete('CASCADE');
    t.string('raw_name', 400).notNullable();
    t.decimal('quantity', 12, 3);
    t.string('unit', 40);
    t.jsonb('extracted_attributes').notNullable().defaultTo('{}');
    t.string('status', 20).notNullable().defaultTo('pending');
    t.timestamps(true, true);

    t.check(
      "status IN ('pending','matched','ignored')",
      [],
      'product_parsed_rows_status_chk',
    );

    t.index(['uploaded_document_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('product_parsed_rows');
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('uploaded_documents');
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('confirmed_product_matches');
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('product_match_suggestions');
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('merchant_products');
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('supplier_products');
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('canonical_products');
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('merchants');
  await knex.schema.withSchema(SCHEMA).dropTableIfExists('suppliers');
}
