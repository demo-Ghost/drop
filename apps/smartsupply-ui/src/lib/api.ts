export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? 'http://localhost:3002';

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export interface Suggestion {
  id: string;
  raw_input: string;
  candidate_type: 'supplier_product' | 'canonical_product';
  candidate_id: string;
  confidence: string; // numeric as string from pg
  match_type: 'identical' | 'equivalent' | 'substitute';
  status: 'pending' | 'accepted' | 'rejected';
  reason: string | null;
  extracted_attributes: Record<string, unknown>;
  merchant_product_id: string | null;
  supplier_product_id: string | null;
  canonical_product_id: string | null;
  created_at: string;
}

export interface SupplierHit {
  id: string;
  raw_name: string;
  brand?: string | null;
  product_type?: string | null;
  unit_size?: string | null;
  package_type?: string | null;
  package_quantity?: number | null;
  available: boolean;
}

export interface CanonicalHit {
  id: string;
  normalized_name: string;
  brand?: string | null;
  product_type?: string | null;
  unit_size?: string | null;
  package_quantity?: number | null;
}

export interface ScoredSupplier {
  candidate: SupplierHit;
  candidateType: 'supplier_product';
  confidence: number;
  matchType: 'identical' | 'equivalent' | 'substitute';
  reasons: string[];
}

export interface ScoredCanonical {
  candidate: CanonicalHit;
  candidateType: 'canonical_product';
  confidence: number;
  matchType: 'identical' | 'equivalent' | 'substitute';
  reasons: string[];
}

export interface RawMatchResponse {
  extracted: Record<string, unknown>;
  supplierCandidates: ScoredSupplier[];
  canonicalCandidates: ScoredCanonical[];
}
