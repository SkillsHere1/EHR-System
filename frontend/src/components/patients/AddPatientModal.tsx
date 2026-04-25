import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, HeartPulse, User, Phone, CreditCard, AlertTriangle, Loader2 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { patientsAPI, type CreatePatientRequest } from '../../api/patients';

// Validation schema
const patientSchema = z.object({
    national_id: z.string().min(1, 'required'),
    first_name: z.string().min(1, 'required'),
    last_name: z.string().min(1, 'required'),
    date_of_birth: z.string().min(1, 'required'),
    gender: z.enum(['M', 'F']),
    phone_number: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    address: z.string().optional(),
    blood_type: z.string().optional(),
    allergies: z.string().optional(),
    chronic_conditions: z.string().optional(),
    smoking: z.string().optional(),
    alcohol_consumption: z.string().optional(),
    emergency_contact_name: z.string().optional(),
    emergency_contact_phone: z.string().optional(),
});

type PatientFormData = z.infer<typeof patientSchema>;

interface AddPatientModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    patientId?: number | null;
}

const AddPatientModal = ({ isOpen, onClose, onSuccess, patientId }: AddPatientModalProps) => {
    const { lang } = useLanguage();
    const isAr = lang === 'ar';
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors: formErrors },
    } = useForm<PatientFormData>({
        resolver: zodResolver(patientSchema),
        defaultValues: {
            gender: 'M',
        },
    });

    // Fetch patient details when editing
    useEffect(() => {
        if (isOpen) {
            setError(null);

            if (patientId) {
                const fetchPatient = async () => {
                    try {
                        setIsLoading(true);
                        const data = await patientsAPI.getById(patientId);
                        reset({
                            national_id: data.national_id,
                            first_name: data.first_name,
                            last_name: data.last_name,
                            date_of_birth: data.date_of_birth,
                            gender: data.gender,
                            phone_number: data.phone_number || '',
                            email: data.email || '',
                            address: data.address || '',
                            blood_type: data.blood_type || '',
                            allergies: data.allergies || '',
                            chronic_conditions: data.chronic_conditions || '',
                            smoking: data.smoking || '',
                            alcohol_consumption: data.alcohol_consumption || '',
                            emergency_contact_name: data.emergency_contact_name || '',
                            emergency_contact_phone: data.emergency_contact_phone || '',
                        });
                    } catch (err) {
                        setError(isAr ? 'فشل تحميل بيانات المريض' : 'Failed to load patient details');
                        console.error(err);
                    } finally {
                        setIsLoading(false);
                    }
                };
                fetchPatient();
            } else {
                reset({
                    national_id: '',
                    first_name: '',
                    last_name: '',
                    date_of_birth: '',
                    gender: 'M',
                    phone_number: '',
                    email: '',
                    address: '',
                    blood_type: '',
                    allergies: '',
                    chronic_conditions: '',
                    smoking: '',
                    alcohol_consumption: '',
                    emergency_contact_name: '',
                    emergency_contact_phone: ''
                });
            }
        }
    }, [isOpen, patientId, reset, isAr]);

    const onSubmit = async (data: PatientFormData) => {
        setIsLoading(true);
        setError(null);
        try {
            const cleanData: CreatePatientRequest = {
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

            if (patientId) {
                await patientsAPI.update(patientId, cleanData);
            } else {
                await patientsAPI.create(cleanData);
            }

            reset();
            onSuccess();
            onClose();
        } catch (err: any) {
            console.error(err);
            if (err.response?.data) {
                const data = err.response.data;
                if (data.national_id) {
                    setError(isAr ? 'الرقم الوطني مسجل مسبقاً' : 'A patient with this National ID already exists.');
                    return;
                }
                if (data.email) {
                    setError(isAr ? 'البريد الإلكتروني مستخدم' : 'This email is already in use.');
                    return;
                }
                if (data.message) {
                    setError(data.message);
                    return;
                }
            }
            setError(patientId
                ? (isAr ? 'فشل تعديل بيانات المريض' : 'Failed to update patient')
                : (isAr ? 'فشل إضافة المريض' : 'Failed to add patient')
            );
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    const inputCls = 'w-full px-4 py-2.5 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all text-sm';
    const labelCls = 'block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

            {/* modal */}
            <div className="relative w-full max-w-2xl bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl overflow-hidden
                            max-h-[90vh] flex flex-col animate-[fadeScale_0.2s_ease-out]">

                {/* header */}
                <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-[#1A2235] border-b border-gray-200 dark:border-[#2A3A5C]/50">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                        {patientId ? (isAr ? 'تعديل بيانات المريض' : 'Edit Patient') : (isAr ? 'إضافة مريض جديد' : 'Add New Patient')}
                    </h2>
                    <button onClick={onClose} className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-8 overflow-y-auto flex-1">
                    {error && (
                        <div className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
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
                        <button type="submit" disabled={isLoading}
                            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30 disabled:opacity-50 transition-all">
                            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            {patientId ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : (isAr ? 'حفظ المريض' : 'Save Patient')}
                        </button>
                        <button type="button" onClick={onClose}
                            className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors font-medium">
                            {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                    </div>
                </form>
            </div>

            {/* ─── animations via inline style tag ────────── */}
            <style>{`
                @keyframes fadeScale {
                    from { transform: scale(.95); opacity: 0; }
                    to   { transform: scale(1);   opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default AddPatientModal;
