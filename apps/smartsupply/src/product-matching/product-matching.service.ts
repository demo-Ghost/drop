import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProductExtractionService } from '../product-extraction/product-extraction.service';
import {
  ProductSearchService,
  SupplierSearchDoc,
  CanonicalSearchDoc,
} from '../product-search/product-search.service';
import { ProductMatchSuggestionModel } from '../models/product-match-suggestion.model';
import { ConfirmedProductMatchModel } from '../models/confirmed-product-match.model';
import { MerchantProductModel } from '../models/merchant-product.model';
import { SupplierProductModel } from '../models/supplier-product.model';
import { ExtractedAttributes } from '../product-extraction/ai-product-parser.interface';
import { KNEX_CONNECTION } from '../database/knex.token';
import type { Knex } from 'knex';
import type { AppConfig } from '../config/configuration';

export type ScoreReason = string;
export type CandidateMatchType = 'identical' | 'equivalent' | 'substitute';

export interface ScoredCandidate<T> {
  candidate: T;
  candidateType: 'supplier_product' | 'canonical_product';
  confidence: number;
  matchType: CandidateMatchType;
  reasons: ScoreReason[];
}

@Injectable()
export class ProductMatchingService {
  constructor(
    private readonly extraction: ProductExtractionService,
    private readonly search: ProductSearchService,
    private readonly config: ConfigService<AppConfig, true>,
    @Inject(KNEX_CONNECTION) private readonly knex: Knex,
  ) {}

  /** Public entry: take any merchant text and produce suggestions + extracted attrs. */
  async suggestMatchesForRawInput(
    rawInput: string,
    opts: { merchantId?: string } = {},
  ): Promise<{
    extracted: ExtractedAttributes;
    supplierCandidates: ScoredCandidate<SupplierSearchDoc>[];
    canonicalCandidates: ScoredCandidate<CanonicalSearchDoc>[];
  }> {
    const extracted = await this.extraction.extractFromRawName(rawInput);

    const queryTerms = [
      extracted.brand,
      extracted.productType,
      extracted.unitSize,
      extracted.variant,
    ]
      .filter(Boolean)
      .join(' ') || rawInput;

    const supplierHits = await this.search.searchSupplierProducts(queryTerms, undefined, 8);
    const canonicalHits = await this.search.searchCanonicalProducts(queryTerms, undefined, 8);

    const supplierCandidates = await Promise.all(
      supplierHits.map(async (hit) => ({
        candidate: hit,
        candidateType: 'supplier_product' as const,
        ...(await this.scoreSupplierCandidate(extracted, hit, opts.merchantId)),
      })),
    );

    const canonicalCandidates = canonicalHits.map((hit) => ({
      candidate: hit,
      candidateType: 'canonical_product' as const,
      ...this.scoreCanonicalCandidate(extracted, hit),
    }));

    supplierCandidates.sort((a, b) => b.confidence - a.confidence);
    canonicalCandidates.sort((a, b) => b.confidence - a.confidence);

    return { extracted, supplierCandidates, canonicalCandidates };
  }

  async suggestSupplierMatchesForMerchantProduct(
    merchantProductId: string,
  ): Promise<ProductMatchSuggestionModel[]> {
    const mp = await MerchantProductModel.query().findById(merchantProductId);
    if (!mp) throw new Error(`Merchant product ${merchantProductId} not found`);

    const text = mp.merchant_alias || mp.display_name || mp.raw_name;
    const result = await this.suggestMatchesForRawInput(text, { merchantId: mp.merchant_id });
    return this.persistSuggestions({
      rawInput: text,
      extracted: result.extracted,
      candidates: result.supplierCandidates,
      merchantProductId,
    });
  }

