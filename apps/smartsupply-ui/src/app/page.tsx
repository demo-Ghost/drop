import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">SmartSupply</h1>
      <p className="text-slate-600">
        AI-assisted product matching for B2B ordering. Two surfaces:
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/matching"
          className="block rounded-lg border bg-white p-6 shadow-sm hover:border-slate-400"
        >
          <h2 className="text-lg font-semibold">Admin · Matching Review</h2>
          <p className="mt-2 text-sm text-slate-600">
            Review pending product match suggestions, accept or reject.
          </p>
        </Link>
        <Link
          href="/merchant/products/search"
          className="block rounded-lg border bg-white p-6 shadow-sm hover:border-slate-400"
        >
          <h2 className="text-lg font-semibold">Merchant · Product Search</h2>
          <p className="mt-2 text-sm text-slate-600">
            Type how you usually call a product — we'll suggest the right one.
          </p>
        </Link>
      </div>
    </div>
  );
}
