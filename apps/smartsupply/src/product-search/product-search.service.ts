import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Index, MeiliSearch } from 'meilisearch';
import { SupplierProductModel } from '../models/supplier-product.model';
import { CanonicalProductModel } from '../models/canonical-product.model';
import type { AppConfig } from '../config/configuration';
import { KNEX_CONNECTION } from '../database/knex.token';
import type { Knex } from 'knex';

export const SUPPLIER_INDEX = 'supplier_products';
export const CANONICAL_INDEX = 'canonical_products';

export interface SupplierSearchDoc {
  id: string;
  supplier_id: string;
  sku: string;
  raw_name: string;
  normalized_name?: string | null;
  brand?: string | null;
  category?: string | null;
  product_type?: string | null;
  variant?: string | null;
  unit_size?: string | null;
  package_type?: string | null;
  package_quantity?: number | null;
  available: boolean;
}

export interface CanonicalSearchDoc {
  id: string;
  normalized_name: string;
  brand?: string | null;
  category?: string | null;
  product_type?: string | null;
  variant?: string | null;
  unit_size?: string | null;
  package_type?: string | null;
  package_quantity?: number | null;
}

@Injectable()
export class ProductSearchService implements OnModuleInit {
  private readonly logger = new Logger(ProductSearchService.name);
  private client!: MeiliSearch;
  private supplierIndex!: Index<SupplierSearchDoc>;
  private canonicalIndex!: Index<CanonicalSearchDoc>;
  private meiliEnabled = false;

  constructor(
    private readonly config: ConfigService<AppConfig, true>,
    @Inject(KNEX_CONNECTION) private readonly knex: Knex,
  ) {}

  async onModuleInit(): Promise<void> {
    const meili = this.config.get('meili', { infer: true });
    try {
      this.client = new MeiliSearch({ host: meili.host, apiKey: meili.apiKey });
      // Cheap health check.
      await this.client.health();
      this.supplierIndex = this.client.index<SupplierSearchDoc>(SUPPLIER_INDEX);
      this.canonicalIndex = this.client.index<CanonicalSearchDoc>(CANONICAL_INDEX);
      await this.ensureIndexes();
      this.meiliEnabled = true;
      this.logger.log(`Meilisearch connected at ${meili.host}`);
    } catch (err) {
      this.meiliEnabled = false;
      this.logger.warn(
        `Meilisearch unavailable (${(err as Error).message}). Falling back to Postgres ILIKE.`,
      );
    }
  }

  private async ensureIndexes(): Promise<void> {
    const settings = {
      searchableAttributes: [
        'raw_name',
        'normalized_name',
        'brand',
        'product_type',
        'category',
        'variant',
        'sku',
      ],
      filterableAttributes: [
        'brand',
        'product_type',
        'category',
        'package_type',
        'available',
        'supplier_id',
      ],
      typoTolerance: { enabled: true },
    };
    await this.supplierIndex.updateSettings(settings).catch(() => undefined);
    await this.canonicalIndex
      .updateSettings({
        searchableAttributes: [
          'normalized_name',
          'brand',
          'product_type',
          'category',
          'variant',
        ],
        filterableAttributes: ['brand', 'product_type', 'category', 'package_type'],
        typoTolerance: { enabled: true },
      })
      .catch(() => undefined);
  }

  async indexSupplierProduct(p: SupplierProductModel): Promise<void> {
    if (!this.meiliEnabled) return;
    await this.supplierIndex.addDocuments([this.toSupplierDoc(p)]);
  }

  async indexCanonicalProduct(p: CanonicalProductModel): Promise<void> {
    if (!this.meiliEnabled) return;
    await this.canonicalIndex.addDocuments([this.toCanonicalDoc(p)]);
  }

  async reindexAll(): Promise<{ supplier: number; canonical: number }> {
    if (!this.meiliEnabled) return { supplier: 0, canonical: 0 };
    const sp = await SupplierProductModel.query().execute();
    const cp = await CanonicalProductModel.query().execute();
    if (sp.length) await this.supplierIndex.addDocuments(sp.map((p) => this.toSupplierDoc(p)));
    if (cp.length)
      await this.canonicalIndex.addDocuments(cp.map((p) => this.toCanonicalDoc(p)));
    return { supplier: sp.length, canonical: cp.length };
  }

  async searchSupplierProducts(
    query: string,
    filters?: Record<string, string | number | boolean>,
    limit = 10,
  ): Promise<SupplierSearchDoc[]> {
    if (this.meiliEnabled) {
      const filter = this.buildFilter(filters);
      const res = await this.supplierIndex.search(query, {
        limit,
        filter,
      });
      return res.hits as SupplierSearchDoc[];
    }
    return this.fallbackSearchSupplier(query, limit);
  }

  async searchCanonicalProducts(
    query: string,
    filters?: Record<string, string | number | boolean>,
    limit = 10,
  ): Promise<CanonicalSearchDoc[]> {
    if (this.meiliEnabled) {
      const filter = this.buildFilter(filters);
      const res = await this.canonicalIndex.search(query, { limit, filter });
      return res.hits as CanonicalSearchDoc[];
    }
    return this.fallbackSearchCanonical(query, limit);
  }

  private buildFilter(filters?: Record<string, string | number | boolean>): string[] | undefined {
    if (!filters) return undefined;
    return Object.entries(filters).map(
      ([k, v]) => `${k} = ${typeof v === 'string' ? `"${v}"` : v}`,
    );
  }

  private async fallbackSearchSupplier(q: string, limit: number): Promise<SupplierSearchDoc[]> {
    const like = `%${q}%`;
    const rows = await this.knex('supplier_products')
      .select('*')
      .where((b) =>
        b.whereILike('raw_name', like).orWhereILike('normalized_name', like).orWhereILike('brand', like),
      )
      .limit(limit);
    return rows.map((r) => this.toSupplierDoc(r as unknown as SupplierProductModel));
  }

  private async fallbackSearchCanonical(q: string, limit: number): Promise<CanonicalSearchDoc[]> {
    const like = `%${q}%`;
    const rows = await this.knex('canonical_products')
      .select('*')
      .where((b) => b.whereILike('normalized_name', like).orWhereILike('brand', like))
      .limit(limit);
    return rows.map((r) => this.toCanonicalDoc(r as unknown as CanonicalProductModel));
  }

  private toSupplierDoc(p: SupplierProductModel): SupplierSearchDoc {
    return {
      id: p.id,
      supplier_id: p.supplier_id,
      sku: p.sku,
      raw_name: p.raw_name,
      normalized_name: p.normalized_name ?? null,
      brand: p.brand ?? null,
      category: p.category ?? null,
      product_type: p.product_type ?? null,
      variant: p.variant ?? null,
      unit_size: p.unit_size ?? null,
      package_type: p.package_type ?? null,
      package_quantity: p.package_quantity ?? null,
      available: p.available,
    };
  }

  private toCanonicalDoc(p: CanonicalProductModel): CanonicalSearchDoc {
    return {
      id: p.id,
      normalized_name: p.normalized_name,
      brand: p.brand ?? null,
      category: p.category ?? null,
      product_type: p.product_type ?? null,
      variant: p.variant ?? null,
      unit_size: p.unit_size ?? null,
      package_type: p.package_type ?? null,
      package_quantity: p.package_quantity ?? null,
    };
  }
}