  async suggestCanonicalMatchesForSupplierProduct(
    supplierProductId: string,
  ): Promise<ProductMatchSuggestionModel[]> {
    const sp = await SupplierProductModel.query().findById(supplierProductId);
    if (!sp) throw new Error(`Supplier product ${supplierProductId} not found`);

    const text = sp.normalized_name || sp.raw_name;
    const extracted = await this.extraction.extractFromRawName(text);
    const queryTerms = [extracted.brand, extracted.productType, extracted.unitSize]
      .filter(Boolean)
      .join(' ') || text;

    const canonicalHits = await this.search.searchCanonicalProducts(queryTerms, undefined, 8);
    const candidates = canonicalHits.map((hit) => ({
      candidate: hit,
      candidateType: 'canonical_product' as const,
      ...this.scoreCanonicalCandidate(extracted, hit),
    }));
    candidates.sort((a, b) => b.confidence - a.confidence);

    return this.persistSuggestions({
      rawInput: text,
      extracted,
      candidates,
      supplierProductId,
    });
  }

  /**
   * Persist suggestions filtered by configured thresholds.
   * Auto-match (>= auto threshold) is recorded as a suggestion in 'pending' state too —
   * the caller may decide to auto-accept based on policy.
   */
  async persistSuggestions(args: {
    rawInput: string;
    extracted: ExtractedAttributes;
    candidates: ScoredCandidate<SupplierSearchDoc | CanonicalSearchDoc>[];
    merchantProductId?: string;
    supplierProductId?: string;
  }): Promise<ProductMatchSuggestionModel[]> {
    if (!args.candidates.length) return [];
    const reviewThreshold = this.config.get('confidence', { infer: true }).review;

    const rows = args.candidates
      .filter((c) => c.confidence >= reviewThreshold || c.matchType === 'identical')
      .slice(0, 5)
      .map((c) => ({
        merchant_product_id: args.merchantProductId ?? null,
        supplier_product_id:
          args.supplierProductId ??
          (c.candidateType === 'supplier_product' ? c.candidate.id : null),
        canonical_product_id:
          c.candidateType === 'canonical_product' ? c.candidate.id : null,
        raw_input: args.rawInput,
        candidate_type: c.candidateType,
        candidate_id: c.candidate.id,
        confidence: c.confidence.toFixed(4),
        match_type: c.matchType,
        status: 'pending' as const,
        reason: c.reasons.join('; '),
        extracted_attributes: args.extracted as unknown as Record<string, unknown>,
      }));

    if (!rows.length) return [];
    return ProductMatchSuggestionModel.query().insert(rows).execute();
  }

