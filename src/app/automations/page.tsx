'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import { Clock, ExternalLink, Mail } from 'lucide-react';
import { CompanyCode, formatEntityLabel } from '@/lib/types';

function formatStageLabel(stage: string): string {
  switch (stage) {
    case 'PROPOSAL_QUOTATION_SENT':
      return 'Proposal / Quotation Sent';
    case 'MEETING_DEMO_SCHEDULED':
      return 'Meeting / Demo Scheduled';
    case 'CONTACTED':
      return 'Contacted';
    default:
      return stage
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

export default function AutomationsPage() {
  const searchParams = useSearchParams();
  const activeCompany = (searchParams.get('company') as CompanyCode) || 'CONSOLIDATED';

  const sequences = [
    {
      id: 'seq-1',
      company: 'BIZMAN' as const,
      name: 'DOOH Proposal 3-Step Follow-Up Sequence',
      triggerStage: 'PROPOSAL_QUOTATION_SENT',
      activeEnrolled: 8,
      status: 'ACTIVE',
      steps: [
        {
          step: 1,
          delay: 'Immediate upon stage trigger',
          subject: 'Bizman Media: Comprehensive DOOH Slot Proposal & Availability Matrix',
          preview: 'Dear {{contactPerson}}, thank you for discussing the upcoming DOOH campaign...',
        },
        {
          step: 2,
          delay: '3 Days after Step 1',
          subject: 'Regarding Your Screen Reservation at Dhanmondi & Gulshan Hubs',
          preview: 'Hi {{contactPerson}}, following up on our proposal sent earlier this week...',
        },
        {
          step: 3,
          delay: '5 Days after Step 2',
          subject: 'Special Rate Lock for Q4 Festive Broadcast Schedule',
          preview: 'Hello {{contactPerson}}, we are finalizing screen allocation for next month...',
        },
      ],
    },
    {
      id: 'seq-2',
      company: 'LINDA' as const,
      name: 'Corporate Retreat & Investor Timeshare Onboarding Drip',
      triggerStage: 'MEETING_DEMO_SCHEDULED',
      activeEnrolled: 6,
      status: 'ACTIVE',
      steps: [
        {
          step: 1,
          delay: 'Immediate',
          subject: 'Linda Resort Limited: Executive Retreat Proposal & Villa Deck',
          preview: 'Thank you for your interest in Linda Resort. Attached is our Fast-Track Execution Plan & Villa Portfolio...',
        },
        {
          step: 2,
          delay: '2 Days after Step 1',
          subject: 'Linda Resort: High-Net-Worth Investor Timeshare Model & Projected 18% Yield',
          preview: 'Exploring the passive hospitality equity returns on our 1-Unit Couple Private Pool Villas...',
        },
      ],
    },
    {
      id: 'seq-3',
      company: 'ARIELMC' as const,
      name: 'European & UK Importers Jute & Leather Sourcing Drip',
      triggerStage: 'CONTACTED',
      activeEnrolled: 12,
      status: 'ACTIVE',
      steps: [
        {
          step: 1,
          delay: 'Immediate',
          subject: 'Ariel Marketing & Communications: Ethical Sourcing Portfolio (UK & EU Compliance)',
          preview: 'Dear {{contactPerson}}, pleased to introduce our biodegradable jute goods and SEDEX certified facilities...',
        },
        {
          step: 2,
          delay: '4 Days after Step 1',
          subject: 'Complimentary Prototype Samples Dispatched via DHL Express',
          preview: 'We would love to courier product swatches and finished production samples to your office...',
        },
      ],
    },
  ];

  const filteredSequences =
    activeCompany === 'CONSOLIDATED'
      ? sequences
      : sequences.filter((s) => s.company === activeCompany);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--main-border)] pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--main-brand-green)]">
            Automated Email Sequences &amp; Drips
          </h1>
          <p className="text-xs text-[var(--main-muted)] mt-1">
            Multi-stage client follow-ups triggered when a lead enters a matching pipeline stage
          </p>
        </div>
      </div>

      {filteredSequences.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--main-border)] bg-[var(--main-card)] p-8 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--main-border)] bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)]">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[var(--main-text)]">
              No active email drips for {formatEntityLabel(activeCompany)}
            </h2>
            <p className="text-xs text-[var(--main-muted)] max-w-md mx-auto">
              Switch to All Entities to inspect active drips, or manage Solar EPC outreach directly from the Solar Technical Hub.
            </p>
          </div>
          {activeCompany === 'ARIEL_ENERGY' && (
            <a
              href="https://energy.arielmc.com/crm"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--main-brand-green)] px-4 py-2 text-xs font-bold text-[var(--main-bg)]"
            >
              <span>Open Solar Technical Hub</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredSequences.map((seq) => (
            <section
              key={seq.id}
              className="rounded-xl border border-[var(--main-border)] bg-[var(--main-card)] p-5 space-y-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--main-border)] pb-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-2 py-0.5 text-xs font-bold rounded ${
                      seq.company === 'BIZMAN'
                        ? 'bg-[#E8F0FA] text-[#1F5FA8] border border-[#BBD5F2]'
                        : seq.company === 'LINDA'
                        ? 'bg-[#FFF3D6] text-[#8A5A00] border border-[#FBE0A8]'
                        : 'bg-[#E4F3E9] text-[#1E6B3A] border border-[#B6E2C5]'
                    }`}
                  >
                    {formatEntityLabel(seq.company)}
                  </span>
                  <h2 className="text-sm font-bold text-[var(--main-text)]">{seq.name}</h2>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-[var(--main-muted)]">
                    Trigger:{' '}
                    <strong className="text-[var(--main-brand-green)]">
                      {formatStageLabel(seq.triggerStage)}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                    <span>{seq.activeEnrolled} Leads Active</span>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {seq.steps.map((st) => (
                  <div
                    key={st.step}
                    className="rounded-lg border border-[var(--main-border)] bg-[var(--main-card-sub)] p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between text-xs text-[var(--main-muted)]">
                      <span className="font-bold text-[var(--main-brand-green)]">Step {st.step}</span>
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {st.delay}
                      </span>
                    </div>
                    <div className="font-semibold text-[var(--main-text)] line-clamp-1">{st.subject}</div>
                    <p className="text-xs text-[var(--main-muted)] line-clamp-2">{st.preview}</p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
