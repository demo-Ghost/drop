/**
 * Extracted product attributes — the canonical shape returned by any parser
 * (rule-based, mock LLM, or future real LLM provider).
 */
export interface ExtractedAttributes {
  brand?: string;
  productType?: string;
  variant?: string;
  unitSize?: string;       // "330ml", "33x33", "1L"
  packageType?: string;    // "can", "bottle", "pack", "case"
  packageQuantity?: number;
  category?: string;
  language?: 'el' | 'en' | 'mixed';
  tokens?: string[];
  raw?: string;
}

export interface ParsedRowInput {
  rawName: string;
  quantity?: number | null;
  unit?: string | null;
}

/**
 * Implementations: a rule-based parser, a mock LLM, and (later) OpenAI.
 * Always synchronous-friendly via Promise so the interface is identical
 * for both fast deterministic and slow remote implementations.
 */
export interface AiProductParserProvider {
  readonly name: string;
  extractFromRawName(rawName: string): Promise<ExtractedAttributes>;
  extractFromParsedRow(row: ParsedRowInput): Promise<ExtractedAttributes>;
}

export const AI_PRODUCT_PARSER = Symbol('AI_PRODUCT_PARSER');
