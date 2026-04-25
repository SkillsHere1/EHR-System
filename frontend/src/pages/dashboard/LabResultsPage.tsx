import { useState, useMemo, useRef, useEffect } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    FlaskConical, Plus, Search, Eye, Edit, Trash2, Loader2,
    AlertTriangle, X, ChevronUp, ChevronDown, Activity,
    Clock, CheckCircle2, AlertCircle, MoreVertical,
    CalendarDays, FileText, Beaker,
} from 'lucide-react';
import { patientsAPI, type PatientListItem } from '../../api/patients';
import { labResultsAPI } from '../../api/lab-results';

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */
interface LabResultRow {
    id: number;
    date: string;
    patientName: string;
    patientId: number | null;
    testType: string;
    resultValue: string;
    unit: string;
    referenceRange: string;
    status: 'normal' | 'abnormal' | 'pending';
    notes: string;
}

/* ═══════════════════════════════════════════════════════════════
   TYPES (mapped from API response)
   ═══════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */
type SortKey = 'date' | 'patientName' | 'testType' | 'status';
type SortDir = 'asc' | 'desc';

const fmtDate = (d: string) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch { return d; }
};

const statusConfig = {
    normal:   { label: 'Normal',   labelAr: 'طبيعي',    dot: 'bg-emerald-400', ring: 'ring-emerald-500/20', text: 'text-emerald-400', bg: 'bg-emerald-500/10', icon: CheckCircle2 },
    abnormal: { label: 'Abnormal', labelAr: 'غير طبيعي', dot: 'bg-red-400',     ring: 'ring-red-500/20',     text: 'text-red-400',     bg: 'bg-red-500/10',     icon: AlertCircle },
    pending:  { label: 'Pending',  labelAr: 'معلّق',     dot: 'bg-amber-400',   ring: 'ring-amber-500/20',   text: 'text-amber-400',   bg: 'bg-amber-500/10',   icon: Clock },
};

