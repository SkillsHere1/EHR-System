import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    X,
    Bell,
    BellOff,
    AlertTriangle,
    Calendar,
    Clock,
    FlaskConical,
    Info,
} from 'lucide-react';

// ── Types ───────────────────────────────────────────────────────────────────
type NotifCategory = 'all' | 'critical' | 'scheduling' | 'clinical' | 'system';

export interface Notification {
    id: string;
    category: Exclude<NotifCategory, 'all'>;
    title: string;
    titleAr: string;
    body: string;
    bodyAr: string;
    time: string; // relative label
    timeAr: string;
    read: boolean;
    actions?: { labelKey: string; variant: 'primary' | 'ghost' }[];
}

// ── Mock Data ───────────────────────────────────────────────────────────────
export const MOCK_NOTIFICATIONS: Notification[] = [];

// ── Category Meta ───────────────────────────────────────────────────────────
const CATEGORY_CONFIG: Record<
    Exclude<NotifCategory, 'all'>,
    { icon: typeof AlertTriangle; color: string; bg: string; dot: string }
> = {
    critical: {
        icon: AlertTriangle,
        color: 'text-red-500',
        bg: 'bg-red-500/10 dark:bg-red-500/20',
        dot: 'bg-red-500',
    },
    scheduling: {
        icon: Calendar,
        color: 'text-blue-500',
        bg: 'bg-blue-500/10 dark:bg-blue-500/20',
        dot: 'bg-blue-500',
    },
    clinical: {
        icon: FlaskConical,
        color: 'text-amber-500',
        bg: 'bg-amber-500/10 dark:bg-amber-500/20',
        dot: 'bg-amber-500',
    },
    system: {
        icon: Info,
        color: 'text-teal-500',
        bg: 'bg-teal-500/10 dark:bg-teal-500/20',
        dot: 'bg-teal-500',
    },
};

// ── Tabs Config ─────────────────────────────────────────────────────────────
const TABS: { key: NotifCategory; labelKey: string }[] = [
    { key: 'all', labelKey: 'notif_all' },
    { key: 'critical', labelKey: 'notif_critical' },
    { key: 'scheduling', labelKey: 'notif_scheduling' },
    { key: 'clinical', labelKey: 'notif_clinical' },
    { key: 'system', labelKey: 'notif_system' },
];

// ═══════════════════════════════════════════════════════════════════════════
// Component
// ═══════════════════════════════════════════════════════════════════════════
interface NotificationsDrawerProps {
    open: boolean;
    onClose: () => void;
    notifications: Notification[];
    setNotifications: React.Dispatch<React.SetStateAction<Notification[]>>;
}

