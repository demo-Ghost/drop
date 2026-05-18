import { BaseModel } from './base.model';

export type ConfirmedMatchType =
  | 'merchant_to_supplier'
  | 'supplier_to_canonical'
  | 'merchant_to_canonical';

export class ConfirmedProductMatchModel extends BaseModel {
  static tableName = 'confirmed_product_matches';

  merchant_product_id?: string | null;
  supplier_product_id?: string | null;
  canonical_product_id?: string | null;
  raw_input?: string | null;
  confirmed_by_user_id?: string | null;
  match_type!: ConfirmedMatchType;
  // Only created_at on this table.
  $beforeUpdate(): void {
    /* immutable */
  }
}
