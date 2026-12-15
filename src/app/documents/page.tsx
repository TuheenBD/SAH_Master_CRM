'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  FolderKanban, 
  FolderPlus,
  Upload, 
  UploadCloud,
  Paperclip,
  Search, 
  Filter, 
  LayoutGrid, 
  Table as TableIcon, 
  Plus, 
  Trash2, 
  Edit2, 
  Share2, 
  Download, 
  Printer,
  Eye, 
  CheckSquare, 
  Square, 
  FileText, 
  FileSpreadsheet, 
  File, 
  Image as ImageIcon, 
  Archive, 
  ExternalLink, 
  Copy, 
  Check, 
  X, 
  Calendar, 
  ShieldAlert, 
  Lock, 
  Building2, 
  Tv2, 
  Globe2, 
  Layers, 
  UserCheck, 
  AlertTriangle,
  MessageSquare,
  FileCheck2,
  RotateCcw,
  Clock,
  Bell
} from 'lucide-react';
import { 
  DocumentRecord, 
  DocumentCategory, 
  DocumentFileType, 
  DocumentSecurityLevel, 
  CompanyCode, 
  COMPANIES,
  getDaysUntilExpiration,
  isRenewalDue
} from '@/lib/types';
import { INITIAL_DOCUMENTS } from '@/lib/mock-data/documents';

