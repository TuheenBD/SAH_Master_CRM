'use client';

import React from 'react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#091510] text-[#F3F4F6] flex items-center justify-center p-4 font-sans">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-[#2C5240] bg-[#12231B] p-6 text-center space-y-4 shadow-2xl"
        >
          <h1 className="text-lg font-extrabold text-white">Master CRM could not recover this session view</h1>
          <p className="text-sm text-[#B6C9BE]">
            Reload the application shell or return to the Executive Dashboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
            <button
              type="button"
              onClick={() => reset()}
              className="min-h-[44px] rounded-xl bg-[#C8A96A] px-4 py-2 text-sm font-bold text-[#0D1F17]"
            >
              Reload View
            </button>
            <a
              href="/"
              className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#2C5240] bg-[#162B22] px-4 py-2 text-sm font-semibold text-white"
            >
              Executive Dashboard
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
