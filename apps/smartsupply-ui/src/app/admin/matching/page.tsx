'use client';

import { useEffect, useState } from 'react';
import { api, type Suggestion } from '@/lib/api';

type Filter = 'pending' | 'accepted' | 'rejected' | 'low';

interface AttrLine {
  label: string;
  value: string;
}

function attrLines(attrs: Record<string, unknown>): AttrLine[] {
  const out: AttrLine[] = [];
  const keys = ['brand', 'productType', 'variant', 'unitSize', 'packageType', 'packageQuantity'];
  for (const k of keys) {
    const v = attrs[k];
    if (v == null || v === '') continue;
    out.push({
      label: k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()),
      value: String(v),
    });
  }
  return out;
}

function confidenceBadge(c: number) {
  const pct = Math.round(c * 100);
  let cls = 'bg-slate-200 text-slate-800';
  if (c >= 0.95) cls = 'bg-emerald-200 text-emerald-900';
  else if (c >= 0.75) cls = 'bg-amber-200 text-amber-900';
  else cls = 'bg-rose-200 text-rose-900';
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      Confidence: {pct}%
    </span>
  );
}

export default function MatchingPage() {
  const [filter, setFilter] = useState<Filter>('pending');
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filter === 'pending' || filter === 'accepted' || filter === 'rejected') {
        params.set('status', filter);
      }
      if (filter === 'low') {
        params.set('status', 'pending');
        params.set('maxConfidence', '0.75');
      }
      const data = await api<{ items: Suggestion[] }>(
        `/admin/product-match-suggestions?${params}`,
      );
      setItems(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function act(id: string, action: 'accept' | 'reject') {
    try {
      await api(`/admin/product-match-suggestions/${id}/${action}`, { method: 'PATCH', body: '{}' });
      setItems((prev) => prev.filter((it) => it.id !== id));
    } catch (e) {
      alert((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Product Matching Review</h1>
        <div className="flex gap-2">
          {(['pending', 'low', 'accepted', 'rejected'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded border px-3 py-1 text-sm ${
                filter === f ? 'bg-slate-900 text-white' : 'bg-white text-slate-800'
              }`}
            >
              {f === 'low' ? 'Low confidence' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading…</p>}
      {error && <p className="text-sm text-rose-600">Error: {error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="text-sm text-slate-500">No suggestions for this filter.</p>
      )}

      <div className="space-y-3">
        {items.map((s) => (
          <SuggestionCard key={s.id} suggestion={s} onAccept={() => act(s.id, 'accept')} onReject={() => act(s.id, 'reject')} />
        ))}
      </div>
    </div>
  );
}

function SuggestionCard({
  suggestion,
  onAccept,
  onReject,
}: {
  suggestion: Suggestion;
  onAccept: () => void;
  onReject: () => void;
}) {
  const lines = attrLines(suggestion.extracted_attributes);
  const conf = Number(suggestion.confidence);
  return (
    <article className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-xs uppercase text-slate-500">Raw input</p>
          <p className="text-base font-medium">{suggestion.raw_input}</p>
          <div className="mt-3 space-y-1 text-sm text-slate-700">
            {lines.map((l) => (
              <div key={l.label}>
                <span className="text-slate-500">{l.label}: </span>
                <span>{l.value}</span>
              </div>
            ))}
            {lines.length === 0 && (
              <p className="text-xs text-slate-400">No structured attributes extracted.</p>
            )}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase text-slate-500">Suggested match</p>
            {confidenceBadge(conf)}
          </div>
          <p className="text-sm text-slate-600">
            Type: <span className="font-medium">{suggestion.match_type}</span>
            <span className="ml-3">Candidate: {suggestion.candidate_type}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">ID {suggestion.candidate_id}</p>
          {suggestion.reason && (
            <p className="mt-2 text-sm text-slate-700">Reason: {suggestion.reason}</p>
          )}
          <div className="mt-4 flex gap-2">
            <button
              onClick={onAccept}
              className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Accept
            </button>
            <button
              onClick={onReject}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reject
            </button>
            <button
              disabled
              title="Wire to /product-normalization endpoint when implemented"
              className="rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-400"
            >
              Create New Canonical Product
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