const NotificationsDrawer = ({ open, onClose, notifications, setNotifications }: NotificationsDrawerProps) => {
    const { lang, t } = useLanguage();
    const [activeTab, setActiveTab] = useState<NotifCategory>('all');
    const drawerRef = useRef<HTMLDivElement>(null);

    // Close on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        if (open) document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open, onClose]);

    // Close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        if (open) document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [open, onClose]);

    // ── Derived data ────────────────────────────────────────────────────────
    const filtered =
        activeTab === 'all'
            ? notifications
            : notifications.filter((n) => n.category === activeTab);

    const unreadCount = notifications.filter((n) => !n.read).length;

    // ── Handlers ────────────────────────────────────────────────────────────
    const markAllRead = () => {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    };

    const dismissNotif = (id: string) => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
    };

    const markRead = (id: string) => {
        setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
        );
    };

    const handleAction = (notifId: string, actionLabel: string) => {
        // Mark as read on any action
        markRead(notifId);
        if (actionLabel === 'notif_dismiss') {
            dismissNotif(notifId);
        }
        // Other actions would navigate or trigger modals in a real implementation
    };

    // ── Render ──────────────────────────────────────────────────────────────
    return (
        <>
            {/* Backdrop */}
            <div
                className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
                    open ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
            />

            {/* Drawer */}
            <div
                ref={drawerRef}
                className={`fixed top-0 right-0 z-50 h-full w-full max-w-md bg-white dark:bg-gray-800 shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${
                    open ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                {/* ─── Header ───────────────────────────────────────────── */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center">
                            <Bell className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-bold text-gray-900 dark:text-white text-lg">
                                {t('notif_title' as any)}
                            </h2>
                            {unreadCount > 0 && (
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {unreadCount} {lang === 'ar' ? 'غير مقروءة' : 'unread'}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                            <button
                                onClick={markAllRead}
                                className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline px-2 py-1 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-colors"
                            >
                                {t('notif_mark_all_read' as any)}
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* ─── Category Tabs ────────────────────────────────────── */}
                <div className="px-4 pt-3 pb-1 flex gap-1 overflow-x-auto scrollbar-hide">
                    {TABS.map((tab) => {
                        const isActive = activeTab === tab.key;
                        const tabUnread =
                            tab.key === 'all'
                                ? unreadCount
                                : notifications.filter(
                                      (n) => n.category === tab.key && !n.read,
                                  ).length;
                        return (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                                    isActive
                                        ? 'bg-gradient-to-r from-teal-500 to-blue-600 text-white shadow-lg shadow-teal-500/20'
                                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                }`}
                            >
                                {t(tab.labelKey as any)}
                                {tabUnread > 0 && (
                                    <span
                                        className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold ${
                                            isActive
                                                ? 'bg-white/30 text-white'
                                                : 'bg-red-500 text-white'
                                        }`}
                                    >
                                        {tabUnread}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* ─── Notification List ─────────────────────────────────── */}
                <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
                    {filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center py-20">
                            <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mb-4">
                                <BellOff className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                            </div>
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                                {t('notif_no_notifications' as any)}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                                {t('notif_no_notifications_desc' as any)}
                            </p>
                        </div>
                    ) : (
                        filtered.map((notif) => {
                            const config = CATEGORY_CONFIG[notif.category];
                            const Icon = config.icon;
                            return (
                                <div
                                    key={notif.id}
                                    onClick={() => markRead(notif.id)}
                                    className={`relative group rounded-2xl border p-4 transition-all duration-200 cursor-pointer hover:shadow-md ${
                                        notif.read
                                            ? 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700'
                                            : 'bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-750 border-gray-200 dark:border-gray-600 shadow-sm'
                                    }`}
                                >
                                    {/* Unread dot */}
                                    {!notif.read && (
                                        <span
                                            className={`absolute top-4 right-4 w-2.5 h-2.5 rounded-full ${config.dot} animate-pulse`}
                                        />
                                    )}

                                    <div className="flex gap-3">
                                        {/* Icon */}
                                        <div
                                            className={`flex-shrink-0 w-10 h-10 rounded-xl ${config.bg} flex items-center justify-center`}
                                        >
                                            <Icon className={`w-5 h-5 ${config.color}`} />
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2 mb-1">
                                                <h4
                                                    className={`text-sm font-semibold truncate ${
                                                        notif.read
                                                            ? 'text-gray-700 dark:text-gray-300'
                                                            : 'text-gray-900 dark:text-white'
                                                    }`}
                                                >
                                                    {lang === 'ar' ? notif.titleAr : notif.title}
                                                </h4>
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-2">
                                                {lang === 'ar' ? notif.bodyAr : notif.body}
                                            </p>

                                            {/* Footer row: time + actions */}
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="flex items-center gap-1 text-[11px] text-gray-400 dark:text-gray-500">
                                                    <Clock className="w-3 h-3" />
                                                    {lang === 'ar' ? notif.timeAr : notif.time}
                                                </span>

                                                {/* Action buttons */}
                                                {notif.actions && (
                                                    <div className="flex items-center gap-1.5">
                                                        {notif.actions.map((action) => (
                                                            <button
                                                                key={action.labelKey}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleAction(
                                                                        notif.id,
                                                                        action.labelKey,
                                                                    );
                                                                }}
                                                                className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-all duration-200 ${
                                                                    action.variant === 'primary'
                                                                        ? 'bg-gradient-to-r from-teal-500 to-blue-600 text-white shadow-sm hover:shadow-md hover:-translate-y-0.5'
                                                                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                                                }`}
                                                            >
                                                                {t(action.labelKey as any)}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Category pill */}
                                    <div className="absolute top-4 left-4">
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${config.bg} ${config.color}`}
                                        >
                                            {t(
                                                `notif_${notif.category}` as any,
                                            )}
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </>
    );
};

export default NotificationsDrawer;
