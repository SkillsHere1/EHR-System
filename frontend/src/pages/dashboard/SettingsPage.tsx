import { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
    Settings,
    Palette,
    Bell,
    Shield,
    Building2,
    Globe,
    Moon,
    Sun,
    Lock,
    KeyRound,
    Clock,
    Save,
    Check,
    ChevronRight,
    LayoutDashboard,
    Users,
    Calendar,
    FileText,
    FlaskConical,
    BarChart3,
    Smartphone,
    Mail,
    Eye,
    EyeOff,
    Loader2,
} from 'lucide-react';

// ── Types ───────────────────────────────────────────────────────────────────
type SettingsTab = 'preferences' | 'notifications' | 'security' | 'clinic';

interface NotifPref {
    key: string;
    labelKey: string;
    descKey: string;
    inApp: boolean;
    email: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// Component
// ═══════════════════════════════════════════════════════════════════════════
const SettingsPage = () => {
    const { lang, t, toggleLanguage } = useLanguage();
    const { isDark, toggleTheme } = useTheme();

    const [activeTab, setActiveTab] = useState<SettingsTab>('preferences');
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    // ── Preferences state ───────────────────────────────────────────────
    const [defaultView, setDefaultView] = useState('/');
    const [sessionTimeout, setSessionTimeout] = useState(15);

    // ── Security state ──────────────────────────────────────────────────
    const [twoFAEnabled, setTwoFAEnabled] = useState(false);
    const [showCurrentPw, setShowCurrentPw] = useState(false);
    const [showNewPw, setShowNewPw] = useState(false);
    const [showConfirmPw, setShowConfirmPw] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // ── Notification preferences ────────────────────────────────────────
    const [notifPrefs, setNotifPrefs] = useState<NotifPref[]>([
        { key: 'critical_lab', labelKey: 'settings_notify_critical_lab', descKey: 'settings_notify_critical_lab_desc', inApp: true, email: true },
        { key: 'appointments', labelKey: 'settings_notify_appointments', descKey: 'settings_notify_appointments_desc', inApp: true, email: false },
        { key: 'prescriptions', labelKey: 'settings_notify_prescriptions', descKey: 'settings_notify_prescriptions_desc', inApp: true, email: false },
        { key: 'system', labelKey: 'settings_notify_system', descKey: 'settings_notify_system_desc', inApp: true, email: false },
    ]);

    // ── Clinic state ────────────────────────────────────────────────────
    const [clinicName, setClinicName] = useState(lang === 'ar' ? 'مستشفى بغداد المركزي' : 'Baghdad Central Hospital');
    const [clinicHours, setClinicHours] = useState('08:00 - 16:00');
    const [slotDuration, setSlotDuration] = useState(30);

    // ── Tabs config ─────────────────────────────────────────────────────
    const tabs: { key: SettingsTab; labelKey: string; icon: typeof Settings }[] = [
        { key: 'preferences', labelKey: 'settings_preferences', icon: Palette },
        { key: 'notifications', labelKey: 'settings_notifications', icon: Bell },
        { key: 'security', labelKey: 'settings_security', icon: Shield },
        { key: 'clinic', labelKey: 'settings_clinic', icon: Building2 },
    ];

    // ── Default view options ────────────────────────────────────────────
    const viewOptions = [
        { path: '/', labelKey: 'sidebar_dashboard', icon: LayoutDashboard },
        { path: '/patients', labelKey: 'sidebar_patients', icon: Users },
        { path: '/appointments', labelKey: 'sidebar_appointments', icon: Calendar },
        { path: '/prescriptions', labelKey: 'sidebar_prescriptions', icon: FileText },
        { path: '/lab-results', labelKey: 'sidebar_lab_results', icon: FlaskConical },
        { path: '/reports', labelKey: 'sidebar_reports', icon: BarChart3 },
    ];

    // ── Save handler ────────────────────────────────────────────────────
    const handleSave = async () => {
        setSaving(true);
        // Simulate API call
        await new Promise((r) => setTimeout(r, 1000));
        setSaving(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    // ── Toggle notification pref ────────────────────────────────────────
    const toggleNotifPref = (key: string, channel: 'inApp' | 'email') => {
        setNotifPrefs((prev) =>
            prev.map((p) =>
                p.key === key ? { ...p, [channel]: !p[channel] } : p,
            ),
        );
    };

    // ═════════════════════════════════════════════════════════════════════
    // Render helpers
    // ═════════════════════════════════════════════════════════════════════

    const renderPreferences = () => (
        <div className="space-y-6">
            {/* Default View */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                    {t('settings_default_view' as any)}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    {t('settings_default_view_desc' as any)}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {viewOptions.map((opt) => {
                        const Icon = opt.icon;
                        const active = defaultView === opt.path;
                        return (
                            <button
                                key={opt.path}
                                onClick={() => setDefaultView(opt.path)}
                                className={`flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all duration-200 ${
                                    active
                                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/20 shadow-sm'
                                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                                }`}
                            >
                                <Icon className={`w-5 h-5 ${active ? 'text-teal-600 dark:text-teal-400' : 'text-gray-400'}`} />
                                <span className={`text-sm font-medium ${active ? 'text-teal-700 dark:text-teal-300' : 'text-gray-600 dark:text-gray-400'}`}>
                                    {t(opt.labelKey as any)}
                                </span>
                                {active && (
                                    <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 ml-auto" />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Language */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                {t('settings_language_pref' as any)}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t('settings_language_pref_desc' as any)}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-xl">
                        <button
                            onClick={() => { if (lang === 'ar') toggleLanguage(); }}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                                lang === 'en'
                                    ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                            }`}
                        >
                            English
                        </button>
                        <button
                            onClick={() => { if (lang === 'en') toggleLanguage(); }}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                                lang === 'ar'
                                    ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                            }`}
                        >
                            العربية
                        </button>
                    </div>
                </div>
            </div>

            {/* Theme */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                            <Palette className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                {t('settings_theme_pref' as any)}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t('settings_theme_pref_desc' as any)}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-xl">
                        <button
                            onClick={() => { if (isDark) toggleTheme(); }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                                !isDark
                                    ? 'bg-white shadow-sm text-gray-900'
                                    : 'text-gray-500 dark:text-gray-400'
                            }`}
                        >
                            <Sun className="w-4 h-4" />
                            {t('light_mode' as any)}
                        </button>
                        <button
                            onClick={() => { if (!isDark) toggleTheme(); }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                                isDark
                                    ? 'bg-gray-600 shadow-sm text-white'
                                    : 'text-gray-500'
                            }`}
                        >
                            <Moon className="w-4 h-4" />
                            {t('dark_mode' as any)}
                        </button>
                    </div>
                </div>
            </div>

            {/* Session Timeout */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                            <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                {t('settings_session_timeout' as any)}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t('settings_session_timeout_desc' as any)}
                            </p>
                        </div>
                    </div>
                    <select
                        value={sessionTimeout}
                        onChange={(e) => setSessionTimeout(Number(e.target.value))}
                        className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                    >
                        {[5, 10, 15, 30, 60].map((m) => (
                            <option key={m} value={m}>
                                {m} {t('settings_minutes' as any)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </div>
    );

    const renderNotifications = () => (
        <div className="space-y-6">
            {/* Header info */}
            <div className="bg-gradient-to-r from-teal-500/10 to-blue-500/10 dark:from-teal-500/5 dark:to-blue-500/5 rounded-2xl p-5 border border-teal-200/50 dark:border-teal-700/30">
                <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                        {lang === 'ar'
                            ? 'حدد كيف تريد تلقي الإشعارات لكل نوع من الأحداث.'
                            : 'Choose how you want to be notified for each type of event.'}
                    </p>
                </div>
            </div>

            {/* Channel legend */}
            <div className="flex items-center gap-6 px-1">
                <div className="flex-1" />
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <Smartphone className="w-4 h-4" />
                    {t('settings_delivery_inapp' as any)}
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <Mail className="w-4 h-4" />
                    {t('settings_delivery_email' as any)}
                </div>
            </div>

            {/* Notification rows */}
            <div className="space-y-3">
                {notifPrefs.map((pref) => (
                    <div
                        key={pref.key}
                        className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 flex items-center gap-4"
                    >
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                                {t(pref.labelKey as any)}
                            </h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                {t(pref.descKey as any)}
                            </p>
                        </div>

                        {/* In-App toggle */}
                        <button
                            onClick={() => toggleNotifPref(pref.key, 'inApp')}
                            className={`relative w-12 h-7 rounded-full transition-colors duration-200 ${
                                pref.inApp ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                        >
                            <span
                                className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
                                    pref.inApp ? 'translate-x-5' : 'translate-x-0'
                                }`}
                            />
                        </button>

                        {/* Email toggle */}
                        <button
                            onClick={() => toggleNotifPref(pref.key, 'email')}
                            className={`relative w-12 h-7 rounded-full transition-colors duration-200 ${
                                pref.email ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                        >
                            <span
                                className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
                                    pref.email ? 'translate-x-5' : 'translate-x-0'
                                }`}
                            />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderSecurity = () => (
        <div className="space-y-6">
            {/* 2FA Toggle */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                            <Shield className="w-5 h-5 text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                {t('settings_2fa' as any)}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t('settings_2fa_desc' as any)}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => setTwoFAEnabled(!twoFAEnabled)}
                        className={`relative w-14 h-8 rounded-full transition-colors duration-200 ${
                            twoFAEnabled ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                    >
                        <span
                            className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
                                twoFAEnabled ? 'translate-x-6' : 'translate-x-0'
                            }`}
                        />
                    </button>
                </div>
                {twoFAEnabled && (
                    <div className="mt-4 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                        <p className="text-sm text-green-700 dark:text-green-300 flex items-center gap-2">
                            <Check className="w-4 h-4" />
                            {lang === 'ar'
                                ? 'المصادقة الثنائية مفعلة. سيُطلب رمز عند تسجيل الدخول.'
                                : '2FA is enabled. A verification code will be required on login.'}
                        </p>
                    </div>
                )}
            </div>

            {/* Change Password */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="p-6 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                            <KeyRound className="w-5 h-5 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                {t('settings_change_password' as any)}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t('settings_change_password_desc' as any)}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="p-6 space-y-4">
                    {/* Current Password */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            {t('settings_current_password' as any)}
                        </label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type={showCurrentPw ? 'text' : 'password'}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                className="w-full pl-10 pr-12 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                                placeholder="••••••••"
                            />
                            <button
                                type="button"
                                onClick={() => setShowCurrentPw(!showCurrentPw)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                {showCurrentPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>
                    {/* New Password */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            {t('settings_new_password' as any)}
                        </label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type={showNewPw ? 'text' : 'password'}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="w-full pl-10 pr-12 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                                placeholder="••••••••"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNewPw(!showNewPw)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                {showNewPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>
                    {/* Confirm Password */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            {t('settings_confirm_password' as any)}
                        </label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type={showConfirmPw ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full pl-10 pr-12 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                                placeholder="••••••••"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPw(!showConfirmPw)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                {showConfirmPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Password strength indicator */}
                    {newPassword && (
                        <div className="space-y-2">
                            <div className="flex gap-1">
                                {[1, 2, 3, 4].map((level) => (
                                    <div
                                        key={level}
                                        className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                                            newPassword.length >= level * 3
                                                ? level <= 1
                                                    ? 'bg-red-400'
                                                    : level <= 2
                                                    ? 'bg-amber-400'
                                                    : level <= 3
                                                    ? 'bg-blue-400'
                                                    : 'bg-green-400'
                                                : 'bg-gray-200 dark:bg-gray-700'
                                        }`}
                                    />
                                ))}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {newPassword.length < 4
                                    ? lang === 'ar' ? 'ضعيفة' : 'Weak'
                                    : newPassword.length < 7
                                    ? lang === 'ar' ? 'متوسطة' : 'Fair'
                                    : newPassword.length < 10
                                    ? lang === 'ar' ? 'جيدة' : 'Good'
                                    : lang === 'ar' ? 'قوية' : 'Strong'}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    const renderClinic = () => (
        <div className="space-y-6">
            {/* Clinic Name */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                            {t('settings_clinic_name' as any)}
                        </h3>
                    </div>
                </div>
                <input
                    type="text"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm"
                />
            </div>

            {/* Operating Hours + Slot Duration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-11 h-11 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                {t('settings_clinic_hours' as any)}
                            </h3>
                        </div>
                    </div>
                    <input
                        type="text"
                        value={clinicHours}
                        onChange={(e) => setClinicHours(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm"
                    />
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-11 h-11 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                            <Calendar className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                {t('settings_slot_duration' as any)}
                            </h3>
                        </div>
                    </div>
                    <select
                        value={slotDuration}
                        onChange={(e) => setSlotDuration(Number(e.target.value))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                    >
                        {[15, 20, 30, 45, 60].map((m) => (
                            <option key={m} value={m}>
                                {m} {t('settings_minutes' as any)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Timezone */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                            <Globe className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                {t('settings_clinic_timezone' as any)}
                            </h3>
                        </div>
                    </div>
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-xl">
                        Asia/Baghdad (GMT+3)
                    </span>
                </div>
            </div>
        </div>
    );

    // ═══════════════════════════════════════════════════════════════════════
    // Main render
    // ═══════════════════════════════════════════════════════════════════════
    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Hero Header */}
            <div className="relative overflow-hidden bg-gradient-to-r from-teal-600 to-blue-600 rounded-3xl shadow-xl p-8 text-white">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-teal-400/20 rounded-full translate-y-1/2 -translate-x-1/2 blur-xl" />
                <div className="relative flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                        <Settings className="w-7 h-7" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">{t('settings_title' as any)}</h1>
                        <p className="opacity-80 mt-0.5 text-sm">{t('settings_subtitle' as any)}</p>
                    </div>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
                {/* Sidebar Tabs */}
                <div className="lg:w-56 flex-shrink-0">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-2 lg:sticky lg:top-24">
                        {/* Tabs as horizontal scroll on mobile, vertical list on desktop */}
                        <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
                            {tabs.map((tab) => {
                                const Icon = tab.icon;
                                const active = activeTab === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        onClick={() => setActiveTab(tab.key)}
                                        className={`flex items-center gap-3 px-4 py-3 rounded-xl whitespace-nowrap transition-all duration-200 ${
                                            active
                                                ? 'bg-gradient-to-r from-teal-500 to-blue-600 text-white shadow-lg shadow-teal-500/20'
                                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                        }`}
                                    >
                                        <Icon className="w-5 h-5" />
                                        <span className="font-medium text-sm">
                                            {t(tab.labelKey as any)}
                                        </span>
                                        {active && (
                                            <ChevronRight className="w-4 h-4 ml-auto hidden lg:block" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 min-w-0">
                    {activeTab === 'preferences' && renderPreferences()}
                    {activeTab === 'notifications' && renderNotifications()}
                    {activeTab === 'security' && renderSecurity()}
                    {activeTab === 'clinic' && renderClinic()}

                    {/* Save Button */}
                    <div className="mt-6 flex items-center justify-end gap-3">
                        {saved && (
                            <span className="flex items-center gap-2 text-sm font-medium text-green-600 dark:text-green-400 animate-in slide-in-from-right-2">
                                <Check className="w-4 h-4" />
                                {t('settings_saved' as any)}
                            </span>
                        )}
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="relative overflow-hidden group flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-teal-600 to-blue-600 text-white rounded-xl shadow-lg shadow-teal-500/20 hover:shadow-teal-500/40 hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                        >
                            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                            {saving ? (
                                <Loader2 className="w-5 h-5 animate-spin relative z-10" />
                            ) : (
                                <Save className="w-5 h-5 relative z-10" />
                            )}
                            <span className="relative z-10 font-medium">
                                {t('settings_save_btn' as any)}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;
