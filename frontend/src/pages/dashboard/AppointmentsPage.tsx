import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    Calendar as CalendarIcon,
    List,
    Plus,
    Search,
    ChevronLeft,
    ChevronRight,
    Clock,
    User,
    X,
    Edit,
    XCircle,
    FileText,
    FlaskConical,
    Filter,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Stethoscope,
    Trash2,
} from 'lucide-react';
import {
    appointmentsAPI,
    STATUS_CONFIG,
    type Appointment,
    type AppointmentStatus,
    type Provider,
} from '../../api/appointments';
import NewAppointmentModal from '../../components/appointments/NewAppointmentModal';
import MedicalRecordsDrawer from '../../components/patients/MedicalRecordsDrawer';
import { tAppointmentType } from '../../utils/medicalTranslations';

// ─── Helpers ────────────────────────────────────────────────────────────────

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

const fmt = (d: Date) => d.toISOString().split('T')[0];
const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

const formatTime12 = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
};

const getDaysInMonth = (year: number, month: number) =>
    new Date(year, month + 1, 0).getDate();

const getFirstDayOfMonth = (year: number, month: number) =>
    new Date(year, month, 1).getDay();


// ─── Status badge component ────────────────────────────────────────────────

const StatusBadge = ({ status }: { status: AppointmentStatus }) => {
    const cfg = STATUS_CONFIG[status];
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.color} ${cfg.darkBg} ${cfg.darkText}`}
        >
            <span className="relative flex h-2 w-2">
                <span className={`absolute inline-flex h-full w-full rounded-full opacity-40 ${status === 'in_progress' ? 'animate-ping' : ''} ${cfg.bg} ${cfg.darkBg}`} />
                <span className={`relative inline-flex rounded-full h-2 w-2 ${cfg.bg} ${cfg.darkBg}`} />
            </span>
            {cfg.label}
        </span>
    );
};

// ─── Appointment Card ───────────────────────────────────────────────────────

interface AppointmentCardProps {
    appointment: Appointment;
    onClick: (a: Appointment) => void;
    compact?: boolean;
}

const AppointmentCard = ({ appointment, onClick, compact }: AppointmentCardProps) => {
    const { lang } = useLanguage();
    const statusCfg = STATUS_CONFIG[appointment.status];

    if (compact) {
        return (
            <button
                onClick={() => onClick(appointment)}
                className={`w-full text-left px-2 py-1 rounded-lg text-xs truncate border-l-[3px] transition-all duration-200 hover:scale-[1.02] hover:shadow-md ${statusCfg.bg} ${statusCfg.color} ${statusCfg.darkBg} ${statusCfg.darkText} border-current`}
                title={`${appointment.time} - ${appointment.patient_name}`}
            >
                <span className="font-semibold">{appointment.time}</span>{' '}
                <span className="opacity-80">{appointment.patient_name.split(' ')[0]}</span>
            </button>
        );
    }

    return (
        <div
            onClick={() => onClick(appointment)}
            className="group relative bg-white dark:bg-[#1F2940] rounded-xl border border-gray-200 dark:border-[#2A3A5C]/50 p-4 cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/5 hover:border-cyan-500/30 dark:hover:border-cyan-500/30 hover:-translate-y-0.5"
        >
            {/* Accent bar */}
            <div
                className={`absolute left-0 top-3 bottom-3 w-1 rounded-full ${statusCfg.bg} ${statusCfg.darkBg}`}
                style={{ opacity: 0.8 }}
            />

            <div className="flex items-start justify-between gap-3 pl-3">
                <div className="flex-1 min-w-0">
                    {/* Patient name + type */}
                    <div className="flex items-center gap-2 mb-1.5">
                        <h4 className="font-semibold text-gray-900 dark:text-white truncate">
                            {appointment.patient_name}
                        </h4>
                    </div>

                    {/* Time + Duration */}
                    <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400 mb-2">
                        <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {formatTime12(appointment.time)} – {formatTime12(appointment.end_time)}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-md bg-gray-100 dark:bg-[#2A3A5C] text-gray-600 dark:text-gray-300">
                            {appointment.duration} min
                        </span>
                    </div>

                    {/* Type badge */}
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 mb-2">
                        <Stethoscope className="w-3.5 h-3.5 text-cyan-500" />
                        <span>{tAppointmentType(appointment.type, lang)}</span>
                    </div>

                    {/* Provider */}
                    <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
                        <User className="w-3 h-3" />
                        <span>{appointment.provider_name}</span>
                        <span className="opacity-50">•</span>
                        <span>{appointment.provider_department}</span>
                    </div>
                </div>

                {/* Status badge */}
                <div className="shrink-0">
                    <StatusBadge status={appointment.status} />
                </div>
            </div>
        </div>
    );
};


// ─── Detail Slide-over Panel ────────────────────────────────────────────────

interface DetailPanelProps {
    appointment: Appointment | null;
    onClose: () => void;
    onStatusChange: (id: number, status: AppointmentStatus) => void;
    onGenerateLabOrder: (id: number) => void;
    onDelete: (id: number) => void;
    onViewChart: (id: number, name: string) => void;
    onEdit: (appointment: Appointment) => void;
}

const DetailPanel = ({ appointment, onClose, onStatusChange, onGenerateLabOrder, onDelete, onViewChart, onEdit }: DetailPanelProps) => {
    const { lang } = useLanguage();
    const [confirmDelete, setConfirmDelete] = useState(false);

    if (!appointment) return null;

    const isLabRelated = ['blood_draw', 'lab_test'].includes(appointment.type);

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            {/* Overlay */}
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

            {/* Panel */}
            <div className="relative w-full max-w-md bg-white dark:bg-[#1F2940] shadow-2xl animate-slide-in-right overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-white dark:bg-[#1F2940] border-b border-gray-200 dark:border-[#2A3A5C]/50 p-6 z-10">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                            {lang === 'ar' ? 'تفاصيل الموعد' : 'Appointment Details'}
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-[#2A3A5C] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <StatusBadge status={appointment.status} />
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Patient Info */}
                    <div className="bg-gray-50 dark:bg-[#243047] rounded-xl p-4">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
                                {appointment.patient_name.charAt(0)}
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">
                                    {appointment.patient_name}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                                    {appointment.patient_national_id}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Appointment Info Grid */}
                    <div className="space-y-4">
                        <InfoRow
                            icon={<CalendarIcon className="w-4 h-4" />}
                            label={lang === 'ar' ? 'التاريخ' : 'Date'}
                            value={new Date(appointment.date + 'T00:00').toLocaleDateString('en-US', {
                                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                            })}
                        />
                        <InfoRow
                            icon={<Clock className="w-4 h-4" />}
                            label={lang === 'ar' ? 'الوقت' : 'Time'}
                            value={`${formatTime12(appointment.time)} – ${formatTime12(appointment.end_time)} (${appointment.duration} min)`}
                        />
                        <InfoRow
                            icon={<Stethoscope className="w-4 h-4" />}
                            label={lang === 'ar' ? 'النوع' : 'Type'}
                            value={tAppointmentType(appointment.type, lang)}
                        />
                        <InfoRow
                            icon={<User className="w-4 h-4" />}
                            label={lang === 'ar' ? 'مقدم الخدمة' : 'Provider'}
                            value={`${appointment.provider_name} • ${appointment.provider_department}`}
                        />
                    </div>

                    {/* Notes */}
                    {appointment.notes && (
                        <div>
                            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                                {lang === 'ar' ? 'ملاحظات' : 'Notes'}
                            </h4>
                            <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-[#243047] rounded-xl p-3">
                                {appointment.notes}
                            </p>
                        </div>
                    )}

                    {/* Quick Actions */}
                    <div className="space-y-2">
                        <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3">
                            {lang === 'ar' ? 'إجراءات سريعة' : 'Quick Actions'}
                        </h4>

                        {/* View Patient Chart */}
                        <button
                            onClick={() => onViewChart(appointment.patient_id, appointment.patient_name)}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50 dark:bg-[#243047] hover:bg-gray-100 dark:hover:bg-[#2A3A5C] text-gray-700 dark:text-gray-300 transition-colors text-sm font-medium"
                        >
                            <FileText className="w-4 h-4 text-blue-500" />
                            {lang === 'ar' ? 'عرض سجل المريض' : 'View Patient Chart'}
                        </button>

                        {/* Edit */}
                        <button
                            onClick={() => onEdit(appointment)}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50 dark:bg-[#243047] hover:bg-gray-100 dark:hover:bg-[#2A3A5C] text-gray-700 dark:text-gray-300 transition-colors text-sm font-medium"
                        >
                            <Edit className="w-4 h-4 text-amber-500" />
                            {lang === 'ar' ? 'تعديل الموعد' : 'Edit Appointment'}
                        </button>

                        {/* Cancel */}
                        {appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
                            <button
                                onClick={() => onStatusChange(appointment.id, 'cancelled')}
                                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 transition-colors text-sm font-medium"
                            >
                                <XCircle className="w-4 h-4" />
                                {lang === 'ar' ? 'إلغاء الموعد' : 'Cancel Appointment'}
                            </button>
                        )}

                        {/* Generate Lab Order — Lab Tech focused */}
                        {isLabRelated && appointment.status !== 'cancelled' && (
                            <button
                                onClick={() => onGenerateLabOrder(appointment.id)}
                                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 border border-purple-200 dark:border-purple-700 hover:border-purple-300 dark:hover:border-purple-600 text-purple-700 dark:text-purple-400 transition-all text-sm font-semibold"
                            >
                                <FlaskConical className="w-4 h-4" />
                                {lang === 'ar' ? 'إنشاء طلب مختبر' : 'Generate Lab Order'}
                            </button>
                        )}

                        {/* Delete */}
                        {!confirmDelete ? (
                            <button
                                onClick={() => setConfirmDelete(true)}
                                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 transition-colors text-sm font-medium"
                            >
                                <Trash2 className="w-4 h-4" />
                                {lang === 'ar' ? 'حذف الموعد' : 'Delete Appointment'}
                            </button>
                        ) : (
                            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 space-y-3">
                                <p className="text-sm text-red-700 dark:text-red-400 font-medium">
                                    {lang === 'ar' ? 'هل أنت متأكد من حذف هذا الموعد؟ لا يمكن التراجع عن هذا الإجراء.' : 'Are you sure you want to delete this appointment? This action cannot be undone.'}
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setConfirmDelete(false)}
                                        className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#2A3A5C] text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors border border-gray-200 dark:border-gray-600"
                                    >
                                        {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                                    </button>
                                    <button
                                        onClick={() => {
                                            onDelete(appointment.id);
                                            setConfirmDelete(false);
                                        }}
                                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        {lang === 'ar' ? 'نعم، حذف' : 'Yes, Delete'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Status Workflow Buttons */}
                    {appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
                        <div className="space-y-2">
                            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3">
                                {lang === 'ar' ? 'تحديث الحالة' : 'Update Status'}
                            </h4>
                            <div className="grid grid-cols-2 gap-2">
                                {appointment.status === 'scheduled' && (
                                    <button
                                        onClick={() => onStatusChange(appointment.id, 'confirmed')}
                                        className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 hover:bg-purple-200 dark:hover:bg-purple-900/50 text-sm font-medium transition-colors"
                                    >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        {lang === 'ar' ? 'تأكيد' : 'Confirm'}
                                    </button>
                                )}
                                {(appointment.status === 'scheduled' || appointment.status === 'confirmed') && (
                                    <button
                                        onClick={() => onStatusChange(appointment.id, 'checked_in')}
                                        className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 hover:bg-orange-200 dark:hover:bg-orange-900/50 text-sm font-medium transition-colors"
                                    >
                                        <User className="w-3.5 h-3.5" />
                                        {lang === 'ar' ? 'تسجيل وصول' : 'Check-in'}
                                    </button>
                                )}
                                {(appointment.status === 'checked_in' || appointment.status === 'confirmed') && (
                                    <button
                                        onClick={() => onStatusChange(appointment.id, 'in_progress')}
                                        className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-200 dark:hover:bg-yellow-900/50 text-sm font-medium transition-colors"
                                    >
                                        <Clock className="w-3.5 h-3.5" />
                                        {lang === 'ar' ? 'بدء' : 'Start'}
                                    </button>
                                )}
                                {(appointment.status === 'in_progress' || appointment.status === 'checked_in') && (
                                    <button
                                        onClick={() => onStatusChange(appointment.id, 'completed')}
                                        className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50 text-sm font-medium transition-colors"
                                    >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        {lang === 'ar' ? 'اكتمل' : 'Complete'}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// Helper component for detail rows
const InfoRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
    <div className="flex items-start gap-3">
        <div className="mt-0.5 text-gray-400">{icon}</div>
        <div>
            <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider">{label}</p>
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{value}</p>
        </div>
    </div>
);

// ─── Main Appointments Page ─────────────────────────────────────────────────

const AppointmentsPage = () => {
    const { lang } = useLanguage();

    // ── State ──
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState<'calendar' | 'agenda'>('agenda');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
    const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
    const [isNewModalOpen, setIsNewModalOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<Appointment | null>(null);
    const [chartPatient, setChartPatient] = useState<{ id: number; name: string } | null>(null);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // ── Fetch appointments ──
    const fetchAppointments = useCallback(async () => {
        try {
            setLoading(true);
            // TODO: Replace with real API call with filters:
            // GET /api/appointments/?date_from=...&date_to=...&status=...&search=...
            const data = await appointmentsAPI.getAll();
            setAppointments(data);
        } catch (err) {
            console.error('Failed to fetch appointments:', err);
            showToast('Failed to load appointments', 'error');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAppointments();
    }, [fetchAppointments]);

    // ── Toast helper ──
    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    // ── Status change handler ──
    const handleStatusChange = async (id: number, status: AppointmentStatus) => {
        try {
            await appointmentsAPI.updateStatus(id, status);
            setAppointments(prev =>
                prev.map(a => a.id === id ? { ...a, status, updated_at: new Date().toISOString() } : a)
            );
            setSelectedAppointment(prev =>
                prev && prev.id === id ? { ...prev, status } : prev
            );
            showToast(`Status updated to ${STATUS_CONFIG[status].label}`);
        } catch {
            showToast('Failed to update status', 'error');
        }
    };

    // ── Lab order handler (placeholder) ──
    const handleGenerateLabOrder = async (_id: number) => {
        showToast('Lab order feature coming soon');
    };

    // ── Delete handler ──
    const handleDelete = async (id: number) => {
        try {
            await appointmentsAPI.delete(id);
            setAppointments(prev => prev.filter(a => a.id !== id));
            setSelectedAppointment(null);
            showToast(lang === 'ar' ? 'تم حذف الموعد بنجاح' : 'Appointment deleted successfully');
        } catch {
            showToast(lang === 'ar' ? 'فشل حذف الموعد' : 'Failed to delete appointment', 'error');
        }
    };

    // ── Filtered appointments ──
    const filteredAppointments = useMemo(() => {
        return appointments.filter(a => {
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                if (
                    !a.patient_name.toLowerCase().includes(q) &&
                    !a.patient_national_id.toLowerCase().includes(q)
                ) return false;
            }
            if (statusFilter && a.status !== statusFilter) return false;
            if (departmentFilter && a.provider_department !== departmentFilter) return false;
            return true;
        });
    }, [appointments, searchQuery, statusFilter, departmentFilter]);

    // ── Grouped by date for agenda view ──
    const appointmentsByDate = useMemo(() => {
        const sorted = [...filteredAppointments].sort((a, b) => {
            const dateCompare = a.date.localeCompare(b.date);
            return dateCompare !== 0 ? dateCompare : a.time.localeCompare(b.time);
        });

        const groups: Record<string, Appointment[]> = {};
        sorted.forEach(a => {
            if (!groups[a.date]) groups[a.date] = [];
            groups[a.date].push(a);
        });
        return groups;
    }, [filteredAppointments]);

    // ── Calendar data ──
    const calendarDays = useMemo(() => {
        const daysInMonth = getDaysInMonth(calendarYear, calendarMonth);
        const firstDay = getFirstDayOfMonth(calendarYear, calendarMonth);
        const days: { date: Date; isCurrentMonth: boolean }[] = [];

        // Previous month padding
        const prevMonth = calendarMonth === 0 ? 11 : calendarMonth - 1;
        const prevYear = calendarMonth === 0 ? calendarYear - 1 : calendarYear;
        const prevMonthDays = getDaysInMonth(prevYear, prevMonth);
        for (let i = firstDay - 1; i >= 0; i--) {
            days.push({
                date: new Date(prevYear, prevMonth, prevMonthDays - i),
                isCurrentMonth: false,
            });
        }

        // Current month
        for (let i = 1; i <= daysInMonth; i++) {
            days.push({
                date: new Date(calendarYear, calendarMonth, i),
                isCurrentMonth: true,
            });
        }

        // Next month padding to fill 6 rows
        const remaining = 42 - days.length;
        const nextMonth = calendarMonth === 11 ? 0 : calendarMonth + 1;
        const nextYear = calendarMonth === 11 ? calendarYear + 1 : calendarYear;
        for (let i = 1; i <= remaining; i++) {
            days.push({
                date: new Date(nextYear, nextMonth, i),
                isCurrentMonth: false,
            });
        }

        return days;
    }, [calendarYear, calendarMonth]);

    const getAppointmentsForDay = (date: Date) =>
        filteredAppointments.filter(a => a.date === fmt(date)).sort((a, b) => a.time.localeCompare(b.time));

    // ── Providers from API ──
    const [providersList, setProvidersList] = useState<Provider[]>([]);
    useEffect(() => {
        appointmentsAPI.getProviders().then(setProvidersList).catch(console.error);
    }, []);

    // ── Departments list ──
    const departments = useMemo(() => {
        const depts = new Set(providersList.map(p => p.department));
        return Array.from(depts);
    }, [providersList]);

    // ── Date navigation ──
    const navigateWeek = (direction: number) => {
        const newDate = new Date(selectedDate);
        newDate.setDate(newDate.getDate() + direction * 7);
        setSelectedDate(newDate);
    };

    const navigateMonth = (direction: number) => {
        let newMonth = calendarMonth + direction;
        let newYear = calendarYear;
        if (newMonth > 11) { newMonth = 0; newYear++; }
        if (newMonth < 0) { newMonth = 11; newYear--; }
        setCalendarMonth(newMonth);
        setCalendarYear(newYear);
    };

    // ── Week range for agenda ──
    const weekStart = useMemo(() => {
        const d = new Date(selectedDate);
        d.setDate(d.getDate() - d.getDay());
        return d;
    }, [selectedDate]);

    const weekDates = useMemo(() => {
        return Array.from({ length: 7 }, (_, i) => {
            const d = new Date(weekStart);
            d.setDate(d.getDate() + i);
            return d;
        });
    }, [weekStart]);

    // ── Today stats ──
    const todayStr = fmt(new Date());
    const todayAppts = appointments.filter(a => a.date === todayStr);
    const todayStats = {
        total: todayAppts.length,
        upcoming: todayAppts.filter(a => ['scheduled', 'confirmed'].includes(a.status)).length,
        inProgress: todayAppts.filter(a => a.status === 'in_progress').includes.length,
        completed: todayAppts.filter(a => a.status === 'completed').length,
    };

    return (
        <div className="space-y-6">
            {/* Toast */}
            {toast && (
                <div className={`fixed top-5 right-5 z-[100] px-5 py-3 rounded-xl shadow-2xl text-sm font-medium animate-toast-in ${
                    toast.type === 'success'
                        ? 'bg-green-500 text-white'
                        : 'bg-red-500 text-white'
                }`}>
                    <div className="flex items-center gap-2">
                        {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                        {toast.message}
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        {lang === 'ar' ? 'المواعيد' : 'Appointments'}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
                        {lang === 'ar'
                            ? `${todayStats.total} موعد اليوم • ${todayStats.upcoming} قادم`
                            : `${todayStats.total} appointment${todayStats.total !== 1 ? 's' : ''} today · ${todayStats.upcoming} upcoming`}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {/* View Toggle */}
                    <div className="flex items-center bg-gray-100 dark:bg-[#243047] rounded-xl p-1">
                        <button
                            onClick={() => setView('agenda')}
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                                view === 'agenda'
                                    ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                        >
                            <List className="w-4 h-4" />
                            <span className="hidden sm:inline">{lang === 'ar' ? 'قائمة' : 'Agenda'}</span>
                        </button>
                        <button
                            onClick={() => setView('calendar')}
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                                view === 'calendar'
                                    ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                        >
                            <CalendarIcon className="w-4 h-4" />
                            <span className="hidden sm:inline">{lang === 'ar' ? 'تقويم' : 'Calendar'}</span>
                        </button>
                    </div>

                    {/* New Appointment Button */}
                    <button
                        onClick={() => { setEditTarget(null); setIsNewModalOpen(true); }}
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl shadow-lg shadow-cyan-500/30 hover:shadow-xl hover:from-cyan-500 hover:to-blue-500 transition-all duration-300 font-medium"
                    >
                        <Plus className="w-5 h-5" />
                        <span className="hidden sm:inline">
                            {lang === 'ar' ? 'موعد جديد' : 'New Appointment'}
                        </span>
                    </button>
                </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 p-4">
                <div className="flex flex-col md:flex-row gap-3">
                    {/* Search */}
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder={lang === 'ar' ? 'بحث بالاسم أو الرقم...' : 'Search patient name or ID...'}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-[#243047] border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-gray-900 dark:text-white placeholder-gray-400 text-sm transition-all"
                        />
                    </div>

                    {/* Department Filter */}
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                        <select
                            value={departmentFilter}
                            onChange={e => setDepartmentFilter(e.target.value)}
                            className="pl-10 pr-8 py-2.5 rounded-xl bg-gray-50 dark:bg-[#243047] border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-gray-900 dark:text-white text-sm appearance-none cursor-pointer min-w-[180px] transition-all"
                        >
                            <option value="">{lang === 'ar' ? 'كل الأقسام' : 'All Departments'}</option>
                            {departments.map(d => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>

                    {/* Status Filter */}
                    <select
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value as AppointmentStatus | '')}
                        className="px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-[#243047] border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-gray-900 dark:text-white text-sm appearance-none cursor-pointer min-w-[150px] transition-all"
                    >
                        <option value="">{lang === 'ar' ? 'كل الحالات' : 'All Statuses'}</option>
                        {(Object.entries(STATUS_CONFIG) as [AppointmentStatus, typeof STATUS_CONFIG[AppointmentStatus]][]).map(
                            ([key, cfg]) => (
                                <option key={key} value={key}>{cfg.label}</option>
                            )
                        )}
                    </select>
                </div>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 p-12 flex flex-col items-center justify-center">
                    <Loader2 className="w-8 h-8 text-cyan-500 animate-spin mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">
                        {lang === 'ar' ? 'جاري تحميل المواعيد...' : 'Loading appointments...'}
                    </p>
                </div>
            )}

            {/* ═══ AGENDA / LIST VIEW ═══ */}
            {!loading && view === 'agenda' && (
                <div className="space-y-4">
                    {/* Week Navigation */}
                    <div className="flex items-center justify-between">
                        <button
                            onClick={() => navigateWeek(-1)}
                            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#2A3A5C] text-gray-600 dark:text-gray-300 transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <div className="flex items-center gap-2">
                            {weekDates.map((date, i) => {
                                const isToday = isSameDay(date, new Date());
                                const isSelected = isSameDay(date, selectedDate);
                                const hasAppts = filteredAppointments.some(a => a.date === fmt(date));
                                return (
                                    <button
                                        key={i}
                                        onClick={() => setSelectedDate(date)}
                                        className={`flex flex-col items-center px-3 py-2 rounded-xl transition-all duration-200 min-w-[52px] ${
                                            isSelected
                                                ? 'bg-gradient-to-b from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/30'
                                                : isToday
                                                    ? 'bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400 ring-1 ring-cyan-300 dark:ring-cyan-700'
                                                    : 'hover:bg-gray-100 dark:hover:bg-[#243047] text-gray-600 dark:text-gray-400'
                                        }`}
                                    >
                                        <span className="text-[10px] uppercase font-medium opacity-70">
                                            {DAYS[date.getDay()]}
                                        </span>
                                        <span className="text-lg font-bold">{date.getDate()}</span>
                                        {hasAppts && !isSelected && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 mt-0.5" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                        <button
                            onClick={() => navigateWeek(1)}
                            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#2A3A5C] text-gray-600 dark:text-gray-300 transition-colors"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Day's Appointments */}
                    {Object.keys(appointmentsByDate).length === 0 ? (
                        <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 p-12 flex flex-col items-center justify-center text-center">
                            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-100 to-blue-100 dark:from-cyan-900/30 dark:to-blue-900/30 flex items-center justify-center mb-4">
                                <CalendarIcon className="w-10 h-10 text-cyan-500 dark:text-cyan-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                                {lang === 'ar' ? 'لا توجد مواعيد' : 'No Appointments Found'}
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 max-w-sm">
                                {lang === 'ar'
                                    ? 'لا توجد مواعيد تطابق المعايير المحددة. جرب تغيير الفلاتر أو أنشئ موعداً جديداً.'
                                    : 'No appointments match your current filters. Try adjusting the filters or create a new one.'}
                            </p>
                            <button
                                onClick={() => { setEditTarget(null); setIsNewModalOpen(true); }}
                                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl shadow-lg shadow-cyan-500/30 hover:shadow-xl font-medium transition-all"
                            >
                                <Plus className="w-4 h-4" />
                                {lang === 'ar' ? 'إنشاء موعد' : 'Create Appointment'}
                            </button>
                        </div>
                    ) : (
                        Object.entries(appointmentsByDate).map(([dateStr, appts]) => {
                            const d = new Date(dateStr + 'T00:00');
                            const isToday = dateStr === todayStr;
                            return (
                                <div key={dateStr}>
                                    {/* Date header */}
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold ${
                                            isToday
                                                ? 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400'
                                                : 'bg-gray-100 dark:bg-[#243047] text-gray-600 dark:text-gray-300'
                                        }`}>
                                            <CalendarIcon className="w-3.5 h-3.5" />
                                            {isToday ? (lang === 'ar' ? 'اليوم' : 'Today') : ''}
                                            {d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                        </div>
                                        <span className="text-xs text-gray-400 dark:text-gray-500">
                                            {appts.length} {lang === 'ar' ? 'موعد' : `appointment${appts.length !== 1 ? 's' : ''}`}
                                        </span>
                                        <div className="flex-1 h-px bg-gray-200 dark:bg-[#2A3A5C]" />
                                    </div>

                                    {/* Cards grid */}
                                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
                                        {appts.map(a => (
                                            <AppointmentCard
                                                key={a.id}
                                                appointment={a}
                                                onClick={setSelectedAppointment}
                                            />
                                        ))}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            )}

            {/* ═══ CALENDAR VIEW ═══ */}
            {!loading && view === 'calendar' && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 overflow-hidden">
                    {/* Calendar header */}
                    <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                        <button
                            onClick={() => navigateMonth(-1)}
                            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#2A3A5C] text-gray-600 dark:text-gray-300 transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                            {MONTHS[calendarMonth]} {calendarYear}
                        </h2>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => {
                                    setCalendarMonth(new Date().getMonth());
                                    setCalendarYear(new Date().getFullYear());
                                }}
                                className="px-3 py-1.5 text-xs font-medium text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg hover:bg-cyan-100 dark:hover:bg-cyan-900/30 transition-colors"
                            >
                                {lang === 'ar' ? 'اليوم' : 'Today'}
                            </button>
                            <button
                                onClick={() => navigateMonth(1)}
                                className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#2A3A5C] text-gray-600 dark:text-gray-300 transition-colors"
                            >
                                <ChevronRight className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Day headers */}
                    <div className="grid grid-cols-7 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                        {DAYS.map(day => (
                            <div
                                key={day}
                                className="py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    {/* Calendar grid */}
                    <div className="grid grid-cols-7">
                        {calendarDays.map(({ date, isCurrentMonth }, i) => {
                            const dayAppts = getAppointmentsForDay(date);
                            const isToday = isSameDay(date, new Date());
                            return (
                                <div
                                    key={i}
                                    className={`min-h-[100px] p-1.5 border-b border-r border-gray-100 dark:border-[#2A3A5C]/50/50 transition-colors ${
                                        isCurrentMonth
                                            ? 'bg-white dark:bg-[#1F2940]'
                                            : 'bg-gray-50/50 dark:bg-[#1F2940]/50'
                                    } ${isToday ? 'bg-cyan-50/30 dark:bg-cyan-900/10' : ''}`}
                                >
                                    {/* Day number */}
                                    <div className="flex items-center justify-between mb-1 px-1">
                                        <span
                                            className={`text-sm font-medium ${
                                                isToday
                                                    ? 'w-7 h-7 rounded-full bg-cyan-500 text-white flex items-center justify-center'
                                                    : isCurrentMonth
                                                        ? 'text-gray-800 dark:text-gray-200'
                                                        : 'text-gray-400 dark:text-gray-600'
                                            }`}
                                        >
                                            {date.getDate()}
                                        </span>
                                        {dayAppts.length > 0 && (
                                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-[#2A3A5C] text-gray-500 dark:text-gray-400 font-semibold">
                                                {dayAppts.length}
                                            </span>
                                        )}
                                    </div>

                                    {/* Appointment pills */}
                                    <div className="space-y-0.5">
                                        {dayAppts.slice(0, 3).map(a => (
                                            <AppointmentCard
                                                key={a.id}
                                                appointment={a}
                                                onClick={setSelectedAppointment}
                                                compact
                                            />
                                        ))}
                                        {dayAppts.length > 3 && (
                                            <button
                                                onClick={() => {
                                                    setSelectedDate(date);
                                                    setView('agenda');
                                                }}
                                                className="w-full text-center text-[10px] text-cyan-600 dark:text-cyan-400 font-medium hover:underline py-0.5"
                                            >
                                                +{dayAppts.length - 3} more
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Modals & Panels ── */}
            <DetailPanel
                appointment={selectedAppointment}
                onClose={() => setSelectedAppointment(null)}
                onStatusChange={handleStatusChange}
                onGenerateLabOrder={handleGenerateLabOrder}
                onDelete={handleDelete}
                onViewChart={(id, name) => {
                    setChartPatient({ id, name });
                    setSelectedAppointment(null);
                }}
                onEdit={(appointment) => {
                    setEditTarget(appointment);
                    setIsNewModalOpen(true);
                    setSelectedAppointment(null);
                }}
            />

            <NewAppointmentModal
                isOpen={isNewModalOpen}
                onClose={() => { setIsNewModalOpen(false); setEditTarget(null); }}
                onCreated={() => { fetchAppointments(); setEditTarget(null); }}
                defaultDate={view === 'agenda' ? fmt(selectedDate) : undefined}
                editTarget={editTarget}
            />

            {/* Visit Notes Drawer */}
            <MedicalRecordsDrawer
                patientId={chartPatient?.id ?? 0}
                patientName={chartPatient?.name ?? ''}
                isOpen={!!chartPatient}
                onClose={() => setChartPatient(null)}
            />
        </div>
    );
};

export default AppointmentsPage;