/* ── Dropdown actions menu ───────────────────────────────────── */
const ActionsMenu = ({ result, onView, onEdit, onDelete, isAr }: {
    result: LabResultRow;
    onView: () => void;
    onEdit: () => void;
    onDelete: () => void;
    isAr: boolean;
}) => {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    return (
        <div ref={ref} className="relative">
            <button onClick={() => setOpen(!open)}
                className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-all">
                <MoreVertical className="w-4 h-4" />
            </button>
            {open && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-xl shadow-2xl z-30 overflow-hidden animate-[fadeScale_0.15s_ease-out]">
                    <button onClick={() => { onView(); setOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#243047] hover:text-gray-900 dark:hover:text-white transition-colors">
                        <Eye className="w-4 h-4 text-cyan-400" /> {isAr ? 'عرض التفاصيل' : 'View Details'}
                    </button>
                    <button onClick={() => { onEdit(); setOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#243047] hover:text-gray-900 dark:hover:text-white transition-colors">
                        <Edit className="w-4 h-4 text-blue-400" /> {isAr ? 'تعديل' : 'Edit'}
                    </button>
                    <div className="border-t border-gray-200 dark:border-[#2A3A5C]/50" />
                    <button onClick={() => { onDelete(); setOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors">
                        <Trash2 className="w-4 h-4" /> {isAr ? 'حذف' : 'Delete'}
                    </button>
                </div>
            )}
        </div>
    );
};

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */
const LabResultsPage = () => {
    const { lang } = useLanguage();
    const isAr = lang === 'ar';

    /* ── state ─────────────────────────────────────────────────── */
    const [results, setResults]           = useState<LabResultRow[]>([]);
    const [searchQuery, setSearchQuery]   = useState('');
    const [sortKey, setSortKey]           = useState<SortKey>('date');
    const [sortDir, setSortDir]           = useState<SortDir>('desc');
    const [pageLoading, setPageLoading]   = useState(true);

    /* ── Fetch lab results from API ───────────────────────────── */
    const fetchLabResults = async () => {
        try {
            setPageLoading(true);
            const data = await labResultsAPI.getAll();
            const rows: LabResultRow[] = data.map(lr => ({
                id: lr.id,
                date: lr.date,
                patientName: lr.patient_name,
                patientId: lr.patient,
                testType: lr.test_type,
                resultValue: lr.result_value,
                unit: lr.unit,
                referenceRange: lr.reference_range,
                status: lr.status,
                notes: lr.notes,
            }));
            setResults(rows);
        } catch (error) {
            console.error('Failed to fetch lab results:', error);
        } finally {
            setPageLoading(false);
        }
    };

    useEffect(() => {
        fetchLabResults();
    }, []);

    /* detail modal */
    const [viewTarget, setViewTarget] = useState<LabResultRow | null>(null);

    /* add / edit modal */
    const [showAddModal, setShowAddModal]     = useState(false);
    const [editTarget, setEditTarget]         = useState<LabResultRow | null>(null);
    const [addForm, setAddForm]               = useState({ patientSearch: '', testName: '', value: '', unit: '', notes: '' });
    const [addLoading, setAddLoading]         = useState(false);
    const [patientResults, setPatientResults] = useState<PatientListItem[]>([]);
    const [patientSearching, setPatientSearching] = useState(false);
    const [selectedPatient, setSelectedPatient]   = useState<PatientListItem | null>(null);

    /* delete modal */
    const [deleteTarget, setDeleteTarget] = useState<LabResultRow | null>(null);
    const [deleting, setDeleting]         = useState(false);

    /* ── sort ──────────────────────────────────────────────────── */
    const toggleSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir('asc'); }
    };

    /* ── filter / sort ─────────────────────────────────────────── */
    const filtered = useMemo(() => {
        let list = [...results];
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(r =>
                r.patientName.toLowerCase().includes(q) ||
                r.testType.toLowerCase().includes(q) ||
                r.resultValue.toLowerCase().includes(q)
            );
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
    }, [results, searchQuery, sortKey, sortDir]);

    /* ── patient search ────────────────────────────────────────── */
    let searchTimeout: ReturnType<typeof setTimeout> | null = null;
    const handlePatientSearch = (value: string) => {
        setAddForm(f => ({ ...f, patientSearch: value }));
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

    /* ── open add / edit ───────────────────────────────────────── */
    const openAdd = () => {
        setEditTarget(null);
        setAddForm({ patientSearch: '', testName: '', value: '', unit: '', notes: '' });
        setSelectedPatient(null);
        setPatientResults([]);
        setShowAddModal(true);
    };

    const openEdit = (r: LabResultRow) => {
        setEditTarget(r);
        setAddForm({ patientSearch: r.patientName, testName: r.testType, value: r.resultValue, unit: r.unit, notes: r.notes });
        setSelectedPatient(null);
        setPatientResults([]);
        setShowAddModal(true);
    };

    /* ── submit add / edit ─────────────────────────────────────── */
    const handleAddSubmit = async () => {
        if (!addForm.testName.trim() || !addForm.value.trim()) return;
        setAddLoading(true);
        try {
            const patientId = editTarget?.patientId ?? selectedPatient?.id;
            if (!patientId) {
                setAddLoading(false);
                return;
            }

            if (editTarget) {
                await labResultsAPI.update(editTarget.id, {
                    patient: patientId,
                    test_type: addForm.testName,
                    result_value: addForm.value,
                    unit: addForm.unit,
                    notes: addForm.notes,
                    date: editTarget.date,
                });
            } else {
                await labResultsAPI.create({
                    patient: patientId,
                    test_type: addForm.testName,
                    result_value: addForm.value,
                    unit: addForm.unit || '',
                    notes: addForm.notes,
                    date: new Date().toISOString().slice(0, 10),
                    status: addForm.value.trim() === '' || addForm.value === '—' ? 'pending' : 'normal',
                });
            }
            setShowAddModal(false);
            setEditTarget(null);
            await fetchLabResults();
        } catch (error) {
            console.error('Failed to save lab result:', error);
        } finally {
            setAddLoading(false);
        }
    };

    /* ── delete ────────────────────────────────────────────────── */
    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await labResultsAPI.delete(deleteTarget.id);
            setResults(prev => prev.filter(r => r.id !== deleteTarget.id));
            setDeleteTarget(null);
        } catch (error) {
            console.error('Failed to delete lab result:', error);
        } finally {
            setDeleting(false);
        }
    };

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
    const normalCount   = results.filter(r => r.status === 'normal').length;
    const abnormalCount = results.filter(r => r.status === 'abnormal').length;
    const pendingCount  = results.filter(r => r.status === 'pending').length;

    /* ━━━━━━━━ RENDER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
    return (
        <div className="space-y-6 min-h-[calc(100vh-6rem)]">

            {/* ── HEADER ──────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center">
                            <FlaskConical className="w-5 h-5 text-cyan-400" />
                        </div>
                        {isAr ? 'نتائج المختبر' : 'Lab Results'}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
                        {isAr ? `${results.length} نتيجة مسجّلة` : `${results.length} result${results.length !== 1 ? 's' : ''} on record`}
                    </p>
                </div>
                <button onClick={openAdd}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm text-white
                               bg-gradient-to-r from-cyan-500 to-blue-600
                               shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40
                               hover:from-cyan-400 hover:to-blue-500
                               active:scale-[.97] transition-all duration-200">
                    <Plus className="w-4.5 h-4.5" />
                    {isAr ? 'إضافة نتيجة' : 'Add Result'}
                </button>
            </div>

            {/* ── STATS ───────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: isAr ? 'الإجمالي' : 'Total',    value: results.length, icon: FileText,     gradient: 'from-cyan-500/10 to-cyan-600/10',    text: 'text-cyan-400' },
                    { label: isAr ? 'طبيعي'   : 'Normal',   value: normalCount,     icon: CheckCircle2, gradient: 'from-emerald-500/10 to-emerald-600/10', text: 'text-emerald-400' },
                    { label: isAr ? 'غير طبيعي': 'Abnormal', value: abnormalCount,   icon: AlertCircle,  gradient: 'from-red-500/10 to-red-600/10',       text: 'text-red-400' },
                    { label: isAr ? 'معلّق'    : 'Pending',  value: pendingCount,    icon: Clock,        gradient: 'from-amber-500/10 to-amber-600/10',   text: 'text-amber-400' },
                ].map((s, i) => (
                    <div key={i} className="bg-white dark:bg-[#1F2940] rounded-xl border border-gray-200 dark:border-[#2A3A5C]/50 p-4 flex items-center gap-3">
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

                {/* search */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 dark:text-gray-500" />
                        <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                            placeholder={isAr ? 'بحث بالمريض أو الفحص…' : 'Search by patient or test…'}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500/50 transition-all"
                        />
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                        {isAr ? `${filtered.length} نتيجة` : `${filtered.length} result${filtered.length !== 1 ? 's' : ''}`}
                    </p>
                </div>

                {/* table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-[#1a2436] text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('date')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'التاريخ' : 'Date'} <SortIcon col="date" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('patientName')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'المريض' : 'Patient Name'} <SortIcon col="patientName" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('testType')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'نوع الفحص' : 'Test Type'} <SortIcon col="testType" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold">{isAr ? 'النتيجة' : 'Result Value'}</th>
                                <th className="px-6 py-3 font-semibold">{isAr ? 'المرجعي' : 'Ref. Range'}</th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('status')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'الحالة' : 'Status'} <SortIcon col="status" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold text-right">{isAr ? 'إجراءات' : 'Actions'}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-[#2A3A5C]/30">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center">
                                        <Search className="w-8 h-8 mx-auto mb-3 text-gray-600" />
                                        <p className="text-gray-500 dark:text-gray-400">{isAr ? 'لا توجد نتائج' : 'No matching lab results found'}</p>
                                    </td>
                                </tr>
                            ) : filtered.map(row => {
                                const sc = statusConfig[row.status];
                                return (
                                    <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-[#243047] transition-colors duration-150">
                                        {/* Date */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 text-xs">
                                                <CalendarDays className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                                {fmtDate(row.date)}
                                            </div>
                                        </td>

                                        {/* Patient */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-semibold text-[10px] shrink-0">
                                                    {row.patientName.charAt(0).toUpperCase()}
                                                </div>
                                                <span className="font-medium text-gray-900 dark:text-white text-sm">{row.patientName}</span>
                                            </div>
                                        </td>

                                        {/* Test Type */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <Beaker className="w-3.5 h-3.5 text-cyan-400/50 shrink-0" />
                                                <span className="text-gray-800 dark:text-gray-200 text-sm">{row.testType}</span>
                                            </div>
                                        </td>

                                        {/* Result Value */}
                                        <td className="px-6 py-4">
                                            <span className={`font-mono text-sm font-medium ${
                                                row.status === 'abnormal' ? 'text-red-400' :
                                                row.status === 'pending' ? 'text-amber-400' : 'text-gray-900 dark:text-white'
                                            }`}>
                                                {row.resultValue} {row.unit && <span className="text-gray-400 dark:text-gray-500 text-xs font-normal">{row.unit}</span>}
                                            </span>
                                        </td>

                                        {/* Reference Range */}
                                        <td className="px-6 py-4 text-gray-500 dark:text-gray-400 text-xs font-mono">{row.referenceRange}</td>

                                        {/* Status */}
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${sc.bg} ${sc.text} ring-1 ${sc.ring}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} ${row.status === 'pending' ? 'animate-pulse' : ''}`} />
                                                {isAr ? sc.labelAr : sc.label}
                                            </span>
                                        </td>

                                        {/* Actions dropdown */}
                                        <td className="px-6 py-4">
                                            <div className="flex justify-end">
                                                <ActionsMenu
                                                    result={row}
                                                    onView={() => setViewTarget(row)}
                                                    onEdit={() => openEdit(row)}
                                                    onDelete={() => setDeleteTarget(row)}
                                                    isAr={isAr}
                                                />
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
                                <FlaskConical className="w-5 h-5 text-cyan-400" /> {isAr ? 'تفاصيل النتيجة' : 'Lab Result Details'}
                            </h2>
                            <button onClick={() => setViewTarget(null)} className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            {[
                                { label: isAr ? 'المريض' : 'Patient',     value: viewTarget.patientName },
                                { label: isAr ? 'الفحص' : 'Test',         value: viewTarget.testType },
                                { label: isAr ? 'النتيجة' : 'Result',     value: `${viewTarget.resultValue} ${viewTarget.unit}` },
                                { label: isAr ? 'المرجعي' : 'Reference',  value: viewTarget.referenceRange },
                                { label: isAr ? 'التاريخ' : 'Date',       value: fmtDate(viewTarget.date) },
                                { label: isAr ? 'الحالة' : 'Status',      value: statusConfig[viewTarget.status].label },
                                { label: isAr ? 'ملاحظات' : 'Notes',      value: viewTarget.notes || '—' },
                            ].map((item, i) => (
                                <div key={i} className="flex justify-between items-start">
                                    <span className="text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500 font-medium min-w-[100px]">{item.label}</span>
                                    <span className="text-sm text-gray-800 dark:text-gray-200 text-right flex-1 ml-4">{item.value}</span>
                                </div>
                            ))}
                        </div>
                        <div className="px-6 py-4 border-t border-gray-200 dark:border-[#2A3A5C]/50">
                            <button onClick={() => setViewTarget(null)}
                                className="w-full py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#2A3A5C] hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                {isAr ? 'إغلاق' : 'Close'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               ADD / EDIT MODAL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { setShowAddModal(false); setEditTarget(null); }} />
                    <div className="relative w-full max-w-xl bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-[fadeScale_0.2s_ease-out]">
                        <div className="h-1 bg-gradient-to-r from-cyan-500 to-blue-600" />

                        {/* header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <FlaskConical className="w-5 h-5 text-cyan-400" />
                                {editTarget ? (isAr ? 'تعديل النتيجة' : 'Edit Result') : (isAr ? 'نتيجة جديدة' : 'Add New Result')}
                            </h2>
                            <button onClick={() => { setShowAddModal(false); setEditTarget(null); }}
                                className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* form */}
                        <div className="p-6 space-y-5 overflow-y-auto flex-1">
                            {/* patient search */}
                            <div>
                                <label className={labelCls}>{isAr ? 'المريض' : 'Patient Search'}</label>
                                <input value={addForm.patientSearch}
                                    onChange={e => handlePatientSearch(e.target.value)}
                                    className={inputCls} placeholder={isAr ? 'اكتب اسم المريض…' : 'Type patient name…'} />
                                {patientSearching && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Searching…</p>}
                                {patientResults.length > 0 && !selectedPatient && (
                                    <ul className="mt-1 bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] rounded-lg max-h-32 overflow-y-auto divide-y divide-gray-200 dark:divide-[#2A3A5C]/30">
                                        {patientResults.map(p => (
                                            <li key={p.id}>
                                                <button type="button" onClick={() => { setSelectedPatient(p); setAddForm(f => ({ ...f, patientSearch: p.full_name })); setPatientResults([]); }}
                                                    className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#243047] transition-colors">
                                                    {p.full_name} <span className="text-gray-400 dark:text-gray-500 text-xs">({p.national_id})</span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {selectedPatient && (
                                    <div className="mt-2 flex items-center gap-2 p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-[10px] font-bold">{selectedPatient.full_name.charAt(0)}</div>
                                        <span className="text-sm text-cyan-300 font-medium">{selectedPatient.full_name}</span>
                                        <button onClick={() => { setSelectedPatient(null); setAddForm(f => ({ ...f, patientSearch: '' })); }}
                                            className="ml-auto p-1 text-cyan-400 hover:text-gray-900 dark:hover:text-white"><X className="w-3.5 h-3.5" /></button>
                                    </div>
                                )}
                            </div>

                            {/* test name */}
                            <div>
                                <label className={labelCls}>{isAr ? 'اسم الفحص' : 'Test Name'} *</label>
                                <input value={addForm.testName} onChange={e => setAddForm(f => ({ ...f, testName: e.target.value }))}
                                    className={inputCls} placeholder="e.g. Complete Blood Count (CBC)" />
                            </div>

                            {/* value + unit */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={labelCls}>{isAr ? 'القيمة' : 'Value'} *</label>
                                    <input value={addForm.value} onChange={e => setAddForm(f => ({ ...f, value: e.target.value }))}
                                        className={inputCls} placeholder="e.g. 14.2" />
                                </div>
                                <div>
                                    <label className={labelCls}>{isAr ? 'الوحدة' : 'Unit'}</label>
                                    <input value={addForm.unit} onChange={e => setAddForm(f => ({ ...f, unit: e.target.value }))}
                                        className={inputCls} placeholder="e.g. mg/dL" />
                                </div>
                            </div>

                            {/* notes */}
                            <div>
                                <label className={labelCls}>{isAr ? 'ملاحظات' : 'Notes'}</label>
                                <textarea value={addForm.notes} onChange={e => setAddForm(f => ({ ...f, notes: e.target.value }))}
                                    rows={3} className={`${inputCls} resize-none`}
                                    placeholder={isAr ? 'ملاحظات سريرية…' : 'Clinical notes or observations…'} />
                            </div>
                        </div>

                        {/* actions */}
                        <div className="flex items-center gap-4 px-6 py-4 border-t border-gray-200 dark:border-[#2A3A5C]/50 bg-white dark:bg-[#1A2235]">
                            <button onClick={handleAddSubmit}
                                disabled={addLoading || !addForm.testName.trim() || !addForm.value.trim()}
                                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-sm text-white
                                           bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20
                                           hover:shadow-cyan-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                                {addLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                {editTarget ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : (isAr ? 'حفظ النتيجة' : 'Save Result')}
                            </button>
                            <button onClick={() => { setShowAddModal(false); setEditTarget(null); }}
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
                                {isAr ? 'تأكيد الحذف' : 'Delete Lab Result?'}
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed mb-1">
                                {isAr
                                    ? 'هل أنت متأكد من حذف هذه النتيجة المخبرية؟'
                                    : 'Are you sure you want to remove this lab result?'}
                            </p>
                            <p className="text-gray-400 dark:text-gray-500 text-xs mb-5">
                                {isAr ? 'سيتم تسجيل هذا الإجراء.' : 'This action will be logged.'}
                            </p>

                            {/* result being deleted */}
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] mb-6 text-left">
                                <FlaskConical className="w-5 h-5 text-cyan-400 shrink-0" />
                                <div>
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">{deleteTarget.testType}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">{deleteTarget.patientName} · {fmtDate(deleteTarget.date)}</p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button onClick={() => setDeleteTarget(null)}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#2A3A5C] hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                    {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                                <button onClick={handleDelete} disabled={deleting}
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
            `}</style>
        </div>
    );
};

export default LabResultsPage;
