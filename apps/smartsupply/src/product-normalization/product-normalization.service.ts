import { Injectable, NotFoundException } from '@nestjs/common';
import { transaction } from 'objection';
import { ProductMatchSuggestionModel } from '../models/product-match-suggestion.model';
import { ConfirmedProductMatchModel } from '../models/confirmed-product-match.model';
import { MerchantProductModel } from '../models/merchant-product.model';
import { SupplierProductModel } from '../models/supplier-product.model';
import { CanonicalProductModel } from '../models/canonical-product.model';
import { ProductSearchService } from '../product-search/product-search.service';

@Injectable()
export class ProductNormalizationService {
  constructor(private readonly search: ProductSearchService) {}

  async createCanonicalProductFromSupplierProduct(
    supplierProductId: string,
  ): Promise<CanonicalProductModel> {
    const sp = await SupplierProductModel.query().findById(supplierProductId);
    if (!sp) throw new NotFoundException(`Supplier product ${supplierProductId} not found`);

    return transaction(SupplierProductModel.knex(), async (trx) => {
      const cp = await CanonicalProductModel.query(trx).insert({
        normalized_name:
          sp.normalized_name || sp.raw_name,
        brand: sp.brand ?? null,
        category: sp.category ?? null,
        product_type: sp.product_type ?? null,
        variant: sp.variant ?? null,
        unit_size: sp.unit_size ?? null,
        package_type: sp.package_type ?? null,
        package_quantity: sp.package_quantity ?? null,
        attributes: {},
      });
      await SupplierProductModel.query(trx)
        .findById(sp.id)
        .patch({ canonical_product_id: cp.id });
      await this.search.indexCanonicalProduct(cp);
      return cp;
    });
  }

  async linkSupplierProductToCanonical(
    supplierProductId: string,
    canonicalProductId: string,
  ): Promise<void> {
    await SupplierProductModel.query()
      .findById(supplierProductId)
      .patch({ canonical_product_id: canonicalProductId })
      .execute();
  }

  async linkMerchantProductToSupplierProduct(
    merchantProductId: string,
    supplierProductId: string,
  ): Promise<void> {
    await MerchantProductModel.query()
      .findById(merchantProductId)
      .patch({ supplier_product_id: supplierProductId })
      .execute();
  }

  async linkMerchantProductToCanonical(
    merchantProductId: string,
    canonicalProductId: string,
  ): Promise<void> {
    await MerchantProductModel.query()
      .findById(merchantProductId)
      .patch({ canonical_product_id: canonicalProductId })
      .execute();
  }

  async acceptSuggestion(
    suggestionId: string,
    userId?: string,
  ): Promise<ConfirmedProductMatchModel> {
    const sug = await ProductMatchSuggestionModel.query().findById(suggestionId);
    if (!sug) throw new NotFoundException(`Suggestion ${suggestionId} not found`);

    return transaction(ProductMatchSuggestionModel.knex(), async (trx) => {
      await ProductMatchSuggestionModel.query(trx)
        .findById(suggestionId)
        .patch({ status: 'accepted' });

      // Wire the link based on candidate type.
      if (sug.candidate_type === 'supplier_product' && sug.merchant_product_id) {
        await MerchantProductModel.query(trx)
          .findById(sug.merchant_product_id)
          .patch({ supplier_product_id: sug.candidate_id });
      }
      if (sug.candidate_type === 'canonical_product') {
        if (sug.merchant_product_id) {
          await MerchantProductModel.query(trx)
            .findById(sug.merchant_product_id)
            .patch({ canonical_product_id: sug.candidate_id });
        }
        if (sug.supplier_product_id) {
          await SupplierProductModel.query(trx)
            .findById(sug.supplier_product_id)
            .patch({ canonical_product_id: sug.candidate_id });
        }
      }

      const matchType: ConfirmedProductMatchModel['match_type'] =
        sug.candidate_type === 'supplier_product'
          ? 'merchant_to_supplier'
          : sug.merchant_product_id
            ? 'merchant_to_canonical'
            : 'supplier_to_canonical';

      return ConfirmedProductMatchModel.query(trx).insert({
        merchant_product_id: sug.merchant_product_id ?? null,
        supplier_product_id:
          sug.candidate_type === 'supplier_product'
            ? sug.candidate_id
            : sug.supplier_product_id ?? null,
        canonical_product_id:
          sug.candidate_type === 'canonical_product'
            ? sug.candidate_id
            : sug.canonical_product_id ?? null,
        raw_input: sug.raw_input,
        confirmed_by_user_id: userId ?? null,
        match_type: matchType,
      });
    });
  }

  async rejectSuggestion(suggestionId: string): Promise<void> {
    const updated = await ProductMatchSuggestionModel.query()
      .findById(suggestionId)
      .patch({ status: 'rejected' })
      .execute();
    if (!updated) throw new NotFoundException(`Suggestion ${suggestionId} not found`);
  }
}
