'use client';

import { useState } from 'react';
import { api, type RawMatchResponse, type ScoredSupplier } from '@/lib/api';

function friendlyConfidence(c: number) {
  if (c >= 0.9) return { label: 'Suggested match', cls: 'text-emerald-700' };
  if (c >= 0.75) return { label: 'Needs confirmation', cls: 'text-amber-700' };
  return { label: 'Possible alternative', cls: 'text-slate-500' };
}

export default function MerchantSearchPage() {
  const [query, setQuery] = useState('');
  const [data, setData] = useState<RawMatchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api<RawMatchResponse>('/product-matching/raw', {
        method: 'POST',
        body: JSON.stringify({ rawInput: query }),
      });
      setData(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Search your usual products</h1>
      <form onSubmit={search} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. κόκα κουτάκι"
          className="flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          disabled={loading}
        >
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && <p className="text-sm text-rose-600">Error: {error}</p>}

      {data && (
        <div className="space-y-3">
          {data.supplierCandidates.length === 0 && (
            <p className="text-sm text-slate-500">
              No suppliers matched. Try a different name.
            </p>
          )}
          {data.supplierCandidates.map((c) => (
            <SupplierResultCard key={c.candidate.id} item={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function SupplierResultCard({ item }: { item: ScoredSupplier }) {
  const { label, cls } = friendlyConfidence(item.confidence);
  const isSubstitute = item.matchType === 'substitute';
  return (
    <article className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-base font-medium">{item.candidate.raw_name}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {[item.candidate.brand, item.candidate.unit_size, item.candidate.package_type, item.candidate.package_quantity ? `x${item.candidate.package_quantity}` : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <p className={`mt-2 text-sm font-medium ${cls}`}>
            {isSubstitute ? 'Possible alternative' : label}
          </p>
          {item.reasons.length > 0 && (
            <p className="mt-1 text-xs text-slate-500">
              We&apos;ll remember this choice. Why: {item.reasons.slice(0, 3).join('; ')}.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {item.matchType === 'identical' ? (
            <button className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700">
              Add to My Products
            </button>
          ) : isSubstitute ? (
            <button className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
              View Alternative
            </button>
          ) : (
            <button className="rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm text-amber-900 hover:bg-amber-100">
              Review
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
