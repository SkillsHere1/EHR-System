import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { Lock, Eye, EyeOff, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { authAPI } from '../../api/auth';

const ResetPasswordPage = () => {
    const { lang } = useLanguage();
    const navigate = useNavigate();
    const { uid, token } = useParams<{ uid: string; token: string }>();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const isAr = lang === 'ar';

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!password || password.length < 8) {
            setError(isAr ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' : 'Password must be at least 8 characters');
            return;
        }

        if (password !== confirmPassword) {
            setError(isAr ? 'كلمات المرور غير متطابقة' : 'Passwords do not match');
            return;
        }

        if (!uid || !token) {
            setError(isAr ? 'رابط غير صالح' : 'Invalid reset link');
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            await authAPI.confirmPasswordReset(uid, token, password);
            setSuccess(true);
        } catch (err: any) {
            setError(err.response?.data?.error || (isAr ? 'فشل إعادة تعيين كلمة المرور' : 'Failed to reset password'));
        } finally {
            setIsLoading(false);
        }
    };

    if (success) {
        return (
            <div className="space-y-6 text-center animate-in fade-in zoom-in duration-500">
                <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/20">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {isAr ? 'تم بنجاح!' : 'Success!'}
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-8">
                    {isAr 
                        ? 'تم إعادة تعيين كلمة المرور الخاصة بك بنجاح. يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة.'
                        : 'Your password has been successfully reset. You can now log in with your new password.'}
                </p>
                <button
                    onClick={() => navigate('/login')}
                    className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-teal-500/30 transition-all duration-300"
                >
                    {isAr ? 'العودة لتسجيل الدخول' : 'Return to Login'}
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="text-center lg:text-start">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {isAr ? 'كلمة مرور جديدة' : 'New Password'}
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                    {isAr 
                        ? 'يرجى إدخال كلمة المرور الجديدة أدناه.'
                        : 'Please enter your new password below.'}
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm animate-shake">
                        {error}
                    </div>
                )}

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {isAr ? 'كلمة المرور الجديدة' : 'New Password'}
                    </label>
                    <div className="relative">
                        <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none text-gray-400">
                            <Lock className="w-5 h-5" />
                        </div>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full ps-12 pe-12 py-3.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-300 text-gray-900 dark:text-white"
                            placeholder="••••••••"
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

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                    </label>
                    <div className="relative">
                        <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none text-gray-400">
                            <Lock className="w-5 h-5" />
                        </div>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full ps-12 pe-12 py-3.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-300 text-gray-900 dark:text-white"
                            placeholder="••••••••"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-teal-500/30 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                        <span>{isAr ? 'إعادة تعيين كلمة المرور' : 'Reset Password'}</span>
                    )}
                </button>
            </form>
        </div>
    );
};

export default ResetPasswordPage;
