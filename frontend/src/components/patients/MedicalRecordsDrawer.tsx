import { useState, useEffect } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    X, Plus, Loader2, ClipboardList, Stethoscope,
    Search as SearchIcon, Pill, FlaskConical,
    FileText, CalendarDays, ChevronDown, ChevronUp,
    Trash2, AlertTriangle,
} from 'lucide-react';
import {
    medicalRecordsAPI,
    type MedicalRecord,
    type CreateMedicalRecordRequest,
} from '../../api/patients';

/* ═══════════════════════════════════════════════════════════════
   PROPS
   ═══════════════════════════════════════════════════════════════ */
interface MedicalRecordsDrawerProps {
    patientId: number;
    patientName: string;
    isOpen: boolean;
    onClose: () => void;
}

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */
const MedicalRecordsDrawer = ({ patientId, patientName, isOpen, onClose }: MedicalRecordsDrawerProps) => {
    const { lang } = useLanguage();
    const isAr = lang === 'ar';

    /* ── state ─────────────────────────────────────────────── */
    const [records, setRecords]       = useState<MedicalRecord[]>([]);
    const [loading, setLoading]       = useState(true);
    const [error, setError]           = useState<string | null>(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [saving, setSaving]         = useState(false);
    const [expandedId, setExpandedId] = useState<number | null>(null);

    /* delete state */
    const [deleteTarget, setDeleteTarget] = useState<MedicalRecord | null>(null);
    const [deleting, setDeleting]         = useState(false);

    /* ── new record form state ─────────────────────────────── */
    const emptyForm: CreateMedicalRecordRequest = {
        patient: patientId,
        visit_date: new Date().toISOString().slice(0, 10),
        diagnosis: '',
        examinations: '',
        procedures: '',
        prescriptions_note: '',
        treatment: '',
        notes: '',
    };
    const [form, setForm] = useState<CreateMedicalRecordRequest>(emptyForm);

    /* ── fetch records ─────────────────────────────────────── */
    useEffect(() => {
        if (isOpen) fetchRecords();
    }, [isOpen, patientId]);

    const fetchRecords = async () => {
        try {
            setLoading(true); setError(null);
            const data = await medicalRecordsAPI.getForPatient(patientId);
            setRecords(Array.isArray(data) ? data : []);
        } catch {
            setError(isAr ? 'فشل تحميل السجلات الطبية' : 'Failed to load medical records.');
        } finally {
            setLoading(false);
        }
    };

    /* ── add record ────────────────────────────────────────── */
    const handleAdd = async () => {
        if (!form.diagnosis.trim() || !form.visit_date) return;
        setSaving(true);
        try {
            await medicalRecordsAPI.create({
                ...form,
                patient: patientId,
                examinations: form.examinations || undefined,
                procedures: form.procedures || undefined,
                prescriptions_note: form.prescriptions_note || undefined,
                treatment: form.treatment || undefined,
                notes: form.notes || undefined,
            });
            setForm({ ...emptyForm, patient: patientId });
            setShowAddForm(false);
            fetchRecords();
        } catch {
            alert(isAr ? 'فشل حفظ السجل الطبي' : 'Failed to save medical record.');
        } finally {
            setSaving(false);
        }
    };

    /* ── delete record ─────────────────────────────────────── */
    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await medicalRecordsAPI.delete(deleteTarget.id);
            setRecords(prev => prev.filter(r => r.id !== deleteTarget.id));
            setDeleteTarget(null);
        } catch {
            alert(isAr ? 'فشل حذف السجل' : 'Failed to delete record.');
        } finally {
            setDeleting(false);
        }
    };

    /* ── keyboard shortcut ─────────────────────────────────── */
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (deleteTarget) setDeleteTarget(null);
                else if (showAddForm) setShowAddForm(false);
                else onClose();
            }
        };
        if (isOpen) document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [isOpen, showAddForm, deleteTarget, onClose]);

    /* ── helpers ───────────────────────────────────────────── */
    const fmtDate = (d: string) => {
        if (!d) return '—';
        try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
        catch { return d; }
    };

    const inputCls = 'w-full px-4 py-2.5 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all text-sm';
    const labelCls = 'block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider';

    if (!isOpen) return null;

    /* ━━━━━━━━ RENDER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            {/* backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

            {/* drawer */}
            <div className="relative w-full max-w-2xl bg-white dark:bg-[#1A2235] border-l border-gray-200 dark:border-[#2A3A5C] shadow-2xl flex flex-col
                            animate-[slideIn_0.3s_ease-out]">

                {/* top accent */}
                <div className="h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />

                {/* ── HEADER ─────────────────────────────────── */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 flex items-center justify-center">
                            <ClipboardList className="w-5 h-5 text-violet-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                {isAr ? 'ملاحظات الزيارة' : 'Visit Notes'}
                            </h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{patientName}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {!showAddForm && (
                            <button onClick={() => setShowAddForm(true)}
                                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white
                                           bg-gradient-to-r from-violet-500 to-fuchsia-500
                                           shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40
                                           active:scale-[.97] transition-all duration-200">
                                <Plus className="w-4 h-4" />
                                {isAr ? 'إضافة' : 'Add Note'}
                            </button>
                        )}
                        <button onClick={onClose}
                            className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* ── CONTENT ────────────────────────────────── */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5">

                    {/* ── ADD FORM ────────────────────────────── */}
                    {showAddForm && (
                        <div className="bg-white dark:bg-[#1F2940] rounded-xl border border-violet-500/30 overflow-hidden">
                            <div className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                                <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                                    <Plus className="w-4 h-4 text-violet-400" />
                                    {isAr ? 'ملاحظة زيارة جديدة' : 'New Visit Note'}
                                </h3>
                                <button onClick={() => setShowAddForm(false)}
                                    className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="p-5 space-y-4">
                                {/* Visit Date */}
                                <div>
                                    <label className={labelCls}>
                                        <CalendarDays className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-violet-400" />
                                        {isAr ? 'تاريخ الزيارة' : 'Visit Date'} *
                                    </label>
                                    <input type="date" value={form.visit_date}
                                        onChange={e => setForm(f => ({ ...f, visit_date: e.target.value }))}
                                        className={`${inputCls} [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:opacity-50`} />
                                </div>

                                {/* Diagnosis */}
                                <div>
                                    <label className={labelCls}>
                                        <Stethoscope className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-red-400" />
                                        {isAr ? 'التشخيص' : 'Diagnosis'} *
                                    </label>
                                    <textarea value={form.diagnosis}
                                        onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))}
                                        rows={2} className={`${inputCls} resize-none`}
                                        placeholder={isAr ? 'أدخل التشخيص…' : 'Enter diagnosis…'} />
                                </div>

                                {/* Examinations */}
                                <div>
                                    <label className={labelCls}>
                                        <SearchIcon className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-amber-400" />
                                        {isAr ? 'الفحوصات' : 'Examinations'}
                                    </label>
                                    <textarea value={form.examinations}
                                        onChange={e => setForm(f => ({ ...f, examinations: e.target.value }))}
                                        rows={2} className={`${inputCls} resize-none`}
                                        placeholder={isAr ? 'الفحوصات المُجراة…' : 'Physical examinations performed…'} />
                                </div>

                                {/* Procedures */}
                                <div>
                                    <label className={labelCls}>
                                        <FlaskConical className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-blue-400" />
                                        {isAr ? 'الإجراءات' : 'Procedures'}
                                    </label>
                                    <textarea value={form.procedures}
                                        onChange={e => setForm(f => ({ ...f, procedures: e.target.value }))}
                                        rows={2} className={`${inputCls} resize-none`}
                                        placeholder={isAr ? 'الإجراءات والعمليات…' : 'Procedures or surgeries performed…'} />
                                </div>

                                {/* Prescriptions */}
                                <div>
                                    <label className={labelCls}>
                                        <Pill className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-emerald-400" />
                                        {isAr ? 'الوصفات الطبية' : 'Prescriptions'}
                                    </label>
                                    <textarea value={form.prescriptions_note}
                                        onChange={e => setForm(f => ({ ...f, prescriptions_note: e.target.value }))}
                                        rows={2} className={`${inputCls} resize-none`}
                                        placeholder={isAr ? 'الأدوية الموصوفة…' : 'Medications prescribed…'} />
                                </div>

                                {/* Treatment */}
                                <div>
                                    <label className={labelCls}>
                                        <FileText className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-cyan-400" />
                                        {isAr ? 'العلاج' : 'Treatment Plan'}
                                    </label>
                                    <textarea value={form.treatment}
                                        onChange={e => setForm(f => ({ ...f, treatment: e.target.value }))}
                                        rows={2} className={`${inputCls} resize-none`}
                                        placeholder={isAr ? 'خطة العلاج…' : 'Treatment plan and recommendations…'} />
                                </div>

                                {/* Additional Notes */}
                                <div>
                                    <label className={labelCls}>
                                        <ClipboardList className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-gray-500 dark:text-gray-400" />
                                        {isAr ? 'ملاحظات إضافية' : 'Additional Notes'}
                                    </label>
                                    <textarea value={form.notes}
                                        onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                                        rows={2} className={`${inputCls} resize-none`}
                                        placeholder={isAr ? 'أي ملاحظات أخرى…' : 'Any other remarks…'} />
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3 pt-2">
                                    <button onClick={handleAdd}
                                        disabled={saving || !form.diagnosis.trim() || !form.visit_date}
                                        className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm text-white
                                                   bg-gradient-to-r from-violet-500 to-fuchsia-500
                                                   shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40
                                                   disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                        {isAr ? 'حفظ السجل' : 'Save Record'}
                                    </button>
                                    <button onClick={() => setShowAddForm(false)}
                                        className="px-4 py-2.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors font-medium">
                                        {isAr ? 'إلغاء' : 'Cancel'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── LOADING ─────────────────────────────── */}
                    {loading && (
                        <div className="flex flex-col items-center justify-center py-16">
                            <Loader2 className="w-8 h-8 text-violet-400 animate-spin mb-3" />
                            <p className="text-gray-500 dark:text-gray-400 text-sm">{isAr ? 'جاري التحميل…' : 'Loading records…'}</p>
                        </div>
                    )}

                    {/* ── ERROR ───────────────────────────────── */}
                    {!loading && error && (
                        <div className="text-center py-12">
                            <AlertTriangle className="w-8 h-8 mx-auto mb-3 text-red-400" />
                            <p className="text-red-400 text-sm">{error}</p>
                        </div>
                    )}

                    {/* ── EMPTY ───────────────────────────────── */}
                    {!loading && !error && records.length === 0 && (
                        <div className="text-center py-16">
                            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-[#1F2940] flex items-center justify-center mx-auto mb-4">
                                <ClipboardList className="w-8 h-8 text-gray-600" />
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 font-medium mb-1">
                                {isAr ? 'لا توجد سجلات زيارة بعد' : 'No visit notes yet'}
                            </p>
                            <p className="text-gray-400 dark:text-gray-500 text-xs mb-4">
                                {isAr ? 'أضف أول ملاحظة زيارة لهذا المريض' : 'Add the first visit note for this patient'}
                            </p>
                            {!showAddForm && (
                                <button onClick={() => setShowAddForm(true)}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white
                                               bg-gradient-to-r from-violet-500 to-fuchsia-500
                                               shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40 transition-all">
                                    <Plus className="w-4 h-4" />
                                    {isAr ? 'إضافة ملاحظة زيارة' : 'Add Visit Note'}
                                </button>
                            )}
                        </div>
                    )}

                    {/* ── RECORDS LIST ────────────────────────── */}
                    {!loading && !error && records.length > 0 && (
                        <div className="space-y-3">
                            {records.map(rec => {
                                const isExpanded = expandedId === rec.id;
                                return (
                                    <div key={rec.id}
                                        className="bg-white dark:bg-[#1F2940] rounded-xl border border-gray-200 dark:border-[#2A3A5C]/50 overflow-hidden
                                                   hover:border-violet-500/30 transition-colors duration-200">

                                        {/* record header — click to expand */}
                                        <button
                                            onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                                            className="w-full flex items-center justify-between px-5 py-4 text-left group">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500/15 to-fuchsia-500/15 flex items-center justify-center shrink-0">
                                                    <Stethoscope className="w-5 h-5 text-violet-400" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                        {rec.diagnosis}
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="text-[11px] text-gray-400 dark:text-gray-500 flex items-center gap-1">
                                                            <CalendarDays className="w-3 h-3" />
                                                            {fmtDate(rec.visit_date)}
                                                        </span>
                                                        {rec.doctor_name && (
                                                            <>
                                                                <span className="text-gray-600">·</span>
                                                                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                                                                    {rec.doctor_name}
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button onClick={(e) => { e.stopPropagation(); setDeleteTarget(rec); }}
                                                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100">
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                                {isExpanded
                                                    ? <ChevronUp className="w-4 h-4 text-violet-400" />
                                                    : <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />}
                                            </div>
                                        </button>

                                        {/* expanded details */}
                                        {isExpanded && (
                                            <div className="px-5 pb-5 space-y-3 border-t border-gray-200 dark:border-[#2A3A5C]/50 pt-4">
                                                {[
                                                    { icon: Stethoscope,  color: 'text-red-400',     label: isAr ? 'التشخيص'        : 'Diagnosis',       value: rec.diagnosis },
                                                    { icon: SearchIcon,   color: 'text-amber-400',   label: isAr ? 'الفحوصات'       : 'Examinations',    value: rec.examinations },
                                                    { icon: FlaskConical, color: 'text-blue-400',    label: isAr ? 'الإجراءات'      : 'Procedures',      value: rec.procedures },
                                                    { icon: Pill,         color: 'text-emerald-400', label: isAr ? 'الوصفات الطبية' : 'Prescriptions',   value: rec.prescriptions_note },
                                                    { icon: FileText,     color: 'text-cyan-400',    label: isAr ? 'العلاج'         : 'Treatment',       value: rec.treatment },
                                                    { icon: ClipboardList,color: 'text-gray-400',    label: isAr ? 'ملاحظات'        : 'Notes',           value: rec.notes },
                                                ].filter(f => f.value).map((field, idx) => (
                                                    <div key={idx} className="flex gap-3">
                                                        <div className={`mt-0.5 shrink-0 ${field.color}`}>
                                                            <field.icon className="w-4 h-4" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[11px] uppercase tracking-wider text-gray-400 dark:text-gray-500 font-medium mb-0.5">
                                                                {field.label}
                                                            </p>
                                                            <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                                                                {field.value}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               DELETE CONFIRMATION MODAL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {deleteTarget && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
                    <div className="relative bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-[fadeScale_0.2s_ease-out]">
                        <div className="h-1 bg-gradient-to-r from-red-500 to-orange-500" />
                        <div className="p-6 text-center">
                            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4 ring-1 ring-red-500/20">
                                <AlertTriangle className="w-8 h-8 text-red-400" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                                {isAr ? 'حذف السجل الطبي؟' : 'Delete Visit Note?'}
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 text-sm mb-1">
                                {isAr ? 'هل أنت متأكد من حذف هذا السجل الطبي؟' : 'Are you sure you want to permanently delete this record?'}
                            </p>
                            <p className="text-gray-400 dark:text-gray-500 text-xs mb-5">
                                {isAr ? 'لا يمكن التراجع عن هذا الإجراء.' : 'This action cannot be undone.'}
                            </p>

                            <div className="p-3 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] mb-6 text-left">
                                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{deleteTarget.diagnosis}</p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{fmtDate(deleteTarget.visit_date)}</p>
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

            {/* ── keyframes ───────────────────────────────── */}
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

export default MedicalRecordsDrawer;
