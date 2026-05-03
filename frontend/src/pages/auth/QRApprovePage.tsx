import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { CheckCircle2, XCircle, Shield, Monitor, Clock, Loader2, Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { authAPI } from '../../api/auth';

const QRApprovePage = () => {
    const { token } = useParams<{ token: string }>();
    const { lang, t } = useLanguage();
    const navigate = useNavigate();
    
    // Status can be: 'loading' | 'login' | 'confirm' | 'approved' | 'error' | 'expired'
    const [status, setStatus] = useState<'loading' | 'login' | 'confirm' | 'approved' | 'error' | 'expired'>('loading');
    const [errorMsg, setErrorMsg] = useState('');
    const [isApproving, setIsApproving] = useState(false);

    // Login state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [loginError, setLoginError] = useState<string | null>(null);

    // Get user from local storage
    const getUserFromStorage = () => {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    };
    
    const [user, setUser] = useState<any>(getUserFromStorage());

    const checkSession = async () => {
        try {
            const res = await authAPI.checkQRStatus(token!);
            if (res.status === 'PENDING') {
                setStatus('confirm');
            } else if (res.status === 'EXPIRED') {
                setStatus('expired');
            } else if (res.status === 'APPROVED') {
                setStatus('approved');
            }
        } catch {
            setStatus('error');
            setErrorMsg(lang === 'ar' ? 'جلسة QR غير صالحة' : 'Invalid QR session');
        }
    };

    // Initial check
    useEffect(() => {
        const accessToken = localStorage.getItem('access_token');
        if (!accessToken || !user) {
            // Not logged in — show inline login form instead of redirecting
            setStatus('login');
            return;
        }
        
        checkSession();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim() || !password.trim()) {
            setLoginError(lang === 'ar' ? 'يرجى إدخال جميع الحقول' : 'Please fill all fields');
            return;
        }

        setIsLoggingIn(true);
        setLoginError(null);

        try {
            const response = await authAPI.login({ email: email.trim(), password });
            
            // Save to storage
            localStorage.setItem('access_token', response.access);
            localStorage.setItem('refresh_token', response.refresh);
            localStorage.setItem('user', JSON.stringify(response.user));
            
            // Update local state
            setUser(response.user);
            
            // Now check the QR session again
            setStatus('loading');
            await checkSession();
        } catch (err: any) {
            setLoginError(err.response?.data?.error || err.response?.data?.detail || (lang === 'ar' ? 'فشل تسجيل الدخول' : 'Login failed'));
            setIsLoggingIn(false);
        }
    };

    const handleApprove = async () => {
        setIsApproving(true);
        try {
            await authAPI.approveQRLogin(token!);
            setStatus('approved');
        } catch (err: any) {
            const msg = err.response?.data?.error || (lang === 'ar' ? 'فشل الموافقة' : 'Approval failed');
            setErrorMsg(msg);
            setStatus('error');
        } finally {
            setIsApproving(false);
        }
    };

    const handleDeny = () => {
        navigate('/');
    };

    const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4">
            {/* Background blurs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
            </div>

            <div className="relative z-10 w-full max-w-md">
                <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/10 text-center">
                    {status === 'loading' && (
                        <div className="py-8">
                            <Loader2 className="w-12 h-12 text-teal-400 animate-spin mx-auto mb-4" />
                            <p className="text-white/80">
                                {lang === 'ar' ? 'جاري التحقق من الجلسة...' : 'Verifying session...'}
                            </p>
                        </div>
                    )}

                    {status === 'login' && (
                        <div className="text-start space-y-6">
                            <div className="text-center mb-6">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500/20 to-blue-500/20 border border-teal-400/30 flex items-center justify-center mx-auto mb-4">
                                    <Monitor className="w-8 h-8 text-teal-400" />
                                </div>
                                <h2 className="text-2xl font-bold text-white mb-2">
                                    {lang === 'ar' ? 'سجل دخولك للموافقة' : 'Sign in to Approve'}
                                </h2>
                                <p className="text-blue-200/70 text-sm">
                                    {lang === 'ar' 
                                        ? 'يرجى تسجيل الدخول أولاً للموافقة على عملية الدخول هذه.'
                                        : 'Please sign in to your account first to approve this login request.'}
                                </p>
                            </div>

                            <form onSubmit={handleLogin} className="space-y-4">
                                {loginError && (
                                    <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-xl text-red-200 text-sm text-center">
                                        {loginError}
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-blue-100 mb-1.5">
                                        {t('email_label')}
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none text-blue-200/50">
                                            <Mail className="w-5 h-5" />
                                        </div>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full ps-12 pe-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all text-white placeholder-blue-200/30"
                                            placeholder={t('email_placeholder')}
                                            dir="ltr"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-blue-100 mb-1.5">
                                        {t('password_label')}
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none text-blue-200/50">
                                            <Lock className="w-5 h-5" />
                                        </div>
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full ps-12 pe-12 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all text-white placeholder-blue-200/30"
                                            placeholder={t('password_placeholder')}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute inset-y-0 end-0 flex items-center pe-4 text-blue-200/50 hover:text-white transition-colors"
                                        >
                                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isLoggingIn}
                                    className="w-full mt-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-teal-500/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isLoggingIn ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <>
                                            <span>{lang === 'ar' ? 'متابعة' : 'Continue'}</span>
                                            <ArrowIcon className="w-5 h-5" />
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    )}

                    {status === 'confirm' && (
                        <div className="space-y-6">
                            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-teal-500/20 to-blue-500/20 border border-teal-400/30 flex items-center justify-center mx-auto">
                                <Monitor className="w-10 h-10 text-teal-400" />
                            </div>

                            <div>
                                <h2 className="text-2xl font-bold text-white mb-2">
                                    {lang === 'ar' ? 'تأكيد تسجيل الدخول' : 'Confirm Login'}
                                </h2>
                                <p className="text-blue-200/70 text-sm">
                                    {lang === 'ar'
                                        ? 'هل تريد تسجيل الدخول على جهاز آخر؟'
                                        : 'A new device is trying to sign in to your account.'}
                                </p>
                            </div>

                            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-blue-500 flex items-center justify-center text-white font-bold">
                                        {(user?.first_name?.[0] || user?.username?.[0] || 'U').toUpperCase()}
                                    </div>
                                    <div className="text-start">
                                        <p className="text-white font-medium text-sm">
                                            {user?.first_name} {user?.last_name || user?.username}
                                        </p>
                                        <p className="text-blue-200/60 text-xs">{user?.email}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-blue-200/50">
                                    <Shield className="w-3 h-3" />
                                    <span>{lang === 'ar' ? 'اتصال آمن ومشفر' : 'Secure & Encrypted Connection'}</span>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={handleDeny}
                                    className="flex-1 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium transition-all border border-white/10"
                                >
                                    {lang === 'ar' ? 'رفض' : 'Deny'}
                                </button>
                                <button
                                    onClick={handleApprove}
                                    disabled={isApproving}
                                    className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-teal-500/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isApproving ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="w-5 h-5" />
                                    )}
                                    <span>{lang === 'ar' ? 'موافقة' : 'Approve'}</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {status === 'approved' && (
                        <div className="py-8 space-y-4">
                            <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto">
                                <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">
                                {lang === 'ar' ? 'تم تسجيل الدخول بنجاح!' : 'Login Approved!'}
                            </h2>
                            <p className="text-blue-200/70 text-sm">
                                {lang === 'ar'
                                    ? 'تم تسجيل الدخول على الجهاز الآخر. يمكنك إغلاق هذه الصفحة.'
                                    : 'The other device is now signed in. You can close this page.'}
                            </p>
                            <button
                                onClick={() => navigate('/')}
                                className="mt-4 py-3 px-6 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium transition-all border border-white/10"
                            >
                                {lang === 'ar' ? 'العودة للوحة التحكم' : 'Go to Dashboard'}
                            </button>
                        </div>
                    )}

                    {status === 'expired' && (
                        <div className="py-8 space-y-4">
                            <div className="w-20 h-20 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto">
                                <Clock className="w-12 h-12 text-amber-400" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">
                                {lang === 'ar' ? 'انتهت صلاحية الرمز' : 'QR Code Expired'}
                            </h2>
                            <p className="text-blue-200/70 text-sm">
                                {lang === 'ar'
                                    ? 'يرجى مسح رمز QR جديد من الجهاز الآخر.'
                                    : 'Please scan a new QR code from the other device.'}
                            </p>
                        </div>
                    )}

                    {status === 'error' && (
                        <div className="py-8 space-y-4">
                            <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto">
                                <XCircle className="w-12 h-12 text-red-400" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">
                                {lang === 'ar' ? 'حدث خطأ' : 'Something Went Wrong'}
                            </h2>
                            <p className="text-red-300/70 text-sm">{errorMsg}</p>
                            <button
                                onClick={() => navigate('/')}
                                className="mt-4 py-3 px-6 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium transition-all border border-white/10"
                            >
                                {lang === 'ar' ? 'العودة' : 'Go Back'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default QRApprovePage;
