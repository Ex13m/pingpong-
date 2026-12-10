import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Globe,
  Monitor,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL, fetchAdminAnalytics } from '../services/firebase';
import { useLanguage } from '../services/i18n';
import { AdminAnalyticsSummary, VisualTheme } from '../types';
import { PlayerAvatar } from './PlayerAvatar';

interface AdminStatsModalProps {
  open: boolean;
  isAdmin: boolean;
  theme: VisualTheme;
  onClose: () => void;
}

type SortKey = 'lastSeen' | 'firstSeen' | 'visits';

export const AdminStatsModal: React.FC<AdminStatsModalProps> = ({
  open,
  isAdmin,
  theme,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const isAtari = theme === 'atari';

  const [data, setData] = useState<AdminAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('lastSeen');

  const loadAnalytics = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const summary = await fetchAdminAnalytics();
      setData(summary);
    } catch {
      setError(
        isEn
          ? 'Could not load statistics. Please verify your connection and admin permissions.'
          : 'Не удалось загрузить статистику. Проверьте соединение и права доступа.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isEn]);

  useEffect(() => {
    if (open && isAdmin) {
      void loadAnalytics();
    }
  }, [open, isAdmin, loadAnalytics]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? data.registeredUsers.filter(
          (u) =>
            u.email.toLowerCase().includes(q) ||
            u.callsign.toLowerCase().includes(q) ||
            u.displayName.toLowerCase().includes(q)
        )
      : [...data.registeredUsers];

    return list.sort((a, b) => {
      if (sortBy === 'visits') {
        return b.visitCount - a.visitCount || (b.lastSeenAt?.toMillis?.() ?? 0) - (a.lastSeenAt?.toMillis?.() ?? 0);
      }
      if (sortBy === 'firstSeen') {
        return (b.firstSeenAt?.toMillis?.() ?? 0) - (a.firstSeenAt?.toMillis?.() ?? 0);
      }
      return (b.lastSeenAt?.toMillis?.() ?? 0) - (a.lastSeenAt?.toMillis?.() ?? 0);
    });
  }, [data, searchQuery, sortBy]);

  if (!open || !isAdmin) return null;

  const locale = isEn ? 'en-US' : 'ru-RU';
  const formatDateTime = (ts?: { toMillis: () => number } | null): string => {
    const ms = ts?.toMillis?.();
    if (!ms) return '—';
    return new Date(ms).toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatShortDay = (dayKey: string): string => {
    const parts = dayKey.split('-');
    if (parts.length !== 3) return dayKey;
    return `${parts[2]}.${parts[1]}`;
  };

  const maxDayTotal = data
    ? Math.max(1, ...data.dailySeries.map((d) => d.total))
    : 1;

  const sampledTotal = data ? Math.max(1, data.sampledVisitCount) : 1;
  const authPct = data ? Math.round((data.authenticatedVisitsSampled / sampledTotal) * 100) : 0;
  const mobilePct = data ? Math.round((data.mobileVisitsSampled / sampledTotal) * 100) : 0;
  const ruPct = data ? Math.round((data.ruVisitsSampled / sampledTotal) * 100) : 0;

  return (
    <div
      data-no-i18n="1"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
          isAtari
            ? 'bg-[#17120e] border-[#57422e] text-[#f4efe6]'
            : 'bg-slate-950 border-slate-700/90 text-slate-100'
        }`}
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b ${
            isAtari ? 'border-[#3d2e20] bg-[#1f1812]' : 'border-slate-800 bg-slate-900/90'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isAtari
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  {isEn ? 'Private Analytics Dashboard' : 'Статистика посещений и пользователей'}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-mono-tabular font-semibold text-emerald-300">
                  <ShieldCheck className="w-3 h-3" />
                  {ADMIN_EMAIL}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {isEn
                  ? 'Visible only to you. Enforced in Firestore security rules.'
                  : 'Доступно только вам. Защищено правилами безопасности Firestore.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAnalytics()}
              disabled={loading}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                isAtari
                  ? 'border-[#5a432b] bg-[#241b13] text-amber-200 hover:border-amber-400'
                  : 'border-slate-700 bg-slate-900 text-cyan-200 hover:border-cyan-400'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Обновить'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              aria-label={isEn ? 'Close' : 'Закрыть'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 px-4 py-3 text-sm text-rose-200 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void loadAnalytics()}
                className="rounded-lg bg-rose-500/30 hover:bg-rose-500/50 px-3 py-1 text-xs font-semibold text-white cursor-pointer"
              >
                {isEn ? 'Retry' : 'Повторить'}
              </button>
            </div>
          )}

          {loading && !data ? (
            <div className="py-16 text-center text-sm text-slate-400">
              {isEn ? 'Loading private analytics...' : 'Загрузка статистики...'}
            </div>
          ) : data ? (
            <>
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div
                  className={`rounded-xl border p-4 ${
                    isAtari
                      ? 'bg-[#201912] border-[#3f3021]'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span>{isEn ? 'Registered Users' : 'Зарегистрировано'}</span>
                    <Users className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono-tabular">
                    {data.totalRegisteredUsers.toLocaleString(locale)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {isEn ? 'Google-verified accounts' : 'Аккаунты через Google'}
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-4 ${
                    isAtari
                      ? 'bg-[#201912] border-[#3f3021]'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span>{isEn ? 'Total Visits' : 'Всего посещений'}</span>
                    <Activity className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono-tabular">
                    {data.totalVisits.toLocaleString(locale)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {isEn
                      ? `Last 7 days: ${data.visitsLast7Days.toLocaleString(locale)}`
                      : `За 7 дней: ${data.visitsLast7Days.toLocaleString(locale)}`}
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-4 ${
                    isAtari
                      ? 'bg-[#201912] border-[#3f3021]'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span>{isEn ? 'Visits Today (UTC)' : 'Сегодня (UTC)'}</span>
                    <BarChart3 className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono-tabular">
                    {data.visitsToday.toLocaleString(locale)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {isEn ? 'Guests + signed-in' : 'Гости + авторизованные'}
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-4 ${
                    isAtari
                      ? 'bg-[#201912] border-[#3f3021]'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span>{isEn ? 'Unique Visitors' : 'Уникальных'}</span>
                    <UserCheck className="w-4 h-4 text-violet-400" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono-tabular">
                    {data.uniqueVisitorsSampled.toLocaleString(locale)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {isEn
                      ? `Across last ${data.sampledVisitCount} visits`
                      : `Из последних ${data.sampledVisitCount} визитов`}
                  </div>
                </div>
              </div>

              {/* 7-Day Activity Chart + Audience Split */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div
                  className={`lg:col-span-2 rounded-xl border p-4 ${
                    isAtari
                      ? 'bg-[#201912] border-[#3f3021]'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className="text-sm font-bold">
                      {isEn ? 'Visits — Last 7 Days' : 'Посещения за последние 7 дней'}
                    </h3>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                        {isEn ? 'Signed-in' : 'С аккаунтом'}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-amber-400/80" />
                        {isEn ? 'Guests' : 'Гости'}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
                    {data.dailySeries.map((day) => {
                      const totalHeightPct = Math.max(
                        day.total > 0 ? 12 : 3,
                        Math.round((day.total / maxDayTotal) * 100)
                      );
                      const authSharePct =
                        day.total > 0 ? Math.round((day.authenticated / day.total) * 100) : 0;
                      return (
                        <div
                          key={day.dayKey}
                          className="flex flex-col items-center gap-1.5 h-full justify-end"
                          title={`${day.dayKey}: ${day.total} (${day.authenticated} auth / ${day.guest} guest)`}
                        >
                          <span className="text-[11px] font-mono-tabular font-bold text-slate-300">
                            {day.total}
                          </span>
                          <div className="w-full max-w-[36px] flex-1 flex items-end">
                            <div
                              className="w-full rounded-t-md overflow-hidden bg-white/5 flex flex-col justify-end transition-all"
                              style={{ height: `${totalHeightPct}%` }}
                            >
                              {day.total > 0 ? (
                                <>
                                  <div
                                    className="w-full bg-amber-400/80"
                                    style={{ height: `${100 - authSharePct}%` }}
                                  />
                                  <div
                                    className="w-full bg-emerald-400"
                                    style={{ height: `${authSharePct}%` }}
                                  />
                                </>
                              ) : (
                                <div className="w-full h-full bg-slate-700/40" />
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] font-mono-tabular text-slate-400">
                            {formatShortDay(day.dayKey)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Splits */}
                <div
                  className={`rounded-xl border p-4 space-y-4 ${
                    isAtari
                      ? 'bg-[#201912] border-[#3f3021]'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <h3 className="text-sm font-bold">
                    {isEn ? 'Traffic Breakdown' : 'Структура посещений'}
                  </h3>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">
                        {isEn ? 'Signed-in vs Guests' : 'Авторизованные / Гости'}
                      </span>
                      <span className="font-mono-tabular text-emerald-300">
                        {authPct}% / {100 - authPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-amber-400/35 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${authPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
                      <span>{data.authenticatedVisitsSampled}</span>
                      <span>{data.guestVisitsSampled}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-slate-300">
                        <Monitor className="w-3.5 h-3.5 text-cyan-400" />
                        <Smartphone className="w-3.5 h-3.5 text-violet-400" />
                        {isEn ? 'Desktop vs Mobile' : 'ПК / Телефон'}
                      </span>
                      <span className="font-mono-tabular text-cyan-300">
                        {100 - mobilePct}% / {mobilePct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-violet-400/40 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400"
                        style={{ width: `${100 - mobilePct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
                      <span>{data.desktopVisitsSampled}</span>
                      <span>{data.mobileVisitsSampled}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-slate-300">
                        <Globe className="w-3.5 h-3.5 text-amber-400" />
                        RU / EN
                      </span>
                      <span className="font-mono-tabular text-amber-300">
                        {ruPct}% / {100 - ruPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-sky-400/40 overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${ruPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
                      <span>RU: {data.ruVisitsSampled}</span>
                      <span>EN: {data.enVisitsSampled}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Registered Users Directory */}
              <div
                className={`rounded-xl border overflow-hidden ${
                  isAtari
                    ? 'bg-[#201912] border-[#3f3021]'
                    : 'bg-slate-900/75 border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-white/10">
                  <div>
                    <h3 className="text-sm font-bold">
                      {isEn
                        ? `Registered Users (${filteredUsers.length}/${data.totalRegisteredUsers})`
                        : `Зарегистрированные пользователи (${filteredUsers.length} из ${data.totalRegisteredUsers})`}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {isEn
                        ? 'Every user who signed in with Google is tracked here automatically.'
                        : 'Здесь автоматически отображаются все игроки, вошедшие через Google.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={isEn ? 'Search email or name...' : 'Поиск по email или нику...'}
                        className="rounded-lg border border-white/15 bg-black/35 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 w-52"
                      />
                    </div>
                    <div className="inline-flex rounded-lg border border-white/15 bg-black/35 p-0.5 text-[11px]">
                      {(
                        [
                          { id: 'lastSeen', label: isEn ? 'Recent' : 'Последний визит' },
                          { id: 'firstSeen', label: isEn ? 'Newest' : 'Регистрация' },
                          { id: 'visits', label: isEn ? 'Visits' : 'Визиты' },
                        ] as Array<{ id: SortKey; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSortBy(opt.id)}
                          className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            sortBy === opt.id
                              ? isAtari
                                ? 'bg-amber-500 text-[#14100b]'
                                : 'bg-cyan-400 text-slate-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    {isEn ? 'No matching registered users yet.' : 'Пользователи пока не найдены.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-black/30 text-[11px] uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-4 py-2.5">{isEn ? 'Player' : 'Игрок'}</th>
                          <th className="px-4 py-2.5">Email</th>
                          <th className="px-4 py-2.5 text-right">{isEn ? 'Visits' : 'Визиты'}</th>
                          <th className="px-4 py-2.5">{isEn ? 'Device / Lang' : 'Устр. / Язык'}</th>
                          <th className="px-4 py-2.5">{isEn ? 'Registered' : 'Регистрация'}</th>
                          <th className="px-4 py-2.5">{isEn ? 'Last Seen' : 'Последний вход'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredUsers.map((u) => (
                          <tr key={u.uid} className="hover:bg-white/[0.03]">
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2.5 min-w-[140px]">
                                <PlayerAvatar
                                  avatar={u.avatar}
                                  name={u.callsign}
                                  size="xs"
                                />
                                <div className="min-w-0">
                                  <div className="font-semibold text-white truncate max-w-[140px]">
                                    {u.callsign}
                                  </div>
                                  {u.displayName && u.displayName !== u.callsign && (
                                    <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                                      {u.displayName}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 font-mono-tabular text-slate-200">
                              {u.email}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono-tabular font-bold text-amber-300">
                              {u.visitCount.toLocaleString(locale)}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-slate-300">
                              <span className="inline-flex items-center gap-1 mr-2">
                                {u.lastDevice === 'mobile' ? (
                                  <Smartphone className="w-3.5 h-3.5 text-violet-400" />
                                ) : (
                                  <Monitor className="w-3.5 h-3.5 text-cyan-400" />
                                )}
                                {u.lastDevice === 'mobile'
                                  ? isEn
                                    ? 'Mobile'
                                    : 'Моб.'
                                  : isEn
                                    ? 'Desktop'
                                    : 'ПК'}
                              </span>
                              <span className="font-mono-tabular uppercase text-[11px] text-slate-400">
                                {u.lastLang}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 font-mono-tabular whitespace-nowrap text-slate-400">
                              {formatDateTime(u.firstSeenAt)}
                            </td>
                            <td className="px-4 py-2.5 font-mono-tabular whitespace-nowrap text-slate-200">
                              {formatDateTime(u.lastSeenAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
