import { Injectable } from '@nestjs/common';
import {
  AiProductParserProvider,
  ExtractedAttributes,
  ParsedRowInput,
} from './ai-product-parser.interface';
import { ProductTextNormalizer } from './product-text.normalizer';

/**
 * Mock AI parser — purely deterministic rules over a small dictionary.
 *
 * Replace with a real LLM-backed implementation by writing another
 * AiProductParserProvider and wiring it in product-extraction.module.ts.
 */
@Injectable()
export class MockAiProductParser implements AiProductParserProvider {
  readonly name = 'mock';

  // Keep dictionaries here so they're easy to extend; no external file I/O.
  private readonly brands: Array<{ regex: RegExp; brand: string; productType?: string }> = [
    { regex: /\bCOCA[\s-]?COLA\b|\bΚΟΚΑ\b/i, brand: 'Coca-Cola', productType: 'cola' },
    { regex: /\bPEPSI\b/i, brand: 'Pepsi', productType: 'cola' },
    { regex: /\bALPHA\b|\bΑΛΦΑ\b/i, brand: 'Alpha', productType: 'beer' },
    { regex: /\bAMSTEL\b/i, brand: 'Amstel', productType: 'beer' },
    { regex: /\bHEINEKEN\b/i, brand: 'Heineken', productType: 'beer' },
  ];

  private readonly productTypes: Array<{ regex: RegExp; productType: string; category?: string }> = [
    { regex: /\bCOLA\b|\bΚΟΛΑ\b/i, productType: 'cola', category: 'beverage' },
    { regex: /\bBEER\b|\bΜΠΥΡ/i, productType: 'beer', category: 'beverage' },
    { regex: /\bWATER\b|\bΝΕΡΟ\b/i, productType: 'water', category: 'beverage' },
    { regex: /\bNAPKIN/i, productType: 'napkins', category: 'consumable' },
    { regex: /\bΧΑΡΤΟΠΕΤΣΕΤ/i, productType: 'napkins', category: 'consumable' },
    { regex: /\bCOFFEE\b|\bΚΑΦΕ\b/i, productType: 'coffee', category: 'beverage' },
  ];

  private readonly variants: Array<{ regex: RegExp; variant: string }> = [
    { regex: /\bZERO\b|ΖΕΡΟ/i, variant: 'zero' },
    { regex: /\bLIGHT\b|ΛΑΙΤ/i, variant: 'light' },
    { regex: /\bDIET\b/i, variant: 'diet' },
    { regex: /\bCLASSIC\b|ΚΛΑΣΙΚ/i, variant: 'classic' },
  ];

  private readonly packageTypes: Array<{ regex: RegExp; packageType: string }> = [
    { regex: /\bCAN\b|ΚΟΥΤ(?:ΑΚΙ|Ι)/i, packageType: 'can' },
    { regex: /\bBOTTLE\b|ΜΠΟΥΚΑΛ/i, packageType: 'bottle' },
    { regex: /\bPACK\b|ΠΑΚΕΤΟ|ΠΑΚ/i, packageType: 'pack' },
    { regex: /\bCASE\b|ΚΙΒΩΤ/i, packageType: 'case' },
  ];

  constructor(private readonly normalizer: ProductTextNormalizer) {}

  async extractFromRawName(rawName: string): Promise<ExtractedAttributes> {
    return this.parse(rawName);
  }

  async extractFromParsedRow(row: ParsedRowInput): Promise<ExtractedAttributes> {
    const base = await this.parse(row.rawName);
    if (!base.packageType && row.unit) {
      const unitLc = row.unit.toLowerCase();
      if (['case', 'pack', 'bottle', 'can'].includes(unitLc)) {
        base.packageType = unitLc;
      }
    }
    return base;
  }

  private async parse(input: string): Promise<ExtractedAttributes> {
    const language = this.normalizer.detectLanguage(input);
    const normalized = this.normalizer.normalize(input);
    const tokens = normalized.split(/\s+/).filter(Boolean);

    const result: ExtractedAttributes = {
      raw: input,
      tokens,
      language,
    };

    // Brand
    for (const b of this.brands) {
      if (b.regex.test(input) || b.regex.test(normalized)) {
        result.brand = b.brand;
        if (b.productType && !result.productType) result.productType = b.productType;
        break;
      }
    }

    // Product type
    if (!result.productType) {
      for (const p of this.productTypes) {
        if (p.regex.test(input) || p.regex.test(normalized)) {
          result.productType = p.productType;
          if (p.category) result.category = p.category;
          break;
        }
      }
    } else {
      const pt = this.productTypes.find((p) => p.productType === result.productType);
      if (pt?.category) result.category = pt.category;
    }

    // Variant
    for (const v of this.variants) {
      if (v.regex.test(input) || v.regex.test(normalized)) {
        result.variant = v.variant;
        break;
      }
    }
    if (result.brand === 'Coca-Cola' && !result.variant) {
      result.variant = 'classic';
    }

    // Package type
    for (const pt of this.packageTypes) {
      if (pt.regex.test(input) || pt.regex.test(normalized)) {
        result.packageType = pt.packageType;
        break;
      }
    }

    // Package quantity + size
    const pkg = this.normalizer.normalizePackageInfo(input);
    if (pkg.packageQuantity) result.packageQuantity = pkg.packageQuantity;

    // Unit size: prefer explicit "330ml" / "1L" pattern, then fallback to size token.
    const sizeMatch = /(\d+(?:[.,]\d+)?)\s*(ML|L|G|KG|CM|M)\b/i.exec(input);
    if (sizeMatch) {
      const num = sizeMatch[1].replace(',', '.');
      result.unitSize = `${num}${sizeMatch[2].toLowerCase()}`;
    } else if (pkg.sizeToken) {
      // Heuristic: if number is 100..2000 assume ml (beverage default)
      const n = Number(pkg.sizeToken);
      if (n >= 100 && n <= 2000) result.unitSize = `${n}ml`;
    }

    // Dimension pattern "33X33"
    const dims = /(\d+)\s*X\s*(\d+)(?!\s*\d)/i.exec(normalized);
    if (dims && !result.unitSize && result.productType === 'napkins') {
      result.unitSize = `${dims[1]}x${dims[2]}`;
    }

    // Default packageType for cola/beer if size is small + qty present.
    if (
      !result.packageType &&
      result.packageQuantity &&
      result.unitSize?.endsWith('ml') &&
      Number(result.unitSize.replace('ml', '')) <= 500
    ) {
      result.packageType = 'can';
    }

    return result;
  }
}