export default function DocumentCenterPage() {
  const searchParams = useSearchParams();
  const queryCompany = searchParams.get('company') as CompanyCode | null;
  const initialAction = searchParams.get('action');

  // Core State
  const [documents, setDocuments] = useState<DocumentRecord[]>(INITIAL_DOCUMENTS);
  const [selectedEntity, setSelectedEntity] = useState<string>(queryCompany || 'CONSOLIDATED');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>('GRID');
  
  // Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(initialAction === 'upload');
  const [editingDoc, setEditingDoc] = useState<DocumentRecord | null>(null);
  const [sharingDoc, setSharingDoc] = useState<DocumentRecord | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [deleteConfirmDoc, setDeleteConfirmDoc] = useState<DocumentRecord | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setSelectedEntity(queryCompany || 'CONSOLIDATED');
  }, [queryCompany]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsUploadModalOpen(false);
        setEditingDoc(null);
        setSharingDoc(null);
        setPreviewDoc(null);
        setDeleteConfirmDoc(null);
        setBulkDeleteConfirmOpen(false);
        setRestoreConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Persistent Storage in Browser & Feedback
  const [isLoadedFromStorage, setIsLoadedFromStorage] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [newlySavedId, setNewlySavedId] = useState<string | null>(null);
  const [renewalOnlyFilter, setRenewalOnlyFilter] = useState(false);
  const [renewalBannerDismissed, setRenewalBannerDismissed] = useState(false);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Load from localStorage on mount & merge newly seeded documents
  useEffect(() => {
    try {
      const stored = localStorage.getItem('sah_master_crm_documents_v2');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const storedIds = new Set(parsed.map((d: DocumentRecord) => d.id));
          const missingDefaults = INITIAL_DOCUMENTS.filter(d => !storedIds.has(d.id));
          setDocuments([...parsed, ...missingDefaults]);
          return;
        }
      }
      setDocuments(INITIAL_DOCUMENTS);
    } catch (e) {
      console.warn('Could not read documents from localStorage', e);
      setDocuments(INITIAL_DOCUMENTS);
    } finally {
      setIsLoadedFromStorage(true);
    }
  }, []);

  // Sync to localStorage on change and broadcast to Notification Center
  useEffect(() => {
    if (!isLoadedFromStorage) return;
    try {
      localStorage.setItem('sah_master_crm_documents_v2', JSON.stringify(documents));
      window.dispatchEvent(new Event('documents-updated'));
    } catch (err) {
      console.warn('Quota exceeded saving full documents, persisting without large dataUrls', err);
      try {
        const stripped = documents.map(d => ({
          ...d,
          fileDataUrl: d.fileDataUrl && d.fileDataUrl.length < 200000 ? d.fileDataUrl : undefined
        }));
        localStorage.setItem('sah_master_crm_documents_v2', JSON.stringify(stripped));
        window.dispatchEvent(new Event('documents-updated'));
        setToastMessage('Browser storage quota reached: metadata saved, large (>200 KB) previews kept for this session only.');
      } catch (err2) {
        console.error('LocalStorage persistence failed', err2);
        setToastMessage('Unable to save changes to browser storage because storage is full.');
      }
    }
  }, [documents, isLoadedFromStorage]);

  // Schedule Document Renewal in Calendar & Tasks
  const handleScheduleRenewalTask = (doc: DocumentRecord) => {
    try {
      const stored = localStorage.getItem('sah_master_crm_tasks_v3') || localStorage.getItem('sah_master_crm_tasks');
      let currentTasks: any[] = [];
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) currentTasks = parsed;
        } catch (e) {}
      }

      const newTask = {
        id: `task-renewal-${doc.id}-${Date.now()}`,
        company: (doc.companyCode === 'PERSONAL' || doc.companyCode === 'CONSOLIDATED') ? 'ARIELMC' : doc.companyCode,
        title: `Renew Document: ${doc.title}`,
        dueDate: doc.expiryDate || 'Within 30 Days',
        dueTime: '10:00 AM',
        priority: 'URGENT',
        status: 'PENDING',
        relatedDeal: 'Document Renewal Vault',
        actionType: 'REVIEW',
        notes: `Statutory / corporate renewal review required for ${doc.title} (${doc.fileName}). Expiration date: ${doc.expiryDate || 'N/A'}. Vault Attestation: Syed Akramul Hassan.`,
        createdAt: new Date().toISOString()
      };

      const updated = [newTask, ...currentTasks];
      localStorage.setItem('sah_master_crm_tasks_v3', JSON.stringify(updated));
      window.dispatchEvent(new Event('calendar-tasks-updated'));
      setToastMessage(`Renewal reminder for "${doc.title}" successfully added to Calendar & Tasks!`);
    } catch (err) {
      console.error('Failed to create calendar task', err);
      setToastMessage(`Document marked for renewal.`);
    }
  };

  // File Upload Drag & Drop State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Upload/Edit Form State
  const [formData, setFormData] = useState<{
    title: string;
    fileName: string;
    fileSize: string;
    fileType: DocumentFileType;
    companyCode: 'ARIELMC' | 'BIZMAN' | 'LINDA' | 'ARIEL_ENERGY' | 'PERSONAL' | 'CONSOLIDATED';
    category: DocumentCategory;
    securityLevel: DocumentSecurityLevel;
    expiryDate: string;
    tags: string;
    notes: string;
    version: string;
    fileDataUrl: string;
  }>({
    title: '',
    fileName: '',
    fileSize: '',
    fileType: 'PDF',
    companyCode: 'ARIELMC',
    category: 'CONTRACT_AGREEMENT',
    securityLevel: 'CONFIDENTIAL',
    expiryDate: '',
    tags: '',
    notes: '',
    version: 'v1.0',
    fileDataUrl: '',
  });

  // Expiring Documents (Within 30 Days or Expired)
  const expiringDocuments = useMemo(() => {
    return documents
      .filter(doc => isRenewalDue(doc.expiryDate))
      .map(doc => ({
        ...doc,
        daysLeft: getDaysUntilExpiration(doc.expiryDate) ?? 0,
      }))
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [documents]);

  // Filtered Documents
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      // 30-Day Renewal Filter
      if (renewalOnlyFilter && !isRenewalDue(doc.expiryDate)) {
        return false;
      }

      // Entity Filter
      if (selectedEntity !== 'CONSOLIDATED' && doc.companyCode !== selectedEntity) {
        return false;
      }

      // Category Filter
      if (selectedCategory !== 'ALL' && doc.category !== selectedCategory) {
        return false;
      }

      // Search Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = doc.title.toLowerCase().includes(q);
        const matchesFile = doc.fileName.toLowerCase().includes(q);
        const matchesNotes = doc.notes?.toLowerCase().includes(q);
        const matchesTags = doc.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesFile && !matchesNotes && !matchesTags) {
          return false;
        }
      }

      return true;
    });
  }, [documents, selectedEntity, selectedCategory, searchQuery, renewalOnlyFilter]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: documents.length,
      ariel: documents.filter(d => d.companyCode === 'ARIELMC').length,
      bizman: documents.filter(d => d.companyCode === 'BIZMAN').length,
      linda: documents.filter(d => d.companyCode === 'LINDA').length,
      personal: documents.filter(d => d.companyCode === 'PERSONAL').length,
      confidential: documents.filter(d => d.securityLevel === 'CONFIDENTIAL').length,
      renewalsDue: documents.filter(d => isRenewalDue(d.expiryDate)).length,
    };
  }, [documents]);

  // Selection Handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredDocuments.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredDocuments.map(d => d.id));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  // Upload Handlers
  const handleFileSelected = (file: File) => {
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = (e.target?.result as string) || '';

      // Compute file type
      let detectedType: DocumentFileType = 'PDF';
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'docx' || ext === 'doc') detectedType = 'DOCX';
      else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') detectedType = 'XLSX';
      else if (['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'].includes(ext || '')) detectedType = 'IMAGE';
      else if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext || '')) detectedType = 'ZIP';

      // Compute formatted size
      let sizeStr = '';
      if (file.size >= 1024 * 1024) {
        sizeStr = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
      } else {
        sizeStr = `${Math.round(file.size / 1024)} KB`;
      }

      // Compute friendly title from filename if title is empty
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      const friendlyTitle = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

      setFormData(prev => ({
        ...prev,
        fileName: file.name,
        fileSize: sizeStr,
        fileType: detectedType,
        title: prev.title.trim() ? prev.title : friendlyTitle,
        fileDataUrl: dataUrl,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleOpenUpload = () => {
    setSelectedFile(null);
    setIsDragging(false);
    setFormData({
      title: '',
      fileName: '',
      fileSize: '',
      fileType: 'PDF',
      companyCode: selectedEntity === 'CONSOLIDATED' ? 'ARIELMC' : (selectedEntity as any),
      category: 'CONTRACT_AGREEMENT',
      securityLevel: 'CONFIDENTIAL',
      expiryDate: '',
      tags: '',
      notes: '',
      version: 'v1.0',
      fileDataUrl: '',
    });
    setIsUploadModalOpen(true);
  };

  const handleSubmitUpload = (e: React.FormEvent) => {
    e.preventDefault();

    // Auto-generate safe title if blank
    const autoTitle = formData.title.trim() || 
      (formData.fileName ? formData.fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') : '') || 
      'Vault Document';

    const safeTitle = autoTitle.charAt(0).toUpperCase() + autoTitle.slice(1);
    const safeFileName = formData.fileName.trim() || `${safeTitle.toLowerCase().replace(/\s+/g, '-')}.${formData.fileType.toLowerCase()}`;

    const newDoc: DocumentRecord = {
      id: `doc-${Date.now()}`,
      title: safeTitle,
      fileName: safeFileName,
      fileSize: formData.fileSize || '1.2 MB',
      fileType: formData.fileType,
      companyCode: formData.companyCode,
      category: formData.category,
      securityLevel: formData.securityLevel,
      uploadDate: new Date().toISOString().split('T')[0],
      expiryDate: formData.expiryDate || undefined,
      tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
      notes: formData.notes.trim() || undefined,
      uploadedBy: 'Syed Akramul Hassan',
      version: formData.version || 'v1.0',
      downloadCount: 0,
      fileDataUrl: formData.fileDataUrl || undefined,
    };

    setDocuments(prev => [newDoc, ...prev]);
    setIsUploadModalOpen(false);
    setNewlySavedId(newDoc.id);

    // Switch view to ensure the user immediately sees their uploaded doc
    if (selectedEntity !== 'CONSOLIDATED' && selectedEntity !== newDoc.companyCode) {
      setSelectedEntity(newDoc.companyCode);
    }
    if (selectedCategory !== 'ALL' && selectedCategory !== newDoc.category) {
      setSelectedCategory('ALL');
    }

    setToastMessage(`Document "${safeTitle}" successfully saved and verified in your secure vault.`);
  };

  // Edit Handlers
  const handleOpenEdit = (doc: DocumentRecord) => {
    setSelectedFile(null);
    setEditingDoc(doc);
    setFormData({
      title: doc.title,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      fileType: doc.fileType,
      companyCode: doc.companyCode,
      category: doc.category,
      securityLevel: doc.securityLevel,
      expiryDate: doc.expiryDate || '',
      tags: doc.tags.join(', '),
      notes: doc.notes || '',
      version: doc.version,
      fileDataUrl: doc.fileDataUrl || '',
    });
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;

    const safeTitle = formData.title.trim() || editingDoc.title;

    setDocuments(prev => prev.map(d => {
      if (d.id === editingDoc.id) {
        return {
          ...d,
          title: safeTitle,
          fileName: formData.fileName.trim() || d.fileName,
          fileSize: formData.fileSize || d.fileSize,
          fileType: formData.fileType,
          companyCode: formData.companyCode,
          category: formData.category,
          securityLevel: formData.securityLevel,
          expiryDate: formData.expiryDate || undefined,
          tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
          notes: formData.notes.trim() || undefined,
          version: formData.version || d.version,
          fileDataUrl: formData.fileDataUrl || d.fileDataUrl,
        };
      }
      return d;
    }));

    setEditingDoc(null);
    setNewlySavedId(editingDoc.id);
    setToastMessage(`Document "${safeTitle}" updated successfully.`);
  };

  // Dedicated Real Vault File Downloader
  const handleDownload = (doc: DocumentRecord) => {
    if (doc.fileDataUrl) {
      const a = document.createElement('a');
      a.href = doc.fileDataUrl;
      a.download = doc.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      const content = `================================================================================
MASTER CRM - CERTIFIED EXECUTIVE VAULT RECORD
================================================================================
Vault ID: ${doc.id}
Document Title: ${doc.title}
Affiliated Entity: ${doc.companyCode}
Category: ${doc.category}
Security Classification: ${doc.securityLevel}
Original Filename: ${doc.fileName} (${doc.fileSize})
Upload Date: ${doc.uploadDate}
${doc.expiryDate ? `Expiry Date: ${doc.expiryDate}\n` : ''}Version: ${doc.version}
Attested & Uploaded By: ${doc.uploadedBy}

Tags: ${doc.tags.join(', ')}

EXECUTIVE SCOPE & CONFIDENTIAL NOTES:
--------------------------------------------------------------------------------
${doc.notes || 'No extra notes recorded.'}
================================================================================
Transmitted securely via Syed Akramul Hassan - Master CRM Private Executive Vault
`;
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.fileName.replace(/\.[^/.]+$/, '')}_vault_record.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    setDocuments(prev => prev.map(d => d.id === doc.id ? { ...d, downloadCount: (d.downloadCount || 0) + 1 } : d));
  };

  // Open Document in External Window with Executive Print & PDF Layout
  const handleOpenExternalPrintPreview = (doc: DocumentRecord, autoPrint = false) => {
    const printWindow = window.open('', '_blank', 'width=920,height=1000,scrollbars=yes,resizable=yes');
    if (!printWindow) {
      setToastMessage('Popup blocked by browser. Allow popups for Master CRM to open print preview.');
      return;
    }

    const escapeHtml = (str: string): string =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const entityLabel = doc.companyCode === 'ARIELMC' 
      ? 'ArielMC (Ariel Marketing & Communications Limited)'
      : doc.companyCode === 'ARIEL_ENERGY'
      ? 'Ariel Renewable Energy Limited'
      : doc.companyCode === 'BIZMAN'
      ? 'Bizman Media Limited'
      : doc.companyCode === 'LINDA'
      ? 'Linda Resort Limited'
      : doc.companyCode === 'PERSONAL'
      ? 'Personal / Director Vault'
      : 'Consolidated Group Master';

    const safeTitle = escapeHtml(doc.title || '');
    const safeFileName = escapeHtml(doc.fileName || '');
    const safeNotes = escapeHtml(doc.notes || '');
    const safeEntity = escapeHtml(entityLabel);
    const safeCategory = escapeHtml((doc.category || '').replace(/_/g, ' '));
    const safeExpiry = doc.expiryDate ? escapeHtml(doc.expiryDate) : '';
    const safeUpload = escapeHtml(doc.uploadDate || '');
    const safeId = escapeHtml(doc.id || '');
    const safeSec = escapeHtml(doc.securityLevel || '');
    const safeTags = Array.isArray(doc.tags) ? doc.tags.map(t => `<span class="tag-pill">#${escapeHtml(t)}</span>`).join('') : '';

    const cleanDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${doc.title} - Master CRM Print Preview</title>
  <style>
    @page {
      size: A4;
      margin: 15mm 20mm;
    }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #1A1A1A;
      background: #F4F6F4;
      margin: 0;
      padding: 32px 16px;
      line-height: 1.5;
    }
    .print-control-bar {
      max-width: 840px;
      margin: 0 auto 20px auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #1F3A2E;
      color: #FFFFFF;
      padding: 12px 24px;
      border-radius: 12px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.12);
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 700;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      border: none;
      transition: all 0.2s;
    }
    .btn-gold {
      background: #C8A96A;
      color: #1F3A2E;
    }
    .btn-gold:hover { background: #b8995a; }
    .btn-outline {
      background: transparent;
      color: #FFFFFF;
      border: 1px solid rgba(255,255,255,0.3);
    }
    .btn-outline:hover { background: rgba(255,255,255,0.15); }
    .doc-page {
      max-width: 840px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid #DDE3DD;
      border-radius: 16px;
      padding: 48px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.06);
    }
    .header-table {
      width: 100%;
      border-bottom: 2px solid #1F3A2E;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .main-title {
      font-size: 22px;
      font-weight: 800;
      color: #1F3A2E;
      letter-spacing: -0.5px;
      margin: 0;
    }
    .sub-head {
      font-size: 11px;
      color: #556055;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      font-weight: 700;
      margin-top: 4px;
    }
    .sec-badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      font-family: monospace;
      background: #FEE8E8;
      color: #C5221F;
      border: 1px solid #F8B4B4;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin: 24px 0;
    }
    .meta-box {
      background: #F8FAF8;
      border: 1px solid #E2E8E2;
      padding: 12px 16px;
      border-radius: 10px;
    }
    .meta-label {
      font-size: 10px;
      text-transform: uppercase;
      color: #6B7269;
      font-weight: 700;
      display: block;
      margin-bottom: 2px;
      letter-spacing: 0.5px;
    }
    .meta-val {
      font-size: 13px;
      font-weight: 700;
      color: #1F3A2E;
    }
    .notes-card {
      background: #F8FAF8;
      border-left: 4px solid #1F3A2E;
      padding: 20px;
      border-radius: 0 10px 10px 0;
      margin: 24px 0;
      font-size: 13.5px;
      line-height: 1.65;
      color: #1A1A1A;
      white-space: pre-wrap;
    }
    .tag-pill {
      display: inline-block;
      background: #E8F0FA;
      color: #1F5FA8;
      border: 1px solid #BBD5F2;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-family: monospace;
      margin-right: 6px;
      margin-bottom: 6px;
    }
    .footer-attestation {
      border-top: 1px solid #DDE3DD;
      padding-top: 24px;
      margin-top: 40px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 11px;
      color: #6B7269;
    }
    .sig-name {
      font-size: 15px;
      font-weight: 800;
      color: #1F3A2E;
    }
    .sig-role {
      font-size: 11px;
      color: #556055;
    }
    .preview-frame {
      width: 100%;
      height: 600px;
      border: 1px solid #DDE3DD;
      border-radius: 10px;
      margin-top: 20px;
    }
    .preview-img {
      max-width: 100%;
      max-height: 600px;
      object-fit: contain;
      border-radius: 10px;
      border: 1px solid #DDE3DD;
      margin-top: 20px;
    }
    @media print {
      body { padding: 0 !important; background: #FFFFFF !important; }
      .print-control-bar { display: none !important; }
      .doc-page { border: none !important; box-shadow: none !important; padding: 0 !important; }
      .preview-frame { border: none !important; }
    }
  </style>
</head>
<body>
  <div class="print-control-bar">
    <div style="display:flex; align-items:center; gap:12px;">
      <span style="color:#C8A96A; font-weight:800; font-size:14px; letter-spacing:0.5px;">MASTER CRM &bull; EXECUTIVE VAULT</span>
      <span style="opacity:0.7; font-size:12px;">| Print Preview & PDF Export</span>
    </div>
    <div style="display:flex; gap:10px;">
      <button class="btn btn-gold" onclick="window.print()">🖨️ Print / Save as PDF</button>
      <button class="btn btn-outline" onclick="window.close()">✕ Close Window</button>
    </div>
  </div>

  <div class="doc-page">
    <table class="header-table">
      <tr>
        <td>
          <h1 class="main-title">${safeTitle}</h1>
          <div class="sub-head">Syed Akramul Hassan &bull; Private Executive Vault Record</div>
        </td>
        <td style="text-align: right; vertical-align: top;">
          <span class="sec-badge">${safeSec}</span>
          <div style="font-size: 11px; font-family: monospace; color: #888; margin-top: 6px;">ID: ${safeId}</div>
        </td>
      </tr>
    </table>

    <div class="meta-grid">
      <div class="meta-box">
        <span class="meta-label">Affiliated Business Entity</span>
        <span class="meta-val">${safeEntity}</span>
      </div>
      <div class="meta-box">
        <span class="meta-label">Document Category</span>
        <span class="meta-val">${safeCategory}</span>
      </div>
      <div class="meta-box">
        <span class="meta-label">Original Vault Filename</span>
        <span class="meta-val" style="font-family:monospace; font-size:12px;">${safeFileName} (${escapeHtml(doc.fileType)} &bull; ${escapeHtml(doc.fileSize)})</span>
      </div>
      <div class="meta-box">
        <span class="meta-label">Vault Upload Date ${safeExpiry ? '&bull; Renewal Expiry' : ''}</span>
        <span class="meta-val">${safeUpload} ${safeExpiry ? `<span style="color:#8A5A00;">(Exp: ${safeExpiry})</span>` : ''}</span>
      </div>
    </div>

    ${safeNotes ? `
    <div style="font-size: 12px; font-weight: 800; color: #1F3A2E; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 24px;">Executive Scope &amp; Details</div>
    <div class="notes-card">${safeNotes}</div>
    ` : ''}

    ${safeTags ? `
    <div style="margin-top: 16px;">
      <span style="font-size: 11px; font-weight: 700; color: #6B7269; display:block; margin-bottom: 6px;">Indexed Search Tags:</span>
      ${safeTags}
    </div>
    ` : ''}

    ${doc.fileDataUrl && doc.fileType === 'IMAGE' ? `
    <div style="text-align: center;">
      <img src="${doc.fileDataUrl}" class="preview-img" alt="${safeTitle}" />
    </div>
    ` : ''}

    ${doc.fileDataUrl && doc.fileType === 'PDF' ? `
    <div>
      <iframe src="${doc.fileDataUrl}" class="preview-frame" title="${safeTitle}"></iframe>
    </div>
    ` : ''}

    <div class="footer-attestation">
      <div>
        <strong>Executive Vault Attestation:</strong><br>
        Digitally registered &amp; archived in Syed Akramul Hassan - Master CRM.<br>
        Verification Date: ${cleanDate} &bull; Status: Verified
      </div>
      <div style="text-align: right;">
        <div class="sig-name">Syed Akramul Hassan</div>
        <div class="sig-role">Managing Director & Executive Founder</div>
      </div>
    </div>
  </div>

  ${autoPrint ? `<script>window.onload = function() { setTimeout(function() { window.print(); }, 400); };<\/script>` : ''}
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Dedicated PDF Downloader
  const handleDownloadPDF = (doc: DocumentRecord) => {
    if (doc.fileDataUrl && doc.fileType === 'PDF') {
      const a = document.createElement('a');
      a.href = doc.fileDataUrl;
      a.download = doc.fileName.endsWith('.pdf') ? doc.fileName : `${doc.fileName}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      // Trigger the external print-to-PDF engine
      handleOpenExternalPrintPreview(doc, true);
    }

    setDocuments(prev => prev.map(d => d.id === doc.id ? { ...d, downloadCount: (d.downloadCount || 0) + 1 } : d));
  };

  // Delete Handlers
  const handleConfirmDelete = () => {
    if (!deleteConfirmDoc) return;
    const title = deleteConfirmDoc.title;
    setDocuments(prev => prev.filter(d => d.id !== deleteConfirmDoc.id));
    setSelectedIds(prev => prev.filter(id => id !== deleteConfirmDoc.id));
    setDeleteConfirmDoc(null);
    setToastMessage(`Document "${title}" removed from vault.`);
  };

  const handleConfirmBulkDelete = () => {
    const count = selectedIds.length;
    setDocuments(prev => prev.filter(d => !selectedIds.includes(d.id)));
    setSelectedIds([]);
    setBulkDeleteConfirmOpen(false);
    setToastMessage(`${count} documents removed from vault.`);
  };

  // Restore Factory Preset Documents
  const handleRestoreDefaults = () => {
    setRestoreConfirmOpen(true);
  };

  const executeRestoreDefaults = () => {
    setDocuments(INITIAL_DOCUMENTS);
    try {
      localStorage.removeItem('sah_master_crm_documents_v2');
    } catch {}
    setRestoreConfirmOpen(false);
    setToastMessage('Default vault documents restored.');
  };

  // WhatsApp & Share Message Generator
  const generateWhatsAppText = (doc: DocumentRecord) => {
    const entityLabel = doc.companyCode === 'ARIELMC' 
      ? 'ArielMC (Global Export Trade)'
      : doc.companyCode === 'BIZMAN'
      ? 'Bizman Media Limited (DOOH Media)'
      : doc.companyCode === 'LINDA'
      ? 'Linda Resort Limited (Eco-Resort)'
      : doc.companyCode === 'PERSONAL'
      ? 'Personal Vault (Confidential)'
      : 'Consolidated Group Master';

    return `📄 *EXECUTIVE DOCUMENT TRANSMISSION*
*Master CRM &bull; Document Center*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 *Title:* ${doc.title}
🏢 *Affiliated Entity:* ${entityLabel}
📁 *File Name:* ${doc.fileName} (${doc.fileSize})
🔖 *Category:* ${doc.category.replace(/_/g, ' ')}
🔒 *Security Level:* ${doc.securityLevel}
📅 *Uploaded:* ${doc.uploadDate} ${doc.expiryDate ? `| *Valid Until:* ${doc.expiryDate}` : ''}
${doc.notes ? `\n📝 *Notes:* ${doc.notes}` : ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 *Secure Master CRM Vault ID:* ${doc.id}
Attested: Syed Akramul Hassan`;
  };

  const handleLaunchWhatsApp = (doc: DocumentRecord) => {
    const text = generateWhatsAppText(doc);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleCopyLink = (doc: DocumentRecord) => {
    const text = generateWhatsAppText(doc);
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Icon Helper by File Type
  const getFileIcon = (type: DocumentFileType) => {
    switch (type) {
      case 'PDF':
        return <FileText className="h-5 w-5 text-rose-600" />;
      case 'DOCX':
        return <FileText className="h-5 w-5 text-blue-600" />;
      case 'XLSX':
        return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
      case 'IMAGE':
        return <ImageIcon className="h-5 w-5 text-[var(--main-brand-gold-ink)]" />;
      case 'ZIP':
        return <Archive className="h-5 w-5 text-amber-600" />;
      default:
        return <File className="h-5 w-5 text-slate-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* 1. TOP HEADER & PRIMARY ACTION CONTROLS */}
      {/* =================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDE3DD] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8A96A]">
            <FolderKanban className="h-4 w-4" />
            <span>Centralized Corporate Repository & Vault</span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1F3A2E] tracking-tight">
            Document Center
          </h1>
          <p className="text-xs text-[#6B7269]">
            Secure repository for contracts, export LCs, ground leases, architectural deeds, board resolutions, and confidential personal records
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Grid vs Table View Toggle */}
          <div className="flex items-center rounded-xl bg-white border border-[#DDE3DD] p-1 text-xs shadow-sm">
            <button
              onClick={() => setViewMode('GRID')}
              title="Grid Card View"
              className={`min-h-[44px] lg:min-h-[34px] px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 font-bold text-xs ${
                viewMode === 'GRID' 
                  ? 'bg-[#1F3A2E] text-[#C8A96A] border border-[#1F3A2E] shadow-sm' 
                  : 'text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Grid</span>
            </button>
            <button
              onClick={() => setViewMode('TABLE')}
              title="Table View"
              className={`min-h-[44px] lg:min-h-[34px] px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 font-bold text-xs ${
                viewMode === 'TABLE' 
                  ? 'bg-[#1F3A2E] text-[#C8A96A] border border-[#1F3A2E] shadow-sm' 
                  : 'text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4]'
              }`}
            >
              <TableIcon className="h-4 w-4" />
              <span>Table</span>
            </button>
          </div>

          {/* Reset Templates Option */}
          <button
            onClick={handleRestoreDefaults}
            title="Restore standard sample templates"
            className="hidden sm:flex min-h-[44px] lg:min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DDE3DD] bg-white hover:bg-[#F4F6F4] text-[#6B7269] hover:text-[#1A1A1A] px-2.5 py-2 text-xs font-semibold shadow-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </button>

          {/* Primary Action: Upload Document */}
          <button
            onClick={handleOpenUpload}
            className="min-h-[44px] lg:min-h-[36px] flex items-center gap-2 rounded-lg bg-[#1F3A2E] hover:bg-[#2C5240] text-white px-4 py-2 text-xs font-extrabold shadow-sm transition-all border border-[#1F3A2E]"
          >
            <Upload className="h-4 w-4 text-[#C8A96A]" />
            <span>Upload Document</span>
          </button>
        </div>
      </div>

      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-300 text-emerald-950 px-4 py-3 rounded-xl shadow-sm transition-all animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <div className="h-6 w-6 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Check className="h-3.5 w-3.5" />
            </div>
            <span>{toastMessage}</span>
          </div>
          <button 
            onClick={() => setToastMessage(null)}
            className="min-h-[44px] lg:min-h-[32px] text-emerald-800 hover:text-emerald-950 text-xs font-bold px-2.5 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* 1.B. STATUTORY & EXPIRATION 30-DAY RENEWAL ALERT BANNER */}
      {/* =================================================================== */}
      {expiringDocuments.length > 0 && !renewalBannerDismissed && (
        <div className="rounded-2xl border-2 border-[var(--main-brand-gold)] bg-[var(--main-card)] p-4 shadow-sm animate-in fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)] border border-[var(--main-brand-gold)] flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-[var(--main-brand-gold-ink)]">
                    Vault Renewal Notice &bull; 30-Day Expiration Alert
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[var(--main-card-sub)] border border-[var(--main-brand-gold)] text-[var(--main-brand-gold-ink)] font-mono">
                    {expiringDocuments.length} Document{expiringDocuments.length === 1 ? '' : 's'} Due
                  </span>
                </div>
                <p className="text-xs text-[var(--main-muted)] mt-0.5">
                  The following vault records expire within the next 30 days and require statutory, export, or personal renewal:
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setRenewalOnlyFilter(!renewalOnlyFilter)}
                className={`min-h-[44px] lg:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                  renewalOnlyFilter
                    ? 'bg-[var(--main-brand-green)] text-[var(--main-bg)] border-[var(--main-brand-green)] shadow-sm'
                    : 'bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)] border-[var(--main-brand-gold)] hover:opacity-90'
                }`}
              >
                {renewalOnlyFilter ? 'Show All Documents' : 'Filter Due Renewals'}
              </button>
              <button
                type="button"
                onClick={() => setRenewalBannerDismissed(true)}
                aria-label="Dismiss renewal alert banner"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--main-muted)] hover:text-[var(--main-text)] p-1 rounded-lg"
                title="Dismiss Banner"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Quick List of Expiring Docs */}
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-3 border-t border-[var(--main-border)]">
            {expiringDocuments.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-[var(--main-border)] bg-[var(--main-card-sub)] p-2.5 flex items-center justify-between gap-2 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="font-extrabold text-xs text-[var(--main-text)] truncate">{doc.title}</div>
                  <div className="text-[11px] text-[var(--main-brand-gold-ink)] font-medium">
                    {doc.daysLeft < 0 ? (
                      <span className="text-rose-600 dark:text-rose-400 font-bold">Expired {Math.abs(doc.daysLeft)} days ago</span>
                    ) : (
                      <span>Expires in <strong>{doc.daysLeft} days</strong> ({doc.expiryDate})</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleScheduleRenewalTask(doc)}
                  title="Schedule high-priority renewal reminder in Calendar & Tasks"
                  className="min-h-[44px] lg:min-h-[32px] px-2.5 py-1 rounded-md bg-[var(--main-brand-green)] text-[var(--main-bg)] text-xs font-extrabold shrink-0 flex items-center gap-1 shadow-sm"
                >
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Schedule</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. EXECUTIVE REPOSITORY METRICS OVERVIEW */}
      {/* =================================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        {/* Total Documents */}
        <button
          type="button"
          onClick={() => { setSelectedEntity('CONSOLIDATED'); setSelectedCategory('ALL'); }}
          className={`text-left cursor-pointer rounded-xl border p-3.5 transition-all shadow-sm ${
            selectedEntity === 'CONSOLIDATED'
              ? 'border-[#1F3A2E] bg-white ring-2 ring-[#1F3A2E]/10'
              : 'border-[#DDE3DD] bg-white hover:border-[#1F3A2E]/40'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#556055] font-semibold">
            <span>Total Vault</span>
            <Layers className="h-3.5 w-3.5 text-[#1F3A2E]" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#1F3A2E] font-mono">{stats.total}</div>
          <div className="text-[11px] text-[#6B7269] mt-0.5">Vault Records</div>
        </button>

        {/* ArielMC */}
        <button
          type="button"
          onClick={() => { setSelectedEntity('ARIELMC'); setSelectedCategory('ALL'); }}
          className={`text-left cursor-pointer rounded-xl border p-3.5 transition-all shadow-sm ${
            selectedEntity === 'ARIELMC'
              ? 'border-[#1E6B3A] bg-white ring-2 ring-[#1E6B3A]/20'
              : 'border-[#DDE3DD] bg-white hover:border-[#1E6B3A]/40'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#1E6B3A] font-bold">
            <span>ArielMC</span>
            <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#1E6B3A] font-mono">{stats.ariel}</div>
          <div className="text-[11px] text-[#556055] mt-0.5">Export LCs &amp; Port BLs</div>
        </button>

        {/* Bizman Media */}
        <button
          type="button"
          onClick={() => { setSelectedEntity('BIZMAN'); setSelectedCategory('ALL'); }}
          className={`text-left cursor-pointer rounded-xl border p-3.5 transition-all shadow-sm ${
            selectedEntity === 'BIZMAN'
              ? 'border-[var(--main-brand-green)] bg-[var(--main-card)] ring-2 ring-[var(--main-brand-green)]/20'
              : 'border-[var(--main-border)] bg-[var(--main-card)] hover:border-[var(--main-brand-green)]/50'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[var(--main-brand-green)] font-bold">
            <span>Bizman Media</span>
            <Tv2 className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-black text-[var(--main-brand-green)] font-mono">{stats.bizman}</div>
          <div className="text-[11px] text-[var(--main-muted)] mt-0.5">DOOH &amp; City Leases</div>
        </button>

        {/* Linda Resort */}
        <button
          type="button"
          onClick={() => { setSelectedEntity('LINDA'); setSelectedCategory('ALL'); }}
          className={`text-left cursor-pointer rounded-xl border p-3.5 transition-all shadow-sm ${
            selectedEntity === 'LINDA'
              ? 'border-[var(--main-brand-gold)] bg-[var(--main-card)] ring-2 ring-[var(--main-brand-gold)]/20'
              : 'border-[var(--main-border)] bg-[var(--main-card)] hover:border-[var(--main-brand-gold)]/50'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[var(--main-brand-gold-ink)] font-bold">
            <span>Linda Resort</span>
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-black text-[var(--main-brand-gold-ink)] font-mono">{stats.linda}</div>
          <div className="text-[11px] text-[var(--main-muted)] mt-0.5">Deeds &amp; Blueprints</div>
        </button>

        {/* Personal Vault */}
        <button
          type="button"
          onClick={() => { setSelectedEntity('PERSONAL'); setSelectedCategory('ALL'); }}
          className={`text-left cursor-pointer rounded-xl border p-3.5 transition-all shadow-sm col-span-2 sm:col-span-1 ${
            selectedEntity === 'PERSONAL'
              ? 'border-[var(--main-brand-gold)] bg-[var(--main-card)] ring-2 ring-[var(--main-brand-gold)]/20'
              : 'border-[var(--main-border)] bg-[var(--main-card)] hover:border-[var(--main-brand-gold)]/50'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[var(--main-brand-gold-ink)] font-bold">
            <span>Personal Vault</span>
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-black text-[var(--main-brand-gold-ink)] font-mono">{stats.personal}</div>
          <div className="text-[11px] text-[var(--main-muted)] mt-0.5">NBR Tax &amp; Passports</div>
        </button>
      </div>

      {/* =================================================================== */}
      {/* 3. SEARCH, FILTERS & ENTITY TABS (Strict Order: ArielMC - Bizman - Linda) */}
      {/* =================================================================== */}
      <div className="space-y-3">
        {/* Entity Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedEntity('CONSOLIDATED')}
            className={`min-h-[44px] lg:min-h-[34px] inline-flex items-center rounded-lg px-3.5 py-1.5 font-bold whitespace-nowrap transition-all border ${
              selectedEntity === 'CONSOLIDATED'
                ? 'bg-[#1F3A2E] text-[#C8A96A] border-[#1F3A2E] shadow-sm'
                : 'bg-white border-[#DDE3DD] text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4]'
            }`}
          >
            All Entities ({stats.total})
          </button>
          <button
            onClick={() => setSelectedEntity('ARIELMC')}
            className={`min-h-[44px] lg:min-h-[34px] inline-flex items-center rounded-lg px-3.5 py-1.5 font-bold whitespace-nowrap transition-all border ${
              selectedEntity === 'ARIELMC'
                ? 'bg-[#1E6B3A] text-white border-[#1E6B3A] shadow-sm'
                : 'bg-white border-[#DDE3DD] text-[#556055] hover:text-[#1E6B3A] hover:bg-[#F4F6F4]'
            }`}
          >
            ArielMC ({stats.ariel})
          </button>
          <button
            onClick={() => setSelectedEntity('BIZMAN')}
            className={`min-h-[44px] lg:min-h-[34px] inline-flex items-center rounded-lg px-3.5 py-1.5 font-bold whitespace-nowrap transition-all border ${
              selectedEntity === 'BIZMAN'
                ? 'bg-[#1F5FA8] text-white border-[#1F5FA8] shadow-sm'
                : 'bg-white border-[#DDE3DD] text-[#556055] hover:text-[#1F5FA8] hover:bg-[#F4F6F4]'
            }`}
          >
            Bizman Media ({stats.bizman})
          </button>
          <button
            onClick={() => setSelectedEntity('LINDA')}
            className={`min-h-[44px] lg:min-h-[34px] inline-flex items-center rounded-lg px-3.5 py-1.5 font-bold whitespace-nowrap transition-all border ${
              selectedEntity === 'LINDA'
                ? 'bg-[#8A5A00] text-white border-[#8A5A00] shadow-sm'
                : 'bg-white border-[#DDE3DD] text-[#556055] hover:text-[#8A5A00] hover:bg-[#F4F6F4]'
            }`}
          >
            Linda Resort ({stats.linda})
          </button>
          <button
            onClick={() => setSelectedEntity('PERSONAL')}
            className={`min-h-[44px] lg:min-h-[34px] inline-flex items-center rounded-lg px-3.5 py-1.5 font-bold whitespace-nowrap transition-all border ${
              selectedEntity === 'PERSONAL'
                ? 'bg-[var(--main-brand-green)] text-[var(--main-bg)] border-[var(--main-brand-green)] shadow-sm'
                : 'bg-[var(--main-card)] border-[var(--main-border)] text-[var(--main-muted)] hover:text-[var(--main-brand-green)] hover:bg-[var(--main-card-sub)]'
            }`}
          >
            Personal / Director ({stats.personal})
          </button>
        </div>

        {/* Search Bar & Category Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8FA899]" />
            <input
              type="text"
              placeholder="Search by title, filename, tags, or notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] lg:min-h-[36px] rounded-lg border border-[#DDE3DD] bg-white pl-9 pr-11 py-2 text-xs text-[#1A1A1A] placeholder:text-[#8FA899] focus:outline-none focus:ring-1 focus:ring-[#1F3A2E]"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                aria-label="Clear document search"
                className="min-w-[44px] min-h-[44px] lg:min-w-[28px] lg:min-h-[28px] flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-[#8FA899] hover:text-[#1A1A1A]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Filters: Category & 30-Day Renewal Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 30-Day Renewal Quick Filter */}
            <button
              onClick={() => setRenewalOnlyFilter(!renewalOnlyFilter)}
              className={`min-h-[44px] lg:min-h-[34px] flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
                renewalOnlyFilter
                  ? 'bg-[var(--main-brand-green)] text-[var(--main-bg)] border-[var(--main-brand-green)] shadow-sm'
                  : expiringDocuments.length > 0
                  ? 'bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)] border-[var(--main-brand-gold)] hover:opacity-90'
                  : 'bg-[var(--main-card)] text-[var(--main-muted)] border-[var(--main-border)] hover:bg-[var(--main-card-sub)]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Renewals Due (30d)</span>
              {expiringDocuments.length > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  renewalOnlyFilter ? 'bg-[var(--main-bg)] text-[var(--main-brand-green)]' : 'bg-[var(--main-card)] border border-[var(--main-brand-gold)] text-[var(--main-brand-gold-ink)]'
                }`}>
                  {expiringDocuments.length}
                </span>
              )}
            </button>

            {/* Category Dropdown */}
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-[#556055]" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="rounded-lg border border-[#DDE3DD] bg-white px-3 py-2 text-xs text-[#1A1A1A] font-semibold focus:outline-none"
              >
              <option value="ALL">All Categories</option>
              <option value="CONTRACT_AGREEMENT">Contracts & Agreements</option>
              <option value="EXPORT_SHIPPING_LC">Export & Shipping (LC / BL)</option>
              <option value="GOVT_REGULATORY_TAX">Govt, Permits & Tax</option>
              <option value="BANKING_FINANCIAL">Banking & Financial</option>
              <option value="CORPORATE_GOVERNANCE">Corporate Governance</option>
              <option value="MARKETING_CATALOG">Catalogs & Blueprints</option>
              <option value="SUPPLIER_VENDOR_KYB">Supplier & Buyer Profiles (KYB)</option>
              <option value="CONTACT_KYC_DOSSIER">Contact KYC Dossiers & Cards</option>
              <option value="PERSONAL_VAULT">Personal Vault</option>
            </select>
          </div>
        </div>
      </div>
    </div>

      {/* =================================================================== */}
      {/* 4. SELECTION ACTION BAR (Appears when 1+ items are selected) */}
      {/* =================================================================== */}
      {selectedIds.length > 0 && (
        <div className="sticky top-20 z-30 rounded-xl bg-[#1F3A2E] text-white px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-[#C8A96A]" />
            <span className="font-extrabold text-xs">
              {selectedIds.length} {selectedIds.length === 1 ? 'Document' : 'Documents'} Selected
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Bulk WhatsApp Share */}
            <button
              onClick={() => {
                const selectedDocs = documents.filter(d => selectedIds.includes(d.id));
                const text = `📁 *BATCH DOCUMENT BUNDLE TRANSMISSION*\n*Master CRM Center*\n━━━━━━━━━━━━━━━━━━━━\nSelected ${selectedDocs.length} Documents:\n` +
                  selectedDocs.map((d, i) => `${i + 1}. *${d.title}* (${d.fileName}) - [${d.companyCode === 'ARIELMC' ? 'ArielMC' : d.companyCode}]`).join('\n') +
                  `\n━━━━━━━━━━━━━━━━━━━━\nAttested: Syed Akramul Hassan`;
                window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
              }}
              className="min-h-[44px] lg:min-h-[32px] flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 font-bold transition-all"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Share Selected via WhatsApp</span>
            </button>

            {/* Bulk Delete */}
            <button
              onClick={() => setBulkDeleteConfirmOpen(true)}
              className="min-h-[44px] lg:min-h-[32px] flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 font-bold transition-all"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Selected</span>
            </button>

            {/* Clear Selection */}
            <button
              onClick={handleClearSelection}
              className="min-h-[44px] lg:min-h-[32px] rounded-lg bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 font-semibold transition-all"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 5. DOCUMENTS DISPLAY: EMPTY STATE */}
      {/* =================================================================== */}
      {filteredDocuments.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#DDE3DD] bg-white p-12 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F4F6F4] flex items-center justify-center text-[#1F3A2E] border border-[#DDE3DD]">
            <FolderPlus className="h-7 w-7 text-[#C8A96A]" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-[#1F3A2E]">Document Vault is Clean</h2>
            <p className="text-xs text-[#6B7269] max-w-md mx-auto">
              No documents stored yet. Click &quot;Upload Document&quot; above to securely archive contracts, export LCs, and commercial agreements.
            </p>
          </div>
          <button
            onClick={handleOpenUpload}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#1F3A2E] hover:bg-[#2C5240] text-white px-5 py-2.5 text-xs font-bold transition-all shadow-md mx-auto"
          >
            <Upload className="h-4 w-4 text-[#C8A96A]" />
            <span>Upload First Document</span>
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* 6. DOCUMENTS DISPLAY: GRID VIEW (Cards) */}
      {/* =================================================================== */}
      {filteredDocuments.length > 0 && viewMode === 'GRID' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocuments.map((doc) => {
            const isSelected = selectedIds.includes(doc.id);
            return (
              <div
                key={doc.id}
                className={`rounded-xl border p-6 space-y-4 transition-all bg-white relative shadow-sm ${
                  isSelected 
                    ? 'border-[#1F3A2E] ring-2 ring-[#1F3A2E]/10 bg-[#F4F6F4]/30' 
                    : 'border-[#DDE3DD] hover:border-[#1F3A2E]/50 hover:shadow-sm'
                }`}
              >
                {/* Top Row: Checkbox, File Icon, Entity Badge & Quick Actions */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleSelect(doc.id)}
                      aria-label={`Select ${doc.title}`}
                      className="min-w-[44px] min-h-[44px] lg:min-w-[28px] lg:min-h-[28px] -ml-2 flex items-center justify-center text-[#6B7269] hover:text-[#1F3A2E]"
                      title="Select Document"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-[#1F3A2E]" />
                      ) : (
                        <Square className="h-4 w-4 text-[#8FA899] hover:text-[#1F3A2E]" />
                      )}
                    </button>

                    <div className="h-9 w-9 rounded-lg bg-[#F4F6F4] border border-[#DDE3DD] flex items-center justify-center shrink-0">
                      {getFileIcon(doc.fileType)}
                    </div>

                    {/* Entity Affiliation Badge */}
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                      doc.companyCode === 'ARIELMC' ? 'bg-[#E4F3E9] text-[#1E6B3A] border border-[#B6E2C5]' :
                      doc.companyCode === 'BIZMAN' ? 'bg-[#E8F0FA] text-[#1F5FA8] border border-[#BBD5F2]' :
                      doc.companyCode === 'LINDA' ? 'bg-[#FFF3D6] text-[#8A5A00] border border-[#FBE0A8]' :
                      doc.companyCode === 'PERSONAL' ? 'bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)] border border-[var(--main-brand-gold)]' :
                      'bg-slate-100 text-slate-800 border border-slate-300'
                    }`}>
                      {doc.companyCode === 'ARIELMC' ? 'ArielMC' : doc.companyCode === 'LINDA' ? 'Linda Resort' : doc.companyCode}
                    </span>

                    {newlySavedId === doc.id && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 text-[9px] font-extrabold">
                        <Check className="h-3 w-3" /> Just Saved
                      </span>
                    )}
                  </div>

                  {/* Security Badge */}
                  <span className={`px-2.5 py-1 text-[9px] font-extrabold uppercase rounded-md font-mono ${
                    doc.securityLevel === 'CONFIDENTIAL' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                    doc.securityLevel === 'RESTRICTED' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                    doc.securityLevel === 'INTERNAL' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                    'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}>
                    {doc.securityLevel}
                  </span>
                </div>

                {/* Title & File Name - Generous spacing, no clamp */}
                <div className="pt-1">
                  <h3 
                    onClick={() => setPreviewDoc(doc)}
                    className="text-base font-extrabold text-[#1F3A2E] hover:text-[#C8A96A] cursor-pointer leading-snug transition-colors"
                  >
                    {doc.title}
                  </h3>
                  <div className="text-xs font-mono text-[#6B7269] flex items-center gap-2 mt-1.5">
                    <span className="truncate">{doc.fileName}</span>
                    <span>&bull;</span>
                    <span className="shrink-0 font-semibold">{doc.fileSize}</span>
                  </div>
                </div>

                {/* Notes or Category */}
                {doc.notes && (
                  <p className="text-xs leading-relaxed text-[#444] bg-[#F8F9F8] p-3 rounded-lg border border-[#DDE3DD]">
                    {doc.notes}
                  </p>
                )}

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 text-xs pt-0.5">
                  {doc.tags.map((tag, tIdx) => (
                    <span key={tIdx} className="rounded-md bg-[#F4F6F4] text-[#1F3A2E] border border-[#DDE3DD] px-2.5 py-1 text-[11px] font-semibold">
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* 30-Day Renewal Alert Notice & One-Click Calendar Reminder */}
                {doc.expiryDate && isRenewalDue(doc.expiryDate) && (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs shadow-sm">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Clock className="h-4 w-4 text-amber-700 shrink-0" />
                      <span className="font-bold truncate">
                        {(() => {
                          const d = getDaysUntilExpiration(doc.expiryDate);
                          if (d === null) return '';
                          return d < 0 ? `Expired ${Math.abs(d)}d ago` : `Renewal Due (${d} days left)`;
                        })()}
                      </span>
                    </div>
                    <button
                      onClick={() => handleScheduleRenewalTask(doc)}
                      title="Schedule high-priority renewal reminder in Calendar & Tasks"
                      className="min-h-[44px] lg:min-h-[30px] px-2.5 py-1 rounded bg-[#1F3A2E] hover:bg-[#2C5240] text-white text-[10px] font-extrabold shrink-0 flex items-center gap-1 shadow-sm"
                    >
                      <Calendar className="h-3 w-3" />
                      <span>Schedule</span>
                    </button>
                  </div>
                )}

                {/* Footer Metadata & Action Buttons */}
                <div className="flex items-center justify-between border-t border-[#DDE3DD] pt-3 text-xs text-[#6B7269]">
                  <div className="text-[11px] font-mono">
                    <span>Uploaded: {doc.uploadDate}</span>
                    {doc.expiryDate && (
                      <span className="text-[#8A5A00] font-semibold block">Exp: {doc.expiryDate}</span>
                    )}
                  </div>

                  {/* Actions: View, Download, Share, Edit, Delete */}
                  <div className="flex items-center gap-1">
                    {/* Preview */}
                    <button
                      onClick={() => setPreviewDoc(doc)}
                      aria-label={`Preview ${doc.title}`}
                      title="Preview Document"
                      className="min-w-[44px] min-h-[44px] lg:min-w-[30px] lg:min-h-[30px] flex items-center justify-center p-1.5 rounded-md hover:bg-[#F4F6F4] text-[#556055] hover:text-[#1F3A2E] transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {/* Direct Download */}
                    <button
                      onClick={() => handleDownload(doc)}
                      aria-label={`Download ${doc.title}`}
                      title="Download File"
                      className="min-w-[44px] min-h-[44px] lg:min-w-[30px] lg:min-h-[30px] flex items-center justify-center p-1.5 rounded-md hover:bg-emerald-50 text-[#556055] hover:text-emerald-700 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {/* Share */}
                    <button
                      onClick={() => setSharingDoc(doc)}
                      aria-label={`Share ${doc.title}`}
                      title="Share Document"
                      className="min-w-[44px] min-h-[44px] lg:min-w-[30px] lg:min-h-[30px] flex items-center justify-center p-1.5 rounded-md hover:bg-emerald-50 text-[#556055] hover:text-emerald-700 transition-colors"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {/* Edit */}
                    <button
                      onClick={() => handleOpenEdit(doc)}
                      aria-label={`Edit ${doc.title}`}
                      title="Edit Document Details"
                      className="min-w-[44px] min-h-[44px] lg:min-w-[30px] lg:min-h-[30px] flex items-center justify-center p-1.5 rounded-md hover:bg-[#F4F6F4] text-[#556055] hover:text-[#1F3A2E] transition-colors"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => setDeleteConfirmDoc(doc)}
                      aria-label={`Delete ${doc.title}`}
                      title="Delete Document"
                      className="min-w-[44px] min-h-[44px] lg:min-w-[30px] lg:min-h-[30px] flex items-center justify-center p-1.5 rounded-md hover:bg-rose-50 text-[#556055] hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =================================================================== */}
      {/* 7. DOCUMENTS DISPLAY: TABLE VIEW */}
      {/* =================================================================== */}
      {filteredDocuments.length > 0 && viewMode === 'TABLE' && (
        <div className="rounded-xl border border-[#DDE3DD] bg-white overflow-hidden shadow-sm">
          <div className="md:hidden divide-y divide-[#DDE3DD]">
            {filteredDocuments.map((doc) => {
              const isSelected = selectedIds.includes(doc.id);
              return (
                <div key={doc.id} className={`p-4 space-y-2.5 ${isSelected ? 'bg-[#F4F6F4]/50' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <button
                        onClick={() => handleToggleSelect(doc.id)}
                        aria-label={`Select ${doc.title}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2 -mt-2 shrink-0"
                      >
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4 text-[#1F3A2E]" />
                        ) : (
                          <Square className="h-4 w-4 text-[#8FA899]" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="min-h-[44px] lg:min-h-[24px] text-left font-bold text-sm text-[#1F3A2E] flex items-center gap-1.5"
                        >
                          <span className="shrink-0">{getFileIcon(doc.fileType)}</span>
                          <span className="break-words">{doc.title}</span>
                        </button>
                        <div className="text-[11px] font-mono text-[#6B7269] truncate">{doc.fileName}</div>
                      </div>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 text-[10px] font-bold rounded bg-[#F4F6F4] border border-[#DDE3DD] text-[#1F3A2E]">
                      {doc.companyCode === 'ARIELMC' ? 'ArielMC' : doc.companyCode === 'LINDA' ? 'Linda Resort' : doc.companyCode}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#556055]">
                    <span>{doc.category.replace(/_/g, ' ')}</span>
                    <span>&bull;</span>
                    <span className="font-mono font-bold text-[#1F3A2E]">{doc.fileType} ({doc.fileSize})</span>
                    <span>&bull;</span>
                    <span className="font-mono">{doc.uploadDate}</span>
                    {doc.expiryDate && (
                      <span className="font-mono text-[#8A5A00]">Exp: {doc.expiryDate}</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded font-mono bg-[#F4F6F4] border border-[#DDE3DD] text-[#1F3A2E]">
                      {doc.securityLevel}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPreviewDoc(doc)}
                        aria-label={`Preview ${doc.title}`}
                        className="min-w-[44px] min-h-[44px] rounded-lg border border-[#DDE3DD] inline-flex items-center justify-center text-[#556055]"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDownload(doc)}
                        aria-label={`Download ${doc.title}`}
                        className="min-w-[44px] min-h-[44px] rounded-lg border border-[#DDE3DD] inline-flex items-center justify-center text-[#556055]"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setSharingDoc(doc)}
                        aria-label={`Share ${doc.title}`}
                        className="min-w-[44px] min-h-[44px] rounded-lg border border-[#DDE3DD] inline-flex items-center justify-center text-[#556055]"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(doc)}
                        aria-label={`Edit ${doc.title}`}
                        className="min-w-[44px] min-h-[44px] rounded-lg border border-[#DDE3DD] inline-flex items-center justify-center text-[#556055]"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmDoc(doc)}
                        aria-label={`Delete ${doc.title}`}
                        className="min-w-[44px] min-h-[44px] rounded-lg border border-[#DDE3DD] inline-flex items-center justify-center text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F6F4] border-b border-[#DDE3DD] text-[#1F3A2E] font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-3 text-center w-10">
                    <button onClick={handleSelectAll} title="Select/Deselect All">
                      {selectedIds.length === filteredDocuments.length && filteredDocuments.length > 0 ? (
                        <CheckSquare className="h-4 w-4 text-[#1F3A2E]" />
                      ) : (
                        <Square className="h-4 w-4 text-[#8FA899] hover:text-[#1F3A2E]" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4">Document Title & Filename</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Type / Size</th>
                  <th className="py-3 px-4">Security</th>
                  <th className="py-3 px-4">Upload / Expiry</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE3DD] text-[#1A1A1A]">
                {filteredDocuments.map((doc) => {
                  const isSelected = selectedIds.includes(doc.id);
                  return (
                    <tr 
                      key={doc.id} 
                      className={`hover:bg-[#F9FAF9] transition-colors ${isSelected ? 'bg-[#F4F6F4]/50' : ''}`}
                    >
                      <td className="py-3 px-3 text-center">
                        <button onClick={() => handleToggleSelect(doc.id)}>
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-[#1F3A2E]" />
                          ) : (
                            <Square className="h-4 w-4 text-[#8FA899] hover:text-[#1F3A2E]" />
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-4">
                        <div 
                          onClick={() => setPreviewDoc(doc)}
                          className="font-bold text-[#1F3A2E] hover:text-[#C8A96A] cursor-pointer flex items-center gap-2"
                        >
                          <div className="shrink-0">{getFileIcon(doc.fileType)}</div>
                          <span>{doc.title}</span>
                          {newlySavedId === doc.id && (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.5 text-[9px] font-extrabold">
                              <Check className="h-2.5 w-2.5" /> Just Saved
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[#6B7269] pl-7">{doc.fileName}</div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          doc.companyCode === 'ARIELMC' ? 'bg-[#E4F3E9] text-[#1E6B3A] border border-[#B6E2C5]' :
                          doc.companyCode === 'BIZMAN' ? 'bg-[#E8F0FA] text-[#1F5FA8] border border-[#BBD5F2]' :
                          doc.companyCode === 'LINDA' ? 'bg-[#FFF3D6] text-[#8A5A00] border border-[#FBE0A8]' :
                          doc.companyCode === 'PERSONAL' ? 'bg-[var(--main-card-sub)] text-[var(--main-brand-gold-ink)] border border-[var(--main-brand-gold)]' :
                          'bg-slate-100 text-slate-800 border border-slate-300'
                        }`}>
                          {doc.companyCode === 'ARIELMC' ? 'ArielMC' : doc.companyCode === 'LINDA' ? 'Linda Resort' : doc.companyCode}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-[#556055] font-medium">
                        {doc.category.replace(/_/g, ' ')}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-[#556055]">
                        <span className="font-bold text-[#1F3A2E]">{doc.fileType}</span> &bull; {doc.fileSize}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 text-[9px] font-extrabold uppercase rounded font-mono ${
                          doc.securityLevel === 'CONFIDENTIAL' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                          doc.securityLevel === 'RESTRICTED' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                          doc.securityLevel === 'INTERNAL' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                          'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {doc.securityLevel}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-[#6B7269]">
                        <div>{doc.uploadDate}</div>
                        {doc.expiryDate && (
                          <div>
                            <div className="text-[10px] text-[#8A5A00] font-semibold">Exp: {doc.expiryDate}</div>
                            {isRenewalDue(doc.expiryDate) && (
                              <div className="mt-0.5 flex items-center gap-1">
                                <span className="inline-flex items-center gap-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-mono">
                                  <Clock className="h-2.5 w-2.5" />
                                  {(() => {
                                    const d = getDaysUntilExpiration(doc.expiryDate);
                                    return d !== null && d < 0 ? `Expired ${Math.abs(d)}d ago` : `${d}d left`;
                                  })()}
                                </span>
                                <button
                                  onClick={() => handleScheduleRenewalTask(doc)}
                                  title="Schedule renewal reminder in Calendar"
                                  className="text-[9px] font-bold text-[#1F3A2E] hover:underline"
                                >
                                  Schedule
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setPreviewDoc(doc)}
                            title="Preview"
                            className="p-1 rounded text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDownload(doc)}
                            title="Download File"
                            className="p-1 rounded text-[#556055] hover:text-emerald-700 hover:bg-emerald-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setSharingDoc(doc)}
                            title="Share"
                            className="p-1 rounded text-[#556055] hover:text-emerald-700 hover:bg-emerald-50"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(doc)}
                            title="Edit"
                            className="p-1 rounded text-[#556055] hover:text-[#1F3A2E] hover:bg-[#F4F6F4]"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmDoc(doc)}
                            title="Delete"
                            className="p-1 rounded text-[#556055] hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 8. UPLOAD DOCUMENT MODAL */}
      {/* =================================================================== */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" className="w-full max-w-lg rounded-2xl border border-[#DDE3DD] bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#DDE3DD] pb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[#F4F6F4] text-[#1F3A2E] flex items-center justify-center font-bold">
                  <Upload className="h-4 w-4 text-[#C8A96A]" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#1F3A2E]">Upload to Document Center</h3>
                  <p className="text-xs text-[#6B7269]">Add contracts, export LCs, deeds, or personal records</p>
                </div>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="rounded-lg p-1 text-[#6B7269] hover:bg-[#F4F6F4] hover:text-[#1A1A1A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitUpload} className="space-y-4 text-xs">
              {/* 1. ACTUAL FILE ATTACHMENT & DRAG-AND-DROP UPLOAD ZONE */}
              <div>
                <label className="text-[#556055] font-bold block mb-1.5 flex items-center justify-between">
                  <span>Select or Drop Document File *</span>
                  {selectedFile && (
                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 font-mono">
                      <Check className="h-3.5 w-3.5" /> File Attached
                    </span>
                  )}
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelected(file);
                  }}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp,.zip,.txt"
                  className="hidden"
                />
                
                {selectedFile ? (
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-emerald-300 bg-emerald-50/70 transition-all shadow-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200">
                        {getFileIcon(formData.fileType)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#1F3A2E] text-xs truncate max-w-[240px] sm:max-w-xs">{formData.fileName}</div>
                        <div className="text-[11px] text-[#556055] font-mono">{formData.fileType} &bull; {formData.fileSize}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50 transition-colors shadow-sm"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setFormData(prev => ({ ...prev, fileDataUrl: '', fileName: '', fileSize: '' }));
                        }}
                        className="p-1 rounded-md text-emerald-800 hover:bg-emerald-100 transition-colors"
                        title="Remove attached file"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleFileSelected(file);
                    }}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                      isDragging 
                        ? 'border-emerald-600 bg-emerald-50 scale-[1.01]' 
                        : 'border-[#1F3A2E]/30 hover:border-[#1F3A2E] bg-[#F9FAF9] hover:bg-white shadow-sm'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-white shadow-sm border border-[#DDE3DD] flex items-center justify-center mx-auto mb-2 text-[#1F3A2E]">
                      <UploadCloud className="h-6 w-6 text-[#1F3A2E]" />
                    </div>
                    <div className="font-extrabold text-xs text-[#1F3A2E]">
                      Click to Browse File, or Drag & Drop Here
                    </div>
                    <p className="text-[11px] text-[#6B7269] mt-1">
                      Upload PDF, Excel (.xlsx/.csv), Word (.docx), Images, or ZIP (up to 50 MB)
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="text-[#556055] font-bold block mb-1">
                  Document Title <span className="text-[#8F9E8F] text-[10px] font-normal font-sans">(Auto-fills from file if blank)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Irrevocable Commercial Letter of Credit (LC)"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none focus:ring-1 focus:ring-[#1F3A2E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#556055] font-bold block mb-1">Affiliated Business Entity *</label>
                  <select
                    value={formData.companyCode}
                    onChange={(e) => setFormData({ ...formData, companyCode: e.target.value as any })}
                    className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                  >
                    <option value="ARIELMC">ArielMC (Global Export Trade)</option>
                    <option value="ARIEL_ENERGY">Ariel Renewable Energy Limited</option>
                    <option value="BIZMAN">Bizman Media Limited (DOOH / Media)</option>
                    <option value="LINDA">Linda Resort Limited (Eco-Resort / Land)</option>
                    <option value="PERSONAL">Personal / Director Vault</option>
                    <option value="CONSOLIDATED">Consolidated Group Master</option>
                  </select>
                </div>

                <div>
                  <label className="text-[#556055] font-bold block mb-1">Document Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                  >
                    <option value="CONTRACT_AGREEMENT">Contracts & Agreements</option>
                    <option value="EXPORT_SHIPPING_LC">Export & Shipping (LC / BL)</option>
                    <option value="GOVT_REGULATORY_TAX">Govt, Permits & Tax</option>
                    <option value="BANKING_FINANCIAL">Banking & Financial</option>
                    <option value="CORPORATE_GOVERNANCE">Corporate Governance</option>
                    <option value="MARKETING_CATALOG">Catalogs & Blueprints</option>
                    <option value="SUPPLIER_VENDOR_KYB">Supplier & Buyer Profiles (KYB)</option>
                    <option value="CONTACT_KYC_DOSSIER">Contact KYC Dossiers & Cards</option>
                    <option value="PERSONAL_VAULT">Personal Vault</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#556055] font-bold block mb-1">Security Level</label>
                  <select
                    value={formData.securityLevel}
                    onChange={(e) => setFormData({ ...formData, securityLevel: e.target.value as any })}
                    className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                  >
                    <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                    <option value="RESTRICTED">RESTRICTED</option>
                    <option value="INTERNAL">INTERNAL</option>
                    <option value="PUBLIC">PUBLIC</option>
                  </select>
                </div>

                <div>
                  <label className="text-[#556055] font-bold block mb-1">Expiration / Renewal Date</label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                  />
                  <p className="text-[10px] text-[#556055] mt-1 flex items-center gap-1 font-medium">
                    <Bell className="h-3 w-3 text-[#C8A96A] shrink-0" />
                    <span>Notification Center alerts 30 days prior to expiration.</span>
                  </p>
                </div>
              </div>

              {/* File Specs Preview Row */}
              <div className="grid grid-cols-3 gap-2 bg-[#F4F6F4] p-2.5 rounded-lg border border-[#DDE3DD] text-[11px]">
                <div>
                  <span className="text-[#6B7269] block text-[10px]">Detected Type:</span>
                  <span className="font-bold text-[#1F3A2E]">{formData.fileType}</span>
                </div>
                <div>
                  <span className="text-[#6B7269] block text-[10px]">File Size:</span>
                  <span className="font-bold text-[#1F3A2E]">{formData.fileSize || 'Auto (on pick)'}</span>
                </div>
                <div className="truncate">
                  <span className="text-[#6B7269] block text-[10px]">File Name:</span>
                  <span className="font-mono text-[#1F3A2E] truncate block">{formData.fileName || 'Auto (on pick)'}</span>
                </div>
              </div>

              <div>
                <label className="text-[#556055] font-bold block mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Export, Germany, LC, High-Value"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[#556055] font-bold block mb-1">Confidential Notes / Scope</label>
                <textarea
                  rows={2}
                  placeholder="Enter context, bank branch, counterparty terms, or renewal details..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDE3DD]">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="rounded-lg border border-[#DDE3DD] px-4 py-2 font-bold text-[#556055] hover:bg-[#F4F6F4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1F3A2E] text-white px-5 py-2 font-extrabold hover:bg-[#2C5240]"
                >
                  Save & Index Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 8. EDIT DOCUMENT MODAL */}
      {/* =================================================================== */}
      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" className="w-full max-w-lg rounded-2xl border border-[#DDE3DD] bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#DDE3DD] pb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[#F4F6F4] text-[#1F3A2E] flex items-center justify-center font-bold">
                  <Edit2 className="h-4 w-4 text-[#C8A96A]" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#1F3A2E]">Edit Document Metadata</h3>
                  <p className="text-xs text-[#6B7269]">Update document classification, tags, or renewal dates</p>
                </div>
              </div>
              <button
                onClick={() => setEditingDoc(null)}
                className="rounded-lg p-1 text-[#6B7269] hover:bg-[#F4F6F4] hover:text-[#1A1A1A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="space-y-4 text-xs">
              <div>
                <label className="text-[#556055] font-bold block mb-1">Document Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none focus:ring-1 focus:ring-[#1F3A2E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#556055] font-bold block mb-1">Entity Affiliation</label>
                  <select
                    value={formData.companyCode}
                    onChange={(e) => setFormData({ ...formData, companyCode: e.target.value as any })}
                    className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                  >
                    <option value="ARIELMC">ArielMC (Global Export)</option>
                    <option value="BIZMAN">Bizman Media Limited</option>
                    <option value="LINDA">Linda Resort Limited</option>
                    <option value="PERSONAL">Personal / Director Vault</option>
                    <option value="CONSOLIDATED">Consolidated Group Master</option>
                  </select>
                </div>

                <div>
                  <label className="text-[#556055] font-bold block mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                  >
                    <option value="CONTRACT_AGREEMENT">Contracts & Agreements</option>
                    <option value="EXPORT_SHIPPING_LC">Export & Shipping (LC / BL)</option>
                    <option value="GOVT_REGULATORY_TAX">Govt, Permits & Tax</option>
                    <option value="BANKING_FINANCIAL">Banking & Financial</option>
                    <option value="CORPORATE_GOVERNANCE">Corporate Governance</option>
                    <option value="MARKETING_CATALOG">Catalogs & Blueprints</option>
                    <option value="SUPPLIER_VENDOR_KYB">Supplier & Buyer Profiles (KYB)</option>
                    <option value="CONTACT_KYC_DOSSIER">Contact KYC Dossiers & Cards</option>
                    <option value="PERSONAL_VAULT">Personal Vault</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#556055] font-bold block mb-1">Security Level</label>
                  <select
                    value={formData.securityLevel}
                    onChange={(e) => setFormData({ ...formData, securityLevel: e.target.value as any })}
                    className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                  >
                    <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                    <option value="RESTRICTED">RESTRICTED</option>
                    <option value="INTERNAL">INTERNAL</option>
                    <option value="PUBLIC">PUBLIC</option>
                  </select>
                </div>

                <div>
                  <label className="text-[#556055] font-bold block mb-1">Expiry / Renewal Date</label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                  />
                  <p className="text-[10px] text-[#556055] mt-1 flex items-center gap-1 font-medium">
                    <Bell className="h-3 w-3 text-[#C8A96A] shrink-0" />
                    <span>Notification Center alerts 30 days prior to expiration.</span>
                  </p>
                </div>
              </div>

              <div>
                <label className="text-[#556055] font-bold block mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[#556055] font-bold block mb-1">Notes / Scope</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-lg border border-[#DDE3DD] p-2 text-[#1A1A1A] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDE3DD]">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  className="rounded-lg border border-[#DDE3DD] px-4 py-2 font-bold text-[#556055] hover:bg-[#F4F6F4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1F3A2E] text-white px-5 py-2 font-extrabold hover:bg-[#2C5240]"
                >
                  Update Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 9. SHARE DOCUMENT MODAL (WhatsApp & Copy Link) */}
      {/* =================================================================== */}
      {sharingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" className="w-full max-w-lg rounded-2xl border border-[#DDE3DD] bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#DDE3DD] pb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Share2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#1F3A2E]">Share Document</h3>
                  <p className="text-xs text-[#6B7269]">Transmitting <strong>{sharingDoc.title}</strong></p>
                </div>
              </div>
              <button
                onClick={() => setSharingDoc(null)}
                className="rounded-lg p-1 text-[#6B7269] hover:bg-[#F4F6F4] hover:text-[#1A1A1A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Document Card Summary */}
            <div className="rounded-xl bg-[#F4F6F4] border border-[#DDE3DD] p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#1F3A2E] flex items-center gap-1.5">
                  {getFileIcon(sharingDoc.fileType)}
                  {sharingDoc.title}
                </span>
                <span className="font-mono text-[#6B7269]">{sharingDoc.fileSize}</span>
              </div>
              <div className="text-[11px] text-[#556055] font-mono">
                {sharingDoc.fileName} &bull; Entity: {sharingDoc.companyCode}
              </div>
            </div>

            {/* WhatsApp Formatted Message Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#556055]">
                <span>WhatsApp Message Preview</span>
                <span className="text-[10px] text-[#8FA899] font-mono">Markdown Ready</span>
              </div>
              <textarea
                readOnly
                rows={8}
                value={generateWhatsAppText(sharingDoc)}
                className="w-full font-mono text-xs rounded-xl border border-[#DDE3DD] bg-[#F4F6F4] p-3 text-[#1A1A1A] leading-relaxed resize-none focus:outline-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-2 border-t border-[#DDE3DD]">
              <button
                onClick={() => handleOpenExternalPrintPreview(sharingDoc, true)}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-lg border border-[#1F3A2E] bg-[#1F3A2E] hover:bg-[#2C5240] text-white px-3.5 py-2 text-xs font-bold transition-all shadow-sm"
                title="Print or save this document memo as PDF"
              >
                <Printer className="h-3.5 w-3.5 text-[#C8A96A]" />
                <span>Print / Save as PDF</span>
              </button>

              <button
                onClick={() => handleCopyLink(sharingDoc)}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-lg border border-[#DDE3DD] bg-white px-4 py-2 text-xs font-bold text-[#1F3A2E] hover:bg-[#F4F6F4] transition-colors"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-[#C8A96A]" />}
                <span>{copiedLink ? 'Copied to Clipboard!' : 'Copy Formatted Memo'}</span>
              </button>

              <button
                onClick={() => handleLaunchWhatsApp(sharingDoc)}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-extrabold shadow-sm transition-all"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Share via WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 10. PREVIEW / INSPECTOR DRAWER MODAL */}
      {/* =================================================================== */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" className="w-full max-w-xl rounded-2xl border border-[#DDE3DD] bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#DDE3DD] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-[#F4F6F4] border border-[#DDE3DD] flex items-center justify-center">
                  {getFileIcon(previewDoc.fileType)}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#1F3A2E]">{previewDoc.title}</h3>
                  <p className="text-xs font-mono text-[#6B7269]">{previewDoc.fileName}</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="rounded-lg p-1 text-[#6B7269] hover:bg-[#F4F6F4] hover:text-[#1A1A1A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Document Attributes Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-[#F4F6F4] p-3 border border-[#DDE3DD]/60">
                <span className="text-[#6B7269] block text-[10px] uppercase font-bold">Affiliated Entity</span>
                <span className="font-extrabold text-[#1F3A2E] text-xs">
                  {previewDoc.companyCode === 'ARIELMC' ? 'ArielMC' : previewDoc.companyCode === 'LINDA' ? 'Linda Resort' : previewDoc.companyCode}
                </span>
              </div>
              <div className="rounded-lg bg-[#F4F6F4] p-3 border border-[#DDE3DD]/60">
                <span className="text-[#6B7269] block text-[10px] uppercase font-bold">Security Classification</span>
                <span className="font-extrabold text-rose-700 font-mono text-xs">
                  {previewDoc.securityLevel}
                </span>
              </div>
              <div className="rounded-lg bg-[#F4F6F4] p-3 border border-[#DDE3DD]/60">
                <span className="text-[#6B7269] block text-[10px] uppercase font-bold">Category</span>
                <span className="font-semibold text-[#1A1A1A] text-xs">
                  {previewDoc.category.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="rounded-lg bg-[#F4F6F4] p-3 border border-[#DDE3DD]/60">
                <span className="text-[#6B7269] block text-[10px] uppercase font-bold">Size & Format</span>
                <span className="font-mono font-bold text-[#1F3A2E] text-xs">
                  {previewDoc.fileType} &bull; {previewDoc.fileSize}
                </span>
              </div>
            </div>

            {/* Description / Notes */}
            {previewDoc.notes && (
              <div className="space-y-1 text-xs">
                <span className="text-[#556055] font-bold">Document Executive Notes:</span>
                <p className="bg-[#F4F6F4] p-3 rounded-xl border border-[#DDE3DD] text-[#1A1A1A] leading-relaxed">
                  {previewDoc.notes}
                </p>
              </div>
            )}

            {/* Tags */}
            <div className="space-y-1 text-xs">
              <span className="text-[#556055] font-bold">Indexed Search Tags:</span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {previewDoc.tags.map((t, idx) => (
                  <span key={idx} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-[#556055] font-mono">
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            {/* Attached File Viewer / Status */}
            {previewDoc.fileDataUrl ? (
              <div className="space-y-1.5 text-xs">
                <span className="text-[#556055] font-bold">Document Content Preview:</span>
                {previewDoc.fileType === 'IMAGE' ? (
                  <div className="rounded-xl border border-[#DDE3DD] overflow-hidden max-h-72 flex items-center justify-center bg-[#F9FAF9] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewDoc.fileDataUrl} alt={previewDoc.title} loading="lazy" className="max-h-72 object-contain rounded-lg" />
                  </div>
                ) : previewDoc.fileType === 'PDF' ? (
                  <div className="rounded-xl border border-[#DDE3DD] overflow-hidden h-72 bg-[#F9FAF9]">
                    <iframe src={previewDoc.fileDataUrl} className="w-full h-full" title={previewDoc.title} />
                  </div>
                ) : (
                  <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                      <FileCheck2 className="h-5 w-5 text-emerald-700 shrink-0" />
                      <span>Attached {previewDoc.fileType} file ready ({previewDoc.fileSize})</span>
                    </div>
                    <button
                      onClick={() => handleDownload(previewDoc)}
                      className="text-xs font-bold text-emerald-800 underline hover:text-emerald-950"
                    >
                      Download {previewDoc.fileName}
                    </button>
                  </div>
                )}
              </div>
            ) : null}

            {/* Executive Action Command Bar: Print Preview, Download PDF, View in Window, Share */}
            <div className="space-y-3 pt-4 border-t border-[#DDE3DD]">
              {/* Row 1: Primary 4 Action Buttons Requested */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {/* 1. View Document (External Window) */}
                <button
                  onClick={() => handleOpenExternalPrintPreview(previewDoc, false)}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#DDE3DD] bg-white hover:bg-[#F4F6F4] text-[#1F3A2E] px-3 py-2 text-xs font-bold transition-all shadow-sm"
                  title="Open full document dossier in an external dedicated window"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#C8A96A]" />
                  <span>View in Window</span>
                </button>

                {/* 2. Print Preview */}
                <button
                  onClick={() => handleOpenExternalPrintPreview(previewDoc, true)}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#1F3A2E] bg-[#1F3A2E] hover:bg-[#2C5240] text-white px-3 py-2 text-xs font-bold transition-all shadow-sm"
                  title="Open print preview and print dialog"
                >
                  <Printer className="h-3.5 w-3.5 text-[#C8A96A]" />
                  <span>Print Preview</span>
                </button>

                {/* 3. Download PDF */}
                <button
                  onClick={() => handleDownloadPDF(previewDoc)}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 text-xs font-extrabold transition-all shadow-sm"
                  title="Download document as PDF or raw vault asset"
                >
                  <Download className="h-3.5 w-3.5 text-[#C8A96A]" />
                  <span>Download PDF</span>
                </button>

                {/* 4. Share (as Printable PDF) */}
                <button
                  onClick={() => {
                    const docToShare = previewDoc;
                    setPreviewDoc(null);
                    setSharingDoc(docToShare);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3 py-2 text-xs font-bold transition-all shadow-sm"
                  title="Share document memo as printable PDF or WhatsApp message"
                >
                  <Share2 className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Share as PDF</span>
                </button>
              </div>

              {/* Row 2: Status & Quick WhatsApp Action */}
              <div className="flex items-center justify-between text-[11px] text-[#6B7269] font-mono pt-1">
                <div>
                  Uploaded by <strong className="text-[#1F3A2E]">{previewDoc.uploadedBy}</strong> on {previewDoc.uploadDate}
                </div>
                <button
                  onClick={() => {
                    const text = generateWhatsAppText(previewDoc);
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                  }}
                  className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-bold hover:underline"
                >
                  <MessageSquare className="h-3 w-3" />
                  <span>Send via WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 11. SINGLE DELETE CONFIRMATION DIALOG */}
      {/* =================================================================== */}
      {deleteConfirmDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl border border-[#DDE3DD] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#1F3A2E]">Delete Document?</h3>
                <p className="text-xs text-[#6B7269]">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-[#556055] bg-[#F4F6F4] p-3 rounded-lg border border-[#DDE3DD]">
              Are you sure you want to delete <strong>"{deleteConfirmDoc.title}"</strong> ({deleteConfirmDoc.fileName}) from the {deleteConfirmDoc.companyCode} vault?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDE3DD]">
              <button
                type="button"
                onClick={() => setDeleteConfirmDoc(null)}
                className="min-h-[44px] rounded-lg border border-[#DDE3DD] px-4 py-2 text-xs font-bold text-[#556055] hover:bg-[#F4F6F4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[44px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-extrabold shadow-sm transition-all"
              >
                Delete Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 12. BULK DELETE CONFIRMATION DIALOG */}
      {/* =================================================================== */}
      {bulkDeleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl border border-[#DDE3DD] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#1F3A2E]">Bulk Delete Documents?</h3>
                <p className="text-xs text-[#6B7269]">Irreversible bulk action.</p>
              </div>
            </div>

            <p className="text-xs text-[#556055] bg-[#F4F6F4] p-3 rounded-lg border border-[#DDE3DD]">
              Are you sure you want to permanently remove <strong>{selectedIds.length} selected documents</strong> from the Master CRM repository?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDE3DD]">
              <button
                type="button"
                onClick={() => setBulkDeleteConfirmOpen(false)}
                className="min-h-[44px] rounded-lg border border-[#DDE3DD] px-4 py-2 text-xs font-bold text-[#556055] hover:bg-[#F4F6F4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="min-h-[44px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-extrabold shadow-sm transition-all"
              >
                Delete {selectedIds.length} Documents
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restore Factory Presets Confirmation */}
      {restoreConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setRestoreConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="restore-defaults-title"
            className="w-full max-w-md rounded-2xl border border-[#DDE3DD] bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 id="restore-defaults-title" className="text-base font-extrabold text-[#1F3A2E]">Restore Repository Defaults?</h3>
                <p className="text-xs text-[#6B7269]">Custom uploaded documents will be reset to factory presets.</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDE3DD]">
              <button
                type="button"
                onClick={() => setRestoreConfirmOpen(false)}
                className="min-h-[44px] rounded-lg border border-[#DDE3DD] px-4 py-2 text-xs font-bold text-[#556055] hover:bg-[#F4F6F4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeRestoreDefaults}
                className="min-h-[44px] rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-extrabold shadow-sm transition-all"
              >
                Restore Factory Presets
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

