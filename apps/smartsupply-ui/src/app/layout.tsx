import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'SmartSupply',
  description: 'AI-assisted product matching for B2B ordering',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b bg-white">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-4">
            <Link href="/" className="text-lg font-semibold">
              SmartSupply
            </Link>
            <nav className="flex gap-4 text-sm text-slate-700">
              <Link href="/admin/matching" className="hover:underline">
                Admin · Matching
              </Link>
              <Link href="/merchant/products/search" className="hover:underline">
                Merchant · Search
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