  /**
   * Confidence + reason model for SUPPLIER candidates.
   * Boosts brand/type/size/qty/sku match; penalizes conflicts and unavailability.
   * Adds boost when a previous confirmed match exists between this merchant + candidate.
   */
  async scoreSupplierCandidate(
    extracted: ExtractedAttributes,
    candidate: SupplierSearchDoc,
    merchantId?: string,
  ): Promise<{ confidence: number; matchType: CandidateMatchType; reasons: string[] }> {
    let score = 0.4; // baseline if it surfaced from the search index at all
    const reasons: string[] = ['Surfaced by search engine'];

    const eq = (a?: string | null, b?: string | null) =>
      !!a && !!b && a.toLowerCase() === b.toLowerCase();

    if (eq(extracted.brand, candidate.brand)) {
      score += 0.2;
      reasons.push('Brand matches');
    } else if (extracted.brand && candidate.brand && !eq(extracted.brand, candidate.brand)) {
      score -= 0.2;
      reasons.push('Brand conflicts');
    }

    if (eq(extracted.productType, candidate.product_type)) {
      score += 0.15;
      reasons.push('Product type matches');
    } else if (
      extracted.productType &&
      candidate.product_type &&
      !eq(extracted.productType, candidate.product_type)
    ) {
      score -= 0.15;
      reasons.push('Product type conflicts');
    }

    if (eq(extracted.unitSize, candidate.unit_size)) {
      score += 0.15;
      reasons.push('Unit size matches');
    } else if (extracted.unitSize && candidate.unit_size && !eq(extracted.unitSize, candidate.unit_size)) {
      score -= 0.1;
      reasons.push('Unit size conflicts');
    }

    if (
      typeof extracted.packageQuantity === 'number' &&
      candidate.package_quantity === extracted.packageQuantity
    ) {
      score += 0.1;
      reasons.push('Package quantity matches');
    } else if (
      typeof extracted.packageQuantity === 'number' &&
      typeof candidate.package_quantity === 'number' &&
      candidate.package_quantity !== extracted.packageQuantity
    ) {
      score -= 0.1;
      reasons.push('Package quantity conflicts');
    }

    if (eq(extracted.packageType, candidate.package_type)) {
      score += 0.05;
      reasons.push('Package type matches');
    }

    // Variant: explicit conflict like classic vs zero is critical.
    if (extracted.variant && candidate.variant && !eq(extracted.variant, candidate.variant)) {
      score -= 0.25;
      reasons.push(`Variant conflict (${extracted.variant} vs ${candidate.variant})`);
    } else if (eq(extracted.variant, candidate.variant)) {
      score += 0.05;
      reasons.push('Variant matches');
    }

    if (!candidate.available) {
      score -= 0.1;
      reasons.push('Candidate unavailable');
    }

    // Memory boost: previous confirmation by same merchant on this supplier product.
    if (merchantId) {
      const prior = await ConfirmedProductMatchModel.query()
        .where('supplier_product_id', candidate.id)
        .whereExists(
          MerchantProductModel.query()
            .whereColumn(
              'merchant_products.id',
              'confirmed_product_matches.merchant_product_id',
            )
            .andWhere('merchant_products.merchant_id', merchantId),
        )
        .first()
        .execute();
      if (prior) {
        score += 0.2;
        reasons.push('Merchant has confirmed this match before');
      }
    }

    score = Math.max(0, Math.min(1, score));

    // Match type:
    //  - identical:  brand + variant + size + qty all match
    //  - equivalent: type + size match, brand/variant absent or matching
    //  - substitute: type matches but brand/variant explicitly differs
    let matchType: CandidateMatchType = 'equivalent';
    if (
      eq(extracted.brand, candidate.brand) &&
      eq(extracted.unitSize, candidate.unit_size) &&
      (typeof extracted.packageQuantity !== 'number' ||
        candidate.package_quantity === extracted.packageQuantity) &&
      (!extracted.variant || !candidate.variant || eq(extracted.variant, candidate.variant))
    ) {
      matchType = 'identical';
    } else if (
      extracted.brand &&
      candidate.brand &&
      !eq(extracted.brand, candidate.brand) &&
      eq(extracted.productType, candidate.product_type)
    ) {
      matchType = 'substitute';
    }

    return { confidence: score, matchType, reasons };
  }

  scoreCanonicalCandidate(
    extracted: ExtractedAttributes,
    candidate: CanonicalSearchDoc,
  ): { confidence: number; matchType: CandidateMatchType; reasons: string[] } {
    let score = 0.4;
    const reasons: string[] = ['Surfaced by search engine'];
    const eq = (a?: string | null, b?: string | null) =>
      !!a && !!b && a.toLowerCase() === b.toLowerCase();

    if (eq(extracted.brand, candidate.brand)) {
      score += 0.2;
      reasons.push('Brand matches');
    }
    if (eq(extracted.productType, candidate.product_type)) {
      score += 0.2;
      reasons.push('Product type matches');
    }
    if (eq(extracted.unitSize, candidate.unit_size)) {
      score += 0.15;
      reasons.push('Unit size matches');
    }
    if (
      typeof extracted.packageQuantity === 'number' &&
      candidate.package_quantity === extracted.packageQuantity
    ) {
      score += 0.1;
      reasons.push('Package quantity matches');
    }
    score = Math.max(0, Math.min(1, score));

    return {
      confidence: score,
      matchType: eq(extracted.brand, candidate.brand) ? 'identical' : 'equivalent',
      reasons,
    };
  }
}
