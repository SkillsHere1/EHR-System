/**
 * Medical term translations (English ↔ Arabic).
 * All keys are the English value stored in the database.
 * Call  t(term)  with the current language to get the localised string.
 */

// ─── Medications ────────────────────────────────────────────────────────────

const MEDICATIONS: Record<string, string> = {
    // Common medications
    'Amoxicillin':          'أموكسيسيلين',
    'Metformin':            'ميتفورمين',
    'Lisinopril':           'ليزينوبريل',
    'Atorvastatin':         'أتورفاستاتين',
    'Omeprazole':           'أوميبرازول',
    'Amlodipine':           'أملوديبين',
    'Metoprolol':           'ميتوبرولول',
    'Losartan':             'لوسارتان',
    'Albuterol':            'ألبوتيرول',
    'Gabapentin':           'غابابنتين',
    'Hydrochlorothiazide':  'هيدروكلوروثيازيد',
    'Sertraline':           'سيرترالين',
    'Simvastatin':          'سيمفاستاتين',
    'Montelukast':          'مونتيلوكاست',
    'Escitalopram':         'إسيتالوبرام',
    'Rosuvastatin':         'روسوفاستاتين',
    'Levothyroxine':        'ليفوثيروكسين',
    'Pantoprazole':         'بانتوبرازول',
    'Furosemide':           'فوروسيميد',
    'Prednisone':           'بريدنيزون',
    'Ibuprofen':            'إيبوبروفين',
    'Aspirin':              'أسبرين',
    'Paracetamol':          'باراسيتامول',
    'Acetaminophen':        'أسيتامينوفين',
    'Ciprofloxacin':        'سيبروفلوكساسين',
    'Azithromycin':         'أزيثرومايسين',
    'Cephalexin':           'سيفالكسين',
    'Doxycycline':          'دوكسيسيكلين',
    'Warfarin':             'وارفارين',
    'Clopidogrel':          'كلوبيدوغريل',
    'Insulin':              'أنسولين',
    'Diazepam':             'ديازيبام',
    'Lorazepam':            'لورازيبام',
    'Tramadol':             'ترامادول',
    'Morphine':             'مورفين',
    'Cetirizine':           'سيتيريزين',
    'Fluoxetine':           'فلوكستين',
    'Ranitidine':           'رانيتيدين',
    'Ceftriaxone':          'سيفترياكسون',
    'Clindamycin':          'كلينداميسين',
    'Prednisolone':         'بريدنيزولون',
    'Salbutamol':           'سالبوتامول',
};

// ─── Appointment Types ──────────────────────────────────────────────────────

const APPOINTMENT_TYPES: Record<string, string> = {
    'consultation':  'استشارة',
    'blood_draw':    'سحب دم',
    'x_ray':         'أشعة سينية',
    'ultrasound':    'تصوير بالموجات فوق الصوتية',
    'vaccination':   'تطعيم',
    'follow_up':     'متابعة',
    'physical_exam': 'فحص بدني',
    'lab_test':      'فحص مختبري',

    // Display labels (in case the English label is used instead of the key)
    'Consultation':  'استشارة',
    'Blood Draw':    'سحب دم',
    'X-Ray':         'أشعة سينية',
    'Ultrasound':    'تصوير بالموجات فوق الصوتية',
    'Vaccination':   'تطعيم',
    'Follow-up':     'متابعة',
    'Physical Exam': 'فحص بدني',
    'Lab Test':      'فحص مختبري',
};

// ─── Lab Test Types ─────────────────────────────────────────────────────────

