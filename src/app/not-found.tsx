import React from 'react';
import Link from 'next/link';
import { Compass, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--main-border)] bg-[var(--main-card)] p-6 text-center space-y-4 shadow-md">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--main-border)] bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)]">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-extrabold text-[var(--main-text)]">Page not found</h1>
          <p className="text-sm text-[var(--main-muted)]">
            The requested Master CRM route does not exist or has moved.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--main-brand-green)] px-5 py-2 text-sm font-bold text-[var(--main-bg)]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Return to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
