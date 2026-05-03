import { useState, useMemo, useEffect } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    Pill, Plus, Search, Edit, StopCircle, Loader2,
    AlertTriangle, ClipboardList, CheckCircle2,
    ChevronUp, ChevronDown, Activity, Clock,
    FileText, CalendarDays,
} from 'lucide-react';
import AddPrescriptionModal from '../../components/prescriptions/AddPrescriptionModal';
import { prescriptionsAPI } from '../../api/prescriptions';
import { tMed } from '../../utils/medicalTranslations';

/* ═══════════════════════════════════════════════════════════════
   TYPES (for local display, mapped from API response)
   ═══════════════════════════════════════════════════════════════ */
interface PrescriptionRow {
    id: number;
    patientName: string;
    patientId: number | null;
    medication: string;
    dosage: string;
    frequency: string;
    instructions: string;
    datePrescribed: string;
    status: 'active' | 'discontinued' | 'completed';
}

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */
type SortKey = 'patientName' | 'medication' | 'datePrescribed' | 'status';
type SortDir = 'asc' | 'desc';

const fmtDate = (d: string) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch { return d; }
};

const statusConfig = {
    active:       { label: 'Active',       labelAr: 'نشط',     dot: 'bg-emerald-400', ring: 'ring-emerald-500/20', text: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    completed:    { label: 'Completed',    labelAr: 'مكتمل',   dot: 'bg-blue-400',    ring: 'ring-blue-500/20',    text: 'text-blue-400',    bg: 'bg-blue-500/10' },
    discontinued: { label: 'Discontinued', labelAr: 'متوقف',   dot: 'bg-gray-400',    ring: 'ring-gray-500/20',    text: 'text-gray-400',    bg: 'bg-gray-500/10' },
};

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */
const PrescriptionsPage = () => {
    const { lang } = useLanguage();
    const isAr = lang === 'ar';

    /* ── state ─────────────────────────────────────────────────── */
    const [prescriptions, setPrescriptions] = useState<PrescriptionRow[]>([]);
    const [searchQuery, setSearchQuery]     = useState('');
    const [sortKey, setSortKey]             = useState<SortKey>('datePrescribed');
    const [sortDir, setSortDir]             = useState<SortDir>('desc');
    const [, setLoading]             = useState(true);

    /* ── Fetch prescriptions from API ─────────────────────────── */
    const fetchPrescriptions = async () => {
        try {
            setLoading(true);
            const data = await prescriptionsAPI.getAll();
            // Map API response to local row format
            const rows: PrescriptionRow[] = data.map(rx => ({
                id: rx.id,
                patientName: rx.patient_name,
                patientId: rx.patient,
                medication: rx.medication_name,
                dosage: rx.dosage,
                frequency: rx.frequency || 'As directed',
                instructions: rx.instructions,
                datePrescribed: rx.date_prescribed,
                status: rx.status,
            }));
            setPrescriptions(rows);
        } catch (error) {
            console.error('Failed to fetch prescriptions:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPrescriptions();
    }, []);

    /* add / edit modal */
    const [showAddModal, setShowAddModal]     = useState(false);
    const [editTarget, setEditTarget]         = useState<PrescriptionRow | null>(null);

    /* discontinue modal */
    const [discTarget, setDiscTarget]         = useState<PrescriptionRow | null>(null);
    const [discReason, setDiscReason]         = useState('');
    const [discLoading, setDiscLoading]       = useState(false);

    /* ── sort toggle ───────────────────────────────────────────── */
    const toggleSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir('asc'); }
    };

    /* ── filter & sort ─────────────────────────────────────────── */
    const filtered = useMemo(() => {
        let list = [...prescriptions];
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(r =>
                r.patientName.toLowerCase().includes(q) ||
                r.medication.toLowerCase().includes(q) ||
                r.dosage.toLowerCase().includes(q)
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
    }, [prescriptions, searchQuery, sortKey, sortDir]);



    /* ── discontinue ───────────────────────────────────────────── */
    const handleDiscontinue = async () => {
        if (!discTarget) return;
        setDiscLoading(true);
        try {
            await prescriptionsAPI.discontinue(discTarget.id, discReason);
            setPrescriptions(prev =>
                prev.map(rx => rx.id === discTarget.id ? { ...rx, status: 'discontinued' as const } : rx)
            );
            setDiscTarget(null);
            setDiscReason('');
        } catch (error) {
            console.error('Failed to discontinue prescription:', error);
        } finally {
            setDiscLoading(false);
        }
    };

    /* ── complete ───────────────────────────────────────────── */
    const handleComplete = async (id: number) => {
        try {
            await prescriptionsAPI.update(id, { status: 'completed' });
            setPrescriptions(prev =>
                prev.map(rx => rx.id === id ? { ...rx, status: 'completed' as const } : rx)
            );
        } catch (error) {
            console.error('Failed to complete prescription:', error);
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
    const activeCount = prescriptions.filter(r => r.status === 'active').length;
    const discCount   = prescriptions.filter(r => r.status === 'discontinued').length;
    const compCount   = prescriptions.filter(r => r.status === 'completed').length;

    /* ━━━━━━━━ RENDER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
    return (
        <div className="space-y-6 min-h-[calc(100vh-6rem)]">

            {/* ── HEADER ──────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center">
                            <Pill className="w-5 h-5 text-cyan-400" />
                        </div>
                        {isAr ? 'إدارة الوصفات الطبية' : 'Prescriptions'}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
                        {isAr ? `${prescriptions.length} وصفة مسجّلة` : `${prescriptions.length} prescription${prescriptions.length !== 1 ? 's' : ''} on file`}
                    </p>
                </div>
                <button onClick={() => { setEditTarget(null); setShowAddModal(true); }}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm text-white
                               bg-gradient-to-r from-cyan-500 to-blue-600
                               shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40
                               hover:from-cyan-400 hover:to-blue-500
                               active:scale-[.97] transition-all duration-200">
                    <Plus className="w-4.5 h-4.5" />
                    {isAr ? 'وصفة جديدة' : 'Add Prescription'}
                </button>
            </div>

            {/* ── STATS ───────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: isAr ? 'الإجمالي'  : 'Total',        value: prescriptions.length, icon: ClipboardList, gradient: 'from-cyan-500/10 to-cyan-600/10',      text: 'text-cyan-400' },
                    { label: isAr ? 'نشطة'      : 'Active',       value: activeCount,           icon: Activity,      gradient: 'from-emerald-500/10 to-emerald-600/10', text: 'text-emerald-400' },
                    { label: isAr ? 'مكتملة'    : 'Completed',    value: compCount,             icon: FileText,      gradient: 'from-blue-500/10 to-blue-600/10',       text: 'text-blue-400' },
                    { label: isAr ? 'متوقفة'    : 'Discontinued', value: discCount,             icon: StopCircle,    gradient: 'from-gray-500/10 to-gray-600/10',       text: 'text-gray-400' },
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
                            placeholder={isAr ? 'بحث بالدواء أو اسم المريض…' : 'Search by medication or patient…'}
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
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('patientName')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'المريض' : 'Patient Name'} <SortIcon col="patientName" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('medication')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'الدواء' : 'Medication'} <SortIcon col="medication" /></span>
                                </th>
                                <th className="px-6 py-3 font-semibold">{isAr ? 'الجرعة' : 'Dosage'}</th>
                                <th className="px-6 py-3 font-semibold">{isAr ? 'التكرار' : 'Frequency'}</th>
                                <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('datePrescribed')}>
                                    <span className="inline-flex items-center gap-1">{isAr ? 'التاريخ' : 'Date Prescribed'} <SortIcon col="datePrescribed" /></span>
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
                                    <td colSpan={7} className="px-6 py-12 text-center">
                                        <Search className="w-8 h-8 mx-auto mb-3 text-gray-600" />
                                        <p className="text-gray-500 dark:text-gray-400">{isAr ? 'لا توجد نتائج' : 'No matching prescriptions found'}</p>
                                    </td>
                                </tr>
                            ) : filtered.map(rx => {
                                const sc = statusConfig[rx.status];
                                return (
                                    <tr key={rx.id} className="hover:bg-gray-50 dark:hover:bg-[#243047] transition-colors duration-150">
                                        {/* Patient */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-semibold text-xs shrink-0">
                                                    {rx.patientName.charAt(0).toUpperCase()}
                                                </div>
                                                <span className="font-medium text-gray-900 dark:text-white">{rx.patientName}</span>
                                            </div>
                                        </td>

                                        {/* Medication */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <Pill className="w-4 h-4 text-cyan-400/60 shrink-0" />
                                                <span className="text-gray-800 dark:text-gray-200 font-medium">{tMed(rx.medication, lang)}</span>
                                            </div>
                                        </td>

                                        {/* Dosage */}
                                        <td className="px-6 py-4 text-gray-700 dark:text-gray-300 text-xs font-mono">{rx.dosage}</td>

                                        {/* Frequency */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 text-xs">
                                                <Clock className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                                {tMed(rx.frequency, lang)}
                                            </div>
                                        </td>

                                        {/* Date */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 text-xs">
                                                <CalendarDays className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                                {fmtDate(rx.datePrescribed)}
                                            </div>
                                        </td>

                                        {/* Status badge */}
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${sc.bg} ${sc.text} ring-1 ${sc.ring}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} ${rx.status === 'active' ? 'animate-pulse' : ''}`} />
                                                {isAr ? sc.labelAr : sc.label}
                                            </span>
                                        </td>

                                        {/* Actions */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={() => { setEditTarget(rx); setShowAddModal(true); }}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all"
                                                    title={isAr ? 'تعديل' : 'Edit'}>
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                {rx.status === 'active' && (
                                                    <>
                                                        <button onClick={() => handleComplete(rx.id)}
                                                            className="p-2 rounded-lg text-gray-400 hover:text-emerald-400 hover:bg-emerald-500/10 transition-all"
                                                            title={isAr ? 'اكتملت الوصفة' : 'Mark as Completed'}>
                                                            <CheckCircle2 className="w-4 h-4" />
                                                        </button>
                                                        <button onClick={() => { setDiscTarget(rx); setDiscReason(''); }}
                                                            className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                                                            title={isAr ? 'إيقاف الوصفة' : 'Discontinue'}>
                                                            <StopCircle className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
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
               ADD PRESCRIPTION MODAL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            <AddPrescriptionModal
                isOpen={showAddModal}
                onClose={() => { setShowAddModal(false); setEditTarget(null); }}
                onSuccess={() => fetchPrescriptions()}
                editTarget={editTarget}
            />

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               DISCONTINUE CONFIRMATION MODAL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {discTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDiscTarget(null)} />
                    <div className="relative bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-[fadeScale_0.2s_ease-out]">

                        {/* red accent */}
                        <div className="h-1 bg-gradient-to-r from-red-500 to-orange-500" />

                        <div className="p-6">
                            {/* icon */}
                            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4 ring-1 ring-red-500/20">
                                <AlertTriangle className="w-8 h-8 text-red-400" />
                            </div>

                            <h3 className="text-lg font-bold text-gray-900 dark:text-white text-center mb-2">
                                {isAr ? 'تأكيد إيقاف الوصفة' : 'Discontinue Prescription?'}
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 text-sm text-center leading-relaxed mb-1">
                                {isAr
                                    ? 'هل أنت متأكد من إيقاف هذه الوصفة الطبية؟'
                                    : 'Are you sure you want to discontinue this prescription?'}
                            </p>
                            <p className="text-gray-400 dark:text-gray-500 text-xs text-center mb-5">
                                {isAr ? 'لن يتمكن المريض من صرف هذا الدواء بعد الإيقاف.' : 'The patient will no longer be able to fill this medication.'}
                            </p>

                            {/* prescription being discontinued */}
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] mb-5">
                                <Pill className="w-5 h-5 text-cyan-400 shrink-0" />
                                <div>
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">{discTarget.medication} — {discTarget.dosage}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">{discTarget.patientName} · {discTarget.frequency}</p>
                                </div>
                            </div>

                            {/* reason textarea */}
                            <div className="mb-6">
                                <label className={labelCls}>{isAr ? 'سبب الإيقاف' : 'Reason for Discontinuation'}</label>
                                <textarea value={discReason} onChange={e => setDiscReason(e.target.value)}
                                    rows={3} className={`${inputCls} resize-none`}
                                    placeholder={isAr ? 'أدخل سبب إيقاف الوصفة…' : 'Enter a clinical reason for discontinuation…'} />
                            </div>

                            {/* buttons */}
                            <div className="flex gap-3">
                                <button onClick={() => setDiscTarget(null)}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#2A3A5C] hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                    {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                                <button onClick={handleDiscontinue} disabled={discLoading}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 transition-colors shadow-lg shadow-red-600/20">
                                    {discLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <StopCircle className="w-4 h-4" />}
                                    {isAr ? 'إيقاف الوصفة' : 'Discontinue'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── animations ──────────────────────────────────── */}
            <style>{`
                @keyframes fadeScale {
                    from { transform: scale(.95); opacity: 0; }
                    to   { transform: scale(1);   opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default PrescriptionsPage;
