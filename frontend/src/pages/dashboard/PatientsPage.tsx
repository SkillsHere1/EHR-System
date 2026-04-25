import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    Users, Plus, Search, Edit, Trash2, Phone, Loader2,
    AlertTriangle, X, User, Mail,
    CreditCard, Activity, RefreshCw, ChevronUp, ChevronDown,
    HeartPulse, ClipboardList,
} from 'lucide-react';
import { patientsAPI, type PatientListItem, type CreatePatientRequest } from '../../api/patients';
import MedicalRecordsDrawer from '../../components/patients/MedicalRecordsDrawer';

/* ─── validation schema ──────────────────────────────────────── */
const patientSchema = z.object({
    national_id:  z.string().min(1, 'National ID is required'),
    first_name:   z.string().min(1, 'First name is required'),
    last_name:    z.string().min(1, 'Last name is required'),
    date_of_birth: z.string().min(1, 'Date of birth is required'),
    gender:       z.enum(['M', 'F']),
    phone_number: z.string().optional(),
    email:        z.string().email('Invalid email').optional().or(z.literal('')),
    address:      z.string().optional(),
    blood_type:   z.string().optional(),
    allergies:    z.string().optional(),
    chronic_conditions:      z.string().optional(),
    smoking:      z.string().optional(),
    alcohol_consumption: z.string().optional(),
    emergency_contact_name:  z.string().optional(),
    emergency_contact_phone: z.string().optional(),
});
type PatientFormData = z.infer<typeof patientSchema>;

