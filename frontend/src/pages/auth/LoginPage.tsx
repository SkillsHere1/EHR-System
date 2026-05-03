import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { Eye, EyeOff, Mail, Lock, ArrowRight, ArrowLeft, QrCode, KeyRound, Camera, CheckCircle2, RefreshCw, Shield } from 'lucide-react';
import { useGoogleLogin } from '@react-oauth/google';
import { authAPI } from '../../api/auth';
import { QRCodeSVG } from 'qrcode.react';

// ─── QR Login Tab Component ──────────────────────────────────────────────────
const QRLoginTab = ({ onSuccess }: { onSuccess: (data: { access: string; refresh: string; user: any }) => void }) => {
    const { t } = useLanguage();
    const [qrToken, setQrToken] = useState<string | null>(null);
    const [countdown, setCountdown] = useState(120);
    const [isGenerating, setIsGenerating] = useState(false);
    const [status, setStatus] = useState<'idle' | 'pending' | 'approved' | 'expired'>('idle');
    const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const isGeneratingRef = useRef(false);
    const mountedRef = useRef(true);

    const cleanupTimers = useCallback(() => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);
        pollIntervalRef.current = null;
        countdownIntervalRef.current = null;
        refreshTimeoutRef.current = null;
    }, []);

    const generateQR = useCallback(async () => {
        if (isGeneratingRef.current) return;
        isGeneratingRef.current = true;

        cleanupTimers();
        setIsGenerating(true);
        setStatus('idle');
        
        try {
            const response = await authAPI.generateQRSession();
            if (!mountedRef.current) return;

            setQrToken(response.token);
            setCountdown(120);
            setStatus('pending');
            setIsGenerating(false);

            // Important: Clean up again before setting intervals in case another call happened
            cleanupTimers();

            // Start countdown
            countdownIntervalRef.current = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) return 0;
                    return prev - 1;
                });
            }, 1000);

            // Start polling for approval (every 2s)
            pollIntervalRef.current = setInterval(async () => {
                try {
                    const statusRes = await authAPI.checkQRStatus(response.token);
                    if (!mountedRef.current) return;

                    if (statusRes.status === 'APPROVED' && statusRes.access && statusRes.refresh && statusRes.user) {
                        cleanupTimers();
                        setStatus('approved');
                        // Short delay for the animation
                        setTimeout(() => {
                            if (mountedRef.current) {
                                onSuccess({
                                    access: statusRes.access!,
                                    refresh: statusRes.refresh!,
                                    user: statusRes.user!,
                                });
                            }
                        }, 1200);
                    } else if (statusRes.status === 'EXPIRED') {
                        cleanupTimers();
                        setStatus('expired');
                        // Auto-regenerate after a brief pause
                        refreshTimeoutRef.current = setTimeout(() => {
                            isGeneratingRef.current = false;
                            if (mountedRef.current) generateQR();
                        }, 1500);
                    }
                } catch {
                    // Polling error, continue silently
                }
            }, 2000);

            // Auto-refresh after 120 seconds
            refreshTimeoutRef.current = setTimeout(() => {
                cleanupTimers();
                if (!mountedRef.current) return;
                setStatus('expired');
                setTimeout(() => {
                    isGeneratingRef.current = false;
                    if (mountedRef.current) generateQR();
                }, 500);
            }, 120000);

        } catch {
            if (!mountedRef.current) return;
            setIsGenerating(false);
            setStatus('idle');
        } finally {
            isGeneratingRef.current = false;
        }
    }, [cleanupTimers, onSuccess]);

    useEffect(() => {
        mountedRef.current = true;
        isGeneratingRef.current = false;
        generateQR();
        return () => {
            mountedRef.current = false;
            cleanupTimers();
        };
    }, [generateQR, cleanupTimers]);

    // Build the QR value — a URL that the mobile app / scanner resolves
    const qrValue = qrToken
        ? `${window.location.origin}/qr-approve/${qrToken}`
        : '';

    // Progress ring calculations
    const circumference = 2 * Math.PI * 42;
    const progressOffset = circumference - (countdown / 120) * circumference;

    return (
        <div className="space-y-6">
            {/* QR Header */}
            <div className="text-center">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                    {t('qr_login_title')}
                </h3>
            </div>

            {/* QR Code Display */}
            <div className="flex justify-center">
                <div className="relative">
                    {/* Outer glow ring */}
                    <div className={`absolute -inset-3 rounded-3xl transition-all duration-1000 ${
                        status === 'approved'
                            ? 'bg-emerald-500/20 shadow-lg shadow-emerald-500/30'
                            : status === 'expired'
                            ? 'bg-red-500/10'
                            : 'bg-gradient-to-br from-teal-500/10 via-blue-500/10 to-indigo-500/10'
                    }`}></div>

                    {/* Timer ring */}
                    {status === 'pending' && (
                        <svg className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)]" viewBox="0 0 100 100">
                            <circle
                                cx="50" cy="50" r="42"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                className="text-gray-200 dark:text-gray-700"
                            />
                            <circle
                                cx="50" cy="50" r="42"
                                fill="none"
                                stroke="url(#timerGradient)"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeDasharray={circumference}
                                strokeDashoffset={progressOffset}
                                className="transition-all duration-1000 ease-linear"
                                transform="rotate(-90 50 50)"
                            />
                            <defs>
                                <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#14b8a6" />
                                    <stop offset="100%" stopColor="#3b82f6" />
                                </linearGradient>
                            </defs>
                        </svg>
                    )}

                    {/* QR Container */}
                    <div className={`relative w-56 h-56 rounded-2xl flex items-center justify-center overflow-hidden transition-all duration-500 ${
                        status === 'approved'
                            ? 'bg-emerald-50 dark:bg-emerald-900/30 border-2 border-emerald-400'
                            : 'bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600'
                    }`}>
                        {isGenerating ? (
                            <div className="flex flex-col items-center gap-3">
                                <div className="relative">
                                    <div className="w-12 h-12 border-3 border-teal-200 dark:border-teal-800 rounded-full"></div>
                                    <div className="absolute inset-0 w-12 h-12 border-3 border-transparent border-t-teal-500 rounded-full animate-spin"></div>
                                </div>
                                <span className="text-xs text-gray-500 dark:text-gray-400">{t('qr_generating')}</span>
                            </div>
                        ) : status === 'approved' ? (
                            <div className="flex flex-col items-center gap-3 animate-in">
                                <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-800/50 flex items-center justify-center">
                                    <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                                </div>
                                <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                                    {t('qr_approved')}
                                </span>
                            </div>
                        ) : qrToken ? (
                            <>
                                <QRCodeSVG
                                    value={qrValue}
                                    size={200}
                                    level="H"
                                    bgColor="transparent"
                                    fgColor={status === 'expired' ? '#9ca3af' : '#0f172a'}
                                    imageSettings={{
                                        src: '',
                                        height: 0,
                                        width: 0,
                                        excavate: false,
                                    }}
                                    className={`transition-opacity duration-500 dark:invert ${
                                        status === 'expired' ? 'opacity-30' : 'opacity-100'
                                    }`}
                                />
                                {/* Scan line animation */}
                                {status === 'pending' && (
                                    <div className="absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-teal-500 to-transparent animate-scan-line"></div>
                                )}
                                {/* Expired overlay */}
                                {status === 'expired' && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                                        <RefreshCw className="w-8 h-8 text-gray-400 animate-spin mb-2" />
                                        <span className="text-xs text-gray-500">{t('qr_expired')}</span>
                                    </div>
                                )}
                            </>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Timer Badge */}
            {status === 'pending' && (
                <div className="flex justify-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                        <div className={`w-2 h-2 rounded-full ${countdown <= 5 ? 'bg-amber-500 animate-pulse' : 'bg-teal-500'}`}></div>
                        <span className="text-sm text-gray-600 dark:text-gray-300 font-medium">
                            {t('qr_refreshing_in')} <span className={`font-bold ${countdown <= 5 ? 'text-amber-500' : 'text-teal-500'}`}>{countdown}</span>{t('qr_seconds')}
                        </span>
                    </div>
                </div>
            )}

            {/* Scan instruction */}
            <div className="flex items-center justify-center gap-2 text-gray-400 dark:text-gray-500">
                <Camera className="w-4 h-4" />
                <span className="text-sm">{t('qr_scan_instruction')}</span>
            </div>
        </div>
    );
};


