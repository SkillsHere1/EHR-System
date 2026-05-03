import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    FileText, Plus, Search, Eye, Download, Trash2, Loader2,
    AlertTriangle, X, ChevronUp, ChevronDown,
    Clock, CheckCircle2, CalendarDays, Filter,
    Upload, FileUp, BarChart3, ClipboardList,
} from 'lucide-react';
import { reportsAPI } from '../../api/reports';
import { patientsAPI, type PatientListItem } from '../../api/patients';
import { tMed } from '../../utils/medicalTranslations';

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */
interface ReportRow {
    id: number;
    reportId: string;  // display id like RPT-2026-0001
    patientName: string;
    patientDbId: number | null;
    reportType: string;
    date: string;
    status: 'finalized' | 'pending' | 'in-review';
    fileSize: string;
    physician: string;
    attachedFile: string | null;
    notes: string;
}

const REPORT_TYPES = [
    'All Types',
    'Complete Blood Count',
    'Lipid Panel',
    'Comprehensive Metabolic Panel',
    'Thyroid Function Panel',
    'Urinalysis',
    'Hemoglobin A1c',
    'Liver Function Panel',
];

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */
type SortKey = 'id' | 'patientName' | 'reportType' | 'date' | 'status';
type SortDir = 'asc' | 'desc';

const fmtDate = (d: string) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch { return d; }
};

