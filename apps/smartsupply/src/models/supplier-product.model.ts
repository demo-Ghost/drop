import { Model, RelationMappings } from 'objection';
import { BaseModel } from './base.model';
import { SupplierModel } from './supplier.model';
import { CanonicalProductModel } from './canonical-product.model';

export class SupplierProductModel extends BaseModel {
  static tableName = 'supplier_products';

  supplier_id!: string;
  sku!: string;
  raw_name!: string;
  normalized_name?: string | null;
  brand?: string | null;
  category?: string | null;
  product_type?: string | null;
  variant?: string | null;
  unit_size?: string | null;
  package_type?: string | null;
  package_quantity?: number | null;
  unit?: string | null;
  price?: string | null;
  currency?: string | null;
  available!: boolean;
  attributes!: Record<string, unknown>;
  canonical_product_id?: string | null;

  supplier?: SupplierModel;
  canonical?: CanonicalProductModel;

  static get relationMappings(): RelationMappings {
    return {
      supplier: {
        relation: Model.BelongsToOneRelation,
        modelClass: SupplierModel,
        join: { from: 'supplier_products.supplier_id', to: 'suppliers.id' },
      },
      canonical: {
        relation: Model.BelongsToOneRelation,
        modelClass: CanonicalProductModel,
        join: {
          from: 'supplier_products.canonical_product_id',
          to: 'canonical_products.id',
        },
      },
    };
  }
}