// ─── Main Login Page ─────────────────────────────────────────────────────────
const LoginPage = () => {
    const { lang, t } = useLanguage();
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'credentials' | 'qr' | 'forgot'>('credentials');

    // Forgot Password State
    const [forgotEmail, setForgotEmail] = useState('');
    const [isForgotLoading, setIsForgotLoading] = useState(false);
    const [forgotSuccess, setForgotSuccess] = useState(false);

    // Form state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);

    const handleLoginSuccess = (data: { access: string; refresh: string; user: any }) => {
        localStorage.setItem('access_token', data.access);
        localStorage.setItem('refresh_token', data.refresh);
        localStorage.setItem('user', JSON.stringify(data.user));
        navigate('/');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validation
        if (!email.trim()) {
            setError(lang === 'ar' ? 'الرجاء إدخال البريد الإلكتروني' : 'Please enter your email');
            return;
        }
        if (!password.trim()) {
            setError(lang === 'ar' ? 'الرجاء إدخال كلمة المرور' : 'Please enter your password');
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const response = await authAPI.login({
                email: email.trim(),
                password: password,
            });

            handleLoginSuccess(response);
        } catch (err: any) {
            const errorData = err.response?.data;
            if (errorData?.error) {
                setError(errorData.error);
            } else if (errorData?.detail) {
                setError(errorData.detail);
            } else {
                setError(lang === 'ar' ? 'فشل تسجيل الدخول' : 'Login failed');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const loginWithGoogle = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            setIsGoogleLoading(true);
            setError(null);
            try {
                const response = await authAPI.googleLogin(tokenResponse.access_token);
                handleLoginSuccess(response);
            } catch (err: any) {
                console.error('Google login error:', err.response?.data);
                setError(lang === 'ar' ? 'فشل تسجيل الدخول بجوجل' : 'Google login failed');
            } finally {
                setIsGoogleLoading(false);
            }
        },
        onError: () => {
            setError(lang === 'ar' ? 'حدث خطأ أثناء الاتصال بجوجل' : 'An error occurred connecting to Google');
        }
    });

    const handleForgotPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!forgotEmail.trim()) {
            setError(lang === 'ar' ? 'الرجاء إدخال البريد الإلكتروني' : 'Please enter your email');
            return;
        }
        setIsForgotLoading(true);
        setError(null);
        try {
            await authAPI.requestPasswordReset(forgotEmail.trim());
            setForgotSuccess(true);
        } catch (err: any) {
            setError(err.response?.data?.error || (lang === 'ar' ? 'حدث خطأ' : 'An error occurred'));
        } finally {
            setIsForgotLoading(false);
        }
    };

    const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="text-center lg:text-start">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {t('login_title')}
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                    {t('login_subtitle')}
                </p>
            </div>

            {/* Tab Switcher */}
            <div className="relative bg-gray-100 dark:bg-gray-800 rounded-2xl p-1.5 flex gap-1">
                {/* Active tab indicator */}
                <div
                    className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] rounded-xl bg-white dark:bg-gray-700 shadow-md transition-all duration-400 ease-out ${
                        activeTab === 'qr' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'
                    }`}
                ></div>
                <button
                    type="button"
                    onClick={() => setActiveTab('credentials')}
                    className={`relative z-10 flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-colors duration-300 ${
                        activeTab === 'credentials'
                            ? 'text-gray-900 dark:text-white'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                >
                    <KeyRound className="w-4 h-4" />
                    {t('qr_tab_credentials')}
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('qr')}
                    className={`relative z-10 flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-colors duration-300 ${
                        activeTab === 'qr'
                            ? 'text-gray-900 dark:text-white'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                >
                    <QrCode className="w-4 h-4" />
                    {t('qr_tab_qrcode')}
                </button>
            </div>

            {/* Tab Content */}
            <div className="relative overflow-hidden">
                {/* Credentials Tab */}
                <div className={`transition-all duration-500 ease-out ${
                    activeTab === 'credentials'
                        ? 'opacity-100 translate-x-0 relative'
                        : 'opacity-0 -translate-x-8 absolute inset-0 pointer-events-none'
                }`}>
                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Error Message */}
                        {error && (
                            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm animate-shake">
                                {error}
                            </div>
                        )}

                        {/* Email Field */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t('email_label')}
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none text-gray-400">
                                    <Mail className="w-5 h-5" />
                                </div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full ps-12 pe-4 py-3.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-300 text-gray-900 dark:text-white placeholder-gray-400"
                                    placeholder={t('email_placeholder')}
                                    dir="ltr"
                                />
                            </div>
                        </div>

                        {/* Password Field */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t('password_label')}
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none text-gray-400">
                                    <Lock className="w-5 h-5" />
                                </div>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full ps-12 pe-12 py-3.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-300 text-gray-900 dark:text-white placeholder-gray-400"
                                    placeholder={t('password_placeholder')}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 end-0 flex items-center pe-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        {/* Remember Me & Forgot Password */}
                        <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="w-4 h-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                                />
                                <span className="text-sm text-gray-600 dark:text-gray-400">{t('remember_me')}</span>
                            </label>
                            <button 
                                type="button" 
                                onClick={() => { setActiveTab('forgot'); setError(null); setForgotSuccess(false); }}
                                className="text-sm text-teal-600 hover:text-teal-700 dark:text-teal-400 font-medium"
                            >
                                {t('forgot_password' as any)}
                            </button>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-teal-500/30 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {isLoading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    <span>{lang === 'ar' ? 'جاري الدخول...' : 'Signing in...'}</span>
                                </>
                            ) : (
                                <>
                                    <span>{t('login_btn')}</span>
                                    <ArrowIcon className="w-5 h-5" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Divider */}
                    <div className="relative mt-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-4 bg-gray-50 dark:bg-gray-900 text-gray-500">{t('or_continue_with')}</span>
                        </div>
                    </div>

                    {/* Social Login */}
                    <div className="grid grid-cols-1 gap-4 mt-6">
                        <button
                            type="button"
                            onClick={() => loginWithGoogle()}
                            disabled={isGoogleLoading}
                            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                        >
                            {isGoogleLoading ? (
                                <div className="w-5 h-5 border-2 border-gray-400 border-t-gray-600 dark:border-gray-500 dark:border-t-gray-300 rounded-full animate-spin"></div>
                            ) : (
                                <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                            )}
                            <span className="text-gray-700 dark:text-gray-300 font-medium">Google</span>
                        </button>
                    </div>
                </div>

                {/* QR Code Tab */}
                <div className={`transition-all duration-500 ease-out ${
                    activeTab === 'qr'
                        ? 'opacity-100 translate-x-0 relative'
                        : 'opacity-0 translate-x-8 absolute inset-0 pointer-events-none'
                }`}>
                    {activeTab === 'qr' && (
                        <QRLoginTab onSuccess={handleLoginSuccess} />
                    )}
                </div>

                {/* Forgot Password Tab */}
                <div className={`transition-all duration-500 ease-out ${
                    activeTab === 'forgot'
                        ? 'opacity-100 translate-x-0 relative'
                        : 'opacity-0 translate-x-8 absolute inset-0 pointer-events-none'
                }`}>
                    {activeTab === 'forgot' && (
                        <div className="space-y-6">
                            <button 
                                onClick={() => setActiveTab('credentials')}
                                className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                {lang === 'ar' ? 'العودة لتسجيل الدخول' : 'Back to login'}
                            </button>

                            <div className="text-center">
                                <div className="w-16 h-16 bg-teal-100 dark:bg-teal-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Lock className="w-8 h-8 text-teal-600 dark:text-teal-400" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                                    {lang === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot Password?'}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {lang === 'ar' 
                                        ? 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.'
                                        : "Enter your email address and we'll send you a link to reset your password."}
                                </p>
                            </div>

                            {forgotSuccess ? (
                                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl text-center">
                                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                                    <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                                        {lang === 'ar' 
                                            ? 'تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني.'
                                            : 'A reset link has been sent to your email address.'}
                                    </p>
                                </div>
                            ) : (
                                <form onSubmit={handleForgotPassword} className="space-y-5">
                                    {error && (
                                        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm">
                                            {error}
                                        </div>
                                    )}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            {t('email_label' as any)}
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none text-gray-400">
                                                <Mail className="w-5 h-5" />
                                            </div>
                                            <input
                                                type="email"
                                                value={forgotEmail}
                                                onChange={(e) => setForgotEmail(e.target.value)}
                                                className="w-full ps-12 pe-4 py-3.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-300 text-gray-900 dark:text-white"
                                                placeholder={t('email_placeholder' as any)}
                                                dir="ltr"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isForgotLoading}
                                        className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-teal-500/30 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {isForgotLoading ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        ) : (
                                            <span>{lang === 'ar' ? 'إرسال الرابط' : 'Send Reset Link'}</span>
                                        )}
                                    </button>
                                </form>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Register Link */}
            <p className="text-center text-gray-600 dark:text-gray-400">
                {t('dont_have_account')}{' '}
                <Link to="/register" className="text-teal-600 hover:text-teal-700 dark:text-teal-400 font-semibold">
                    {t('register_btn')}
                </Link>
            </p>

            {/* Custom CSS animations */}
            <style>{`
                @keyframes scan-line {
                    0%, 100% { top: 10%; opacity: 0; }
                    10% { opacity: 1; }
                    50% { top: 85%; opacity: 1; }
                    60% { opacity: 0; }
                }
                .animate-scan-line {
                    position: absolute;
                    animation: scan-line 2.5s ease-in-out infinite;
                }
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    25% { transform: translateX(-5px); }
                    75% { transform: translateX(5px); }
                }
                .animate-shake {
                    animation: shake 0.3s ease-in-out;
                }
                @keyframes animate-in {
                    from { opacity: 0; transform: scale(0.9); }
                    to { opacity: 1; transform: scale(1); }
                }
                .animate-in {
                    animation: animate-in 0.4s ease-out;
                }
            `}</style>
        </div>
    );
};

export default LoginPage;
