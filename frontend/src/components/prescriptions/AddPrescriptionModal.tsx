import { useState, useEffect } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Pill, Plus, X, User, Loader2 } from 'lucide-react';
import { patientsAPI, type PatientListItem } from '../../api/patients';

interface AddPrescriptionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (prescription?: any) => void;
    editTarget?: any;
}

const AddPrescriptionModal = ({ isOpen, onClose, onSuccess, editTarget }: AddPrescriptionModalProps) => {
    const { lang } = useLanguage();
    const isAr = lang === 'ar';

    const [addForm, setAddForm] = useState({ patientSearch: '', medication: '', dosage: '', frequency: '', instructions: '' });
    const [addLoading, setAddLoading] = useState(false);
    const [patientResults, setPatientResults] = useState<PatientListItem[]>([]);
    const [patientSearching, setPatientSearching] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<PatientListItem | null>(null);

    // Reset or populate on open
    useEffect(() => {
        if (isOpen) {
            if (editTarget) {
                setAddForm({
                    patientSearch: editTarget.patientName || '',
                    medication: editTarget.medication || '',
                    dosage: editTarget.dosage || '',
                    frequency: editTarget.frequency && editTarget.frequency !== 'As directed' ? editTarget.frequency : '',
                    instructions: editTarget.instructions || ''
                });
                if (editTarget.patientId) {
                    setSelectedPatient({ id: editTarget.patientId, full_name: editTarget.patientName, national_id: '' } as PatientListItem);
                }
            } else {
                setAddForm({ patientSearch: '', medication: '', dosage: '', frequency: '', instructions: '' });
                setSelectedPatient(null);
            }
            setPatientResults([]);
        }
    }, [isOpen, editTarget]);

    let searchTimeout: ReturnType<typeof setTimeout> | null = null;
    const handlePatientSearch = (value: string) => {
        setAddForm(f => ({ ...f, patientSearch: value }));
        setSelectedPatient(null);
        if (searchTimeout) clearTimeout(searchTimeout);
        if (value.trim().length < 2) { setPatientResults([]); return; }
        
        searchTimeout = setTimeout(async () => {
            try {
                setPatientSearching(true);
                const results = await patientsAPI.search(value);
                setPatientResults(results);
            } catch {
                setPatientResults([]);
            } finally {
                setPatientSearching(false);
            }
        }, 350);
    };

    const handleAddSubmit = async () => {
        if (!addForm.medication.trim() || !addForm.dosage.trim() || !selectedPatient) return;
        setAddLoading(true);

        try {
            const { prescriptionsAPI } = await import('../../api/prescriptions');
            let result;
            if (editTarget) {
                result = await prescriptionsAPI.update(editTarget.id, {
                    patient: selectedPatient.id,
                    medication_name: addForm.medication,
                    dosage: addForm.dosage,
                    frequency: addForm.frequency || undefined,
                    instructions: addForm.instructions || undefined,
                });
            } else {
                result = await prescriptionsAPI.create({
                    patient: selectedPatient.id,
                    medication_name: addForm.medication,
                    dosage: addForm.dosage,
                    frequency: addForm.frequency || undefined,
                    instructions: addForm.instructions || undefined,
                });
            }
            setAddLoading(false);
            onSuccess(result);
            onClose();
        } catch (err) {
            console.error('Failed to create prescription:', err);
            setAddLoading(false);
        }
    };

    if (!isOpen) return null;

    const inputCls = 'w-full px-4 py-2.5 rounded-lg bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all text-sm';
    const labelCls = 'block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-xl bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-[fadeScale_0.2s_ease-out]">

                {/* top accent */}
                <div className="h-1 bg-gradient-to-r from-cyan-500 to-blue-600" />

                {/* header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Pill className="w-5 h-5 text-cyan-400" />
                        {editTarget ? (isAr ? 'تعديل الوصفة' : 'Edit Prescription') : (isAr ? 'وصفة طبية جديدة' : 'New Prescription')}
                    </h2>
                    <button onClick={onClose} className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#2A3A5C] transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* form */}
                <div className="p-6 space-y-5 overflow-y-auto flex-1">
                    {/* patient search */}
                    <div>
                        <label className={labelCls}>
                            <span className="flex items-center gap-1.5"><User className="w-3 h-3" /> {isAr ? 'بحث عن مريض' : 'Patient Search'}</span>
                        </label>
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

                    {/* medication */}
                    <div>
                        <label className={labelCls}>{isAr ? 'اسم الدواء' : 'Medication Name'} *</label>
                        <input value={addForm.medication} onChange={e => setAddForm(f => ({ ...f, medication: e.target.value }))}
                            className={inputCls} placeholder="e.g. Amoxicillin" />
                    </div>

                    {/* dosage + frequency row */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelCls}>{isAr ? 'الجرعة' : 'Dosage'} *</label>
                            <input value={addForm.dosage} onChange={e => setAddForm(f => ({ ...f, dosage: e.target.value }))}
                                className={inputCls} placeholder="e.g. 500 mg" />
                        </div>
                        <div>
                            <label className={labelCls}>{isAr ? 'التكرار' : 'Frequency'}</label>
                            <input value={addForm.frequency} onChange={e => setAddForm(f => ({ ...f, frequency: e.target.value }))}
                                className={inputCls} placeholder="e.g. Twice daily" />
                        </div>
                    </div>

                    {/* instructions */}
                    <div>
                        <label className={labelCls}>{isAr ? 'تعليمات' : 'Instructions'}</label>
                        <textarea value={addForm.instructions} onChange={e => setAddForm(f => ({ ...f, instructions: e.target.value }))}
                            rows={3} className={`${inputCls} resize-none`}
                            placeholder={isAr ? 'تعليمات إضافية…' : 'Additional instructions for the patient…'} />
                    </div>
                </div>

                {/* actions */}
                <div className="flex items-center gap-4 px-6 py-4 border-t border-gray-200 dark:border-[#2A3A5C]/50 bg-white dark:bg-[#1A2235]">
                    <button onClick={handleAddSubmit}
                        disabled={addLoading || !addForm.medication.trim() || !addForm.dosage.trim()}
                        className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-sm text-white
                                   bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20
                                   hover:shadow-cyan-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                        {addLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        {editTarget ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : (isAr ? 'إضافة الوصفة' : 'Submit Prescription')}
                    </button>
                    <button onClick={onClose}
                        className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors font-medium">
                        {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                </div>
            </div>
            <style>{`
                @keyframes fadeScale {
                    from { transform: scale(.95); opacity: 0; }
                    to   { transform: scale(1);   opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default AddPrescriptionModal;