/* ─── sort helpers ───────────────────────────────────────────── */
type SortKey = 'full_name' | 'date_of_birth' | 'gender' | 'national_id';
type SortDir = 'asc' | 'desc';

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   PATIENTS PAGE
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
const PatientsPage = () => {
    const { lang } = useLanguage();
    const isAr = lang === 'ar';

    /* ── list state ────────────────────────────────────────────── */
    const [patients, setPatients] = useState<PatientListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError]     = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('full_name');
    const [sortDir, setSortDir] = useState<SortDir>('asc');

    /* ── add / edit panel ──────────────────────────────────────── */
    const [showPanel, setShowPanel] = useState(false);
    const [editId, setEditId]       = useState<number | null>(null);
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError]     = useState<string | null>(null);

    /* ── archive modal ─────────────────────────────────────────── */
    const [archiveTarget, setArchiveTarget] = useState<PatientListItem | null>(null);
    const [archiving, setArchiving] = useState(false);

    /* ── visit notes drawer ────────────────────────────────── */
    const [visitNotesPatient, setVisitNotesPatient] = useState<PatientListItem | null>(null);

    /* ── form ──────────────────────────────────────────────────── */
    const { register, handleSubmit, reset, formState: { errors: formErrors } } = useForm<PatientFormData>({
        resolver: zodResolver(patientSchema),
        defaultValues: { gender: 'M' },
    });

    /* ── fetch ─────────────────────────────────────────────────── */
    useEffect(() => { fetchPatients(); }, []);

    const fetchPatients = async () => {
        try {
            setLoading(true); setError(null);
            const data = await patientsAPI.getAll();
            setPatients(Array.isArray(data) ? data : []);
        } catch {
            setError(isAr ? 'فشل تحميل قائمة المرضى' : 'Failed to load patients.');
            setPatients([]);
        } finally { setLoading(false); }
    };

    /* ── panel open / close ────────────────────────────────────── */
    const openAdd = () => {
        setEditId(null);
        setFormError(null);
        reset({ national_id: '', first_name: '', last_name: '', date_of_birth: '',
                gender: 'M', phone_number: '', email: '', address: '',
                blood_type: '', allergies: '', chronic_conditions: '',
                smoking: '', alcohol_consumption: '',
                emergency_contact_name: '', emergency_contact_phone: '' });
        setShowPanel(true);
    };

    const openEdit = async (id: number) => {
        try {
            setEditId(id); setFormError(null); setFormLoading(true); setShowPanel(true);
            const p = await patientsAPI.getById(id);
            reset({
                national_id: p.national_id, first_name: p.first_name, last_name: p.last_name,
                date_of_birth: p.date_of_birth, gender: p.gender,
                phone_number: p.phone_number || '', email: p.email || '',
                address: p.address || '', blood_type: p.blood_type || '',
                allergies: p.allergies || '', chronic_conditions: p.chronic_conditions || '',
                smoking: p.smoking || '', alcohol_consumption: p.alcohol_consumption || '',
                emergency_contact_name: p.emergency_contact_name || '',
                emergency_contact_phone: p.emergency_contact_phone || '',
            });
        } catch { setFormError('Failed to load patient details'); }
        finally { setFormLoading(false); }
    };

    const closePanel = () => { setShowPanel(false); setEditId(null); };

    /* ── submit form ───────────────────────────────────────────── */
    const onSubmit = async (data: PatientFormData) => {
        setFormLoading(true); setFormError(null);
        try {
            const clean: CreatePatientRequest = {
                ...data,
                email: data.email || undefined,
                phone_number: data.phone_number || undefined,
                address: data.address || undefined,
                blood_type: data.blood_type || undefined,
                allergies: data.allergies || undefined,
                chronic_conditions: data.chronic_conditions || undefined,
                smoking: data.smoking || undefined,
                alcohol_consumption: data.alcohol_consumption || undefined,
                emergency_contact_name: data.emergency_contact_name || undefined,
                emergency_contact_phone: data.emergency_contact_phone || undefined,
            };
            if (editId) { await patientsAPI.update(editId, clean); }
            else        { await patientsAPI.create(clean); }
            closePanel();
            fetchPatients();
        } catch (err: any) {
            const d = err?.response?.data;
            if (d?.national_id) setFormError(isAr ? 'الرقم الوطني مسجل مسبقاً' : 'A patient with this National ID already exists.');
            else if (d?.email)  setFormError(isAr ? 'البريد الإلكتروني مستخدم' : 'This email is already in use.');
            else setFormError(editId ? 'Failed to update patient' : 'Failed to add patient');
        } finally { setFormLoading(false); }
    };

    /* ── archive ───────────────────────────────────────────────── */
    const confirmArchive = async () => {
        if (!archiveTarget) return;
        setArchiving(true);
        try {
            await patientsAPI.delete(archiveTarget.id);
            setPatients(prev => prev.filter(p => p.id !== archiveTarget.id));
            setArchiveTarget(null);
        } catch { alert(isAr ? 'فشل أرشفة المريض' : 'Failed to archive patient'); }
        finally { setArchiving(false); }
    };

    /* ── sort / filter ─────────────────────────────────────────── */
    const toggleSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir('asc'); }
    };

    const filtered = useMemo(() => {
        let list = [...patients];
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(p =>
                (p.full_name && p.full_name.toLowerCase().includes(q)) ||
                (p.national_id && p.national_id.toLowerCase().includes(q)) ||
                (p.phone_number && p.phone_number.includes(q)) ||
                (p.email && p.email.toLowerCase().includes(q))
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
    }, [patients, searchQuery, sortKey, sortDir]);

    /* ── helpers ───────────────────────────────────────────────── */
    const mrn = (id: number) => `MRN-${String(id).padStart(5, '0')}`;
    const fmtDob = (d: string) => {
        if (!d) return '—';
        try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
        catch { return d; }
    };

    const SortIcon = ({ col }: { col: SortKey }) => {
        if (sortKey !== col) return <ChevronUp className="w-3.5 h-3.5 opacity-0 group-hover:opacity-30 transition-opacity" />;
        return sortDir === 'asc'
            ? <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
            : <ChevronDown className="w-3.5 h-3.5 text-cyan-400" />;
    };

    const inputCls = 'w-full px-4 py-2.5 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all text-sm';
    const labelCls = 'block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider';

    /* ━━━━━━ RENDER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
    return (
        <div className="space-y-6 min-h-[calc(100vh-6rem)]">

            {/* ─── HEADER ─────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center">
                            <Users className="w-5 h-5 text-cyan-400" />
                        </div>
                        {isAr ? 'إدارة المرضى' : 'Patient Management'}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
                        {loading ? (isAr ? 'جاري التحميل…' : 'Loading…')
                         : error ? (isAr ? 'خطأ' : 'Error')
                         : isAr ? `${patients.length} مريض مسجّل` : `${patients.length} registered patient${patients.length !== 1 ? 's' : ''}`}
                    </p>
                </div>
                <button onClick={openAdd}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm text-white
                               bg-gradient-to-r from-cyan-500 to-blue-600
                               shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40
                               hover:from-cyan-400 hover:to-blue-500
                               active:scale-[.97] transition-all duration-200">
                    <Plus className="w-4.5 h-4.5" />
                    {isAr ? 'إضافة مريض' : 'Add Patient'}
                </button>
            </div>

            {/* ─── STATS BAR ──────────────────────────────── */}
            {!loading && !error && patients.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { label: isAr ? 'إجمالي المرضى' : 'Total Patients',    value: patients.length, icon: Users,    gradient: 'from-cyan-500/10 to-cyan-600/10',   text: 'text-cyan-400' },
                        { label: isAr ? 'نشط'           : 'Active',             value: patients.length, icon: Activity, gradient: 'from-emerald-500/10 to-emerald-600/10', text: 'text-emerald-400' },
                        { label: isAr ? 'ذكور'          : 'Male',               value: patients.filter(p => p.gender === 'M').length, icon: User, gradient: 'from-blue-500/10 to-blue-600/10', text: 'text-blue-400' },
                        { label: isAr ? 'إناث'          : 'Female',             value: patients.filter(p => p.gender === 'F').length, icon: User, gradient: 'from-pink-500/10 to-pink-600/10', text: 'text-pink-400' },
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
            )}

            {/* ─── LOADING ────────────────────────────────── */}
            {loading && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 overflow-hidden">
                    <div className="p-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                        <div className="h-10 w-72 bg-[#2A3A5C] rounded-lg animate-pulse" />
                    </div>
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-gray-200 dark:border-[#2A3A5C]/30 last:border-0">
                            <div className="w-9 h-9 rounded-full bg-[#2A3A5C] animate-pulse" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-40 bg-[#2A3A5C] rounded animate-pulse" />
                                <div className="h-3 w-24 bg-[#2A3A5C] rounded animate-pulse" />
                            </div>
                            <div className="h-5 w-16 bg-[#2A3A5C] rounded-full animate-pulse" />
                        </div>
                    ))}
                </div>
            )}

            {/* ─── ERROR ──────────────────────────────────── */}
            {!loading && error && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-red-500/30 p-12 flex flex-col items-center text-center">
                    <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
                        <AlertTriangle className="w-8 h-8 text-red-400" />
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 mb-6">{error}</p>
                    <button onClick={fetchPatients}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2A3A5C] text-gray-700 dark:text-gray-300 hover:bg-[#344663] transition-colors text-sm font-medium">
                        <RefreshCw className="w-4 h-4" /> {isAr ? 'إعادة المحاولة' : 'Try Again'}
                    </button>
                </div>
            )}

            {/* ─── EMPTY STATE ────────────────────────────── */}
            {!loading && !error && patients.length === 0 && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 p-16 flex flex-col items-center text-center">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500/10 to-blue-600/10 flex items-center justify-center mb-6 ring-1 ring-cyan-500/20">
                        <Users className="w-12 h-12 text-cyan-400/70" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">{isAr ? 'لا يوجد مرضى بعد' : 'No Patients Yet'}</h2>
                    <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-md text-sm leading-relaxed">
                        {isAr
                            ? 'ابدأ بإضافة أول مريض لإدارة السجلات الطبية الإلكترونية.'
                            : 'Get started by adding your first patient record. All patient data will be securely stored and easily accessible.'}
                    </p>
                    <button onClick={openAdd}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transition-all">
                        <Plus className="w-5 h-5" /> {isAr ? 'إضافة أول مريض' : 'Add Your First Patient'}
                    </button>
                </div>
            )}

            {/* ─── DATA TABLE ─────────────────────────────── */}
            {!loading && !error && patients.length > 0 && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 overflow-hidden">

                    {/* search bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 dark:text-gray-500" />
                            <input type="text" value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder={isAr ? 'بحث بالاسم، الرقم الوطني…' : 'Search by name, MRN, national ID…'}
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
                                    <th className="px-6 py-3 font-semibold">MRN</th>
                                    <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('full_name')}>
                                        <span className="inline-flex items-center gap-1">{isAr ? 'اسم المريض' : 'Patient Name'} <SortIcon col="full_name" /></span>
                                    </th>
                                    <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('date_of_birth')}>
                                        <span className="inline-flex items-center gap-1">{isAr ? 'تاريخ الميلاد' : 'DOB'} <SortIcon col="date_of_birth" /></span>
                                    </th>
                                    <th className="px-6 py-3 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('gender')}>
                                        <span className="inline-flex items-center gap-1">{isAr ? 'الجنس' : 'Gender'} <SortIcon col="gender" /></span>
                                    </th>
                                    <th className="px-6 py-3 font-semibold">{isAr ? 'التواصل' : 'Contact'}</th>
                                    <th className="px-6 py-3 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                                    <th className="px-6 py-3 font-semibold text-right">{isAr ? 'إجراءات' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-[#2A3A5C]/30">
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center">
                                            <Search className="w-8 h-8 mx-auto mb-3 text-gray-600" />
                                            <p className="text-gray-500 dark:text-gray-400">{isAr ? 'لا توجد نتائج مطابقة' : 'No matching patients found'}</p>
                                        </td>
                                    </tr>
                                ) : filtered.map(patient => (
                                    <tr key={patient.id}
                                        className="hover:bg-gray-50 dark:hover:bg-[#243047] transition-colors duration-150 cursor-default">
                                        {/* MRN */}
                                        <td className="px-6 py-4 font-mono text-cyan-400/80 text-xs">{mrn(patient.id)}</td>

                                        {/* Name */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-semibold text-xs shrink-0">
                                                    {(patient.full_name || '?').charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900 dark:text-white">{patient.full_name}</p>
                                                    <p className="text-xs text-gray-400 dark:text-gray-500">{patient.national_id}</p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* DOB */}
                                        <td className="px-6 py-4 text-gray-700 dark:text-gray-300 text-xs">{fmtDob(patient.date_of_birth)}</td>

                                        {/* Gender */}
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium
                                                ${patient.gender === 'M'
                                                    ? 'bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20'
                                                    : 'bg-pink-500/10 text-pink-400 ring-1 ring-pink-500/20'}`}>
                                                {patient.gender === 'M' ? (isAr ? 'ذكر' : 'Male') : (isAr ? 'أنثى' : 'Female')}
                                            </span>
                                        </td>

                                        {/* Contact */}
                                        <td className="px-6 py-4">
                                            {patient.phone_number ? (
                                                <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 text-xs">
                                                    <Phone className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                                    {patient.phone_number}
                                                </div>
                                            ) : patient.email ? (
                                                <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 text-xs">
                                                    <Mail className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                                    <span className="truncate max-w-[140px]">{patient.email}</span>
                                                </div>
                                            ) : (
                                                <span className="text-gray-600 text-xs">—</span>
                                            )}
                                        </td>

                                        {/* Status */}
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                                {isAr ? 'نشط' : 'Active'}
                                            </span>
                                        </td>

                                        {/* Actions */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-end gap-1">
                                                <button onClick={() => setVisitNotesPatient(patient)}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-violet-400 hover:bg-violet-500/10 transition-all"
                                                    title={isAr ? 'ملاحظات الزيارة' : 'Visit Notes'}>
                                                    <ClipboardList className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => openEdit(patient.id)}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all"
                                                    title={isAr ? 'تعديل' : 'Edit'}>
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => setArchiveTarget(patient)}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                                                    title={isAr ? 'أرشفة' : 'Archive'}>
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               ADD / EDIT  SLIDE-OUT PANEL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {showPanel && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* backdrop */}
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closePanel} />

                    {/* modal */}
                    <div className="relative w-full max-w-2xl bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl overflow-hidden
                                    max-h-[90vh] flex flex-col animate-[fadeScale_0.2s_ease-out]">

                        {/* header */}
                        <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-[#1A2235] border-b border-gray-200 dark:border-[#2A3A5C]/50">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                {editId ? (isAr ? 'تعديل بيانات المريض' : 'Edit Patient') : (isAr ? 'إضافة مريض جديد' : 'Add New Patient')}
                            </h2>
                            <button onClick={closePanel} className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-8 overflow-y-auto flex-1">
                            {formError && (
                                <div className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {formError}
                                </div>
                            )}

                            {/* ── Section: Demographics ───── */}
                            <section>
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                                        <User className="w-3.5 h-3.5 text-cyan-400" />
                                    </div>
                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white tracking-wide">{isAr ? 'المعلومات الشخصية' : 'Demographics'}</h3>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelCls}>{isAr ? 'الاسم الأول' : 'First Name'} *</label>
                                        <input {...register('first_name')} className={inputCls} placeholder="John" />
                                        {formErrors.first_name && <p className="mt-1 text-xs text-red-400">{formErrors.first_name.message}</p>}
                                    </div>
                                    <div>
                                        <label className={labelCls}>{isAr ? 'اسم العائلة' : 'Last Name'} *</label>
                                        <input {...register('last_name')} className={inputCls} placeholder="Doe" />
                                        {formErrors.last_name && <p className="mt-1 text-xs text-red-400">{formErrors.last_name.message}</p>}
                                    </div>
                                    <div>
                                        <label className={labelCls}>{isAr ? 'تاريخ الميلاد' : 'Date of Birth'} *</label>
                                        <input type="date" {...register('date_of_birth')} className={inputCls} />
                                        {formErrors.date_of_birth && <p className="mt-1 text-xs text-red-400">{formErrors.date_of_birth.message}</p>}
                                    </div>
                                    <div>
                                        <label className={labelCls}>{isAr ? 'الجنس' : 'Gender'} *</label>
                                        <select {...register('gender')} className={inputCls}>
                                            <option value="M">{isAr ? 'ذكر' : 'Male'}</option>
                                            <option value="F">{isAr ? 'أنثى' : 'Female'}</option>
                                        </select>
                                    </div>
                                    <div className="col-span-2">
                                        <label className={labelCls}>{isAr ? 'فصيلة الدم' : 'Blood Type'}</label>
                                        <select {...register('blood_type')} className={inputCls}>
                                            <option value="">{isAr ? '— اختر —' : '— Select —'}</option>
                                            {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(bt => <option key={bt} value={bt}>{bt}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </section>

                            {/* ── Section: Contact Details ── */}
                            <section>
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                        <Phone className="w-3.5 h-3.5 text-blue-400" />
                                    </div>
                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white tracking-wide">{isAr ? 'معلومات الاتصال' : 'Contact Details'}</h3>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelCls}>{isAr ? 'رقم الهاتف' : 'Phone'}</label>
                                        <input type="tel" {...register('phone_number')} className={inputCls} placeholder="+964 XXX XXX XXXX" />
                                    </div>
                                    <div>
                                        <label className={labelCls}>{isAr ? 'البريد الإلكتروني' : 'Email'}</label>
                                        <input type="email" {...register('email')} className={inputCls} placeholder="patient@email.com" />
                                        {formErrors.email && <p className="mt-1 text-xs text-red-400">{formErrors.email.message}</p>}
                                    </div>
                                    <div className="col-span-2">
                                        <label className={labelCls}>{isAr ? 'العنوان' : 'Address'}</label>
                                        <input {...register('address')} className={inputCls} placeholder={isAr ? 'بغداد، العراق' : 'Baghdad, Iraq'} />
                                    </div>
                                    <div>
                                        <label className={labelCls}>{isAr ? 'جهة اتصال الطوارئ' : 'Emergency Contact'}</label>
                                        <input {...register('emergency_contact_name')} className={inputCls} placeholder={isAr ? 'الاسم' : 'Contact name'} />
                                    </div>
                                    <div>
                                        <label className={labelCls}>{isAr ? 'هاتف الطوارئ' : 'Emergency Phone'}</label>
                                        <input type="tel" {...register('emergency_contact_phone')} className={inputCls} placeholder="+964 XXX" />
                                    </div>
                                </div>
                            </section>

                            {/* ── Section: Medical Information ── */}
                            <section>
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-7 h-7 rounded-lg bg-rose-500/10 flex items-center justify-center">
                                        <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                                    </div>
                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white tracking-wide">{isAr ? 'المعلومات الطبية' : 'Medical Information'}</h3>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelCls}>{isAr ? 'التدخين' : 'Smoking Status'}</label>
                                        <select {...register('smoking')} className={inputCls}>
                                            <option value="">{isAr ? '— اختر —' : '— Select —'}</option>
                                            <option value="non_smoker">{isAr ? 'غير مدخن' : 'Non-smoker'}</option>
                                            <option value="former">{isAr ? 'مدخن سابق' : 'Former smoker'}</option>
                                            <option value="current">{isAr ? 'مدخن حالي' : 'Current smoker'}</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className={labelCls}>{isAr ? 'استهلاك الكحول' : 'Alcohol Consumption'}</label>
                                        <select {...register('alcohol_consumption')} className={inputCls}>
                                            <option value="">{isAr ? '— اختر —' : '— Select —'}</option>
                                            <option value="none">{isAr ? 'لا يوجد' : 'None'}</option>
                                            <option value="occasional">{isAr ? 'أحياناً' : 'Occasional'}</option>
                                            <option value="moderate">{isAr ? 'معتدل' : 'Moderate'}</option>
                                            <option value="heavy">{isAr ? 'كثير' : 'Heavy'}</option>
                                        </select>
                                    </div>
                                    <div className="col-span-2">
                                        <label className={labelCls}>{isAr ? 'الحساسيات' : 'Allergies'}</label>
                                        <textarea {...register('allergies')} rows={2} className={inputCls + ' resize-none'}
                                            placeholder={isAr ? 'مثال: بنسلين، فول سوداني…' : 'e.g. Penicillin, Peanuts…'} />
                                    </div>
                                    <div className="col-span-2">
                                        <label className={labelCls}>{isAr ? 'الأمراض المزمنة' : 'Chronic Diseases'}</label>
                                        <textarea {...register('chronic_conditions')} rows={2} className={inputCls + ' resize-none'}
                                            placeholder={isAr ? 'مثال: سكري، ضغط الدم…' : 'e.g. Diabetes, Hypertension…'} />
                                    </div>
                                </div>
                            </section>

                            {/* ── Section: Identifiers ────── */}
                            <section>
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
                                        <CreditCard className="w-3.5 h-3.5 text-violet-400" />
                                    </div>
                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white tracking-wide">{isAr ? 'المعرّفات' : 'Identifiers'}</h3>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <label className={labelCls}>{isAr ? 'الرقم الوطني' : 'National ID'} *</label>
                                        <input {...register('national_id')} className={inputCls} placeholder="e.g. 12345678901234" />
                                        {formErrors.national_id && <p className="mt-1 text-xs text-red-400">{formErrors.national_id.message}</p>}
                                    </div>
                                </div>
                            </section>

                            {/* ── Actions ────────────────── */}
                            <div className="flex items-center gap-4 pt-4 border-t border-gray-200 dark:border-[#2A3A5C]/50">
                                <button type="submit" disabled={formLoading}
                                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30 disabled:opacity-50 transition-all">
                                    {formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                    {editId ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : (isAr ? 'حفظ المريض' : 'Save Patient')}
                                </button>
                                <button type="button" onClick={closePanel}
                                    className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors font-medium">
                                    {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               ARCHIVE CONFIRMATION MODAL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {archiveTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setArchiveTarget(null)} />
                    <div className="relative bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl max-w-md w-full p-0 overflow-hidden
                                    animate-[fadeScale_0.2s_ease-out]">
                        {/* top accent line */}
                        <div className="h-1 bg-gradient-to-r from-red-500 to-orange-500" />

                        <div className="p-6 text-center">
                            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4 ring-1 ring-red-500/20">
                                <AlertTriangle className="w-8 h-8 text-red-400" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                                {isAr ? 'تأكيد الأرشفة' : 'Confirm Archival'}
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed mb-1">
                                {isAr
                                    ? 'هل أنت متأكد من أرشفة سجل هذا المريض؟'
                                    : 'Are you sure you want to archive this patient record?'}
                            </p>
                            <p className="text-gray-400 dark:text-gray-500 text-xs mb-6">
                                {isAr
                                    ? 'سيؤدي هذا الإجراء إلى إخفاء المريض من القوائم النشطة.'
                                    : 'This action will hide the patient from active lists.'}
                            </p>

                            {/* patient being archived */}
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] mb-6">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
                                    {archiveTarget.full_name.charAt(0).toUpperCase()}
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">{archiveTarget.full_name}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">{mrn(archiveTarget.id)} · {archiveTarget.national_id}</p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button onClick={() => setArchiveTarget(null)}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#2A3A5C] hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                                    {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                                <button onClick={confirmArchive} disabled={archiving}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 transition-colors shadow-lg shadow-red-600/20">
                                    {archiving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                    {isAr ? 'أرشفة السجل' : 'Archive Record'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── VISIT NOTES DRAWER ─────────────────────── */}
            <MedicalRecordsDrawer
                patientId={visitNotesPatient?.id ?? 0}
                patientName={visitNotesPatient?.full_name ?? ''}
                isOpen={!!visitNotesPatient}
                onClose={() => setVisitNotesPatient(null)}
            />

            {/* ─── animations via inline style tag ────────── */}
            <style>{`
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to   { transform: translateX(0);    opacity: 1; }
                }
                @keyframes fadeScale {
                    from { transform: scale(.95); opacity: 0; }
                    to   { transform: scale(1);   opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default PatientsPage;
