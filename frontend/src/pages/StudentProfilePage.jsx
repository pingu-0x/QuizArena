import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  Flame,
  History,
  Layers,
  Lock,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { studentsApi } from '../api/students';
import { extractErrorMessage } from '../api/client';
import { CATEGORY_CONFIG } from '../constants/categories';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { translate, useTranslation } from '../store/i18nStore';
import { NavigationHeader } from '../components/NavigationHeader';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CategoryBadge } from '../components/CategoryBadge';
import { UserAvatar } from '../components/UserAvatar';
import { CollapsibleSection } from '../components/CollapsibleSection';

const SECTIONS_STORAGE_KEY = 'quizarena_profile_sections';
const DEFAULT_SECTIONS = {
  achievements: true,
  categoryProgress: true,
  recentAttempts: true,
};

function loadSectionState() {
  try {
    const raw = localStorage.getItem(SECTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_SECTIONS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SECTIONS, ...parsed };
  } catch {
    return DEFAULT_SECTIONS;
  }
}

export function StudentProfilePage() {
  const { t, locale } = useTranslation();
  const theme = useThemeStore((s) => s.theme);
  const authUser = useAuthStore((s) => s.user);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openSections, setOpenSections] = useState(loadSectionState);

  const toggleSection = (key) => {
    setOpenSections((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await studentsApi.getMyStats();
        if (active) setStats(data);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, translate('app.errorUnexpected')));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#334155' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#e2e8f0',
    color: isDark ? '#f8fafc' : '#0f172a',
    borderRadius: '12px',
    fontSize: '12px',
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <LoadingSpinner />
      </main>
    );
  }

  if (error || !stats) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-10">
        <NavigationHeader backTo="/student" />
        <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      </main>
    );
  }

  const trendChartData = stats.score_trend.map((pt, idx) => ({
    label: `#${idx + 1}`,
    quiz: pt.quiz_title,
    percentage: pt.percentage,
    score: Number(pt.score),
  }));

  const categoryChartData = stats.category_progress.map((cp) => ({
    category: cp.category,
    label: t(`categories.${cp.category}`),
    mastery: cp.mastery_percent,
    color: (CATEGORY_CONFIG[cp.category] || CATEGORY_CONFIG.INFORMATIQUE).bar,
  }));

  const unlockedBadgesCount = stats.achievements.filter((b) => b.unlocked).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <NavigationHeader
        backTo="/student"
        breadcrumbs={[
          { label: t('nav.dashboard'), to: '/student' },
          { label: t('profile.title') },
        ]}
      />

      {/* Read-Only Profile Identity Header */}
      <section className="bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <UserAvatar
            fullName={authUser?.full_name || stats.full_name}
            avatarUrl={authUser?.avatar_url ?? stats.avatar_url}
            size="lg"
            variant="glass"
          />
          <div className="min-w-0">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 mb-1">
              {t('nav.student')}
            </span>
            <h1 className="text-2xl font-bold truncate">
              {authUser?.full_name || stats.full_name}
            </h1>
            <p className="text-sm text-indigo-100 truncate">{stats.email}</p>
            <p className="text-xs text-indigo-100/90 mt-2 max-w-xl leading-relaxed">
              {(authUser?.bio ?? stats.bio) || t('profile.noBio')}
            </p>
          </div>
        </div>
        <div className="text-start sm:text-end shrink-0">
          <p className="text-xs uppercase tracking-wider text-indigo-200">
            {t('profile.totalPoints')}
          </p>
          <p className="text-3xl font-extrabold tabular-nums">
            {Number(stats.total_points).toFixed(2)} pts
          </p>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          {
            label: t('profile.quizzesTaken'),
            value: stats.total_quizzes_taken,
            icon: Target,
            color: 'text-indigo-600 dark:text-indigo-400',
          },
          {
            label: t('profile.averageScore'),
            value: stats.average_score !== null ? `${Number(stats.average_score).toFixed(2)}` : '—',
            icon: TrendingUp,
            color: 'text-violet-600 dark:text-violet-400',
          },
          {
            label: t('profile.bestScore'),
            value: stats.best_score !== null ? `${Number(stats.best_score).toFixed(2)}` : '—',
            icon: Trophy,
            color: 'text-amber-600 dark:text-amber-400',
          },
          {
            label: t('profile.totalPoints'),
            value: Number(stats.total_points).toFixed(2),
            icon: Flame,
            color: 'text-rose-600 dark:text-rose-400',
          },
          {
            label: t('profile.successRate'),
            value: `${stats.success_rate}%`,
            icon: CheckCircle2,
            color: 'text-emerald-600 dark:text-emerald-400',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </section>

      {/* Collapsible Achievements / Badges Shelf */}
      <CollapsibleSection
        title={t('profile.achievements')}
        icon={Sparkles}
        iconClassName="w-5 h-5 text-amber-500"
        badge={`${unlockedBadgesCount}/${stats.achievements.length}`}
        isOpen={openSections.achievements}
        onToggle={() => toggleSection('achievements')}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
          {stats.achievements.map((badge) => (
            <div
              key={badge.code}
              className={`rounded-xl border p-3.5 text-center transition-all ${
                badge.unlocked
                  ? 'bg-gradient-to-b from-amber-50/80 to-white dark:from-amber-950/30 dark:to-slate-900 border-amber-200 dark:border-amber-800'
                  : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <div
                className={`mx-auto w-9 h-9 rounded-full flex items-center justify-center mb-2 ${
                  badge.unlocked
                    ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                }`}
              >
                {badge.unlocked ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              </div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {t(`profile.badges.${badge.code}`)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t(`profile.badges.${badge.code}_DESC`)}
              </p>
            </div>
          ))}
        </div>
      </CollapsibleSection>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            {t('profile.scoreTrend')}
          </h2>
          {trendChartData.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">
              {t('profile.noChartData')}
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendChartData}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="label" stroke={axisColor} fontSize={12} />
                  <YAxis domain={[0, 100]} stroke={axisColor} fontSize={12} unit="%" />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => [`${val}%`, t('student.score')]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.quiz || ''}
                  />
                  <Area
                    type="monotone"
                    dataKey="percentage"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fill="url(#scoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            {t('profile.categoryPerformance')}
          </h2>
          {categoryChartData.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">
              {t('profile.noChartData')}
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis type="number" domain={[0, 100]} stroke={axisColor} fontSize={12} unit="%" />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={115}
                    stroke={axisColor}
                    fontSize={11}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => [`${val}%`, t('profile.successRate')]}
                  />
                  <Bar dataKey="mastery" radius={[0, 6, 6, 0]}>
                    {categoryChartData.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Collapsible Progress Bars Per Category */}
      <CollapsibleSection
        title={t('profile.categoryProgress')}
        icon={Layers}
        iconClassName="w-5 h-5 text-indigo-600 dark:text-indigo-400"
        badge={stats.category_progress.length}
        isOpen={openSections.categoryProgress}
        onToggle={() => toggleSection('categoryProgress')}
      >
        {stats.category_progress.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 pt-2">
            {t('profile.noChartData')}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {stats.category_progress.map((cp) => {
              const barColor = (CATEGORY_CONFIG[cp.category] || CATEGORY_CONFIG.INFORMATIQUE).bar;
              return (
                <div
                  key={cp.category}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <CategoryBadge category={cp.category} size="xs" />
                    <span className="text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                      {cp.mastery_percent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${cp.mastery_percent}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{t('profile.attemptsCount', { count: cp.attempts_count })}</span>
                    <span>
                      {cp.average_score !== null
                        ? `${t('profile.avgShort', { val: Number(cp.average_score).toFixed(2) })} · ${t('profile.bestShort', { val: Number(cp.best_score).toFixed(2) })}`
                        : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CollapsibleSection>

      {/* Collapsible Recent Attempts Table */}
      <CollapsibleSection
        title={t('student.myAttempts')}
        icon={History}
        iconClassName="w-5 h-5 text-indigo-600 dark:text-indigo-400"
        badge={stats.recent_attempts.length}
        isOpen={openSections.recentAttempts}
        onToggle={() => toggleSection('recentAttempts')}
        flushBody
      >
        {stats.recent_attempts.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('student.noAttempts')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start">{t('student.quiz')}</th>
                  <th className="px-4 py-3 text-start">{t('student.status')}</th>
                  <th className="px-4 py-3 text-end">{t('student.score')}</th>
                  <th className="px-4 py-3 text-end">{t('student.date')}</th>
                  <th className="px-4 py-3 text-end">{t('student.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recent_attempts.map((a) => (
                  <tr
                    key={a.attempt_id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-white">{a.quiz_title}</p>
                      <div className="mt-1">
                        <CategoryBadge category={a.quiz_category} size="xs" />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t(`status.${a.status}`)}
                    </td>
                    <td className="px-4 py-3 text-end font-semibold tabular-nums text-indigo-700 dark:text-indigo-400">
                      {a.score !== null ? `${Number(a.score).toFixed(2)} pts` : '—'}
                    </td>
                    <td className="px-4 py-3 text-end text-slate-500 dark:text-slate-400 tabular-nums">
                      {new Date(a.started_at).toLocaleString(locale)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      {a.status === 'EN_COURS' ? (
                        <Link
                          to={`/student/quizzes/${a.quiz_id}/take`}
                          className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                        >
                          {t('student.resumeQuiz')}
                        </Link>
                      ) : (
                        <Link
                          to={`/student/attempts/${a.attempt_id}/result`}
                          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          {t('student.viewDetails')}
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CollapsibleSection>
    </main>
  );
}
