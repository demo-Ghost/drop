import { Model, RelationMappings } from 'objection';
import { BaseModel } from './base.model';
import { MerchantModel } from './merchant.model';
import { SupplierProductModel } from './supplier-product.model';
import { CanonicalProductModel } from './canonical-product.model';

export class MerchantProductModel extends BaseModel {
  static tableName = 'merchant_products';

  merchant_id!: string;
  raw_name!: string;
  display_name?: string | null;
  merchant_alias?: string | null;
  usual_quantity?: string | null;
  unit?: string | null;
  supplier_product_id?: string | null;
  canonical_product_id?: string | null;
  active!: boolean;

  merchant?: MerchantModel;
  supplierProduct?: SupplierProductModel;
  canonical?: CanonicalProductModel;

  static get relationMappings(): RelationMappings {
    return {
      merchant: {
        relation: Model.BelongsToOneRelation,
        modelClass: MerchantModel,
        join: { from: 'merchant_products.merchant_id', to: 'merchants.id' },
      },
      supplierProduct: {
        relation: Model.BelongsToOneRelation,
        modelClass: SupplierProductModel,
        join: {
          from: 'merchant_products.supplier_product_id',
          to: 'supplier_products.id',
        },
      },
      canonical: {
        relation: Model.BelongsToOneRelation,
        modelClass: CanonicalProductModel,
        join: {
          from: 'merchant_products.canonical_product_id',
          to: 'canonical_products.id',
        },
      },
    };
  }
}