const statusConfig = {
    finalized:  { label: 'Finalized',  labelAr: 'مُنجز',     dot: 'bg-emerald-400', ring: 'ring-emerald-500/20', text: 'text-emerald-400', bg: 'bg-emerald-500/10', icon: CheckCircle2 },
    pending:    { label: 'Pending',    labelAr: 'قيد الانتظار', dot: 'bg-amber-400',   ring: 'ring-amber-500/20',   text: 'text-amber-400',   bg: 'bg-amber-500/10',   icon: Clock },
    'in-review': { label: 'In Review', labelAr: 'قيد المراجعة', dot: 'bg-blue-400',    ring: 'ring-blue-500/20',    text: 'text-blue-400',    bg: 'bg-blue-500/10',    icon: Eye },
};

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */
const ReportsPage = () => {
    const { lang } = useLanguage();
    const isAr = lang === 'ar';

    /* ── state ─────────────────────────────────────────────────── */
    const [reports, setReports]             = useState<ReportRow[]>([]);
    const [searchQuery, setSearchQuery]     = useState('');
    const [dateFilter, setDateFilter]       = useState('');
    const [typeFilter, setTypeFilter]       = useState('All Types');
    const [sortKey, setSortKey]             = useState<SortKey>('date');
    const [sortDir, setSortDir]             = useState<SortDir>('desc');
    const [, setPageLoading]     = useState(true);

    /* ── Fetch reports from API ─────────────────────────────── */
    const fetchReports = async () => {
        try {
            setPageLoading(true);
            const data = await reportsAPI.getAll();
            const rows: ReportRow[] = data.map(r => ({
                id: r.id,
                reportId: r.report_id,
                patientName: r.patient_name,
                patientDbId: r.patient,
                reportType: r.report_type,
                date: r.date,
                status: r.status,
                fileSize: r.file_size,
                attachedFile: r.attached_file,
                physician: r.physician,
                notes: r.notes,
            }));
            setReports(rows);
        } catch (error) {
            console.error('Failed to fetch reports:', error);
        } finally {
            setPageLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    /* view detail modal */
    const [viewTarget, setViewTarget] = useState<ReportRow | null>(null);

    /* add report drawer */
    const [showAddDrawer, setShowAddDrawer] = useState(false);
    const [addForm, setAddForm]             = useState({ patientId: '', testCategory: '', notes: '' });
    const [addLoading, setAddLoading]       = useState(false);
    const [dragActive, setDragActive]       = useState(false);
    const [uploadedFile, setUploadedFile]   = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    /* delete modal */
    const [deleteTarget, setDeleteTarget] = useState<ReportRow | null>(null);
    const [deleting, setDeleting]         = useState(false);

    /* ── sort ──────────────────────────────────────────────────── */
    const toggleSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir('asc'); }
    };

    /* ── filter / sort ─────────────────────────────────────────── */
    const filtered = useMemo(() => {
        let list = [...reports];

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(r =>
                r.reportId.toLowerCase().includes(q) ||
                r.patientName.toLowerCase().includes(q) ||
                r.reportType.toLowerCase().includes(q)
            );
        }

        if (dateFilter) {
            list = list.filter(r => r.date === dateFilter);
        }

        if (typeFilter && typeFilter !== 'All Types') {
            list = list.filter(r => r.reportType === typeFilter);
        }

        list.sort((a, b) => {
            let va: any = a[sortKey] ?? '';
            let vb: any = b[sortKey] ?? '';
            if (typeof va === 'string') va = va.toLowerCase();
            if (typeof vb === 'string') vb = vb.toLowerCase();
            if (va < vb) return sortDir === 'asc' ? -1 : 1;
            if (va > vb) return sortDir === 'asc' ? 1 : -1;
            return 0;
        });
        return list;
    }, [reports, searchQuery, dateFilter, typeFilter, sortKey, sortDir]);

    /* ── drag-drop handlers ────────────────────────────────────── */
    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
        else if (e.type === 'dragleave') setDragActive(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files?.[0]) setUploadedFile(e.dataTransfer.files[0]);
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) setUploadedFile(e.target.files[0]);
    };

    /* ── patient search for add drawer ─────────────────────────── */
    const [patientResults, setPatientResults] = useState<PatientListItem[]>([]);
    const [patientSearching, setPatientSearching] = useState(false);
    const [selectedPatient, setSelectedPatient]   = useState<PatientListItem | null>(null);
    const [patientSearch, setPatientSearch]       = useState('');

    let searchTimeout: ReturnType<typeof setTimeout> | null = null;
    const handlePatientSearch = (value: string) => {
        setPatientSearch(value);
        setSelectedPatient(null);
        if (searchTimeout) clearTimeout(searchTimeout);
        if (value.trim().length < 2) { setPatientResults([]); return; }
        searchTimeout = setTimeout(async () => {
            try {
                setPatientSearching(true);
                const res = await patientsAPI.search(value);
                setPatientResults(res);
            } catch { setPatientResults([]); }
            finally { setPatientSearching(false); }
        }, 350);
    };

    /* ── open add drawer ───────────────────────────────────────── */
    const openAddDrawer = () => {
        setAddForm({ patientId: '', testCategory: '', notes: '' });
        setUploadedFile(null);
        setSelectedPatient(null);
        setPatientSearch('');
        setPatientResults([]);
        setShowAddDrawer(true);
    };

    const handleAddSubmit = async () => {
        if (!selectedPatient || !addForm.testCategory.trim()) return;
        setAddLoading(true);
        try {
            const formData = new FormData();
            formData.append('patient', selectedPatient.id.toString());
            formData.append('report_type', addForm.testCategory);
            formData.append('notes', addForm.notes || 'New report submitted.');
            formData.append('date', new Date().toISOString().slice(0, 10));
            formData.append('file_size', uploadedFile ? `${(uploadedFile.size / 1024).toFixed(0)} KB` : '—');
            formData.append('physician', 'Lab Technician');
            formData.append('status', 'pending');
            if (uploadedFile) {
                formData.append('attached_file', uploadedFile);
            }

            await reportsAPI.create(formData as any);
            setShowAddDrawer(false);
            await fetchReports();
        } catch (error) {
            console.error('Failed to create report:', error);
        } finally {
            setAddLoading(false);
        }
    };

    /* ── download ──────────────────────────────────────────────── */
    const handleDownloadReport = (row: ReportRow) => {
        const doc = new jsPDF();
        
        doc.setFontSize(22);
        doc.setTextColor(14, 165, 233);
        doc.text('Medical Report', 20, 20);
        
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 28);
        
        doc.setDrawColor(220, 220, 220);
        doc.line(20, 32, 190, 32);
        
        autoTable(doc, {
            startY: 40,
            head: [['Field', 'Value']],
            body: [
                ['Report ID', row.reportId],
                ['Patient Name', row.patientName],
                ['Report Type', tMed(row.reportType, lang)],
                ['Date', fmtDate(row.date)],
                ['Status', statusConfig[row.status].label],
                ['Physician', row.physician],
                ['File Size', row.fileSize],
                ['Notes', row.notes || 'None'],
            ],
            theme: 'striped',
            headStyles: { fillColor: [14, 165, 233] },
            margin: { left: 20 },
            columnStyles: { 0: { cellWidth: 40, fontStyle: 'bold' } }
        });
        
        doc.save(`${row.reportId}_Report.pdf`);

        if (row.attachedFile) {
            const a = document.createElement('a');
            a.href = row.attachedFile;
            const urlParts = row.attachedFile.split('/');
            const fileName = urlParts[urlParts.length - 1];
            a.download = fileName;
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    };

    /* ── delete ────────────────────────────────────────────────── */
    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await reportsAPI.delete(deleteTarget.id);
            setReports(prev => prev.filter(r => r.id !== deleteTarget.id));
            setDeleteTarget(null);
        } catch (error) {
            console.error('Failed to delete report:', error);
        } finally {
            setDeleting(false);
        }
    };

    /* ── close drawer on Escape ────────────────────────────────── */
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setShowAddDrawer(false);
                setViewTarget(null);
                setDeleteTarget(null);
            }
        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, []);

    /* ── shared styles ─────────────────────────────────────────── */
    const inputCls = 'w-full px-4 py-2.5 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all text-sm';
    const labelCls = 'block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider';

    const SortIcon = ({ col }: { col: SortKey }) => {
        if (sortKey !== col) return <ChevronUp className="w-3.5 h-3.5 opacity-0 group-hover:opacity-30 transition-opacity" />;
        return sortDir === 'asc'
            ? <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
            : <ChevronDown className="w-3.5 h-3.5 text-cyan-400" />;
    };

    /* ── stats ─────────────────────────────────────────────────── */
    const finalizedCount = reports.filter(r => r.status === 'finalized').length;
    const pendingCount   = reports.filter(r => r.status === 'pending').length;
    const reviewCount    = reports.filter(r => r.status === 'in-review').length;

    /* ━━━━━━━━ RENDER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
    return (
        <div className="space-y-6 min-h-[calc(100vh-6rem)]">

            {/* ── HEADER ──────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center">
                            <BarChart3 className="w-5 h-5 text-cyan-400" />
                        </div>
                        {isAr ? 'إدارة التقارير' : 'Reports Management'}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
                        {isAr ? `${reports.length} تقرير مسجّل` : `${reports.length} report${reports.length !== 1 ? 's' : ''} on file`}
                    </p>
                </div>
                <button id="add-new-report-btn" onClick={openAddDrawer}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm text-white
                               bg-gradient-to-r from-cyan-500 to-blue-600
                               shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40
                               hover:from-cyan-400 hover:to-blue-500
                               active:scale-[.97] transition-all duration-200">
                    <Plus className="w-4.5 h-4.5" />
                    {isAr ? 'إضافة تقرير جديد' : 'Add New Report'}
                </button>
            </div>

            {/* ── STATS ───────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: isAr ? 'الإجمالي' : 'Total',      value: reports.length, icon: ClipboardList, gradient: 'from-cyan-500/10 to-cyan-600/10',      text: 'text-cyan-400' },
                    { label: isAr ? 'مُنجز'   : 'Finalized',  value: finalizedCount,  icon: CheckCircle2,  gradient: 'from-emerald-500/10 to-emerald-600/10', text: 'text-emerald-400' },
                    { label: isAr ? 'معلّق'    : 'Pending',    value: pendingCount,    icon: Clock,         gradient: 'from-amber-500/10 to-amber-600/10',    text: 'text-amber-400' },
                    { label: isAr ? 'قيد المراجعة': 'In Review', value: reviewCount,   icon: Eye,           gradient: 'from-blue-500/10 to-blue-600/10',       text: 'text-blue-400' },
                ].map((s, i) => (
                    <div key={i} className="bg-white dark:bg-[#1F2940] rounded-xl border border-gray-200 dark:border-[#2A3A5C]/50 p-4 flex items-center gap-3 hover:border-gray-300 dark:hover:border-[#3A4A6C]/60 transition-colors duration-200">
                        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${s.gradient} flex items-center justify-center`}>
                            <s.icon className={`w-5 h-5 ${s.text}`} />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── DATA TABLE ──────────────────────────────────── */}
            <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 overflow-hidden">

                {/* filters bar */}
                <div className="flex flex-col lg:flex-row lg:items-center gap-3 p-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                    {/* search */}
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 dark:text-gray-500" />
                        <input id="report-search" type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                            placeholder={isAr ? 'بحث في التقارير…' : 'Search reports…'}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500/50 transition-all"
                        />
                    </div>

                    {/* date filter */}
                    <div className="relative">
                        <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500 pointer-events-none" />
                        <input id="filter-date" type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
                            className="pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500/50 transition-all appearance-none min-w-[170px]
                                       [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-calendar-picker-indicator]:hover:opacity-80"
                        />
                    </div>

                    {/* type dropdown */}
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500 pointer-events-none" />
                        <select id="filter-report-type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
                            className="pl-10 pr-8 py-2.5 rounded-xl bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500/50 transition-all appearance-none min-w-[200px] cursor-pointer">
                            {REPORT_TYPES.map(t => (
                                <option key={t} value={t} className="bg-white dark:bg-[#141B2D] text-gray-900 dark:text-white">{t === 'All Types' && isAr ? 'جميع الأنواع' : tMed(t, lang)}</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500 pointer-events-none" />
                    </div>

                    {/* results count */}
                    <p className="text-xs text-gray-400 dark:text-gray-500 lg:ml-auto">
                        {isAr ? `${filtered.length} نتيجة` : `${filtered.length} result${filtered.length !== 1 ? 's' : ''}`}
                    </p>
                </div>

                {/* table */}
                <div className="overflow-x-auto">
                    <table id="reports-table" className="w-full text-sm text-left">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-[#1a2436] text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('id')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'معرّف التقرير' : 'Report ID'} <SortIcon col="id" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('patientName')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'اسم المريض' : 'Patient Name'} <SortIcon col="patientName" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('reportType')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'نوع التقرير' : 'Report Type'} <SortIcon col="reportType" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('date')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'التاريخ' : 'Date'} <SortIcon col="date" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('status')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'الحالة' : 'Status'} <SortIcon col="status" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold text-right">{isAr ? 'إجراءات' : 'Actions'}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-[#2A3A5C]/30">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center">
                                        <Search className="w-8 h-8 mx-auto mb-3 text-gray-600" />
                                        <p className="text-gray-500 dark:text-gray-400">{isAr ? 'لا توجد تقارير مطابقة' : 'No matching reports found'}</p>
                                        <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">{isAr ? 'حاول تعديل معايير البحث' : 'Try adjusting your search or filters'}</p>
                                    </td>
                                </tr>
                            ) : filtered.map(row => {
                                const sc = statusConfig[row.status];
                                return (
                                    <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-[#243047] transition-colors duration-150 group/row">
                                        {/* Report ID */}
                                        <td className="px-6 py-4">
                                            <span className="font-mono text-xs text-cyan-400/80 bg-cyan-500/5 px-2.5 py-1 rounded-md border border-cyan-500/10">
                                                {row.reportId}
                                            </span>
                                        </td>

                                        {/* Patient Name */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-semibold text-[10px] shrink-0">
                                                    {row.patientName.charAt(0).toUpperCase()}
                                                </div>
                                                <span className="font-medium text-gray-900 dark:text-white text-sm">{row.patientName}</span>
                                            </div>
                                        </td>

                                        {/* Report Type */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <FileText className="w-3.5 h-3.5 text-cyan-400/50 shrink-0" />
                                                <span className="text-gray-800 dark:text-gray-200 text-sm">{tMed(row.reportType, lang)}</span>
                                            </div>
                                        </td>

                                        {/* Date */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 text-xs">
                                                <CalendarDays className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                                {fmtDate(row.date)}
                                            </div>
                                        </td>

                                        {/* Status */}
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${sc.bg} ${sc.text} ring-1 ${sc.ring}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} ${row.status === 'pending' ? 'animate-pulse' : ''}`} />
                                                {isAr ? sc.labelAr : sc.label}
                                            </span>
                                        </td>

                                        {/* Actions */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-end gap-1">
                                                {/* View */}
                                                <button onClick={() => setViewTarget(row)}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all"
                                                    title={isAr ? 'عرض' : 'View'}>
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                                {/* Download */}
                                                <button
                                                    onClick={() => handleDownloadReport(row)}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-emerald-400 hover:bg-emerald-500/10 transition-all"
                                                    title={isAr ? 'تحميل' : 'Download'}>
                                                    <Download className="w-4 h-4" />
                                                </button>
                                                {/* Delete */}
                                                <button onClick={() => setDeleteTarget(row)}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                                                    title={isAr ? 'حذف' : 'Delete'}>
                                                    <Trash2 className="w-4 h-4" />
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

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               VIEW DETAILS MODAL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {viewTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setViewTarget(null)} />
                    <div className="relative w-full max-w-lg bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl overflow-hidden animate-[fadeScale_0.2s_ease-out]">
                        <div className="h-1 bg-gradient-to-r from-cyan-500 to-blue-600" />
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <FileText className="w-5 h-5 text-cyan-400" /> {isAr ? 'تفاصيل التقرير' : 'Report Details'}
                            </h2>
                            <button onClick={() => setViewTarget(null)} className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            {[
                                { label: isAr ? 'معرّف التقرير' : 'Report ID',   value: viewTarget.reportId },
                                { label: isAr ? 'المريض'       : 'Patient',      value: viewTarget.patientName },
                                { label: isAr ? 'نوع التقرير'  : 'Report Type',  value: tMed(viewTarget.reportType, lang) },
                                { label: isAr ? 'التاريخ'      : 'Date',         value: fmtDate(viewTarget.date) },
                                { label: isAr ? 'الحالة'       : 'Status',       value: statusConfig[viewTarget.status].label },
                                { label: isAr ? 'الطبيب'       : 'Physician',    value: viewTarget.physician },
                                { label: isAr ? 'حجم الملف'    : 'File Size',    value: viewTarget.fileSize },
                                { label: isAr ? 'ملاحظات'      : 'Notes',        value: tMed(viewTarget.notes, lang) || '—' },
                            ].map((item, i) => (
                                <div key={i} className="flex justify-between items-start">
                                    <span className="text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500 font-medium min-w-[100px]">{item.label}</span>
                                    <span className="text-sm text-gray-800 dark:text-gray-200 text-right flex-1 ml-4">{item.value}</span>
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-3 px-6 py-4 border-t border-gray-200 dark:border-[#2A3A5C]/50">
                            <button
                                onClick={() => handleDownloadReport(viewTarget)}
                                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium text-white
                                           bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30 transition-all">
                                <Download className="w-4 h-4" />
                                {isAr ? 'تحميل التقرير' : 'Download Report'}
                            </button>
                            <button onClick={() => setViewTarget(null)}
                                className="px-6 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#2A3A5C] hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                {isAr ? 'إغلاق' : 'Close'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               ADD REPORT SLIDE-OUT DRAWER
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {showAddDrawer && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowAddDrawer(false)} />
                    <div className="relative w-full max-w-md bg-white dark:bg-[#1A2235] border-l border-gray-200 dark:border-[#2A3A5C] shadow-2xl flex flex-col
                                    animate-[slideIn_0.3s_ease-out]">
                        {/* top accent */}
                        <div className="h-1 bg-gradient-to-r from-cyan-500 to-blue-600" />

                        {/* header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <Plus className="w-5 h-5 text-cyan-400" />
                                {isAr ? 'إضافة تقرير جديد' : 'Add New Report'}
                            </h2>
                            <button onClick={() => setShowAddDrawer(false)}
                                className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* form */}
                        <div className="p-6 space-y-5 overflow-y-auto flex-1">
                            {/* Patient Search */}
                            <div className="relative">
                                <label className={labelCls}>{isAr ? 'المريض' : 'Patient'} *</label>
                                {selectedPatient ? (
                                    <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-[10px] font-bold">
                                                {selectedPatient.full_name.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPatient.full_name}</p>
                                                <p className="text-xs text-gray-400 dark:text-gray-500">{selectedPatient.national_id}</p>
                                            </div>
                                        </div>
                                        <button type="button" onClick={() => { setSelectedPatient(null); setPatientSearch(''); }}
                                            className="p-1 hover:bg-cyan-500/10 rounded-lg transition-colors">
                                            <X className="w-4 h-4 text-cyan-400" />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <input id="add-patient-search" value={patientSearch}
                                                onChange={e => handlePatientSearch(e.target.value)}
                                                className={`${inputCls} pl-10`}
                                                placeholder={isAr ? 'ابحث بالاسم أو الرقم الوطني…' : 'Search by name or national ID…'} />
                                        </div>
                                        {patientSearching && (
                                            <p className="mt-1 text-xs text-gray-400 flex items-center gap-1">
                                                <Loader2 className="w-3 h-3 animate-spin" /> {isAr ? 'جاري البحث…' : 'Searching…'}
                                            </p>
                                        )}
                                        {patientResults.length > 0 && (
                                            <ul className="mt-1 bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] rounded-xl max-h-40 overflow-y-auto divide-y divide-gray-200 dark:divide-[#2A3A5C]/30 shadow-xl">
                                                {patientResults.map(p => (
                                                    <li key={p.id}>
                                                        <button type="button"
                                                            onClick={() => {
                                                                setSelectedPatient(p);
                                                                setPatientSearch(p.full_name);
                                                                setPatientResults([]);
                                                            }}
                                                            className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-[#243047] transition-colors">
                                                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                                                                {p.full_name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-medium text-gray-900 dark:text-white">{p.full_name}</p>
                                                                <p className="text-xs text-gray-400">{p.national_id}</p>
                                                            </div>
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        {patientSearch.length >= 2 && !patientSearching && patientResults.length === 0 && (
                                            <p className="mt-1 text-xs text-gray-400 text-center py-2">
                                                {isAr ? 'لا توجد نتائج' : 'No patients found'}
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* Test Category */}
                            <div>
                                <label className={labelCls}>{isAr ? 'فئة الاختبار' : 'Test Category'} *</label>
                                <select id="add-test-category" value={addForm.testCategory}
                                    onChange={e => setAddForm(f => ({ ...f, testCategory: e.target.value }))}
                                    className={`${inputCls} cursor-pointer appearance-none`}>
                                    <option value="" className="bg-white dark:bg-[#141B2D] text-gray-400 dark:text-gray-500">{isAr ? 'اختر الاختبار…' : 'Select test category…'}</option>
                                    {REPORT_TYPES.filter(t => t !== 'All Types').map(t => (
                                        <option key={t} value={t} className="bg-white dark:bg-[#141B2D] text-gray-900 dark:text-white">{t}</option>
                                    ))}
                                </select>
                            </div>

                            {/* File Upload — drag & drop zone */}
                            <div>
                                <label className={labelCls}>{isAr ? 'رفع الملف' : 'File Upload'}</label>
                                <div
                                    onDragEnter={handleDrag}
                                    onDragOver={handleDrag}
                                    onDragLeave={handleDrag}
                                    onDrop={handleDrop}
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`relative rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-200
                                        ${dragActive
                                            ? 'border-cyan-400 bg-cyan-500/10 shadow-lg shadow-cyan-500/10'
                                            : uploadedFile
                                                ? 'border-emerald-500/40 bg-emerald-500/5'
                                                : 'border-gray-200 dark:border-[#2A3A5C] hover:border-gray-300 dark:hover:border-[#3A4A6C] bg-white dark:bg-[#141B2D] hover:bg-[#1A2336]'
                                        }`}
                                >
                                    <input ref={fileInputRef} type="file" onChange={handleFileSelect} className="hidden"
                                        accept=".pdf,.doc,.docx,.csv,.xls,.xlsx,.jpg,.png" />

                                    {uploadedFile ? (
                                        <div className="space-y-2">
                                            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mx-auto">
                                                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                                            </div>
                                            <p className="text-sm font-medium text-emerald-300">{uploadedFile.name}</p>
                                            <p className="text-xs text-gray-400 dark:text-gray-500">
                                                {(uploadedFile.size / 1024).toFixed(1)} KB
                                            </p>
                                            <button onClick={(e) => { e.stopPropagation(); setUploadedFile(null); }}
                                                className="text-xs text-red-400 hover:text-red-300 transition-colors mt-1">
                                                {isAr ? 'إزالة' : 'Remove file'}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            <div className={`w-14 h-14 rounded-xl flex items-center justify-center mx-auto transition-all
                                                ${dragActive ? 'bg-cyan-500/20 scale-110' : 'bg-white dark:bg-[#1F2940]'}`}>
                                                <FileUp className={`w-7 h-7 transition-colors ${dragActive ? 'text-cyan-400' : 'text-gray-400 dark:text-gray-500'}`} />
                                            </div>
                                            <div>
                                                <p className="text-sm text-gray-700 dark:text-gray-300">
                                                    {isAr ? 'اسحب وأفلت الملف هنا' : 'Drag & drop your file here'}
                                                </p>
                                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                                    {isAr ? 'أو انقر للتصفح' : 'or click to browse'}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap justify-center gap-1.5">
                                                {['PDF', 'DOC', 'CSV', 'XLS', 'JPG'].map(ext => (
                                                    <span key={ext} className="text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-[#1F2940] text-gray-400 dark:text-gray-500 border border-gray-200 dark:border-[#2A3A5C]/40">
                                                        .{ext.toLowerCase()}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Notes */}
                            <div>
                                <label className={labelCls}>{isAr ? 'ملاحظات' : 'Additional Notes'}</label>
                                <textarea id="add-notes" value={addForm.notes}
                                    onChange={e => setAddForm(f => ({ ...f, notes: e.target.value }))}
                                    rows={3} className={`${inputCls} resize-none`}
                                    placeholder={isAr ? 'ملاحظات إضافية…' : 'Any additional observations or remarks…'} />
                            </div>
                        </div>

                        {/* actions */}
                        <div className="flex items-center gap-4 px-6 py-4 border-t border-gray-200 dark:border-[#2A3A5C]/50 bg-white dark:bg-[#1A2235]">
                            <button id="submit-report-btn" onClick={handleAddSubmit}
                                disabled={addLoading || !selectedPatient || !addForm.testCategory.trim()}
                                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-sm text-white
                                           bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20
                                           hover:shadow-cyan-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                                {addLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                                {isAr ? 'إرسال التقرير' : 'Submit'}
                            </button>
                            <button onClick={() => setShowAddDrawer(false)}
                                className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors font-medium">
                                {isAr ? 'إلغاء' : 'Cancel'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               DELETE CONFIRMATION MODAL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
                    <div className="relative bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-[fadeScale_0.2s_ease-out]">
                        <div className="h-1 bg-gradient-to-r from-red-500 to-orange-500" />
                        <div className="p-6 text-center">
                            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4 ring-1 ring-red-500/20">
                                <AlertTriangle className="w-8 h-8 text-red-400" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                                {isAr ? 'تأكيد الحذف' : 'Delete Report?'}
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed mb-1">
                                {isAr
                                    ? 'هل أنت متأكد من حذف هذا التقرير؟'
                                    : 'Are you sure you want to permanently delete this report?'}
                            </p>
                            <p className="text-gray-400 dark:text-gray-500 text-xs mb-5">
                                {isAr ? 'لا يمكن التراجع عن هذا الإجراء.' : 'This action cannot be undone.'}
                            </p>

                            {/* report being deleted */}
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] mb-6 text-left">
                                <FileText className="w-5 h-5 text-cyan-400 shrink-0" />
                                <div>
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">{deleteTarget.reportId} — {tMed(deleteTarget.reportType, lang)}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">{deleteTarget.patientName} · {fmtDate(deleteTarget.date)}</p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button onClick={() => setDeleteTarget(null)}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#2A3A5C] hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                    {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                                <button id="confirm-delete-btn" onClick={handleDelete} disabled={deleting}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 transition-colors shadow-lg shadow-red-600/20">
                                    {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                    {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── keyframes ───────────────────────────────────── */}
            <style>{`
                @keyframes fadeScale {
                    from { transform: scale(.95); opacity: 0; }
                    to   { transform: scale(1);   opacity: 1; }
                }
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to   { transform: translateX(0);    opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default ReportsPage;
