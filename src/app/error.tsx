'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Master CRM route error:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div
        role="alert"
        className="w-full max-w-md rounded-2xl border border-[var(--main-border)] bg-[var(--main-card)] p-6 text-center space-y-4 shadow-md"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-extrabold text-[var(--main-text)]">
            This view could not load
          </h1>
          <p className="text-sm text-[var(--main-muted)] leading-relaxed">
            An unexpected interruption occurred while rendering this module. Your saved records remain intact.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--main-brand-green)] px-4 py-2 text-sm font-bold text-[var(--main-bg)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--main-border)] bg-[var(--main-card-sub)] px-4 py-2 text-sm font-semibold text-[var(--main-text)]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
