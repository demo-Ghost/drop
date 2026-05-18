import { Injectable } from '@nestjs/common';
import { transaction } from 'objection';
import { UploadedDocumentModel, DocumentType } from '../models/uploaded-document.model';
import { ProductParsedRowModel } from '../models/product-parsed-row.model';
import { ProductExtractionService } from '../product-extraction/product-extraction.service';
import { ProductMatchingService } from '../product-matching/product-matching.service';

export interface UploadRow {
  rawName: string;
  quantity?: number | null;
  unit?: string | null;
}

/**
 * For now: accepts mock JSON rows. Real OCR/CSV/Excel parsing can be added by
 * implementing a DocumentParser interface that produces UploadRow[].
 */
export interface DocumentParser {
  parse(rawText: string): Promise<UploadRow[]>;
}

@Injectable()
export class UploadProcessingService {
  constructor(
    private readonly extraction: ProductExtractionService,
    private readonly matching: ProductMatchingService,
  ) {}

  async ingestMock(args: {
    type: DocumentType;
    rows: UploadRow[];
    merchantId?: string;
    supplierId?: string;
    fileName?: string;
    uploadedByUserId?: string;
  }): Promise<UploadedDocumentModel> {
    return transaction(UploadedDocumentModel.knex(), async (trx) => {
      const doc = await UploadedDocumentModel.query(trx).insert({
        type: args.type,
        merchant_id: args.merchantId ?? null,
        supplier_id: args.supplierId ?? null,
        uploaded_by_user_id: args.uploadedByUserId ?? null,
        file_name: args.fileName ?? null,
        status: 'parsed',
        parsed_rows: args.rows as unknown as object[],
      });

      for (const row of args.rows) {
        const extracted = await this.extraction.extractFromParsedRow(row);
        await ProductParsedRowModel.query(trx).insert({
          uploaded_document_id: doc.id,
          raw_name: row.rawName,
          quantity: row.quantity != null ? String(row.quantity) : null,
          unit: row.unit ?? null,
          extracted_attributes: extracted as unknown as Record<string, unknown>,
          status: 'pending',
        });
      }
      return doc;
    });
  }

  async getParsedRows(documentId: string): Promise<ProductParsedRowModel[]> {
    return ProductParsedRowModel.query()
      .where('uploaded_document_id', documentId)
      .orderBy('created_at', 'asc')
      .execute();
  }

  /** Generate match suggestions for every pending parsed row of a document. */
  async generateSuggestionsForDocument(
    documentId: string,
  ): Promise<{ rowId: string; suggestions: number }[]> {
    const rows = await this.getParsedRows(documentId);
    const doc = await UploadedDocumentModel.query().findById(documentId);
    const merchantId = doc?.merchant_id ?? undefined;

    const out: { rowId: string; suggestions: number }[] = [];
    for (const row of rows) {
      if (row.status !== 'pending') continue;
      const result = await this.matching.suggestMatchesForRawInput(row.raw_name, {
        merchantId,
      });
      const persisted = await this.matching.persistSuggestions({
        rawInput: row.raw_name,
        extracted: result.extracted,
        candidates: [...result.supplierCandidates, ...result.canonicalCandidates],
      });
      out.push({ rowId: row.id, suggestions: persisted.length });
    }
    return out;
  }
}
