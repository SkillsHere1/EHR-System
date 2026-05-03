import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    Users, Search, Trash2, Mail, Phone, Loader2,
    AlertTriangle, Shield, RefreshCw, ChevronUp, ChevronDown,
    CalendarDays, LogIn
} from 'lucide-react';
import { staffAPI, type StaffMember } from '../../api/staff';

type SortKey = 'full_name' | 'role' | 'date_joined' | 'last_login';
type SortDir = 'asc' | 'desc';

const StaffManagementPage = () => {
    const { lang } = useLanguage();
    const isAr = lang === 'ar';

    /* ── list state ────────────────────────────────────────────── */
    const [staff, setStaff] = useState<StaffMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('full_name');
    const [sortDir, setSortDir] = useState<SortDir>('asc');

    /* ── delete modal ─────────────────────────────────────────── */
    const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);
    const [deleting, setDeleting] = useState(false);

    /* ── fetch ─────────────────────────────────────────────────── */
    useEffect(() => { fetchStaff(); }, []);

    const fetchStaff = async () => {
        try {
            setLoading(true); setError(null);
            const data = await staffAPI.getAll();
            setStaff(Array.isArray(data) ? data : []);
        } catch (err: any) {
            if (err.response?.status === 403) {
                setError(isAr ? 'ليس لديك صلاحية الوصول' : 'Access denied. Administrator privileges required.');
            } else {
                setError(isAr ? 'فشل تحميل قائمة الموظفين' : 'Failed to load staff list.');
            }
            setStaff([]);
        } finally { setLoading(false); }
    };

    /* ── delete ───────────────────────────────────────────────── */
    const confirmDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await staffAPI.delete(deleteTarget.id);
            setStaff(prev => prev.filter(s => s.id !== deleteTarget.id));
            setDeleteTarget(null);
        } catch (err: any) {
            alert(err.response?.data?.error || (isAr ? 'فشل إزالة الموظف' : 'Failed to remove staff member'));
        } finally { setDeleting(false); }
    };

    /* ── sort / filter ─────────────────────────────────────────── */
    const toggleSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir('asc'); }
    };

    const filtered = useMemo(() => {
        let list = [...staff];
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(s =>
                (s.full_name && s.full_name.toLowerCase().includes(q)) ||
                (s.email && s.email.toLowerCase().includes(q)) ||
                (s.phone_number && s.phone_number.includes(q)) ||
                (s.role_display && s.role_display.toLowerCase().includes(q))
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
    }, [staff, searchQuery, sortKey, sortDir]);

    /* ── helpers ───────────────────────────────────────────────── */
    const fmtDate = (d: string | null) => {
        if (!d) return '—';
        try { return new Date(d).toLocaleDateString(isAr ? 'ar' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
        catch { return d; }
    };

    const fmtDateTime = (d: string | null) => {
        if (!d) return '—';
        try { return new Date(d).toLocaleString(isAr ? 'ar' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
        catch { return d; }
    };

    const SortIcon = ({ col }: { col: SortKey }) => {
        if (sortKey !== col) return <ChevronUp className="w-3.5 h-3.5 opacity-0 group-hover:opacity-30 transition-opacity" />;
        return sortDir === 'asc'
            ? <ChevronUp className="w-3.5 h-3.5 text-indigo-400" />
            : <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />;
    };

    const getRoleColors = (role: string) => {
        switch (role) {
            case 'ADMIN': return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 ring-purple-500/20';
            case 'DOCTOR': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20';
            case 'PHARMACIST': return 'bg-teal-500/10 text-teal-600 dark:text-teal-400 ring-teal-500/20';
            case 'LAB_TECH': return 'bg-orange-500/10 text-orange-600 dark:text-orange-400 ring-orange-500/20';
            default: return 'bg-gray-500/10 text-gray-600 dark:text-gray-400 ring-gray-500/20';
        }
    };

    // User context to prevent self-deletion
    const userStr = localStorage.getItem('user');
    const currentUser = userStr ? JSON.parse(userStr) : null;

    /* ━━━━━━ RENDER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
    return (
        <div className="space-y-6 min-h-[calc(100vh-6rem)]">

            {/* ─── HEADER ─────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-600/20 flex items-center justify-center">
                            <Shield className="w-5 h-5 text-indigo-500" />
                        </div>
                        {isAr ? 'إدارة الموظفين' : 'Staff Management'}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
                        {loading ? (isAr ? 'جاري التحميل…' : 'Loading…')
                            : error ? (isAr ? 'خطأ' : 'Error')
                                : isAr ? `${staff.length} موظف مسجّل` : `${staff.length} registered staff`}
                    </p>
                </div>
                <button onClick={fetchStaff}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm text-gray-700 dark:text-gray-200
                               bg-white dark:bg-[#1F2940] border border-gray-200 dark:border-[#2A3A5C]
                               hover:bg-gray-50 dark:hover:bg-[#2A3A5C] transition-all duration-200">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    {isAr ? 'تحديث' : 'Refresh'}
                </button>
            </div>

            {/* ─── LOADING ────────────────────────────────── */}
            {loading && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 overflow-hidden">
                    <div className="p-4 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                        <div className="h-10 w-72 bg-gray-200 dark:bg-[#2A3A5C] rounded-lg animate-pulse" />
                    </div>
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-gray-200 dark:border-[#2A3A5C]/30 last:border-0">
                            <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-[#2A3A5C] animate-pulse" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-48 bg-gray-200 dark:bg-[#2A3A5C] rounded animate-pulse" />
                                <div className="h-3 w-32 bg-gray-200 dark:bg-[#2A3A5C] rounded animate-pulse" />
                            </div>
                            <div className="h-6 w-24 bg-gray-200 dark:bg-[#2A3A5C] rounded-full animate-pulse" />
                        </div>
                    ))}
                </div>
            )}

            {/* ─── ERROR ──────────────────────────────────── */}
            {!loading && error && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-red-500/30 p-12 flex flex-col items-center text-center">
                    <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
                        <AlertTriangle className="w-8 h-8 text-red-500" />
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 mb-6">{error}</p>
                    <button onClick={fetchStaff}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 dark:bg-[#2A3A5C] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#344663] transition-colors text-sm font-medium">
                        <RefreshCw className="w-4 h-4" /> {isAr ? 'إعادة المحاولة' : 'Try Again'}
                    </button>
                </div>
            )}

            {/* ─── DATA TABLE ─────────────────────────────── */}
            {!loading && !error && staff.length > 0 && (
                <div className="bg-white dark:bg-[#1F2940] rounded-2xl border border-gray-200 dark:border-[#2A3A5C]/50 overflow-hidden shadow-sm">

                    {/* search bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b border-gray-200 dark:border-[#2A3A5C]/50 bg-gray-50/50 dark:bg-[#1a2436]/50">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                            <input type="text" value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder={isAr ? 'بحث بالاسم، الإيميل، الدور…' : 'Search by name, email, role…'}
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] text-gray-900 dark:text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all"
                            />
                        </div>
                        <p className="text-xs text-gray-500">
                            {isAr ? `${filtered.length} نتيجة` : `${filtered.length} result${filtered.length !== 1 ? 's' : ''}`}
                        </p>
                    </div>

                    {/* table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-[#1a2436] text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-[#2A3A5C]/50">
                                    <th className="px-6 py-4 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('full_name')}>
                                        <span className="inline-flex items-center gap-1">{isAr ? 'الموظف' : 'Staff Member'} <SortIcon col="full_name" /></span>
                                    </th>
                                    <th className="px-6 py-4 font-semibold cursor-pointer group select-none" onClick={() => toggleSort('role')}>
                                        <span className="inline-flex items-center gap-1">{isAr ? 'الدور' : 'Role'} <SortIcon col="role" /></span>
                                    </th>
                                    <th className="px-6 py-4 font-semibold">{isAr ? 'التواصل' : 'Contact'}</th>
                                    <th className="px-6 py-4 font-semibold cursor-pointer group select-none hidden md:table-cell" onClick={() => toggleSort('date_joined')}>
                                        <span className="inline-flex items-center gap-1">{isAr ? 'تاريخ الانضمام' : 'Joined'} <SortIcon col="date_joined" /></span>
                                    </th>
                                    <th className="px-6 py-4 font-semibold cursor-pointer group select-none hidden lg:table-cell" onClick={() => toggleSort('last_login')}>
                                        <span className="inline-flex items-center gap-1">{isAr ? 'آخر دخول' : 'Last Login'} <SortIcon col="last_login" /></span>
                                    </th>
                                    <th className="px-6 py-4 font-semibold text-right">{isAr ? 'إجراءات' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-[#2A3A5C]/30">
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center">
                                            <Search className="w-8 h-8 mx-auto mb-3 text-gray-400" />
                                            <p className="text-gray-500">{isAr ? 'لا توجد نتائج مطابقة' : 'No matching staff found'}</p>
                                        </td>
                                    </tr>
                                ) : filtered.map(member => {
                                    const isSelf = currentUser?.id === member.id;
                                    return (
                                        <tr key={member.id}
                                            className="hover:bg-gray-50 dark:hover:bg-[#243047] transition-colors duration-150">
                                            {/* Name / Avatar */}
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm shrink-0 shadow-sm overflow-hidden">
                                                        {member.profile_image ? (
                                                            <img 
                                                                src={member.profile_image.startsWith('/') ? `http://${window.location.hostname}:8000${member.profile_image}` : member.profile_image} 
                                                                alt="" 
                                                                className="w-full h-full object-cover" 
                                                            />
                                                        ) : (
                                                            (member.full_name || '?').charAt(0).toUpperCase()
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <p className="font-semibold text-gray-900 dark:text-white">{member.full_name}</p>
                                                            {isSelf && (
                                                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                                                                    {isAr ? 'أنت' : 'YOU'}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">@{member.username}</p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Role */}
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ring-1 ${getRoleColors(member.role)}`}>
                                                    {member.role_display}
                                                </span>
                                            </td>

                                            {/* Contact */}
                                            <td className="px-6 py-4">
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300 text-xs">
                                                        <Mail className="w-3.5 h-3.5 text-gray-400" />
                                                        <a href={`mailto:${member.email}`} className="hover:text-indigo-500 transition-colors truncate max-w-[150px]" title={member.email}>{member.email}</a>
                                                    </div>
                                                    {member.phone_number && (
                                                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300 text-xs">
                                                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                                                            <span>{member.phone_number}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Joined */}
                                            <td className="px-6 py-4 hidden md:table-cell text-gray-600 dark:text-gray-300 text-xs">
                                                <div className="flex items-center gap-1.5">
                                                    <CalendarDays className="w-3.5 h-3.5 text-gray-400" />
                                                    {fmtDate(member.date_joined)}
                                                </div>
                                            </td>

                                            {/* Last Login */}
                                            <td className="px-6 py-4 hidden lg:table-cell text-gray-600 dark:text-gray-300 text-xs">
                                                <div className="flex items-center gap-1.5">
                                                    <LogIn className="w-3.5 h-3.5 text-gray-400" />
                                                    {fmtDateTime(member.last_login)}
                                                </div>
                                            </td>

                                            {/* Actions */}
                                            <td className="px-6 py-4">
                                                <div className="flex items-center justify-end">
                                                    {!isSelf && (
                                                        <button onClick={() => setDeleteTarget(member)}
                                                            className="p-2 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all group"
                                                            title={isAr ? 'إزالة الموظف' : 'Remove Staff Member'}>
                                                            <Trash2 className="w-4.5 h-4.5 group-hover:scale-110 transition-transform" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
               DELETE CONFIRMATION MODAL
               ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {deleteTarget && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
                    <div className="relative bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] rounded-2xl shadow-2xl max-w-md w-full p-0 overflow-hidden animate-[fadeScale_0.2s_ease-out]">
                        <div className="h-1 bg-gradient-to-r from-red-500 to-orange-500" />
                        
                        <div className="p-6 text-center">
                            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4 ring-1 ring-red-500/20">
                                <AlertTriangle className="w-8 h-8 text-red-500" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                                {isAr ? 'إزالة موظف' : 'Remove Staff Member'}
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
                                {isAr
                                    ? 'هل أنت متأكد من رغبتك في إزالة هذا الموظف؟ لن يتمكن من الوصول إلى النظام بعد الآن.'
                                    : 'Are you sure you want to remove this staff member? They will no longer have access to the system.'}
                            </p>

                            <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 dark:bg-[#141B2D] border border-gray-200 dark:border-[#2A3A5C] mb-8">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                                    {deleteTarget.full_name.charAt(0).toUpperCase()}
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{deleteTarget.full_name}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{deleteTarget.email}</p>
                                </div>
                                <div className="ml-auto">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${getRoleColors(deleteTarget.role)}`}>
                                        {deleteTarget.role_display}
                                    </span>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button onClick={() => setDeleteTarget(null)}
                                    className="flex-1 px-4 py-3 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-[#1A2235] border border-gray-200 dark:border-[#2A3A5C] hover:bg-gray-50 dark:hover:bg-[#2A3A5C] transition-colors">
                                    {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                                <button onClick={confirmDelete} disabled={deleting}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 transition-colors shadow-lg shadow-red-600/20">
                                    {deleting ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <Trash2 className="w-4.5 h-4.5" />}
                                    {isAr ? 'تأكيد الإزالة' : 'Yes, Remove'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes fadeScale {
                    from { transform: scale(.95); opacity: 0; }
                    to   { transform: scale(1);   opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default StaffManagementPage;
