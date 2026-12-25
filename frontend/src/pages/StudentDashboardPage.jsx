import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  History,
  Play,
  Search,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { quizzesApi } from '../api/quizzes';
import { attemptsApi } from '../api/attempts';
import { extractErrorMessage } from '../api/client';
import { CATEGORY_LIST } from '../constants/categories';
import { useAuthStore } from '../store/authStore';
import { translate, useTranslation } from '../store/i18nStore';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { LeaderboardTable } from '../components/LeaderboardTable';
import { CategoryBadge } from '../components/CategoryBadge';

const FAV_STORAGE_KEY = 'quizarena_favorite_quizzes';

const STATUS_BADGES = {
  EN_COURS: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  SOUMISE: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  CORRIGEE: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  REJETEE: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
};

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAV_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function StudentDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { t, locale } = useTranslation();

  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState(loadFavorites);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedLeaderboardQuiz, setSelectedLeaderboardQuiz] = useState(null);
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [loadingLb, setLoadingLb] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      const [quizList, myAttempts] = await Promise.all([
        quizzesApi.list(params),
        attemptsApi.listMine(),
      ]);
      setQuizzes(quizList);
      setAttempts(myAttempts);
    } catch (err) {
      setError(extractErrorMessage(err, translate('app.errorUnexpected')));
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleFavorite = (quizId) => {
    setFavorites((prev) => {
      const next = prev.includes(quizId) ? prev.filter((id) => id !== quizId) : [...prev, quizId];
      try {
        localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleOpenLeaderboard = async (quiz) => {
    setSelectedLeaderboardQuiz(quiz);
    setLoadingLb(true);
    try {
      const entries = await quizzesApi.getLeaderboard(quiz.id);
      setLeaderboardEntries(entries);
    } catch (err) {
      setError(extractErrorMessage(err, t('app.errorUnexpected')));
    } finally {
      setLoadingLb(false);
    }
  };

  const activeByQuizId = useMemo(
    () => new Map(attempts.filter((a) => a.status === 'EN_COURS').map((a) => [a.quiz_id, a])),
    [attempts]
  );

  const lastCompletedByQuizId = useMemo(() => {
    const map = new Map();
    for (const a of attempts) {
      if (a.status === 'CORRIGEE' && !map.has(a.quiz_id)) {
        map.set(a.quiz_id, a);
      }
    }
    return map;
  }, [attempts]);

  const displayedQuizzes = useMemo(() => {
    let list = [...quizzes];
    if (search.trim()) {
      const term = search.toLowerCase();
      list = list.filter(
        (q) =>
          q.title.toLowerCase().includes(term) ||
          (q.description || '').toLowerCase().includes(term)
      );
    }
    if (favoritesOnly) {
      list = list.filter((q) => favorites.includes(q.id));
    }
    if (sortBy === 'duration') {
      list.sort((a, b) => a.duration_max_seconds - b.duration_max_seconds);
    } else if (sortBy === 'title') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [quizzes, search, favoritesOnly, favorites, sortBy]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('student.title')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t('student.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/student/profile"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm"
          >
            {t('nav.profile')}
          </Link>
          <Link
            to="/leaderboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-sm"
          >
            <Trophy className="w-4 h-4" />
            {t('nav.leaderboard')}
          </Link>
        </div>
      </div>

      {/* Search, Sort, Favorites & Category Chips */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('student.searchPlaceholder')}
              className="w-full ps-10 pe-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-3 py-2 text-sm"
          >
            <option value="recent">{t('student.sortRecent')}</option>
            <option value="duration">{t('student.sortDuration')}</option>
            <option value="title">{t('student.sortTitle')}</option>
          </select>

          <button
            type="button"
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm font-medium transition-colors ${
              favoritesOnly
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Star className={`w-4 h-4 ${favoritesOnly ? 'fill-amber-400 text-amber-500' : ''}`} />
            {t('student.favoritesOnly')}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              selectedCategory === ''
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {t('categories.ALL')}
          </button>
          {CATEGORY_LIST.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {t(`categories.${cat}`)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              {t('student.availableQuizzes')} ({displayedQuizzes.length})
            </h2>

            {displayedQuizzes.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('student.noQuizzes')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {displayedQuizzes.map((quiz) => {
                  const totalDrawn =
                    quiz.facile_count + quiz.moyen_count + quiz.difficile_count;
                  const hasActive = activeByQuizId.has(quiz.id);
                  const completedAttempt = lastCompletedByQuizId.get(quiz.id);
                  const isFav = favorites.includes(quiz.id);

                  return (
                    <div
                      key={quiz.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2.5">
                          <CategoryBadge category={quiz.category} size="xs" />
                          <div className="flex items-center gap-1.5">
                            {hasActive ? (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                                {t('status.EN_COURS')}
                              </span>
                            ) : completedAttempt ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 className="w-3 h-3" />
                                {t('status.COMPLETED')}
                              </span>
                            ) : (
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                {t('status.NOT_STARTED')}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleFavorite(quiz.id)}
                              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                              aria-label="Favorite"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  isFav
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-slate-400 hover:text-amber-500'
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                          {quiz.title}
                        </h3>
                        {quiz.description && (
                          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {quiz.description}
                          </p>
                        )}

                        <div className="mt-3.5 flex flex-wrap gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <Clock className="w-3.5 h-3.5 text-indigo-500" />
                            {Math.floor(quiz.duration_max_seconds / 60)}m{' '}
                            {quiz.duration_max_seconds % 60}s
                          </span>
                          <span className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            {t('student.questionsDrawn', { count: totalDrawn })}
                          </span>
                        </div>

                        {/* Difficulty Mix */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                          {quiz.facile_count > 0 && (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-medium">
                              {quiz.facile_count} {t('difficulty.FACILE')}
                            </span>
                          )}
                          {quiz.moyen_count > 0 && (
                            <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-medium">
                              {quiz.moyen_count} {t('difficulty.MOYEN')}
                            </span>
                          )}
                          {quiz.difficile_count > 0 && (
                            <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-medium">
                              {quiz.difficile_count} {t('difficulty.DIFFICILE')}
                            </span>
                          )}
                        </div>

                        {completedAttempt && (
                          <p className="mt-2.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {t('student.lastScore', {
                              score: Number(completedAttempt.score).toFixed(2),
                            })}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        {quiz.can_start ? (
                          <Link
                            to={`/student/quizzes/${quiz.id}/take`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
                          >
                            <Play className="w-3.5 h-3.5" />
                            {hasActive
                              ? t('student.resumeQuiz')
                              : completedAttempt
                                ? t('student.retakeQuiz')
                                : t('student.startQuiz')}
                          </Link>
                        ) : (
                          <span className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1.5 rounded-lg">
                            {t('student.inPreparation')}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenLeaderboard(quiz)}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          {t('student.viewLeaderboard')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              {t('student.myAttempts')} ({attempts.length})
            </h2>

            {attempts.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('student.noAttempts')}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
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
                      {attempts.slice(0, 10).map((a) => (
                        <tr
                          key={a.attempt_id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900 dark:text-white">
                              {a.quiz_title}
                            </p>
                            <div className="mt-1">
                              <CategoryBadge category={a.quiz_category} size="xs" />
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                                STATUS_BADGES[a.status] || 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {t(`status.${a.status}`)}
                            </span>
                            {a.rejection_reason && (
                              <span className="ms-2 text-xs text-rose-600 dark:text-rose-400">
                                ({a.rejection_reason})
                              </span>
                            )}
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
                                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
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
              </div>
            )}
          </section>
        </>
      )}

      {selectedLeaderboardQuiz && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-2xl border border-slate-200 dark:border-slate-800 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('nav.leaderboard')} — {selectedLeaderboardQuiz.title}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedLeaderboardQuiz(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              {loadingLb ? (
                <LoadingSpinner />
              ) : (
                <LeaderboardTable entries={leaderboardEntries} currentUserId={user?.id} />
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
