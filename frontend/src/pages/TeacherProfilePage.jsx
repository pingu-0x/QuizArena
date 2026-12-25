import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Database,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { authApi } from '../api/auth';
import { quizzesApi } from '../api/quizzes';
import { extractErrorMessage } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { translate, useTranslation } from '../store/i18nStore';
import { NavigationHeader } from '../components/NavigationHeader';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { UserAvatar } from '../components/UserAvatar';

export function TeacherProfilePage() {
  const { t, locale } = useTranslation();
  const { user: authUser, setUser } = useAuthStore();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const [meData, quizList] = await Promise.all([authApi.me(), quizzesApi.list()]);
        if (!active) return;
        setUser(meData);
        setQuizzes(quizList);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, translate('app.errorUnexpected')));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [setUser]);

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <LoadingSpinner />
      </main>
    );
  }

  const publishedCount = quizzes.filter((q) => q.is_published).length;
  const totalQuestions = quizzes.reduce(
    (sum, q) => sum + (q.available_questions?.total || 0),
    0
  );

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NavigationHeader
        backTo="/teacher"
        breadcrumbs={[
          { label: t('nav.dashboard'), to: '/teacher' },
          { label: t('profile.teacherTitle') },
        ]}
      />

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {authUser && (
        <>
          {/* Read-Only Teacher Identity Header */}
          <section className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 rounded-2xl p-6 sm:p-8 text-white shadow-md">
            <div className="flex items-start gap-4 min-w-0">
              <UserAvatar
                fullName={authUser.full_name}
                avatarUrl={authUser.avatar_url}
                size="xl"
                variant="glass"
              />
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 mb-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t('nav.teacher')}
                </span>
                <h1 className="text-2xl font-bold truncate">{authUser.full_name}</h1>
                <p className="text-sm text-indigo-100 truncate">{authUser.email}</p>
                {authUser.created_at && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-indigo-200 mt-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {t('profile.memberSince', {
                      date: new Date(authUser.created_at).toLocaleDateString(locale),
                    })}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Read-Only Bio Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              {t('profile.bioLabel')}
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {authUser.bio || t('profile.noBio')}
            </p>
          </section>

          {/* Teacher Overview KPIs */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('profile.teacherQuizzesCreated')}
                </span>
                <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {quizzes.length}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('profile.teacherQuizzesPublished')}
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {publishedCount}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('profile.teacherTotalQuestions')}
                </span>
                <Database className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              </div>
              <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
                {totalQuestions}
              </p>
            </div>
          </section>

          {/* Quick Actions */}
          <section className="flex flex-wrap gap-3">
            <Link
              to="/teacher"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              <LayoutDashboard className="w-4 h-4" />
              {t('nav.dashboard')}
            </Link>
            <Link
              to="/teacher/question-bank"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              {t('nav.questionBank')}
            </Link>
          </section>
        </>
      )}
    </main>
  );
}
