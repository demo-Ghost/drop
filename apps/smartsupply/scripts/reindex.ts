/**
 * Reindex Meilisearch from Postgres. Run after seeding or after bulk imports.
 *   npm run search:reindex
 */
import 'dotenv/config';
import { knex } from 'knex';
import { Model } from 'objection';
import { MeiliSearch } from 'meilisearch';
import knexConfig from '../knexfile';

async function main() {
  const k = knex(knexConfig.development);
  Model.knex(k);

  const meiliHost = process.env.MEILI_HOST ?? 'http://localhost:7700';
  const meiliKey = process.env.MEILI_MASTER_KEY ?? '';
  const client = new MeiliSearch({ host: meiliHost, apiKey: meiliKey });

  const supplier = client.index('supplier_products');
  const canonical = client.index('canonical_products');

  await supplier.updateSettings({
    searchableAttributes: [
      'raw_name',
      'normalized_name',
      'brand',
      'product_type',
      'category',
      'variant',
      'sku',
    ],
    filterableAttributes: ['brand', 'product_type', 'category', 'package_type', 'available', 'supplier_id'],
  });
  await canonical.updateSettings({
    searchableAttributes: ['normalized_name', 'brand', 'product_type', 'category', 'variant'],
    filterableAttributes: ['brand', 'product_type', 'category', 'package_type'],
  });

  const sps = await k('supplier_products').select('*');
  const cps = await k('canonical_products').select('*');

  if (sps.length) {
    await supplier.deleteAllDocuments();
    await supplier.addDocuments(sps);
  }
  if (cps.length) {
    await canonical.deleteAllDocuments();
    await canonical.addDocuments(cps);
  }
  console.log(`Reindexed ${sps.length} supplier products, ${cps.length} canonical products.`);
  await k.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
