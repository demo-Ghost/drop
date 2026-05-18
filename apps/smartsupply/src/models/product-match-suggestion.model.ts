import { BaseModel } from './base.model';

export type CandidateType = 'supplier_product' | 'canonical_product';
export type SuggestionStatus = 'pending' | 'accepted' | 'rejected';
export type MatchType = 'identical' | 'equivalent' | 'substitute';

export class ProductMatchSuggestionModel extends BaseModel {
  static tableName = 'product_match_suggestions';

  merchant_product_id?: string | null;
  supplier_product_id?: string | null;
  canonical_product_id?: string | null;
  raw_input!: string;
  candidate_type!: CandidateType;
  candidate_id!: string;
  confidence!: string; // numeric string from pg
  match_type!: MatchType;
  status!: SuggestionStatus;
  reason?: string | null;
  extracted_attributes!: Record<string, unknown>;
}
