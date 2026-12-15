'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { 
  Contact, 
  Search, 
  Plus, 
  PhoneCall, 
  MessageSquare, 
  Building2, 
  MapPin, 
  ArrowRight,
  CheckCircle2,
  LayoutGrid,
  Table as TableIcon,
  Edit2,
  Trash2,
  CheckSquare,
  Square,
  Mail
} from 'lucide-react';
import { CompanyCode, MasterContact, ContactCategory, LeadItem } from '@/lib/types';
import { INITIAL_CONTACTS } from '@/lib/mock-data/contacts';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const CONTACTS_STORAGE_KEY = 'sah_master_crm_contacts_v1';
const LEADS_STORAGE_KEY = 'sah_master_crm_leads_v1';

const CATEGORY_TABS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All Contacts' },
  { key: 'BUYER_CLIENT', label: 'Buyers & Clients' },
  { key: 'SUPPLIER_RAW_MATERIAL', label: 'Suppliers (Jute/Leather)' },
  { key: 'VENDOR_BILLBOARD', label: 'Billboard Vendors (50+/70+)' },
  { key: 'CO_WORKER', label: 'Co-Workers & Team' },
  { key: 'FRIEND_FAMILY', label: 'Friends & Family' },
];

export default function ContactsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCompany = (searchParams.get('company') as CompanyCode) || 'CONSOLIDATED';

  const [contacts, setContacts] = useState<MasterContact[]>(INITIAL_CONTACTS);
  const [hydrated, setHydrated] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>('GRID');
  const [toastMsg, setToastMsg] = useState<string>('');

  // Multi-Selection & Confirm State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<{ mode: 'single'; id: string; name: string } | { mode: 'bulk' } | null>(null);

  // Modals
  const [isNewModalOpen, setIsNewModalOpen] = useState<boolean>(false);
  const [editingContact, setEditingContact] = useState<MasterContact | null>(null);
  const [convertingContact, setConvertingContact] = useState<MasterContact | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONTACTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setContacts(parsed);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
    } catch {}
  }, [contacts, hydrated]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 3000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Form State (Used for both Create and Edit)
  const [formData, setFormData] = useState({
    fullName: '',
    organization: '',
    designation: '',
    category: 'BUYER_CLIENT' as ContactCategory,
    primaryPhone: '',
    whatsappNumber: '',
    email: '',
    city: 'Dhaka',
    country: 'Bangladesh',
    companyAffiliation: 'BIZMAN' as 'BIZMAN' | 'LINDA' | 'ARIELMC' | 'ARIEL_ENERGY' | 'PERSONAL' | 'GROUP',
    relationshipNotes: '',
    tags: 'Media, Corporate',
    isConvertibleToLead: true,
  });

  // Lead Conversion State
  const [targetCompany, setTargetCompany] = useState<'BIZMAN' | 'LINDA' | 'ARIELMC' | 'ARIEL_ENERGY'>('BIZMAN');
  const [dealTitle, setDealTitle] = useState<string>('');
  const [dealValue, setDealValue] = useState<string>('');
  const [pipelineType, setPipelineType] = useState<string>('DOOH_MEDIA_SLOT');
  const [conversionSuccess, setConversionSuccess] = useState<boolean>(false);

  // Filter contacts
  const filteredContacts = contacts.filter((c) => {
    const matchesCompany = activeCompany === 'CONSOLIDATED' 
      ? true 
      : c.companyAffiliation === activeCompany || c.companyAffiliation === 'GROUP' || c.companyAffiliation === 'PERSONAL';

    const matchesCategory = selectedCategory === 'ALL' || c.category === selectedCategory;

    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery || 
      c.fullName.toLowerCase().includes(q) ||
      c.organization.toLowerCase().includes(q) ||
      c.primaryPhone.includes(q) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      c.tags.some(t => t.toLowerCase().includes(q));

    return matchesCompany && matchesCategory && matchesSearch;
  });

  // Selection handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredContacts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredContacts.map(c => c.id));
    }
  };

  // Delete Handler
  const handleDeleteSingle = (id: string, name: string) => {
    setConfirmDelete({ mode: 'single', id, name });
  };

  const handleBulkDelete = () => {
    setConfirmDelete({ mode: 'bulk' });
  };

  const executeConfirmedDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.mode === 'single') {
      setContacts(prev => prev.filter(c => c.id !== confirmDelete.id));
      setSelectedIds(prev => prev.filter(x => x !== confirmDelete.id));
      setToastMsg(`Removed ${confirmDelete.name} from contacts.`);
    } else {
      const count = selectedIds.length;
      setContacts(prev => prev.filter(c => !selectedIds.includes(c.id)));
      setSelectedIds([]);
      setToastMsg(`Removed ${count} selected contacts.`);
    }
    setConfirmDelete(null);
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setFormData({
      fullName: '',
      organization: '',
      designation: '',
      category: 'BUYER_CLIENT',
      primaryPhone: '',
      whatsappNumber: '',
      email: '',
      city: 'Dhaka',
      country: 'Bangladesh',
      companyAffiliation: activeCompany === 'CONSOLIDATED' ? 'BIZMAN' : activeCompany,
      relationshipNotes: '',
      tags: 'Client, Priority',
      isConvertibleToLead: true,
    });
    setIsNewModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setFormData((prev) => ({
        ...prev,
        companyAffiliation: activeCompany === 'CONSOLIDATED' ? 'BIZMAN' : activeCompany,
      }));
      setIsNewModalOpen(true);
      const next = new URLSearchParams(searchParams.toString());
      next.delete('action');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [searchParams, activeCompany, pathname, router]);

  // Open Edit Modal
  const handleOpenEdit = (contact: MasterContact) => {
    setEditingContact(contact);
    setFormData({
      fullName: contact.fullName,
      organization: contact.organization,
      designation: contact.designation || '',
      category: contact.category,
      primaryPhone: contact.primaryPhone,
      whatsappNumber: contact.whatsappNumber || '',
      email: contact.email || '',
      city: contact.city || 'Dhaka',
      country: contact.country || 'Bangladesh',
      companyAffiliation: contact.companyAffiliation as any,
      relationshipNotes: contact.relationshipNotes || '',
      tags: contact.tags.join(', '),
      isConvertibleToLead: contact.isConvertibleToLead,
    });
  };

  // Submit Create or Edit Form
  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    const tagArray = formData.tags.split(',').map(t => t.trim()).filter(Boolean);

    if (editingContact) {
      setContacts(prev => prev.map(c => {
        if (c.id === editingContact.id) {
          return {
            ...c,
            ...formData,
            tags: tagArray,
          };
        }
        return c;
      }));
      setToastMsg(`Updated ${formData.fullName}.`);
      setEditingContact(null);
    } else {
      const newContact: MasterContact = {
        id: `cnt-${Date.now()}`,
        ...formData,
        tags: tagArray,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setContacts([newContact, ...contacts]);
      setToastMsg(`Added ${newContact.fullName} to directory.`);
      setIsNewModalOpen(false);
    }
  };

  // Convert to Lead Handlers
  const handleOpenConvert = (contact: MasterContact) => {
    setConvertingContact(contact);
    setDealTitle(`${contact.organization} - New Commercial Project`);
    setTargetCompany(
      contact.companyAffiliation === 'ARIELMC'
        ? 'ARIELMC'
        : contact.companyAffiliation === 'LINDA'
        ? 'LINDA'
        : contact.companyAffiliation === 'ARIEL_ENERGY'
        ? 'ARIEL_ENERGY'
        : 'BIZMAN'
    );
    setDealValue(contact.companyAffiliation === 'LINDA' ? '2500000' : '600000');
    setPipelineType(contact.companyAffiliation === 'ARIELMC' ? 'EXPORT_JUTE' : contact.companyAffiliation === 'LINDA' ? 'RESORT_BANQUET_RETREAT' : 'DOOH_MEDIA_SLOT');
    setConversionSuccess(false);
  };

  const handleExecuteConvert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingContact) return;

    const newLeadId = `lead-${Date.now()}`;
    const estVal = Math.max(0, Number(dealValue) || 0);
    const newLead: LeadItem = {
      id: newLeadId,
      companyCode: targetCompany,
      customerName: convertingContact.organization || convertingContact.fullName,
      contactPerson: convertingContact.fullName,
      phone: convertingContact.primaryPhone,
      whatsapp: convertingContact.whatsappNumber || convertingContact.primaryPhone.replace(/[^0-9]/g, ''),
      email: convertingContact.email || '',
      country: convertingContact.country || 'Bangladesh',
      title: dealTitle.trim() || `${convertingContact.organization} Project`,
      pipelineType,
      stage: 'NEW_INQUIRY',
      estimatedValue: estVal,
      currency: targetCompany === 'ARIELMC' ? 'USD' : 'BDT',
      probability: 35,
      expectedCloseDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      notepadMarkdown: convertingContact.relationshipNotes || '',
      specifics: {},
      createdAt: new Date().toISOString().split('T')[0],
      commissionRate: 10,
      commissionAmount: Math.round(estVal * 0.1),
      customerPaymentStatus: 'PENDING',
      entityPayoutStatus: 'AWAITING_CUSTOMER_PAYMENT',
    };

    try {
      const existingRaw = localStorage.getItem(LEADS_STORAGE_KEY);
      const existing: LeadItem[] = existingRaw ? JSON.parse(existingRaw) : [];
      const nextLeads = Array.isArray(existing) ? [newLead, ...existing] : [newLead];
      localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(nextLeads));
    } catch {}

    setContacts(prev => prev.map(c => c.id === convertingContact.id ? { ...c, convertedLeadId: newLeadId } : c));
    setConversionSuccess(true);
    setTimeout(() => {
      setConvertingContact(null);
      router.push(`/leads?company=${targetCompany}`);
    }, 900);
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700">
          {toastMsg}
        </div>
      )}
      {/* Top Header & New Contact Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDE3DD] pb-4">
        <div>
          <h1 className="text-2xl font-black text-[#1F3A2E] tracking-tight">
            Master Contact Database
          </h1>
          <p className="text-xs text-[#6B7269] font-medium mt-1">
            Clients, foreign buyers, raw material suppliers, 50+/70+ billboard vendors, team members, and personal contacts
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Grid vs Table View Switcher */}
          <div className="flex items-center rounded-xl bg-white border border-[#DDE3DD] p-1 text-xs shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              title="Grid Card View"
              className={`min-h-[44px] lg:min-h-[34px] px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 font-bold text-xs ${
                viewMode === 'GRID' 
                  ? 'bg-[#1F3A2E] text-[#C8A96A] border border-[#1F3A2E] shadow-sm' 
                  : 'text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('TABLE')}
              title="Table View"
              className={`min-h-[44px] lg:min-h-[34px] px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 font-bold text-xs ${
                viewMode === 'TABLE' 
                  ? 'bg-[#1F3A2E] text-[#C8A96A] border border-[#1F3A2E] shadow-sm' 
                  : 'text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4]'
              }`}
            >
              <TableIcon className="h-4 w-4" aria-hidden="true" />
              <span>Table</span>
            </button>
          </div>

          {/* New Contact Action */}
          <button
            type="button"
            onClick={handleOpenCreate}
            className="min-h-[44px] flex items-center gap-2 rounded-xl bg-[#1F3A2E] hover:bg-[#2C5240] text-[#C8A96A] px-4 py-2 text-xs font-bold border border-[#1F3A2E] shadow-sm transition-all"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Entry</span>
          </button>
        </div>
      </div>

      {/* Filter, Search & Bulk Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSelectedCategory(tab.key)}
              className={`min-h-[44px] lg:min-h-[34px] inline-flex items-center rounded-lg px-3 py-1.5 font-bold whitespace-nowrap transition-all ${
                selectedCategory === tab.key
                  ? 'bg-[#1F3A2E] text-[#C8A96A] font-extrabold shadow-sm border border-[#1F3A2E]'
                  : 'bg-white border border-[#DDE3DD] text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#6B7269]" />
          <input
            type="text"
            placeholder="Search by name, organization, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-[#DDE3DD] bg-white pl-9 pr-3 py-2 text-xs text-[#1A1A1A] placeholder:text-[#6B7269] focus:border-[#1F3A2E] focus:outline-none focus:ring-1 focus:ring-[#1F3A2E]"
          />
        </div>
      </div>

      {/* Bulk Selection Bar (Shows when 1+ contacts selected) */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl border border-[#C8A96A]/50 bg-[#1F3A2E] text-white p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-white flex items-center gap-1.5">
              <CheckSquare className="h-4 w-4 text-[#C8A96A]" aria-hidden="true" />
              <span>{selectedIds.length} contact(s) selected</span>
            </span>
            <button
              type="button"
              onClick={handleSelectAll}
              className="min-h-[44px] px-2 text-[#CFE0D5] hover:text-white underline text-xs"
            >
              {selectedIds.length === filteredContacts.length ? 'Deselect All' : 'Select All Filtered'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBulkDelete}
              className="min-h-[44px] flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2 text-xs font-semibold shadow transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Selected</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="min-h-[44px] rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 text-xs transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 1. GRID VIEW MODE (CARDS) */}
      {/* =================================================================== */}
      {viewMode === 'GRID' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredContacts.length === 0 ? (
            <div className="col-span-full rounded-xl border border-dashed border-[#DDE3DD] bg-white p-12 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-full bg-[#F4F6F4] flex items-center justify-center text-[#1F3A2E]">
                <Contact className="h-6 w-6 text-[#C8A96A]" />
              </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#1F3A2E]">No Contacts Found</h3>
                  <p className="text-xs text-[#6B7269] max-w-sm mx-auto">
                    No contacts match the active entity or search filter. Click &quot;New Entry&quot; to add a contact.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A2E] hover:bg-[#2C5240] text-white px-4 py-2 text-xs font-bold transition-all shadow-sm mx-auto"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>New Entry</span>
                </button>
            </div>
          ) : (
            filteredContacts.map((contact) => {
            const isChecked = selectedIds.includes(contact.id);
            return (
              <div
                key={contact.id}
                className={`rounded-xl border p-4 space-y-3 transition-all relative ${
                  isChecked
                    ? 'border-[#1F3A2E] bg-white shadow-md'
                    : 'border-[#DDE3DD] bg-white hover:border-[#1F3A2E] hover:shadow-sm'
                }`}
              >
                {/* Card Top Row: Checkbox, Affiliation Badge, Category Badge & Actions */}
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleToggleSelect(contact.id)}
                      className="min-w-[44px] min-h-[44px] lg:min-w-[28px] lg:min-h-[28px] -ml-2 flex items-center justify-center text-[#6B7269] hover:text-[#1F3A2E] transition-colors"
                      aria-label={isChecked ? `Deselect ${contact.fullName}` : `Select ${contact.fullName}`}
                      title="Select Contact"
                    >
                      {isChecked ? (
                        <CheckSquare className="h-4 w-4 text-[#1F3A2E]" />
                      ) : (
                        <Square className="h-4 w-4 text-[#6B7269]" />
                      )}
                    </button>

                    {/* Affiliation Badge */}
                    {contact.companyAffiliation === 'ARIELMC' && (
                      <span className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] px-1.5 py-0.5 rounded text-[10px] font-bold shadow-sm">
                        ArielMC
                      </span>
                    )}
                    {contact.companyAffiliation === 'BIZMAN' && (
                      <span className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] px-1.5 py-0.5 rounded text-[10px] font-bold shadow-sm">
                        Bizman
                      </span>
                    )}
                    {contact.companyAffiliation === 'LINDA' && (
                      <span className="bg-black text-white px-1.5 py-0.5 rounded text-[9px] font-extrabold tracking-wider shadow-sm">
                        Linda Resort
                      </span>
                    )}
                    {contact.companyAffiliation === 'GROUP' && (
                      <span className="bg-[var(--main-card-sub)] border border-[var(--main-border)] text-[var(--main-brand-gold-ink)] px-1.5 py-0.5 rounded text-[10px] font-bold shadow-sm">
                        Group
                      </span>
                    )}
                    {contact.companyAffiliation === 'PERSONAL' && (
                      <span className="bg-[#FDF2F8] border border-[#FBCFE8] text-[#9D174D] px-1.5 py-0.5 rounded text-[10px] font-bold shadow-sm">
                        Personal
                      </span>
                    )}

                    {/* Category Badge */}
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded shadow-sm ${
                      contact.category === 'BUYER_CLIENT' ? 'bg-[#E8F0FA] text-[#1F5FA8] border border-[#BBD5F2]' :
                      contact.category === 'SUPPLIER_RAW_MATERIAL' ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]' :
                      contact.category === 'VENDOR_BILLBOARD' ? 'bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] font-extrabold' :
                      contact.category === 'CO_WORKER' ? 'bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)] border border-[var(--main-brand-gold)]' :
                      'bg-[#E4F3E9] text-[#1E6B3A] border border-[#B6E2C5]'
                    }`}>
                      {contact.category.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Edit & Delete Mini-Action Buttons */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(contact)}
                      aria-label={`Edit ${contact.fullName}`}
                      title="Edit Contact"
                      className="min-w-[44px] min-h-[44px] lg:min-w-[32px] lg:min-h-[32px] flex items-center justify-center rounded-lg text-[#6B7269] hover:text-[#1F3A2E] hover:bg-[#F4F6F4] transition-colors"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSingle(contact.id, contact.fullName)}
                      aria-label={`Delete ${contact.fullName}`}
                      title="Delete Contact"
                      className="min-w-[44px] min-h-[44px] lg:min-w-[32px] lg:min-h-[32px] flex items-center justify-center rounded-lg text-[#6B7269] hover:text-rose-600 hover:bg-[#FEE8E8] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Name, Designation & Organization */}
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-[#1F3A2E] flex items-center justify-between">
                    <span>{contact.fullName}</span>
                    {contact.convertedLeadId && (
                      <span className="text-[10px] rounded bg-[#E4F3E9] border border-[#B6E2C5] text-[#1E6B3A] px-1.5 py-0.5 font-bold">
                        ✓ Active Lead
                      </span>
                    )}
                  </h3>
                  <div className="text-xs text-[#1A1A1A] font-bold">{contact.designation}</div>
                  
                  {/* COMPANY - High Visibility */}
                  <div className="text-xs flex items-center gap-1.5 pt-0.5">
                    <Building2 className="h-3.5 w-3.5 text-[#1F3A2E] shrink-0" />
                    <span className="font-black text-[#1F3A2E] text-xs tracking-tight">{contact.organization}</span>
                  </div>

                  {/* LOCATION - High Visibility */}
                  <div className="text-xs flex items-center gap-1.5 text-[#2C4A3B] font-bold">
                    <MapPin className="h-3.5 w-3.5 text-[#C8A96A] shrink-0" />
                    <span>{contact.city}, {contact.country}</span>
                  </div>
                </div>

                {/* Relationship Notes */}
                <p className="text-[11px] text-[#444] line-clamp-2 bg-[#F8F9F8] p-2.5 rounded-lg border border-[#DDE3DD]">
                  {contact.relationshipNotes}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1 text-[10px]">
                  {contact.tags.map((tag, idx) => (
                    <span key={idx} className="rounded bg-[#F4F6F4] text-[#1F3A2E] border border-[#DDE3DD] px-1.5 py-0.5 font-semibold">
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Bottom Action Bar: Calling, WhatsApp & Lead Conversion */}
                <div className="flex items-center justify-between border-t border-[#DDE3DD] pt-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${contact.primaryPhone}`}
                      aria-label={`Call ${contact.fullName}`}
                      title={`Call ${contact.fullName}`}
                      className="min-w-[44px] min-h-[44px] lg:min-w-[32px] lg:min-h-[32px] flex items-center justify-center rounded-lg p-1.5 bg-[var(--main-card-sub)] text-[var(--main-brand-green)] hover:bg-[var(--main-brand-green)] hover:text-[var(--main-bg)] border border-[var(--main-border)] hover:border-[var(--main-brand-green)] transition-all shadow-sm group"
                    >
                      <PhoneCall className="h-3.5 w-3.5 text-current transition-colors" aria-hidden="true" />
                    </a>

                    <a
                      href={`https://wa.me/${contact.whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp ${contact.fullName}`}
                      title="WhatsApp Chat"
                      className="min-w-[44px] min-h-[44px] lg:min-w-[32px] lg:min-h-[32px] flex items-center justify-center rounded-lg p-1.5 bg-[#25D366] hover:bg-[#20BA5A] text-white border border-[#1EBE5D] transition-colors shadow-sm"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>

                    {contact.email && (
                      <a
                        href={`mailto:${contact.email}`}
                        aria-label={`Email ${contact.fullName}`}
                        title={`Email ${contact.fullName}`}
                        className="min-w-[44px] min-h-[44px] lg:min-w-[32px] lg:min-h-[32px] flex items-center justify-center rounded-lg p-1.5 bg-[#F4F6F4] hover:bg-[#E8F0FA] text-[#1F5FA8] border border-[#DDE3DD] transition-colors"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {contact.isConvertibleToLead && !contact.convertedLeadId && (
                    <button
                      type="button"
                      onClick={() => handleOpenConvert(contact)}
                      className="min-h-[44px] lg:min-h-[32px] flex items-center gap-1 rounded-lg bg-[#1F3A2E] hover:bg-[#2C5240] text-[#C8A96A] px-3 py-1.5 text-xs font-bold transition-colors shadow-sm border border-[#1F3A2E]"
                    >
                      <ArrowRight className="h-3.5 w-3.5 text-[#C8A96A]" aria-hidden="true" />
                      <span>Turn to Lead</span>
                    </button>
                  )}
                </div>
              </div>
            );
          }))}
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. TABLE VIEW MODE (DATA TABLE WITH ACTIONS) */}
      {/* =================================================================== */}
      {viewMode === 'TABLE' && (
        <div className="rounded-xl border border-[#DDE3DD] bg-white overflow-hidden shadow-sm">
          <div className="md:hidden divide-y divide-[#DDE3DD]">
            {filteredContacts.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-[#6B7269]">
                No contacts found. Click &quot;New Entry&quot; above to add your first contact.
              </div>
            ) : (
              filteredContacts.map((contact) => {
                const isChecked = selectedIds.includes(contact.id);
                return (
                  <div
                    key={contact.id}
                    className={`p-4 space-y-2.5 ${isChecked ? 'bg-[#E4F3E9]/30' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          onClick={() => handleToggleSelect(contact.id)}
                          aria-label={`Select ${contact.fullName}`}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2 -mt-2 shrink-0"
                        >
                          {isChecked ? (
                            <CheckSquare className="h-4 w-4 text-[#1F3A2E]" />
                          ) : (
                            <Square className="h-4 w-4 text-[#6B7269]" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#1F3A2E] text-sm truncate">{contact.fullName}</div>
                          <div className="text-xs text-[#556055] truncate">
                            {contact.designation} &bull; <strong className="text-[#1F3A2E]">{contact.organization}</strong>
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] px-2 py-0.5 text-[10px] font-bold">
                        {contact.companyAffiliation === 'ARIELMC' ? 'ArielMC' : contact.companyAffiliation === 'LINDA' ? 'Linda Resort' : contact.companyAffiliation}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#556055]">
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-[#F4F6F4] border border-[#DDE3DD]">
                        {contact.category.replace(/_/g, ' ')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#C8A96A]" />
                        {contact.city}, {contact.country}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <a
                          href={`tel:${contact.primaryPhone}`}
                          className="min-h-[44px] px-3 rounded-lg bg-[#F4F6F4] border border-[#DDE3DD] inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#1F3A2E]"
                        >
                          <PhoneCall className="h-3.5 w-3.5 text-[#1E6B3A]" />
                          <span>Call</span>
                        </a>
                        <a
                          href={`https://wa.me/${contact.whatsappNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${contact.fullName}`}
                          className="min-w-[44px] min-h-[44px] rounded-lg bg-[#25D366] text-white inline-flex items-center justify-center"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </a>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {contact.isConvertibleToLead && !contact.convertedLeadId && (
                          <button
                            onClick={() => handleOpenConvert(contact)}
                            className="min-h-[44px] rounded-lg bg-[#1F3A2E] text-[#C8A96A] px-3 text-xs font-bold"
                          >
                            + Lead
                          </button>
                        )}
                        <button
                          onClick={() => handleOpenEdit(contact)}
                          aria-label={`Edit ${contact.fullName}`}
                          className="min-w-[44px] min-h-[44px] rounded-lg border border-[#DDE3DD] inline-flex items-center justify-center text-[#556055]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSingle(contact.id, contact.fullName)}
                          aria-label={`Delete ${contact.fullName}`}
                          className="min-w-[44px] min-h-[44px] rounded-lg border border-[#DDE3DD] inline-flex items-center justify-center text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F9F8] border-b border-[#DDE3DD] text-[#556055] font-extrabold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">
                    <button onClick={handleSelectAll} title="Select All">
                      {selectedIds.length === filteredContacts.length && filteredContacts.length > 0 ? (
                        <CheckSquare className="h-4 w-4 text-[#1F3A2E]" />
                      ) : (
                        <Square className="h-4 w-4 text-[#6B7269]" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4">Contact & Company</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Affiliation</th>
                  <th className="py-3 px-4">Phone & WhatsApp</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE3DD]">
                {filteredContacts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs text-[#6B7269]">
                      No contacts found. Click &quot;Add Contact&quot; above to add your first contact.
                    </td>
                  </tr>
                ) : (
                  filteredContacts.map((contact) => {
                  const isChecked = selectedIds.includes(contact.id);
                  return (
                    <tr
                      key={contact.id}
                      className={`hover:bg-[#F4F6F4] transition-colors ${isChecked ? 'bg-[#E4F3E9]/30' : ''}`}
                    >
                      {/* Select Checkbox */}
                      <td className="py-3 px-3 text-center">
                        <button onClick={() => handleToggleSelect(contact.id)}>
                          {isChecked ? (
                            <CheckSquare className="h-4 w-4 text-[#1F3A2E]" />
                          ) : (
                            <Square className="h-4 w-4 text-[#6B7269] hover:text-[#1F3A2E]" />
                          )}
                        </button>
                      </td>

                      {/* Contact & Organization */}
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-[#1F3A2E] text-xs flex items-center gap-1.5">
                          <span>{contact.fullName}</span>
                          {contact.convertedLeadId && (
                            <span className="text-[9px] rounded-md bg-[#E4F3E9] border border-[#B6E2C5] text-[#1E6B3A] px-1.5 py-0.5 font-bold">
                              ✓ Lead
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#1A1A1A] font-semibold mt-0.5">
                          <span className="text-[#556055]">{contact.designation} &bull; </span>
                          <strong className="text-[#1F3A2E] font-black">{contact.organization}</strong>
                        </div>
                      </td>

                      {/* Category Badge */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md shadow-sm ${
                          contact.category === 'BUYER_CLIENT' ? 'bg-[#E8F0FA] text-[#1F5FA8] border border-[#BBD5F2]' :
                          contact.category === 'SUPPLIER_RAW_MATERIAL' ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]' :
                          contact.category === 'VENDOR_BILLBOARD' ? 'bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] font-extrabold' :
                          contact.category === 'CO_WORKER' ? 'bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)] border border-[var(--main-brand-gold)]' :
                          'bg-[#E4F3E9] text-[#1E6B3A] border border-[#B6E2C5]'
                        }`}>
                          {contact.category.replace(/_/g, ' ')}
                        </span>
                      </td>

                      {/* Affiliation */}
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs">
                        {contact.companyAffiliation === 'ARIELMC' && (
                          <span className="rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] px-2 py-0.5 font-bold shadow-sm">
                            ArielMC
                          </span>
                        )}
                        {contact.companyAffiliation === 'BIZMAN' && (
                          <span className="rounded-md bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-bold px-2 py-0.5 shadow-sm">
                            Bizman
                          </span>
                        )}
                        {contact.companyAffiliation === 'LINDA' && (
                          <span className="rounded-md bg-black text-white px-2 py-0.5 font-extrabold tracking-wider text-[10px] shadow-sm">
                            Linda Resort
                          </span>
                        )}
                        {contact.companyAffiliation === 'GROUP' && (
                          <span className="rounded-md bg-[var(--main-card-sub)] border border-[var(--main-border)] text-[var(--main-brand-gold-ink)] font-bold px-2 py-0.5 shadow-sm">
                            Group / All
                          </span>
                        )}
                        {contact.companyAffiliation === 'PERSONAL' && (
                          <span className="rounded-md bg-[#FDF2F8] border border-[#FBCFE8] text-[#9D174D] font-bold px-2 py-0.5 shadow-sm">
                            Personal
                          </span>
                        )}
                      </td>

                      {/* Phone & WhatsApp Quick Communication */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:${contact.primaryPhone}`}
                            className="flex items-center gap-1.5 text-[#1A1A1A] hover:text-[#1F3A2E] font-mono text-xs font-semibold"
                          >
                            <PhoneCall className="h-3.5 w-3.5 text-[#1E6B3A]" />
                            <span>{contact.primaryPhone}</span>
                          </a>

                          <a
                            href={`https://wa.me/${contact.whatsappNumber}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded p-1 bg-[#25D366] hover:bg-[#20BA5A] text-white border border-[#1EBE5D] shadow-sm"
                            title="Chat on WhatsApp"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4 text-[#1A1A1A] font-semibold whitespace-nowrap text-xs">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#C8A96A] shrink-0" />
                          <span>{contact.city}, {contact.country}</span>
                        </div>
                      </td>

                      {/* Table Row Actions: Convert, Edit, Delete */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {contact.isConvertibleToLead && !contact.convertedLeadId && (
                            <button
                              onClick={() => handleOpenConvert(contact)}
                              className="rounded-md bg-[#1F3A2E] hover:bg-[#2C5240] text-[#C8A96A] border border-[#1F3A2E] px-2 py-1 text-[10px] font-bold shadow-sm"
                              title="Turn into Active Lead"
                            >
                              + Lead
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenEdit(contact)}
                            className="p-1.5 rounded-md text-[#6B7269] hover:text-[#1F3A2E] hover:bg-[#F4F6F4] transition-colors"
                            title="Edit Contact"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteSingle(contact.id, contact.fullName)}
                            className="p-1.5 rounded-md text-[#6B7269] hover:text-rose-600 hover:bg-[#FEE8E8] transition-colors"
                            title="Delete Contact"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. NEW ENTRY / EDIT CONTACT MODAL */}
      <Modal
        open={Boolean(isNewModalOpen || editingContact)}
        onClose={() => { setIsNewModalOpen(false); setEditingContact(null); }}
        title={editingContact ? `Edit Contact: ${editingContact.fullName}` : 'Add New Master Contact'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveContact} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cnt-name" className="text-[var(--main-text)] font-bold block mb-1">Full Name *</label>
              <input
                id="cnt-name"
                type="text"
                required
                placeholder="e.g. Sajjad Hossain"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
              />
            </div>

            <div>
              <label htmlFor="cnt-org" className="text-[var(--main-text)] font-bold block mb-1">Organization / Company *</label>
              <input
                id="cnt-org"
                type="text"
                required
                placeholder="e.g. Grameenphone / EcoLiving UK"
                value={formData.organization}
                onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cnt-role" className="text-[var(--main-text)] font-bold block mb-1">Designation / Role</label>
              <input
                id="cnt-role"
                type="text"
                placeholder="e.g. Head of Media / Merchandiser"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
              />
            </div>

            <div>
              <label htmlFor="cnt-category" className="text-[var(--main-text)] font-bold block mb-1">Contact Category *</label>
              <select
                id="cnt-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
              >
                <option value="BUYER_CLIENT">Buyer / Corporate Client</option>
                <option value="SUPPLIER_RAW_MATERIAL">Supplier (Jute/Leather/Ceramics)</option>
                <option value="VENDOR_BILLBOARD">Billboard Vendor (50+/70+ Partner)</option>
                <option value="CO_WORKER">Co-Worker / Team Member</option>
                <option value="FRIEND_FAMILY">Friend / Family / High-Trust</option>
                <option value="LEAD_PROSPECT">Direct Lead / Prospect</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cnt-phone" className="text-[var(--main-text)] font-bold block mb-1">Primary Phone *</label>
              <input
                id="cnt-phone"
                type="text"
                required
                placeholder="+88017..."
                value={formData.primaryPhone}
                onChange={(e) => setFormData({ ...formData, primaryPhone: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-mono"
              />
            </div>

            <div>
              <label htmlFor="cnt-wa" className="text-[var(--main-text)] font-bold block mb-1">WhatsApp Number</label>
              <input
                id="cnt-wa"
                type="text"
                placeholder="88017... (without +)"
                value={formData.whatsappNumber}
                onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="cnt-email" className="text-[var(--main-text)] font-bold block mb-1">Email Address</label>
              <input
                id="cnt-email"
                type="email"
                placeholder="name@company.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A]"
              />
            </div>

            <div>
              <label htmlFor="cnt-city" className="text-[var(--main-text)] font-bold block mb-1">City</label>
              <input
                id="cnt-city"
                type="text"
                placeholder="Dhaka / London"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
              />
            </div>

            <div>
              <label htmlFor="cnt-country" className="text-[var(--main-text)] font-bold block mb-1">Country</label>
              <input
                id="cnt-country"
                type="text"
                placeholder="Bangladesh / UK"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cnt-affil" className="text-[var(--main-text)] font-bold block mb-1">Company Affiliation</label>
              <select
                id="cnt-affil"
                value={formData.companyAffiliation}
                onChange={(e) => setFormData({ ...formData, companyAffiliation: e.target.value as any })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
              >
                <option value="ARIELMC">ArielMC (Ariel Marketing &amp; Communications)</option>
                <option value="ARIEL_ENERGY">Ariel Renewable Energy Limited</option>
                <option value="BIZMAN">Bizman Media Limited</option>
                <option value="LINDA">Linda Resort Limited</option>
                <option value="PERSONAL">Personal / Family</option>
                <option value="GROUP">Group / All Companies</option>
              </select>
            </div>

            <div>
              <label htmlFor="cnt-tags" className="text-[var(--main-text)] font-bold block mb-1">Tags (Comma Separated)</label>
              <input
                id="cnt-tags"
                type="text"
                placeholder="e.g. High-Value, DOOH, Jute, Buyer"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cnt-notes" className="text-[var(--main-text)] font-bold block mb-1">Relationship Notes &amp; Commercial Context</label>
            <textarea
              id="cnt-notes"
              rows={3}
              placeholder="Key background, past campaigns, supplier terms, personal interests..."
              value={formData.relationshipNotes}
              onChange={(e) => setFormData({ ...formData, relationshipNotes: e.target.value })}
              className="w-full rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-mono text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDE3DD]">
            <button
              type="button"
              onClick={() => { setIsNewModalOpen(false); setEditingContact(null); }}
              className="min-h-[44px] rounded-lg border border-[#DDE3DD] px-4 py-2 text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4] font-semibold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[#1F3A2E] hover:bg-[#2C5240] px-4 py-2 font-bold text-[#C8A96A] border border-[#1F3A2E] shadow-sm transition-all"
            >
              {editingContact ? 'Save Changes' : 'Create Contact'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 4. TURN CONTACT TO ACTIVE LEAD MODAL */}
      <Modal
        open={Boolean(convertingContact)}
        onClose={() => setConvertingContact(null)}
        title="Convert Contact Into Active Lead"
        maxWidthClass="max-w-md"
      >
        {convertingContact && (
          conversionSuccess ? (
            <div className="py-6 text-center space-y-2">
              <div className="h-10 w-10 mx-auto rounded-full bg-[#E4F3E9] border border-[#B6E2C5] flex items-center justify-center text-[#1E6B3A]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-extrabold text-[#1F3A2E]">Lead Created</h3>
              <p className="text-xs text-[#556055]">Opening {targetCompany} pipeline...</p>
            </div>
          ) : (
            <form onSubmit={handleExecuteConvert} className="space-y-4 text-xs">
              <div className="rounded-xl bg-[#F8F9F8] p-3 border border-[#DDE3DD] space-y-1">
                <div className="text-[#6B7269] text-xs font-semibold">Contact Person</div>
                <div className="font-extrabold text-[#1F3A2E] text-xs">{convertingContact.fullName} ({convertingContact.organization})</div>
                <div className="text-xs text-[#556055] font-mono">{convertingContact.primaryPhone} &bull; {convertingContact.email}</div>
              </div>

              <div>
                <label htmlFor="conv-company" className="text-[var(--main-text)] font-bold block mb-1">Target Business Entity</label>
                <select
                  id="conv-company"
                  value={targetCompany}
                  onChange={(e) => setTargetCompany(e.target.value as any)}
                  className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
                >
                  <option value="ARIELMC">ArielMC (Ariel Marketing &amp; Communications)</option>
                  <option value="ARIEL_ENERGY">Ariel Renewable Energy Limited</option>
                  <option value="BIZMAN">Bizman Media Limited (DOOH / Static / Events)</option>
                  <option value="LINDA">Linda Resort Limited (Luxury Eco-Resort / Villas)</option>
                </select>
              </div>

              <div>
                <label htmlFor="conv-title" className="text-[var(--main-text)] font-bold block mb-1">Deal Title</label>
                <input
                  id="conv-title"
                  type="text"
                  required
                  value={dealTitle}
                  onChange={(e) => setDealTitle(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="conv-pipeline" className="text-[var(--main-text)] font-bold block mb-1">Pipeline Domain</label>
                  <select
                    id="conv-pipeline"
                    value={pipelineType}
                    onChange={(e) => setPipelineType(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 text-[#1A1A1A] font-medium"
                  >
                    <option value="DOOH_MEDIA_SLOT">DOOH Screen Slot Booking</option>
                    <option value="EVENT_ACTIVATION">Event / Roadshow Activation</option>
                    <option value="STATIC_BILLBOARD">Static Mega Billboard</option>
                    <option value="EXPORT_JUTE">Export: Jute Products</option>
                    <option value="EXPORT_LEATHER">Export: Leather Goods</option>
                    <option value="EXPORT_CERAMICS">Export: Ceramics &amp; Pottery</option>
                    <option value="RESORT_BANQUET_RETREAT">Resort Banquet / Corporate Retreat</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="conv-value" className="text-[var(--main-text)] font-bold block mb-1">Estimated Value</label>
                  <div className="relative">
                    <input
                      id="conv-value"
                      type="number"
                      min="0"
                      step="any"
                      required
                      value={dealValue}
                      onChange={(e) => setDealValue(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-[#DDE3DD] bg-[#F8F9F8] p-2 pr-12 text-[#1A1A1A] font-mono font-bold"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1F3A2E] font-mono font-bold">
                      {targetCompany === 'ARIELMC' ? 'USD' : 'BDT'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDE3DD]">
                <button
                  type="button"
                  onClick={() => setConvertingContact(null)}
                  className="min-h-[44px] rounded-lg border border-[#DDE3DD] px-4 py-2 text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4] font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-lg bg-[#1F3A2E] hover:bg-[#2C5240] px-4 py-2 font-bold text-[#C8A96A] border border-[#1F3A2E] shadow-sm transition-all"
                >
                  Create Lead &amp; Open Pipeline
                </button>
              </div>
            </form>
          )
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={confirmDelete?.mode === 'bulk' ? `Delete ${selectedIds.length} Contacts?` : 'Remove Contact?'}
        message={
          confirmDelete?.mode === 'bulk'
            ? `Remove ${selectedIds.length} selected contacts from your Master Contact directory?`
            : confirmDelete
            ? `Remove "${confirmDelete.name}" from your Master Contact directory?`
            : ''
        }
        confirmLabel={confirmDelete?.mode === 'bulk' ? `Delete ${selectedIds.length} Contacts` : 'Remove Contact'}
        onConfirm={executeConfirmedDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
