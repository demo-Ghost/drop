import { BaseModel } from './base.model';

export type ParsedRowStatus = 'pending' | 'matched' | 'ignored';

export class ProductParsedRowModel extends BaseModel {
  static tableName = 'product_parsed_rows';

  uploaded_document_id!: string;
  raw_name!: string;
  quantity?: string | null;
  unit?: string | null;
  extracted_attributes!: Record<string, unknown>;
  status!: ParsedRowStatus;
}
