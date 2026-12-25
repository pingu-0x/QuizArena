import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Crown, Medal, Trophy } from 'lucide-react';
import { quizzesApi } from '../api/quizzes';
import { extractErrorMessage } from '../api/client';
import { CATEGORY_LIST } from '../constants/categories';
import { useAuthStore } from '../store/authStore';
import { translate, useTranslation } from '../store/i18nStore';
import { NavigationHeader } from '../components/NavigationHeader';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { LeaderboardTable } from '../components/LeaderboardTable';

export function LeaderboardPage() {
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();

  const [mode, setMode] = useState('global');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [globalEntries, setGlobalEntries] = useState([]);

  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [quizEntries, setQuizEntries] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const homePath = user?.role === 'ENSEIGNANT' ? '/teacher' : '/student';

  const loadGlobal = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      const data = await quizzesApi.getGlobalLeaderboard(params);
      setGlobalEntries(data);
    } catch (err) {
      setError(extractErrorMessage(err, translate('app.errorUnexpected')));
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    quizzesApi
      .list()
      .then((list) => {
        setQuizzes(list);
        if (list.length > 0) setSelectedQuizId(String(list[0].id));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (mode === 'global') {
      loadGlobal();
    }
  }, [mode, loadGlobal]);

  useEffect(() => {
    if (mode !== 'quiz' || !selectedQuizId) return;
    setLoading(true);
    setError('');
    quizzesApi
      .getLeaderboard(selectedQuizId)
      .then((data) => setQuizEntries(data))
      .catch((err) => setError(extractErrorMessage(err, translate('app.errorUnexpected'))))
      .finally(() => setLoading(false));
  }, [mode, selectedQuizId]);

  const topThree = globalEntries.slice(0, 3);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NavigationHeader
        backTo={homePath}
        breadcrumbs={[
          { label: t('nav.dashboard'), to: homePath },
          { label: t('nav.leaderboard') },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-500" />
            {t('leaderboard.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('leaderboard.subtitle')}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 self-start">
          <button
            type="button"
            onClick={() => setMode('global')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'global'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t('leaderboard.globalTab')}
          </button>
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'quiz'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t('leaderboard.byQuizTab')}
          </button>
        </div>
      </div>

      {mode === 'global' ? (
        <div className="flex flex-wrap gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm">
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
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('leaderboard.selectQuiz')}
          </label>
          <select
            value={selectedQuizId}
            onChange={(e) => setSelectedQuizId(e.target.value)}
            className="flex-1 min-w-[240px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm"
          >
            {quizzes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.title} ({t(`categories.${q.category}`)})
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : mode === 'quiz' ? (
        <LeaderboardTable entries={quizEntries} currentUserId={user?.id} />
      ) : globalEntries.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {t('leaderboard.emptyTitle')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('leaderboard.emptySubtitle')}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Podium Top 3 */}
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topThree.map((entry) => {
                const isFirst = entry.rank === 1;
                return (
                  <div
                    key={entry.student_id}
                    className={`rounded-2xl p-5 border text-center shadow-sm ${
                      isFirst
                        ? 'bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/40 dark:to-slate-900 border-amber-300 dark:border-amber-700'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="mx-auto w-11 h-11 rounded-full flex items-center justify-center mb-2 bg-slate-100 dark:bg-slate-800">
                      {isFirst ? (
                        <Crown className="w-6 h-6 text-amber-500" />
                      ) : (
                        <Medal
                          className={`w-5 h-5 ${
                            entry.rank === 2 ? 'text-slate-400' : 'text-amber-700'
                          }`}
                        />
                      )}
                    </div>
                    <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                      #{entry.rank}
                    </p>
                    <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {entry.student_name}
                    </p>
                    <p className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums mt-1">
                      {Number(entry.total_points).toFixed(2)} pts
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                      {entry.quizzes_completed} {t('leaderboard.quizzesCompleted')} ·{' '}
                      {t('leaderboard.averageScore')}: {Number(entry.average_score).toFixed(2)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Global Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 text-start w-20">{t('leaderboard.rank')}</th>
                    <th className="px-4 py-3 text-start">{t('leaderboard.student')}</th>
                    <th className="px-4 py-3 text-end">{t('leaderboard.quizzesCompleted')}</th>
                    <th className="px-4 py-3 text-end">{t('leaderboard.averageScore')}</th>
                    <th className="px-4 py-3 text-end">{t('leaderboard.bestScore')}</th>
                    <th className="px-4 py-3 text-end">{t('leaderboard.totalPoints')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {globalEntries.map((entry) => {
                    const isMe = user?.id === entry.student_id;
                    return (
                      <tr
                        key={entry.student_id}
                        className={
                          isMe
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40 font-semibold'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="px-4 py-3 font-bold tabular-nums text-slate-800 dark:text-slate-200">
                          #{entry.rank}
                        </td>
                        <td className="px-4 py-3 text-slate-900 dark:text-white">
                          {entry.student_name}
                          {isMe && (
                            <span className="ms-2 text-xs px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                              {t('leaderboard.you')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-end tabular-nums text-slate-600 dark:text-slate-300">
                          {entry.quizzes_completed}
                        </td>
                        <td className="px-4 py-3 text-end tabular-nums text-slate-600 dark:text-slate-300">
                          {Number(entry.average_score).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-end tabular-nums text-slate-600 dark:text-slate-300">
                          {Number(entry.best_score).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-end font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                          {Number(entry.total_points).toFixed(2)} pts
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
