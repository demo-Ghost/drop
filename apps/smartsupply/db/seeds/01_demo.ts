import type { Knex } from 'knex';

/**
 * Seed: Attica Beverage supplier with 4 products + Demo Cafe merchant
 * with 3 raw aliases.
 *
 * Idempotent: re-runs delete and re-create the demo dataset only.
 */
export async function seed(knex: Knex): Promise<void> {
  // Wipe demo data — preserve schema migrations table.
  await knex('product_match_suggestions').del();
  await knex('confirmed_product_matches').del();
  await knex('product_parsed_rows').del();
  await knex('uploaded_documents').del();
  await knex('merchant_products').del();
  await knex('supplier_products').del();
  await knex('canonical_products').del();
  await knex('merchants').del();
  await knex('suppliers').del();

  const [supplier] = await knex('suppliers')
    .insert({ name: 'Attica Beverage Supplier', code: 'ATTICA' })
    .returning(['id']);

  const supplierProducts = [
    {
      supplier_id: supplier.id,
      sku: 'CC-330-24',
      raw_name: 'Coca-Cola Can 330ml Case x24',
      normalized_name: 'coca-cola classic can 330ml x24',
      brand: 'Coca-Cola',
      category: 'beverage',
      product_type: 'cola',
      variant: 'classic',
      unit_size: '330ml',
      package_type: 'can',
      package_quantity: 24,
      unit: 'case',
      price: '14.40',
      currency: 'EUR',
      available: true,
      attributes: {},
    },
    {
      supplier_id: supplier.id,
      sku: 'CCZ-330-24',
      raw_name: 'Coca-Cola Zero Can 330ml Case x24',
      normalized_name: 'coca-cola zero can 330ml x24',
      brand: 'Coca-Cola',
      category: 'beverage',
      product_type: 'cola',
      variant: 'zero',
      unit_size: '330ml',
      package_type: 'can',
      package_quantity: 24,
      unit: 'case',
      price: '14.40',
      currency: 'EUR',
      available: true,
      attributes: {},
    },
    {
      supplier_id: supplier.id,
      sku: 'ALPHA-330-24',
      raw_name: 'Alpha Beer Bottle 330ml Case x24',
      normalized_name: 'alpha beer bottle 330ml x24',
      brand: 'Alpha',
      category: 'beverage',
      product_type: 'beer',
      variant: null,
      unit_size: '330ml',
      package_type: 'bottle',
      package_quantity: 24,
      unit: 'case',
      price: '21.60',
      currency: 'EUR',
      available: true,
      attributes: {},
    },
    {
      supplier_id: supplier.id,
      sku: 'NAPK-33-500',
      raw_name: 'Napkins 33x33 Pack x500',
      normalized_name: 'napkins 33x33 x500',
      brand: null,
      category: 'consumable',
      product_type: 'napkins',
      variant: null,
      unit_size: '33x33',
      package_type: 'pack',
      package_quantity: 500,
      unit: 'pack',
      price: '4.20',
      currency: 'EUR',
      available: true,
      attributes: {},
    },
  ];
  await knex('supplier_products').insert(supplierProducts);

  const [merchant] = await knex('merchants')
    .insert({ name: 'Demo Cafe', code: 'DEMO_CAFE' })
    .returning(['id']);

  await knex('merchant_products').insert([
    {
      merchant_id: merchant.id,
      raw_name: 'κόκα κουτάκι',
      display_name: 'Coca-Cola κουτάκι',
      merchant_alias: 'κόκα κουτάκι',
      usual_quantity: '5',
      unit: 'case',
      active: true,
    },
    {
      merchant_id: merchant.id,
      raw_name: 'μπύρες άλφα',
      display_name: 'Μπύρες Άλφα',
      merchant_alias: 'μπύρες άλφα',
      usual_quantity: '3',
      unit: 'case',
      active: true,
    },
    {
      merchant_id: merchant.id,
      raw_name: 'χαρτοπετσέτες μεγάλες',
      display_name: 'Χαρτοπετσέτες μεγάλες',
      merchant_alias: 'χαρτοπετσέτες μεγάλες',
      usual_quantity: '2',
      unit: 'pack',
      active: true,
    },
  ]);
}