const LAB_TEST_TYPES: Record<string, string> = {
    'Complete Blood Count':           'تعداد الدم الكامل',
    'Complete Blood Count (CBC)':     'تعداد الدم الكامل',
    'CBC':                            'تعداد الدم الكامل',
    'Lipid Panel':                    'تحليل الدهون',
    'Comprehensive Metabolic Panel':  'لوحة الأيض الشاملة',
    'CMP':                            'لوحة الأيض الشاملة',
    'Basic Metabolic Panel':          'لوحة الأيض الأساسية',
    'BMP':                            'لوحة الأيض الأساسية',
    'Thyroid Function Panel':         'تحليل وظائف الغدة الدرقية',
    'Thyroid Function Test':          'فحص وظائف الغدة الدرقية',
    'TSH':                            'هرمون الغدة الدرقية',
    'Urinalysis':                     'تحليل البول',
    'Hemoglobin A1c':                 'الهيموغلوبين السكري',
    'HbA1c':                          'الهيموغلوبين السكري',
    'Liver Function Panel':           'تحليل وظائف الكبد',
    'Liver Function Test':            'فحص وظائف الكبد',
    'LFT':                            'فحص وظائف الكبد',
    'Kidney Function Test':           'فحص وظائف الكلى',
    'Renal Function Panel':           'تحليل وظائف الكلى',
    'Blood Glucose':                  'سكر الدم',
    'Fasting Blood Sugar':            'سكر الدم الصائم',
    'Random Blood Sugar':             'سكر الدم العشوائي',
    'Electrolyte Panel':              'تحليل الأملاح',
    'Coagulation Panel':              'تحليل التخثر',
    'PT/INR':                         'وقت البروثرومبين',
    'Blood Culture':                  'مزرعة الدم',
    'Urine Culture':                  'مزرعة البول',
    'Stool Analysis':                 'تحليل البراز',
    'ESR':                            'سرعة الترسيب',
    'CRP':                            'البروتين التفاعلي',
    'Vitamin D':                      'فيتامين د',
    'Iron Studies':                   'دراسات الحديد',
    'Ferritin':                       'الفيريتين',
    'PSA':                            'مستضد البروستاتا',
    'Cholesterol':                    'الكوليسترول',
    'Triglycerides':                  'الدهون الثلاثية',
    'Hemoglobin':                     'الهيموغلوبين',
    'WBC':                            'خلايا الدم البيضاء',
    'Platelet Count':                 'تعداد الصفائح الدموية',
    'Blood Type':                     'فصيلة الدم',
    'HIV Test':                       'فحص فيروس نقص المناعة',
    'Hepatitis Panel':                'تحليل التهاب الكبد',
};

// ─── Report Types ───────────────────────────────────────────────────────────

const REPORT_TYPES: Record<string, string> = {
    ...LAB_TEST_TYPES,     // Report types overlap a lot with lab test types
    'Radiology Report':     'تقرير الأشعة',
    'Pathology Report':     'تقرير علم الأمراض',
    'Surgical Report':      'تقرير جراحي',
    'Discharge Summary':    'ملخص الخروج',
    'Consultation Report':  'تقرير الاستشارة',
    'Progress Note':        'ملاحظة المتابعة',
    'Lab Report':           'تقرير مختبري',
};

// ─── Prescription Instructions / Notes ──────────────────────────────────────

const INSTRUCTIONS: Record<string, string> = {
    'Take with food':                     'يُؤخذ مع الطعام',
    'Take on empty stomach':              'يُؤخذ على معدة فارغة',
    'Before meals':                       'قبل الوجبات',
    'After meals':                        'بعد الوجبات',
    'At bedtime':                         'عند النوم',
    'As needed':                          'عند الحاجة',
    'As directed':                        'حسب التوجيهات',
    'With plenty of water':               'مع كمية كافية من الماء',
    'Do not crush or chew':               'لا تسحق أو تمضغ',
    'Avoid alcohol':                      'تجنّب الكحول',
    'Avoid sunlight':                     'تجنّب أشعة الشمس',
    'May cause drowsiness':               'قد يسبب النعاس',
    'Store in refrigerator':              'يُحفظ في الثلاجة',
    'Shake well before use':              'يُرج جيداً قبل الاستعمال',
    'For external use only':              'للاستعمال الخارجي فقط',
    'Complete the full course':           'أكمل الدورة العلاجية كاملة',
};

// ─── Frequency ──────────────────────────────────────────────────────────────

const FREQUENCIES: Record<string, string> = {
    'Once daily':          'مرة يومياً',
    'Twice daily':         'مرتين يومياً',
    'Three times daily':   'ثلاث مرات يومياً',
    'Four times daily':    'أربع مرات يومياً',
    'Every 4 hours':       'كل ٤ ساعات',
    'Every 6 hours':       'كل ٦ ساعات',
    'Every 8 hours':       'كل ٨ ساعات',
    'Every 12 hours':      'كل ١٢ ساعة',
    'Every morning':       'كل صباح',
    'Every evening':       'كل مساء',
    'Weekly':              'أسبوعياً',
    'As needed':           'عند الحاجة',
    'As directed':         'حسب التوجيهات',
    'PRN':                 'عند الحاجة',
};

