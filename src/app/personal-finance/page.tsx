'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { 
  Wallet, 
  CreditCard, 
  Landmark, 
  TrendingUp, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight, 
  PieChart, 
  Lock
} from 'lucide-react';
import { PersonalAccount, PersonalTransaction } from '@/lib/types';
import { INITIAL_PERSONAL_ACCOUNTS, INITIAL_PERSONAL_TRANSACTIONS } from '@/lib/mock-data/finance';
import { Modal } from '@/components/ui/Modal';

const PF_ACCOUNTS_KEY = 'sah_master_crm_pf_accounts_v1';
const PF_TX_KEY = 'sah_master_crm_pf_tx_v1';

export default function PersonalFinancePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [accounts, setAccounts] = useState<PersonalAccount[]>(INITIAL_PERSONAL_ACCOUNTS);
  const [transactions, setTransactions] = useState<PersonalTransaction[]>(INITIAL_PERSONAL_TRANSACTIONS);
  const [hydrated, setHydrated] = useState(false);
  const [showModal, setShowModal] = useState<boolean>(false);

  // New Transaction Form State
  const [txType, setTxType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<string>('GROCERIES_FOOD');
  const [description, setDescription] = useState<string>('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(INITIAL_PERSONAL_ACCOUNTS[0]?.id || '');
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    try {
      const savedAcc = localStorage.getItem(PF_ACCOUNTS_KEY);
      const savedTx = localStorage.getItem(PF_TX_KEY);
      if (savedAcc) {
        const parsedAcc = JSON.parse(savedAcc);
        if (Array.isArray(parsedAcc) && parsedAcc.length > 0) setAccounts(parsedAcc);
      }
      if (savedTx) {
        const parsedTx = JSON.parse(savedTx);
        if (Array.isArray(parsedTx)) setTransactions(parsedTx);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(PF_ACCOUNTS_KEY, JSON.stringify(accounts));
      localStorage.setItem(PF_TX_KEY, JSON.stringify(transactions));
    } catch {}
  }, [accounts, transactions, hydrated]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setShowModal(true);
      const next = new URLSearchParams(searchParams.toString());
      next.delete('action');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [searchParams, pathname, router]);

  // Calculate Net Worth:
  // Liquid Assets (Savings, Current, MFS, USD)
  const liquidBDT = accounts
    .filter(a => !a.isLiability && a.currency === 'BDT' && a.accountType !== 'FDR_TERM_DEPOSIT' && a.accountType !== 'DPS_SAVINGS_SCHEME')
    .reduce((sum, a) => sum + a.currentBalance, 0);

  const termDepositsBDT = accounts
    .filter(a => !a.isLiability && (a.accountType === 'FDR_TERM_DEPOSIT' || a.accountType === 'DPS_SAVINGS_SCHEME'))
    .reduce((sum, a) => sum + a.currentBalance, 0);

  const foreignUSD = accounts
    .filter(a => !a.isLiability && a.currency === 'USD')
    .reduce((sum, a) => sum + a.currentBalance, 0);

  const foreignGBP = accounts
    .filter(a => !a.isLiability && a.currency === 'GBP')
    .reduce((sum, a) => sum + a.currentBalance, 0);

  const liabilitiesBDT = accounts
    .filter(a => a.isLiability)
    .reduce((sum, a) => sum + a.currentBalance, 0);

  // Exchange rate assumption for Net Worth: 1 USD = 120 BDT, 1 GBP = 155 BDT
  const totalNetWorthBDT = (liquidBDT + termDepositsBDT + (foreignUSD * 120) + (foreignGBP * 155)) - liabilitiesBDT;

  // Monthly Cash Flow
  const monthlyInflowBDT = transactions
    .filter(t => t.type === 'INCOME' && t.currency === 'BDT')
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyInflowUSD = transactions
    .filter(t => t.type === 'INCOME' && t.currency === 'USD')
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyOutflowBDT = transactions
    .filter(t => t.type === 'EXPENSE' && t.currency === 'BDT')
    .reduce((sum, t) => sum + t.amount, 0);

  const handleCreateTx = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !description.trim()) {
      setFormError('Enter an amount greater than 0 and a brief description.');
      return;
    }
    setFormError('');

    const matchedAccount = accounts.find(a => a.id === selectedAccountId);

    const newTx: PersonalTransaction = {
      id: `ptx-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type: txType,
      amount: parseFloat(amount),
      currency: matchedAccount?.currency || 'BDT',
      category: category as any,
      description,
      accountId: selectedAccountId,
      accountName: matchedAccount?.accountName || 'Personal Account',
    };

    setTransactions([newTx, ...transactions]);

    // Update account balance
    setAccounts(prev => prev.map(a => {
      if (a.id === selectedAccountId) {
        const delta = txType === 'INCOME' ? parseFloat(amount) : -parseFloat(amount);
        return { ...a, currentBalance: a.currentBalance + delta };
      }
      return a;
    }));

    setShowModal(false);
    setAmount('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--main-border)] pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--main-brand-green)] flex items-center gap-2">
            <Lock className="h-5 w-5 text-[var(--main-brand-gold-ink)]" aria-hidden="true" />
            <span>Personal Bank &amp; Finance Management</span>
          </h1>
          <p className="text-xs text-[var(--main-muted)] mt-1">
            Isolated from corporate ledgers: personal bank accounts, salaries, DPS/FDR deposits, and household expenses
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError('');
            setShowModal(true);
          }}
          className="min-h-[44px] flex items-center justify-center gap-2 rounded-lg bg-[var(--main-brand-green)] hover:opacity-90 text-[var(--main-bg)] px-4 py-2 text-xs font-semibold shadow-sm transition-colors"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Log Personal Transaction</span>
        </button>
      </div>

      {/* Net Worth & Cash Flow Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Net Worth - Royal Executive Green & Gold */}
        <div className="rounded-xl border border-[#2C5240] bg-[#1F3A2E] p-5 shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#C8A96A] uppercase tracking-wider">Total Personal Net Worth</span>
            <div className="rounded-lg bg-black/20 p-2 text-[#C8A96A] border border-[#C8A96A]/30">
              <Landmark className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-[#FFFFF0] font-mono tracking-tight" style={{ color: '#FFFFF0' }}>
            ৳ {totalNetWorthBDT.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-[#E2E8E4]">
            Includes <strong className="text-[#C8A96A]">${foreignUSD.toLocaleString()} USD</strong> offshore savings
          </div>
        </div>

        {/* Liquid Savings & Cash */}
        <div className="rounded-xl border border-[#DDE3DD] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#556055] uppercase tracking-wider">Liquid Cash & Bank Balances</span>
            <div className="rounded-lg bg-[#E8F0FA] p-2 text-[#1F5FA8]">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-xl font-black text-[#1F3A2E] font-mono">
            ৳ {liquidBDT.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-[#1E6B3A] font-bold">
            Ready emergency liquidity (EBL, City, bKash)
          </div>
        </div>

        {/* Term Deposits / DPS / FDR */}
        <div className="rounded-xl border border-[#DDE3DD] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#556055] uppercase tracking-wider">FDR & Millionaire DPS</span>
            <div className="rounded-lg bg-[#FFF3D6] p-2 text-[#8A5A00]">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-xl font-black text-[#1F3A2E] font-mono">
            ৳ {termDepositsBDT.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-[#8A5A00] font-semibold">
            IDLC FDR (৳3.5M) + BRAC Bank DPS (৳1.25M)
          </div>
        </div>

        {/* Monthly Net Savings Ratio */}
        <div className="rounded-xl border border-[#DDE3DD] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#556055] uppercase tracking-wider">Monthly Personal Surplus</span>
            <div className="rounded-lg bg-[#E4F3E9] p-2 text-[#1E6B3A]">
              <PieChart className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-xl font-black text-[#1E6B3A] font-mono">
            +৳ {(monthlyInflowBDT - monthlyOutflowBDT).toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-[#6B7269] font-medium">
            Plus <strong className="text-[#1F3A2E]">+${monthlyInflowUSD.toLocaleString()} USD</strong> ArielMC dividends
          </div>
        </div>
      </div>

      {/* Main Grid: Personal Bank Accounts & Recent Cash Inflow/Outflow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Bank Accounts, DPS, FDR & Cards (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-sm font-extrabold text-[#1F3A2E] flex items-center justify-between px-1">
            <span>Your Personal Accounts & Cards</span>
            <span className="text-xs text-[#556055] font-mono font-bold">{accounts.length} Accounts</span>
          </h2>

          <div className="space-y-2.5">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="rounded-xl border border-[#DDE3DD] bg-white p-4 space-y-2.5 hover:border-[#1F3A2E] transition-all shadow-sm"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-[#1F3A2E] flex items-center gap-1.5">
                    {acc.isLiability ? (
                      <CreditCard className="h-4 w-4 text-rose-600" />
                    ) : (
                      <Landmark className="h-4 w-4 text-[#1F3A2E]" />
                    )}
                    <span>{acc.institution}</span>
                  </span>
                  <span className="text-[10px] text-[#6B7269] font-mono font-semibold">{acc.accountNumberMasked}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-xs text-[#1A1A1A] font-semibold">{acc.accountName}</div>
                  <div className={`font-mono font-black text-sm ${acc.isLiability ? 'text-rose-600' : 'text-[#1E6B3A]'}`}>
                    {acc.isLiability && '-'}
                    {acc.currency === 'USD' ? '$' : acc.currency === 'GBP' ? '£' : '৳'}{acc.currentBalance.toLocaleString()}
                  </div>
                </div>

                {/* Secure Banking & Card Metadata */}
                {(acc.branch || acc.routingNo || acc.swiftCode || acc.debitCardNumberMasked || acc.iban || acc.sortCode || acc.notes) && (
                  <div className="text-[10.5px] bg-[#F8FAF8] p-2.5 rounded-lg border border-[#E2E8E2] text-[#445044] space-y-1 font-sans">
                    {acc.branch && <div><span className="text-[#888]">Branch:</span> <strong className="text-[#1F3A2E]">{acc.branch}</strong></div>}
                    {(acc.routingNo || acc.swiftCode) && (
                      <div className="flex items-center gap-3 font-mono text-[10px]">
                        {acc.routingNo && <span><span className="text-[#888]">Routing:</span> {acc.routingNo}</span>}
                        {acc.swiftCode && <span><span className="text-[#888]">SWIFT:</span> {acc.swiftCode}</span>}
                      </div>
                    )}
                    {acc.debitCardNumberMasked && (
                      <div className="flex items-center justify-between text-xs font-mono bg-white px-2 py-1 rounded border border-[#E2E8E2]">
                        <span className="text-[#1F3A2E] font-bold inline-flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                          {acc.debitCardNumberMasked}
                        </span>
                        {acc.debitCardExp && <span className="text-[#6B7269]">Exp: {acc.debitCardExp}</span>}
                        {acc.debitCardCvr && <span className="text-[#8A5A00] font-bold">CVR/CVV: {acc.debitCardCvr}</span>}
                      </div>
                    )}
                    {acc.iban && (
                      <div className="font-mono text-[10px]">
                        <span className="text-[#888]">IBAN:</span> {acc.iban}
                        {acc.sortCode && <span className="ml-2"><span className="text-[#888]">Sort Code:</span> {acc.sortCode}</span>}
                        {acc.bic && <span className="ml-2"><span className="text-[#888]">BIC:</span> {acc.bic}</span>}
                      </div>
                    )}
                    {acc.notes && <div className="text-[9.5px] text-[#6B7269] italic">{acc.notes}</div>}
                  </div>
                )}

                <div className="text-[11px] text-[#556055] flex items-center justify-between pt-2 border-t border-[#DDE3DD]">
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold font-mono shadow-sm ${
                    acc.accountType === 'BANK_SAVINGS' || acc.accountType === 'BANK_CURRENT' 
                      ? 'bg-[#E8F0FA] text-[#1F5FA8] border border-[#BBD5F2]' :
                    acc.accountType === 'FDR_TERM_DEPOSIT' || acc.accountType === 'DPS_SAVINGS_SCHEME'
                      ? 'bg-[#FFF3D6] text-[#8A5A00] border border-[#FBE0A8]' :
                    acc.accountType === 'CREDIT_CARD'
                      ? 'bg-[#FEE8E8] text-[#C5221F] border border-[#F8B4B4]' :
                      'bg-[#F4F6F4] text-[#1F3A2E] border border-[#DDE3DD]'
                  }`}>
                    {acc.accountType.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[#6B7269] font-semibold">
                    {acc.isLiability ? 'Current Due' : 'Available Balance'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Personal Transactions Feed (7 Cols) */}
        <div className="lg:col-span-7 rounded-xl border border-[#DDE3DD] bg-white p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#DDE3DD] pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#1F3A2E]">Recent Personal Cash Flow Ledger</h2>
              <div className="text-xs text-[#556055]">Income (Salaries, Dividends) & Household Living Expenses</div>
            </div>
            <span className="text-xs text-[#6B7269] font-mono font-bold">October 2026</span>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="rounded-xl border border-[#DDE3DD] bg-[#F8F9F8] p-3 text-xs flex items-center justify-between gap-3 hover:bg-[#F4F6F4] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                    tx.type === 'INCOME' ? 'bg-[#E4F3E9] text-[#1E6B3A] border border-[#B6E2C5]' : 'bg-[#FEE8E8] text-[#C5221F] border border-[#F8B4B4]'
                  }`}>
                    {tx.type === 'INCOME' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  </div>

                  <div>
                    <div className="font-extrabold text-[#1A1A1A]">{tx.description}</div>
                    <div className="text-[11px] text-[#556055] mt-0.5 font-medium">
                      {tx.accountName} &bull; <span className="font-mono font-bold">{tx.date}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className={`font-mono font-black text-sm ${tx.type === 'INCOME' ? 'text-[#1E6B3A]' : 'text-rose-600'}`}>
                    {tx.type === 'INCOME' ? '+' : '-'}
                    {tx.currency === 'USD' ? '$' : '৳'}{tx.amount.toLocaleString()}
                  </div>
                  <span className="text-[10px] text-[#556055] font-mono font-bold">{tx.category.replace(/_/g, ' ')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Record Personal Transaction Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Log Personal Inflow / Outflow"
        subtitle="Record personal bank movement separate from corporate ledgers"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateTx} className="space-y-4 text-xs">
          {formError && (
            <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-500 font-semibold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--main-card-sub)] border border-[var(--main-border)]">
            <button
              type="button"
              onClick={() => setTxType('EXPENSE')}
              className={`min-h-[44px] py-1.5 rounded-lg font-semibold text-xs transition-colors ${
                txType === 'EXPENSE'
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-[var(--main-muted)] hover:text-[var(--main-text)]'
              }`}
            >
              Personal Expense
            </button>
            <button
              type="button"
              onClick={() => setTxType('INCOME')}
              className={`min-h-[44px] py-1.5 rounded-lg font-semibold text-xs transition-colors ${
                txType === 'INCOME'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-[var(--main-muted)] hover:text-[var(--main-text)]'
              }`}
            >
              Personal Income
            </button>
          </div>

          <div>
            <label htmlFor="pf-account" className="text-[var(--main-muted)] font-semibold block mb-1">
              Target Personal Account
            </label>
            <select
              id="pf-account"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--main-border)] bg-[var(--main-card-sub)] px-3 py-2 text-[var(--main-text)]"
            >
              {accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.institution} - {a.accountName} ({a.currency})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pf-amount" className="text-[var(--main-muted)] font-semibold block mb-1">
              Amount
            </label>
            <input
              id="pf-amount"
              type="number"
              min="0.01"
              step="any"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--main-border)] bg-[var(--main-card-sub)] px-3 py-2 text-[var(--main-text)] font-mono"
            />
          </div>

          <div>
            <label htmlFor="pf-category" className="text-[var(--main-muted)] font-semibold block mb-1">
              Category
            </label>
            <select
              id="pf-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--main-border)] bg-[var(--main-card-sub)] px-3 py-2 text-[var(--main-text)]"
            >
              {txType === 'INCOME' ? (
                <>
                  <option value="SALARY_BIZMAN">Bizman Media Executive Salary</option>
                  <option value="SALARY_LINDA_RESORT">Linda Resort Executive Director Compensation</option>
                  <option value="DIRECTOR_DIVIDEND_ARIELMC">ArielMC Export Dividend</option>
                  <option value="CONSULTING_FEE">Media / Sourcing Advisory Fee</option>
                  <option value="INVESTMENT_INTEREST">DPS / FDR Interest Accrued</option>
                </>
              ) : (
                <>
                  <option value="HOUSING_RENT">Apartment Rent &amp; Maintenance</option>
                  <option value="GROCERIES_FOOD">Groceries &amp; Household Essentials</option>
                  <option value="FAMILY_LIVING">Family Allowance &amp; Living Costs</option>
                  <option value="VEHICLE_FUEL_MAINTENANCE">Prado Fuel &amp; Driver Salary</option>
                  <option value="CHILDREN_EDUCATION">Children Schooling / Tuition</option>
                  <option value="PERSONAL_SAVINGS_DPS">Monthly DPS Scheme Deposit</option>
                  <option value="HEALTHCARE_MEDICAL">Personal Healthcare &amp; Pharmacy</option>
                  <option value="ENTERTAINMENT_DINING">Dining Out &amp; Entertainment</option>
                  <option value="UTILITIES_BILLS">Electricity, Internet &amp; Utilities</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label htmlFor="pf-description" className="text-[var(--main-muted)] font-semibold block mb-1">
              Description
            </label>
            <input
              id="pf-description"
              type="text"
              required
              placeholder="e.g. Monthly grocery purchase at Unimart"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--main-border)] bg-[var(--main-card-sub)] px-3 py-2 text-[var(--main-text)]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--main-border)]">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="min-h-[44px] rounded-lg border border-[var(--main-border)] bg-[var(--main-card-sub)] px-4 py-2 font-semibold text-[var(--main-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[var(--main-brand-green)] px-4 py-2 font-semibold text-[var(--main-bg)] shadow hover:opacity-90"
            >
              Record Transaction
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

