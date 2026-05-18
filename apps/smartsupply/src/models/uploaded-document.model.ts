import { BaseModel } from './base.model';

export type DocumentType = 'invoice' | 'excel' | 'csv' | 'supplier_catalog' | 'other';
export type DocumentStatus =
  | 'uploaded'
  | 'parsed'
  | 'needs_review'
  | 'completed'
  | 'failed';

export class UploadedDocumentModel extends BaseModel {
  static tableName = 'uploaded_documents';

  merchant_id?: string | null;
  supplier_id?: string | null;
  uploaded_by_user_id?: string | null;
  type!: DocumentType;
  file_name?: string | null;
  status!: DocumentStatus;
  raw_text?: string | null;
  parsed_rows?: unknown[] | null;
}
