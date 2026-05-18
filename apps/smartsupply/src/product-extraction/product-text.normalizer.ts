import { Injectable } from '@nestjs/common';

export interface NormalizedUnit {
  value: number;
  unit: 'ml' | 'l' | 'g' | 'kg' | 'cm' | 'm' | 'piece' | 'unknown';
}

/**
 * Pure deterministic helpers used by the rule-based parser.
 * Kept side-effect-free so they can be unit tested in isolation.
 */
@Injectable()
export class ProductTextNormalizer {
  /** Strip diacritics, uppercase, collapse whitespace, normalize separators. */
  normalize(input: string): string {
    return input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[χΧ]/g, 'X') // greek chi → latin x in counts (24Χ330)
      .replace(/[αΑ]/g, 'A')
      .replace(/[εΕ]/g, 'E')
      .replace(/[ιΙ]/g, 'I')
      .replace(/[οΟ]/g, 'O')
      .replace(/[υΥ]/g, 'Y')
      .toUpperCase()
      .replace(/[,;:]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Detect language by character ranges. */
  detectLanguage(input: string): 'el' | 'en' | 'mixed' {
    const hasGreek = /[\u0370-\u03FF\u1F00-\u1FFF]/.test(input);
    const hasLatin = /[A-Za-z]/.test(input);
    if (hasGreek && hasLatin) return 'mixed';
    if (hasGreek) return 'el';
    return 'en';
  }

  /** Parse "330ml", "1L", "33x33", "1.5kg" → string display + numeric value when possible. */
  normalizeUnits(token: string): NormalizedUnit | null {
    const t = token.toLowerCase().replace(',', '.');
    const m = /^(\d+(?:\.\d+)?)(ml|l|g|kg|cm|m)$/.exec(t);
    if (!m) return null;
    const value = parseFloat(m[1]);
    const unit = m[2] as NormalizedUnit['unit'];
    return { value, unit };
  }

  /**
   * Parse package info patterns:
   *   "24X330"   → { qty: 24, sizeToken: '330' }
   *   "X24"      → { qty: 24 }
   *   "500ΤΜΧ"   → { qty: 500 } (greek "τμχ" = pcs)
   *   "PACK X 6" → { qty: 6 }
   */
  normalizePackageInfo(input: string): {
    packageQuantity?: number;
    sizeToken?: string;
  } {
    const norm = this.normalize(input);

    // "24X330" or "24 X 330"
    const both = /(\d+)\s*X\s*(\d+(?:\.\d+)?)/.exec(norm);
    if (both) {
      return { packageQuantity: Number(both[1]), sizeToken: both[2] };
    }

    // "X24" or "X 24"
    const xQty = /\bX\s*(\d+)\b/.exec(norm);
    if (xQty) return { packageQuantity: Number(xQty[1]) };

    // "500ΤΜΧ" / "500TMX" / "500PCS"
    const pcs = /(\d+)\s*(?:TMX|TMHX|PCS|PIECES|TEM)/.exec(norm);
    if (pcs) return { packageQuantity: Number(pcs[1]) };

    // "24αδα" → 24-pack
    const ada = /(\d+)\s*ADA/.exec(norm); // αδα → ADA after diacritic strip
    if (ada) return { packageQuantity: Number(ada[1]) };

    return {};
  }
}
