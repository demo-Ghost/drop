import { BaseModel } from './base.model';

export interface ProductAttributes {
  brand?: string;
  category?: string;
  productType?: string;
  variant?: string;
  unitSize?: string;
  packageType?: string;
  packageQuantity?: number;
  [key: string]: unknown;
}

export class CanonicalProductModel extends BaseModel {
  static tableName = 'canonical_products';

  normalized_name!: string;
  brand?: string | null;
  category?: string | null;
  product_type?: string | null;
  variant?: string | null;
  unit_size?: string | null;
  package_type?: string | null;
  package_quantity?: number | null;
  attributes!: Record<string, unknown>;
}
