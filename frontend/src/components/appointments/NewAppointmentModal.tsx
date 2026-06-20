import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    Calendar as CalendarIcon,
    X,
    Search,
    UserPlus,
    AlertCircle,
    Loader2,
    Plus,
} from 'lucide-react';
import {
    appointmentsAPI,
    APPOINTMENT_TYPE_LABELS,
    type AppointmentType,
    type CreateAppointmentRequest,
    type Provider,
    type Appointment,
} from '../../api/appointments';
import { patientsAPI, type PatientListItem } from '../../api/patients';

const fmt = (d: Date) => d.toISOString().split('T')[0];

interface NewAppointmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreated: () => void;
    defaultDate?: string;
    editTarget?: Appointment | null;
}

const NewAppointmentModal = ({ isOpen, onClose, onCreated, defaultDate, editTarget }: NewAppointmentModalProps) => {
    const { lang } = useLanguage();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Real data from API
    const [allPatients, setAllPatients] = useState<PatientListItem[]>([]);
    const [providers, setProviders] = useState<Provider[]>([]);

    // Form state
    const [patientId, setPatientId] = useState<number | ''>('');
    const [patientSearch, setPatientSearch] = useState('');
    const [showPatientDropdown, setShowPatientDropdown] = useState(false);
    const [providerId, setProviderId] = useState<number | ''>('');
    const [date, setDate] = useState(defaultDate || fmt(new Date()));
    const [time, setTime] = useState('09:00');
    const [duration, setDuration] = useState(30);
    const [type, setType] = useState<AppointmentType>('consultation');
    const [notes, setNotes] = useState('');

    // Fetch real patients and providers when modal opens
    useEffect(() => {
        if (isOpen) {
            if (editTarget) {
                setPatientId(editTarget.patient_id);
                setPatientSearch(editTarget.patient_name);
                setProviderId(editTarget.provider_id);
                setDate(editTarget.date);
                setTime(editTarget.time.substring(0, 5)); // Handle "HH:MM:SS" if returned by API
                setDuration(editTarget.duration);
                setType(editTarget.type);
                setNotes(editTarget.notes || '');
            } else {
                setPatientId('');
                setPatientSearch('');
                setProviderId('');
                setDate(defaultDate || fmt(new Date()));
                setTime('09:00');
                setDuration(30);
                setType('consultation');
                setNotes('');
            }
            setError(null);

            // Fetch real data
            patientsAPI.getAll().then(setAllPatients).catch(console.error);
            appointmentsAPI.getProviders().then(setProviders).catch(console.error);
        }
    }, [isOpen, defaultDate, editTarget]);

    const filteredPatients = useMemo(() => {
        if (!patientSearch.trim()) return allPatients;
        const q = patientSearch.toLowerCase();
        return allPatients.filter(
            p => p.full_name.toLowerCase().includes(q) || p.national_id.toLowerCase().includes(q)
        );
    }, [patientSearch, allPatients]);

    const selectedPatient = allPatients.find(p => p.id === patientId);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!patientId || !providerId) {
            setError('Please select both a patient and a provider.');
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const data: CreateAppointmentRequest = {
                patient_id: patientId as number,
                provider_id: providerId as number,
                date,
                time,
                duration,
                type,
                notes: notes || undefined,
            };

            if (editTarget) {
                await appointmentsAPI.update(editTarget.id, data);
            } else {
                await appointmentsAPI.create(data);
            }

            onCreated();
            onClose();
        } catch {
            setError('Failed to create appointment. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    const inputCls = 'w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-teal-500 focus:border-transparent text-gray-900 dark:text-white placeholder-gray-400 transition-all';
    const labelCls = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Overlay */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

            {/* Modal */}
            <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden animate-in-modal">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center">
                            <CalendarIcon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                {editTarget ? (lang === 'ar' ? 'تعديل الموعد' : 'Edit Appointment') : (lang === 'ar' ? 'موعد جديد' : 'New Appointment')}
                            </h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {lang === 'ar' ? 'أدخل تفاصيل الموعد' : 'Fill in the appointment details'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 160px)' }}>
                    {error && (
                        <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Patient Search */}
                        <div className="md:col-span-2 relative">
                            <label className={labelCls}>
                                {lang === 'ar' ? 'المريض' : 'Patient'} *
                            </label>
                            {selectedPatient ? (
                                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-700">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
                                            {selectedPatient.full_name.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900 dark:text-white text-sm">{selectedPatient.full_name}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{selectedPatient.national_id}</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => { setPatientId(''); setPatientSearch(''); }}
                                        className="p-1 hover:bg-teal-100 dark:hover:bg-teal-800 rounded-lg transition-colors"
                                    >
                                        <X className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={patientSearch}
                                            onChange={e => { setPatientSearch(e.target.value); setShowPatientDropdown(true); }}
                                            onFocus={() => setShowPatientDropdown(true)}
                                            placeholder={lang === 'ar' ? 'ابحث بالاسم أو الرقم...' : 'Search by name or ID...'}
                                            className={`${inputCls} pl-10`}
                                        />
                                    </div>
                                    {showPatientDropdown && (
                                        <div className="absolute z-10 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl shadow-xl">
                                            {/* Register New shortcut */}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowPatientDropdown(false);
                                                    alert(lang === 'ar' ? 'سيتم فتح نموذج تسجيل مريض جديد' : 'Open new patient registration form');
                                                }}
                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-colors border-b border-gray-200 dark:border-gray-600"
                                            >
                                                <UserPlus className="w-4 h-4" />
                                                <span className="text-sm font-medium">
                                                    {lang === 'ar' ? '+ تسجيل مريض جديد' : '+ Register New Patient'}
                                                </span>
                                            </button>
                                            {filteredPatients.map(p => (
                                                <button
                                                    key={p.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setPatientId(p.id);
                                                        setPatientSearch(p.full_name);
                                                        setShowPatientDropdown(false);
                                                    }}
                                                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors text-left"
                                                >
                                                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                                                        {p.full_name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900 dark:text-white">{p.full_name}</p>
                                                        <p className="text-xs text-gray-400">{p.national_id}</p>
                                                    </div>
                                                </button>
                                            ))}
                                            {filteredPatients.length === 0 && (
                                                <p className="px-4 py-3 text-sm text-gray-400 text-center">
                                                    {lang === 'ar' ? 'لا توجد نتائج' : 'No patients found'}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Provider */}
                        <div className="md:col-span-2">
                            <label className={labelCls}>
                                {lang === 'ar' ? 'مقدم الخدمة' : 'Provider'} *
                            </label>
                            <select
                                value={providerId}
                                onChange={e => setProviderId(Number(e.target.value))}
                                className={inputCls}
                            >
                                <option value="">{lang === 'ar' ? 'اختر مقدم الخدمة...' : 'Select a provider...'}</option>
                                {providers.map(p => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} — {p.department}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Date */}
                        <div>
                            <label className={labelCls}>
                                {lang === 'ar' ? 'التاريخ' : 'Date'} *
                            </label>
                            <input
                                type="date"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                className={inputCls}
                                required
                            />
                        </div>

                        {/* Time */}
                        <div>
                            <label className={labelCls}>
                                {lang === 'ar' ? 'الوقت' : 'Time'} *
                            </label>
                            <input
                                type="time"
                                value={time}
                                onChange={e => setTime(e.target.value)}
                                className={inputCls}
                                required
                            />
                        </div>

                        {/* Appointment Type */}
                        <div>
                            <label className={labelCls}>
                                {lang === 'ar' ? 'نوع الموعد' : 'Appointment Type'}
                            </label>
                            <select
                                value={type}
                                onChange={e => setType(e.target.value as AppointmentType)}
                                className={inputCls}
                            >
                                {(Object.entries(APPOINTMENT_TYPE_LABELS) as [AppointmentType, string][]).map(
                                    ([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    )
                                )}
                            </select>
                        </div>

                        {/* Duration */}
                        <div>
                            <label className={labelCls}>
                                {lang === 'ar' ? 'المدة (دقائق)' : 'Duration (min)'}
                            </label>
                            <select value={duration} onChange={e => setDuration(Number(e.target.value))} className={inputCls}>
                                <option value={15}>15 min</option>
                                <option value={30}>30 min</option>
                                <option value={45}>45 min</option>
                                <option value={60}>60 min</option>
                                <option value={90}>90 min</option>
                            </select>
                        </div>

                        {/* Notes */}
                        <div className="md:col-span-2">
                            <label className={labelCls}>
                                {lang === 'ar' ? 'ملاحظات' : 'Notes'}
                            </label>
                            <textarea
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                rows={3}
                                placeholder={lang === 'ar' ? 'أي ملاحظات إضافية...' : 'Any additional notes...'}
                                className={`${inputCls} resize-none`}
                            />
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-6 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        >
                            {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-teal-600 to-blue-600 text-white font-medium hover:from-teal-500 hover:to-blue-500 disabled:opacity-50 shadow-lg shadow-teal-500/20 hover:shadow-xl transition-all"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {lang === 'ar' ? 'جاري الحفظ...' : 'Creating...'}
                                </>
                            ) : (
                                <>
                                    <Plus className="w-4 h-4" />
                                    {editTarget ? (lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes') : (lang === 'ar' ? 'إنشاء الموعد' : 'Create Appointment')}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default NewAppointmentModal;
