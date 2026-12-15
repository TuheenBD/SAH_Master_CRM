'use client';

import React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  Building2, 
  Tv2, 
  Globe2, 
  Layers, 
  TrendingUp, 
  DollarSign, 
  Users, 
  ArrowUpRight, 
  ArrowDownRight, 
  PhoneCall, 
  MessageSquare, 
  FilePlus, 
  Receipt, 
  Calendar, 
  Briefcase,
  CheckCircle2, 
  AlertTriangle,
  BarChart3
} from 'lucide-react';
import { CompanyCode, COMPANIES, formatEntityLabel } from '@/lib/types';
import { INITIAL_LEADS } from '@/lib/mock-data/leads';
import { INITIAL_EXPENSES } from '@/lib/mock-data/finance';
import { generatePLStatement } from '@/lib/accounting-engine';

export default function MasterDashboard() {
  const searchParams = useSearchParams();
  const activeCompany = (searchParams.get('company') as CompanyCode) || 'CONSOLIDATED';
  const meta = COMPANIES[activeCompany] || COMPANIES.CONSOLIDATED;

  // Filter leads and expenses based on company
  const filteredLeads = activeCompany === 'CONSOLIDATED'
    ? INITIAL_LEADS
    : INITIAL_LEADS.filter(l => l.companyCode === activeCompany);

  const filteredExpenses = activeCompany === 'CONSOLIDATED'
    ? INITIAL_EXPENSES
    : INITIAL_EXPENSES.filter(e => e.companyCode === activeCompany);

  // Dynamic financial summary calculated from actual posted ledger accounts
  const plBizman = generatePLStatement('BIZMAN');
  const plLinda = generatePLStatement('LINDA');
  const plAriel = generatePLStatement('ARIELMC');
  const plEnergy = generatePLStatement('ARIEL_ENERGY');

  const consolidatedRevBDT = plBizman.totalRevenue + plLinda.totalRevenue + plEnergy.totalRevenue;
  const consolidatedRevUSD = plAriel.totalRevenue;
  const consolidatedGrossBDT = plBizman.grossProfit + plLinda.grossProfit + plEnergy.grossProfit;
  const consolidatedGrossUSD = plAriel.grossProfit;
  const consolidatedNetBDT = plBizman.netProfit + plLinda.netProfit + plEnergy.netProfit;
  const consolidatedNetUSD = plAriel.netProfit;

  let totalRevenueDisplay = `৳ ${consolidatedRevBDT.toLocaleString()} / $${consolidatedRevUSD.toLocaleString()}`;
  let grossProfitDisplay = `৳ ${consolidatedGrossBDT.toLocaleString()} / $${consolidatedGrossUSD.toLocaleString()}`;
  let netProfitDisplay = `৳ ${consolidatedNetBDT.toLocaleString()} / $${consolidatedNetUSD.toLocaleString()}`;
  let netMarginDisplay = (consolidatedRevBDT + consolidatedRevUSD) > 0
    ? `${(((consolidatedNetBDT + consolidatedNetUSD) / (consolidatedRevBDT + consolidatedRevUSD)) * 100).toFixed(1)}%`
    : '0.0%';

  if (activeCompany === 'BIZMAN') {
    totalRevenueDisplay = `৳ ${(plBizman.totalRevenue).toLocaleString()}`;
    grossProfitDisplay = `৳ ${(plBizman.grossProfit).toLocaleString()}`;
    netProfitDisplay = `৳ ${(plBizman.netProfit).toLocaleString()}`;
    netMarginDisplay = `${plBizman.netMarginPercent.toFixed(1)}%`;
  } else if (activeCompany === 'LINDA') {
    totalRevenueDisplay = `৳ ${(plLinda.totalRevenue).toLocaleString()}`;
    grossProfitDisplay = `৳ ${(plLinda.grossProfit).toLocaleString()}`;
    netProfitDisplay = `৳ ${(plLinda.netProfit).toLocaleString()}`;
    netMarginDisplay = `${plLinda.netMarginPercent.toFixed(1)}%`;
  } else if (activeCompany === 'ARIELMC') {
    totalRevenueDisplay = `$${(plAriel.totalRevenue).toLocaleString()}`;
    grossProfitDisplay = `$${(plAriel.grossProfit).toLocaleString()}`;
    netProfitDisplay = `$${(plAriel.netProfit).toLocaleString()}`;
    netMarginDisplay = `${plAriel.netMarginPercent.toFixed(1)}%`;
  } else if (activeCompany === 'ARIEL_ENERGY') {
    totalRevenueDisplay = `৳ ${(plEnergy.totalRevenue).toLocaleString()}`;
    grossProfitDisplay = `৳ ${(plEnergy.grossProfit).toLocaleString()}`;
    netProfitDisplay = `৳ ${(plEnergy.netProfit).toLocaleString()}`;
    netMarginDisplay = `${plEnergy.netMarginPercent.toFixed(1)}%`;
  }

  // Pipeline metrics
  const totalPipelineValueBDT = filteredLeads
    .filter(l => l.currency === 'BDT')
    .reduce((sum, l) => sum + l.estimatedValue, 0);

  const totalPipelineValueUSD = filteredLeads
    .filter(l => l.currency === 'USD')
    .reduce((sum, l) => sum + l.estimatedValue, 0);

  // Executive Personal Commission & Settlement Pipeline for Syed Akramul Hassan
  const myTotalCommissionBDT = filteredLeads
    .filter(l => l.currency === 'BDT')
    .reduce((s, l) => s + (l.commissionAmount || Math.round(l.estimatedValue * ((l.commissionRate || 10) / 100))), 0);

  const myTotalCommissionUSD = filteredLeads
    .filter(l => l.currency === 'USD')
    .reduce((s, l) => s + (l.commissionAmount || Math.round(l.estimatedValue * ((l.commissionRate || 10) / 100))), 0);

  const myReadyPayoutBDT = filteredLeads
    .filter(l => l.currency === 'BDT' && l.entityPayoutStatus === 'READY_FOR_SETTLEMENT')
    .reduce((s, l) => s + (l.commissionAmount || Math.round(l.estimatedValue * ((l.commissionRate || 10) / 100))), 0);

  const myReadyPayoutUSD = filteredLeads
    .filter(l => l.currency === 'USD' && l.entityPayoutStatus === 'READY_FOR_SETTLEMENT')
    .reduce((s, l) => s + (l.commissionAmount || Math.round(l.estimatedValue * ((l.commissionRate || 10) / 100))), 0);

  const reimbursablesDueBDT = filteredExpenses
    .filter(e => e.currency === 'BDT' && e.isReimbursable && e.reimbursementStatus === 'PENDING_REIMBURSEMENT')
    .reduce((s, e) => s + e.amount, 0);

  const reimbursablesDueUSD = filteredExpenses
    .filter(e => e.currency === 'USD' && e.isReimbursable && e.reimbursementStatus === 'PENDING_REIMBURSEMENT')
    .reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      {/* Executive Welcome Card */}
      <div className="rounded-xl border border-[#DDE3DD] bg-white p-4 sm:p-6 shadow-sm relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 min-w-0">
            {activeCompany === 'BIZMAN' && (
              <div className="h-14 w-14 rounded-xl overflow-hidden border border-[#DDE3DD] bg-[#0D3B29] p-1 shadow-sm flex items-center justify-center shrink-0">
                <img src="/logos/bizman-logo.jpg" alt="Bizman Media" className="h-full w-full object-contain" />
              </div>
            )}
            {activeCompany === 'LINDA' && (
              <div className="h-16 w-44 rounded-xl overflow-hidden border border-[#DDE3DD] bg-[#112717] p-2 shadow-sm flex items-center justify-center shrink-0">
                <img src="/logos/linda-logo.png" alt="Linda Resort" className="h-full w-auto object-contain" />
              </div>
            )}
            {activeCompany === 'ARIELMC' && (
              <div data-brand-badge="white" className="h-16 w-24 rounded-xl overflow-hidden border border-[#DDE3DD] bg-white p-1.5 shadow-sm flex items-center justify-center shrink-0">
                <img src="/logos/arielmc-logo.png" alt="ArielMC" width={84} height={52} className="h-full w-auto object-contain" />
              </div>
            )}
            {activeCompany === 'ARIEL_ENERGY' && (
              <div data-brand-badge="white" className="h-16 px-3 rounded-xl overflow-hidden border border-[#DDE3DD] bg-white p-1.5 shadow-sm flex items-center justify-center shrink-0">
                <img src="/logos/ariel-energy-logo.png" alt="Ariel Renewable Energy" width={120} height={52} className="h-full w-auto object-contain" />
              </div>
            )}
            {activeCompany === 'CONSOLIDATED' && (
              <div className="flex items-center gap-2 sm:gap-3 shrink-0 pt-1 flex-wrap sm:flex-nowrap">
                <div className="h-16 w-16 rounded-2xl overflow-hidden border border-[#C8A96A] bg-[#0A1628] p-1 shadow-md flex items-center justify-center shrink-0">
                  <img src="/logos/master-crm-icon.png" alt="Master CRM" width={64} height={64} className="h-full w-full object-contain" />
                </div>
                <div className="flex items-center -space-x-2 shrink-0">
                  {/* ArielMC — Elevated to Front Layer */}
                  <div data-brand-badge="white" className="relative z-40 h-12 px-3 rounded-xl overflow-hidden border-2 border-white bg-white p-1 shadow-md flex items-center justify-center">
                    <img src="/logos/arielmc-logo.png" alt="ArielMC" width={68} height={40} className="max-h-10 w-auto object-contain" />
                  </div>
                  {/* Ariel Renewable Energy */}
                  <div data-brand-badge="white" className="relative z-30 h-12 w-12 rounded-xl overflow-hidden border-2 border-white bg-white p-1 shadow-sm flex items-center justify-center">
                    <img src="/logos/ariel-energy-icon.png" alt="Ariel Renewable Energy" width={40} height={40} className="h-full w-full object-contain" />
                  </div>
                  {/* Bizman Media */}
                  <div className="relative z-20 h-12 w-12 rounded-xl overflow-hidden border-2 border-white bg-[#0D3B29] p-1 shadow-sm flex items-center justify-center">
                    <img src="/logos/bizman-logo.jpg" alt="Bizman Media" width={40} height={40} className="h-full w-full object-contain" />
                  </div>
                  {/* Linda Resort */}
                  <div className="relative z-10 h-12 px-2.5 rounded-xl overflow-hidden border-2 border-white bg-[#112717] shadow-sm flex items-center justify-center shrink-0">
                    <img src="/logos/linda-logo.png" alt="Linda Resort" width={60} height={28} className="h-7 w-auto object-contain" />
                  </div>
                </div>
              </div>
            )}

            <div className="min-w-0">
              <h1 className="text-2xl md:text-3xl font-extrabold text-[#1F3A2E] tracking-tight break-words">
                {meta.name}
              </h1>
              <p className="mt-1 text-xs text-[#6B7269]">
                Active Role: <strong className="text-[#1A1A1A]">{meta.role}</strong> &bull; {meta.industry}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/leads?company=${activeCompany}&action=new`}
              className="min-h-[44px] lg:min-h-[38px] flex items-center gap-1.5 rounded-lg bg-[#1F3A2E] hover:bg-[#2C5240] px-3.5 py-2 text-xs font-semibold text-white shadow transition-colors"
            >
              <FilePlus className="h-4 w-4" aria-hidden="true" />
              <span>New Lead</span>
            </Link>
            <Link
              href={`/expenses?company=${activeCompany}&action=new`}
              className="min-h-[44px] lg:min-h-[38px] flex items-center gap-1.5 rounded-lg bg-white border border-[#DDE3DD] px-3.5 py-2 text-xs font-semibold text-[#1F3A2E] hover:bg-[#F4F6F4] transition-colors"
            >
              <Receipt className="h-4 w-4 text-[#C8A96A]" aria-hidden="true" />
              <span>Log Expense</span>
            </Link>
            <Link
              href={`/finance?company=${activeCompany}`}
              className="min-h-[44px] lg:min-h-[38px] flex items-center gap-1.5 rounded-lg bg-white border border-[#DDE3DD] px-3.5 py-2 text-xs font-semibold text-[#1F3A2E] hover:bg-[#F4F6F4] transition-colors"
            >
              <TrendingUp className="h-4 w-4 text-[#1E6B3A]" aria-hidden="true" />
              <span>P&amp;L / Balance Sheet</span>
            </Link>
          </div>
        </div>

        {/* Dynamic Key Stats Banner */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#DDE3DD] pt-4">
          <div className="rounded-lg bg-[#F4F6F4] p-3 border border-[#DDE3DD]">
            <div className="text-xs font-bold text-[#6B7269] uppercase tracking-wider">
              {activeCompany === 'CONSOLIDATED' ? 'Operating Entities' : 'Active Entity'}
            </div>
            <div className="text-sm md:text-base font-extrabold text-[#1F3A2E] mt-0.5">
              {activeCompany === 'CONSOLIDATED' ? '4 Companies' : formatEntityLabel(activeCompany)}
            </div>
          </div>
          <div className="rounded-lg bg-[#F4F6F4] p-3 border border-[#DDE3DD]">
            <div className="text-[11px] font-bold text-[#6B7269] uppercase tracking-wider">
              {activeCompany === 'CONSOLIDATED' ? 'Active Pipeline Leads' : 'Company Leads'}
            </div>
            <div className="text-sm md:text-base font-extrabold text-[#1F3A2E] mt-0.5">
              {filteredLeads.length} Leads
            </div>
          </div>
          <div className="rounded-lg bg-[#F4F6F4] p-3 border border-[#DDE3DD]">
            <div className="text-[11px] font-bold text-[#6B7269] uppercase tracking-wider">
              {activeCompany === 'CONSOLIDATED' ? 'Consolidated YTD Revenue' : 'Company YTD Revenue'}
            </div>
            <div className="text-sm md:text-base font-extrabold text-[#1F3A2E] mt-0.5">
              {totalRevenueDisplay}
            </div>
          </div>
        </div>
      </div>

      {/* Financial Health & P&L Metric Cards (ArielMC ERP KPI Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Revenue Card */}
        <div className="rounded-xl border border-[#DDE3DD] bg-white p-5 shadow-sm hover:border-[#C8A96A] transition-all flex flex-col justify-between text-center">
          <div className="flex items-center justify-between text-left">
            <span className="text-xs font-bold text-[#6B7269] uppercase tracking-wider">Recognized Revenue (YTD)</span>
            <div className="rounded-lg bg-[#E8F0FA] p-2 text-[#1F5FA8]">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="my-3 text-2xl font-extrabold text-[#1F3A2E] font-mono tracking-tight text-center">{totalRevenueDisplay}</div>
          <div className="flex items-center justify-center text-xs text-[#1E6B3A] font-semibold">
            <ArrowUpRight className="h-4 w-4 mr-0.5" />
            <span>Audited General Ledger</span>
          </div>
        </div>

        {/* Gross Profit Card */}
        <div className="rounded-xl border border-[#DDE3DD] bg-white p-5 shadow-sm hover:border-[#C8A96A] transition-all flex flex-col justify-between text-center">
          <div className="flex items-center justify-between text-left">
            <span className="text-xs font-bold text-[#6B7269] uppercase tracking-wider">Gross Profit (Post-COGS)</span>
            <div className="rounded-lg bg-[#E4F3E9] p-2 text-[#1E6B3A]">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="my-3 text-2xl font-extrabold text-[#1F3A2E] font-mono tracking-tight text-center">{grossProfitDisplay}</div>
          <div className="text-xs text-[#6B7269] text-center">
            Net revenue after cost of goods & direct expenses
          </div>
        </div>

        {/* Net Profit & Margin Card */}
        <div className="rounded-xl border border-[#DDE3DD] bg-white p-5 shadow-sm hover:border-[#C8A96A] transition-all flex flex-col justify-between text-center">
          <div className="flex items-center justify-between text-left">
            <span className="text-xs font-bold text-[#6B7269] uppercase tracking-wider">Net Operating Profit</span>
            <div className="rounded-lg bg-[#FFF3D6] p-2 text-[#8A5A00]">
              <BarChart3 className="h-5 w-5" />
            </div>
          </div>
          <div className="my-3 text-2xl font-extrabold text-[#1F3A2E] font-mono tracking-tight text-center">{netProfitDisplay}</div>
          <div className="flex items-center justify-center text-xs text-[#1E6B3A] font-bold">
            <span>Net Margin: {netMarginDisplay}</span>
          </div>
        </div>

        {/* Active Pipeline Card */}
        <div className="rounded-xl border border-[#DDE3DD] bg-white p-5 shadow-sm hover:border-[#C8A96A] transition-all flex flex-col justify-between text-center">
          <div className="flex items-center justify-between text-left">
            <span className="text-xs font-bold text-[#6B7269] uppercase tracking-wider">Weighted Deal Pipeline</span>
            <div className="rounded-lg bg-[#F4F6F4] p-2 text-[#1F3A2E]">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="my-3 text-xl font-extrabold text-[#1F3A2E] font-mono tracking-tight text-center">
            {totalPipelineValueBDT > 0 && `৳ ${(totalPipelineValueBDT).toLocaleString()}`}
            {totalPipelineValueBDT > 0 && totalPipelineValueUSD > 0 && ' + '}
            {totalPipelineValueUSD > 0 && `$${(totalPipelineValueUSD).toLocaleString()}`}
          </div>
          <div className="text-xs text-[#6B7269] text-center">
            Across {filteredLeads.length} active opportunities
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* SYED AKRAMUL HASSAN — EXECUTIVE COMMISSION & SETTLEMENT PIPELINE */}
      {/* =================================================================== */}
      <div className="rounded-2xl border-2 border-[#C8A96A] bg-gradient-to-br from-[#FBF9F4] via-white to-[#F4F6F4] p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C8A96A]/30 pb-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#1F3A2E] text-[#C8A96A] flex items-center justify-center font-bold shadow-sm">
              <DollarSign className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#8C6D2D]">
                Executive Personal Transaction Engine
              </div>
              <h2 className="text-base sm:text-lg font-black text-[#1F3A2E]">
                Syed Akramul Hassan — Project Commissions & Entity Settlements
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/leads?company=${activeCompany}`}
              className="min-h-[44px] lg:min-h-[32px] inline-flex items-center rounded-lg bg-[#1F3A2E] text-[#F5DFAA] hover:text-white hover:bg-[#2C5240] px-3 py-1.5 text-xs font-bold transition-all shadow-sm"
            >
              Manage Commissions
            </Link>
            <Link
              href={`/expenses?company=${activeCompany}`}
              className="min-h-[44px] lg:min-h-[32px] inline-flex items-center rounded-lg border border-[#C8A96A] text-[#8C6D2D] hover:bg-[#FBF9F4] px-3 py-1.5 text-xs font-bold transition-all"
            >
              Reimbursable Ledger
            </Link>
          </div>
        </div>

        {/* 3 Core Numbers for Syed Akramul Hassan */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Total Commission Pipeline */}
          <div className="bg-[var(--main-card)] p-3.5 rounded-xl border border-[var(--main-border)] shadow-sm">
            <div className="text-[10.5px] font-bold text-[var(--main-muted)] uppercase tracking-wider">
              Total Sourced Commission Pipeline
            </div>
            <div className="text-lg font-black font-mono text-[var(--main-brand-gold-ink)] mt-1">
              ৳ {myTotalCommissionBDT.toLocaleString()}
              {myTotalCommissionUSD > 0 && ` + $${myTotalCommissionUSD.toLocaleString()}`}
            </div>
            <div className="text-[11px] text-[var(--main-muted)] mt-0.5">
              Across personal project agreements (8% – 20%)
            </div>
          </div>

          {/* Customer Paid & Ready for Entity Payout to Me */}
          <div className="bg-[var(--main-card)] p-3.5 rounded-xl border border-[var(--main-border)] shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-[var(--main-muted)] uppercase tracking-wider">
                Ready for Entity Payout to Me
              </span>
              <span className="px-2 py-0.5 rounded bg-[#E4F3E9] text-[#1E6B3A] border border-[#B6E2C5] text-[10px] font-extrabold shrink-0">
                Customer Paid
              </span>
            </div>
            <div className="text-lg font-black font-mono text-[#1E6B3A] mt-1">
              ৳ {myReadyPayoutBDT.toLocaleString()}
              {myReadyPayoutUSD > 0 && ` + $${myReadyPayoutUSD.toLocaleString()}`}
            </div>
            <div className="text-[11px] text-[var(--main-muted)] mt-0.5">
              Client received by entity &bull; Payout ready for disbursement
            </div>
          </div>

          {/* Reimbursable Project Outlays Owed by Entities */}
          <div className="bg-[var(--main-card)] p-3.5 rounded-xl border border-[var(--main-border)] shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-[var(--main-muted)] uppercase tracking-wider">
                Project Expenses Owed by Entities
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)] border border-[var(--main-brand-gold)] text-[10px] font-extrabold shrink-0">
                Reimbursable
              </span>
            </div>
            <div className="text-lg font-black font-mono text-[var(--main-brand-gold-ink)] mt-1">
              ৳ {reimbursablesDueBDT.toLocaleString()}
              {reimbursablesDueUSD > 0 && ` + $${reimbursablesDueUSD.toLocaleString()}`}
            </div>
            <div className="text-[11px] text-[var(--main-muted)] mt-0.5">
              Out-of-pocket project costs advanced from personal funds
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Priority Deals & Daily Deal-Wise Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Active High-Value Deals */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-[#DDE3DD] pb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#1F3A2E] flex items-center gap-2">
                <span>Priority Deals & Active Client Pipelines</span>
                <span className="rounded-full bg-[#E4F3E9] text-[#1E6B3A] px-2 py-0.5 text-xs font-bold">
                  {filteredLeads.length}
                </span>
              </h2>
              <p className="text-xs text-[#6B7269] mt-0.5">
                Cross-entity pipeline: DOOH media slots, hospitality retreats, solar EPC, and international exports
              </p>
            </div>
            <Link
              href={`/leads?company=${activeCompany}`}
              className="min-h-[44px] lg:min-h-[30px] text-xs font-bold text-[#1F3A2E] hover:text-[#C8A96A] flex items-center gap-1 px-2 shrink-0"
            >
              <span>View All</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {filteredLeads.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DDE3DD] bg-white p-8 text-center space-y-3">
                <div className="mx-auto w-12 h-12 rounded-full bg-[#F4F6F4] flex items-center justify-center text-[#1F3A2E]">
                  <Briefcase className="h-6 w-6 text-[#C8A96A]" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#1F3A2E]">Clean Slate Ready</h3>
                  <p className="text-xs text-[#6B7269] max-w-sm mx-auto">
                    CRM is clean and primed for real operations. Click &quot;New Lead&quot; to begin logging transactions.
                  </p>
                </div>
                <Link
                  href={`/leads?company=${activeCompany}&action=new`}
                  className="min-h-[44px] lg:min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A2E] hover:bg-[#2C5240] text-white px-3.5 py-2 text-xs font-bold transition-all shadow-sm"
                >
                  <FilePlus className="h-3.5 w-3.5" />
                  <span>Create First Lead</span>
                </Link>
              </div>
            ) : (
              filteredLeads.map((lead) => {
                const badgeCompany = lead.companyCode;
                return (
                  <div
                    key={lead.id}
                    className="rounded-xl border border-[#DDE3DD] bg-white p-4 hover:border-[#C8A96A] transition-all shadow-sm"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          badgeCompany === 'BIZMAN' ? 'bg-[#E8F0FA] text-[#1F5FA8] border border-[#BBD5F2]' :
                          badgeCompany === 'LINDA' ? 'bg-[#FFF3D6] text-[#8A5A00] border border-[#FBE0A8]' :
                          'bg-[#E4F3E9] text-[#1E6B3A] border border-[#B6E2C5]'
                        }`}>
                          {lead.companyCode === 'ARIELMC' ? 'ArielMC' : lead.companyCode === 'LINDA' ? 'Linda Resort' : lead.companyCode}
                        </span>
                        <span className="text-xs text-[#6B7269] font-mono">{lead.pipelineType}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={`tel:${lead.phone}`}
                          title={`Call ${lead.contactPerson}`}
                          className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-[30px] flex items-center justify-center lg:justify-start gap-1.5 rounded-lg bg-[var(--main-card-sub)] text-[var(--main-brand-green)] hover:bg-[var(--main-brand-green)] hover:text-[var(--main-bg)] border border-[var(--main-border)] hover:border-[var(--main-brand-green)] px-2.5 py-1 text-xs transition-all shadow-sm group"
                        >
                          <PhoneCall className="h-3 w-3 text-current transition-colors" />
                          <span className="font-mono text-[11px] font-semibold">{lead.phone}</span>
                        </a>

                        <a
                          href={`https://wa.me/${lead.whatsapp}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Chat via WhatsApp"
                          className="min-h-[44px] lg:min-h-[30px] flex items-center gap-1.5 rounded-lg bg-[#25D366] hover:bg-[#20BA5A] text-white px-2.5 py-1 text-xs border border-[#1EBE5D] transition-colors font-bold shadow-sm"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span className="text-[11px]">WhatsApp</span>
                        </a>
                      </div>
                    </div>

                    <div className="mt-2.5">
                      <h3 className="text-sm font-extrabold text-[#1F3A2E]">{lead.title}</h3>
                      <p className="text-xs text-[#6B7269] mt-0.5">
                        Client: <span className="font-bold text-[#1A1A1A]">{lead.customerName}</span> ({lead.contactPerson}) &bull; {lead.country}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DDE3DD] pt-2.5 text-xs">
                      <div className="flex items-center gap-3">
                        <div>
                          <span className="text-[#6B7269]">Value: </span>
                          <strong className="text-[#1F3A2E] font-mono font-bold">
                            {lead.currency === 'USD' ? '$' : '৳'}{lead.estimatedValue.toLocaleString()}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#6B7269]">Target: </span>
                          <span className="text-[#1A1A1A] font-mono">{lead.expectedCloseDate}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#F4F6F4] text-[#1F3A2E] border border-[#DDE3DD] px-2 py-0.5 text-[11px] font-bold">
                          {lead.stage.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] text-[#6B7269] font-mono font-semibold">
                          {lead.probability}% Prob
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Recent Deal Expenses */}
        <div className="space-y-6">
          <div className="rounded-xl border border-[#DDE3DD] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#DDE3DD] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#1F3A2E] flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-[#C8A96A]" />
                  <span>Recent Deal Expenses</span>
                </h3>
                <p className="text-[11px] text-[#6B7269]">Direct costs linked to client campaigns</p>
              </div>
              <Link
                href={`/expenses?company=${activeCompany}`}
                className="min-h-[44px] lg:min-h-[30px] inline-flex items-center px-2 text-xs font-bold text-[#1F3A2E] hover:text-[#C8A96A]"
              >
                Log +
              </Link>
            </div>

            <div className="mt-3 space-y-3">
              {filteredExpenses.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#DDE3DD] p-4 text-center text-xs text-[#6B7269]">
                  No deal expenses logged yet. Click &quot;Log +&quot; above to record project outlays.
                </div>
              ) : (
                filteredExpenses.map((exp) => (
                  <div key={exp.id} className="rounded-lg border border-[#DDE3DD] bg-[#F9FAF9] p-3 text-xs">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[#6B7269]">{exp.expenseNumber}</span>
                      <strong className="text-[#B3261E]">
                        -{exp.currency === 'USD' ? '$' : '৳'}{exp.amount.toLocaleString()}
                      </strong>
                    </div>
                    <div className="mt-1 font-bold text-[#1A1A1A]">{exp.description}</div>
                    
                    {exp.leadTitle && (
                      <div className="mt-1.5 rounded bg-[#EDF1ED] border border-[#DDE3DD] px-2 py-0.5 text-[10px] text-[#1F3A2E] font-medium truncate">
                        Deal: {exp.leadTitle}
                      </div>
                    )}

                    <div className="mt-1 flex items-center justify-between text-[10px] text-[#6B7269] pt-1">
                      <span>Paid to: {exp.vendorRecipient}</span>
                      <span className="font-mono">{exp.date}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Operations Guide */}
          <div className="rounded-xl border border-[#DDE3DD] bg-white p-4 text-xs space-y-2 shadow-sm">
            <div className="font-bold text-[#1F3A2E] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#C8A96A]" />
              <span>ArielMC Operating Rules</span>
            </div>
            <ul className="space-y-1.5 text-[#6B7269] pl-4 list-disc">
              <li>Wholesale vendor screen payouts post directly to 5010 COGS accounts.</li>
              <li>Click any phone number to trigger native cellular dialer.</li>
              <li>WhatsApp opens instantly with prefilled commercial terms.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