// ─── Medical Notes (common phrases) ─────────────────────────────────────────

const NOTES: Record<string, string> = {
    'Patient looks healthy.':                    'المريض يبدو بصحة جيدة.',
    'Needs follow up in 2 weeks.':               'يحتاج متابعة خلال أسبوعين.',
    'Routine checkup.':                          'فحص روتيني.',
    'Levels are slightly elevated.':             'المستويات مرتفعة قليلاً.',
    'All normal.':                               'جميع النتائج طبيعية.',
    'New report submitted.':                     'تم تقديم تقرير جديد.',
    'Patient responded well to initial treatment.':       'استجاب المريض بشكل جيد للعلاج الأولي.',
    'Advised patient on potential side effects of new medication.': 'تم إبلاغ المريض بالآثار الجانبية المحتملة للدواء الجديد.',
    'Patient requested copy of lab results.':    'طلب المريض نسخة من نتائج المختبر.',
    'Discussed importance of medication adherence.': 'تمت مناقشة أهمية الالتزام بالدواء.',
    'Follow-up appointment scheduled.':          'تم تحديد موعد المتابعة.',
};

// ─── Diagnoses ──────────────────────────────────────────────────────────────

const DIAGNOSES: Record<string, string> = {
    'Acute bronchitis':                   'التهاب القصبات الحاد',
    'Essential hypertension':             'ارتفاع ضغط الدم الأساسي',
    'Type 2 diabetes mellitus':           'داء السكري من النوع الثاني',
    'Gastroesophageal reflux disease':    'مرض الارتجاع المعدي المريئي',
    'Migraine without aura':              'صداع نصفي بدون هالة',
    'Allergic rhinitis':                  'التهاب الأنف التحسسي',
    'Urinary tract infection':            'عدوى المسالك البولية',
    'Asthma, unspecified':                'ربو غير محدد',
    'Major depressive disorder':          'اضطراب اكتئابي رئيسي',
    'Anxiety disorder, unspecified':      'اضطراب القلق غير المحدد',
};

// ═══════════════════════════════════════════════════════════════════════════════
//   MERGED DICTIONARY  (order matters – more specific first)
// ═══════════════════════════════════════════════════════════════════════════════

const ALL: Record<string, string> = {
    ...INSTRUCTIONS,
    ...FREQUENCIES,
    ...NOTES,
    ...DIAGNOSES,
    ...MEDICATIONS,
    ...APPOINTMENT_TYPES,
    ...LAB_TEST_TYPES,
    ...REPORT_TYPES,
};

// ─── Public helpers ─────────────────────────────────────────────────────────

/**
 * Translate a single medical term.
 * - If lang === 'ar' and the term is found, returns Arabic.
 * - Otherwise returns the original term unchanged.
 */
export const tMed = (term: string | undefined | null, lang: string): string => {
    if (!term) return '—';
    if (lang !== 'ar') return term;
    // Exact match
    if (ALL[term]) return ALL[term];
    // Case-insensitive match
    const lower = term.toLowerCase();
    for (const [en, ar] of Object.entries(ALL)) {
        if (en.toLowerCase() === lower) return ar;
    }
    return term; // fallback: return original
};

/**
 * Translate appointment type specifically (uses the DB key like "consultation").
 */
export const tAppointmentType = (type: string, lang: string): string => {
    if (lang !== 'ar') {
        // Return pretty English label
        const labels: Record<string, string> = {
            consultation:  'Consultation',
            blood_draw:    'Blood Draw',
            x_ray:         'X-Ray',
            ultrasound:    'Ultrasound',
            vaccination:   'Vaccination',
            follow_up:     'Follow-up',
            physical_exam: 'Physical Exam',
            lab_test:      'Lab Test',
        };
        return labels[type] || type;
    }
    return APPOINTMENT_TYPES[type] || type;
};

// Export individual dictionaries for use in dropdowns
export { MEDICATIONS, APPOINTMENT_TYPES, LAB_TEST_TYPES, REPORT_TYPES, INSTRUCTIONS, FREQUENCIES, NOTES, DIAGNOSES };
