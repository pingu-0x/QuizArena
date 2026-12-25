import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  FileUp,
  Globe,
  ListChecks,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { quizzesApi } from '../api/quizzes';
import { extractErrorMessage } from '../api/client';
import { CATEGORY_LIST } from '../constants/categories';
import { translate, useTranslation } from '../store/i18nStore';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { NavigationHeader } from '../components/NavigationHeader';
import { CategoryBadge } from '../components/CategoryBadge';
import { ImportModal } from '../components/ImportModal';
import { OpenTdbModal } from '../components/OpenTdbModal';
import { LeaderboardTable } from '../components/LeaderboardTable';

const DIFFICULTY_STYLES = {
  FACILE: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  MOYEN: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  DIFFICILE: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
};

export function TeacherQuizDetailPage() {
  const { quizId } = useParams();
  const { t } = useTranslation();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('questions');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showImportModal, setShowImportModal] = useState(false);
  const [showOpenTdbModal, setShowOpenTdbModal] = useState(false);

  const [qText, setQText] = useState('');
  const [choices, setChoices] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [difficulty, setDifficulty] = useState('FACILE');
  const [category, setCategory] = useState('');
  const [points, setPoints] = useState('2.00');
  const [submittingQ, setSubmittingQ] = useState(false);
  const [formError, setFormError] = useState('');

  const loadAll = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [quizData, questionData, lbData, statsData] = await Promise.all([
        quizzesApi.get(quizId),
        quizzesApi.listQuestions(quizId),
        quizzesApi.getLeaderboard(quizId),
        quizzesApi.getStats(quizId),
      ]);
      setQuiz(quizData);
      setCategory((prev) => prev || quizData.category);
      setQuestions(questionData);
      setLeaderboard(lbData);
      setStats(statsData);
    } catch (err) {
      setError(extractErrorMessage(err, translate('app.errorUnexpected')));
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmittingQ(true);
    try {
      await quizzesApi.createQuestion(quizId, {
        text: qText.trim(),
        choices: choices.map((c) => c.trim()),
        correct_index: Number(correctIndex),
        difficulty,
        category: category || quiz?.category || 'INFORMATIQUE',
        points: Number(points),
      });
      setQText('');
      setChoices(['', '', '', '']);
      setCorrectIndex(0);
      toast.success(t('teacher.questionAdded'));
      await loadAll();
    } catch (err) {
      const msg = extractErrorMessage(err, t('app.errorUnexpected'));
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmittingQ(false);
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    if (!window.confirm(t('teacher.deleteQuestionConfirm'))) return;
    try {
      await quizzesApi.deleteQuestion(questionId);
      toast.success(t('teacher.questionDeleted'));
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, t('app.errorUnexpected')));
    }
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <LoadingSpinner />
      </main>
    );
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm';

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NavigationHeader
        backTo="/teacher"
        breadcrumbs={[
          { label: t('nav.dashboard'), to: '/teacher' },
          { label: quiz?.title || `Quiz #${quizId}` },
        ]}
      />

      {quiz && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <CategoryBadge category={quiz.category} />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{quiz.title}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {quiz.duration_max_seconds}s (+{quiz.network_margin_seconds}s) ·{' '}
              {quiz.facile_count} {t('difficulty.FACILE')} / {quiz.moyen_count}{' '}
              {t('difficulty.MOYEN')} / {quiz.difficile_count} {t('difficulty.DIFFICILE')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium"
            >
              <FileUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              {t('teacher.importCsvJson')}
            </button>
            <button
              type="button"
              onClick={() => setShowOpenTdbModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-sm font-medium"
            >
              <Globe className="w-4 h-4" />
              {t('teacher.importOpenTdb')}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('questions')}
          className={`pb-3 text-sm font-semibold inline-flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'questions'
              ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <ListChecks className="w-4 h-4" />
          {t('teacher.tabs.questions')} ({questions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('leaderboard')}
          className={`pb-3 text-sm font-semibold inline-flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'leaderboard'
              ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Trophy className="w-4 h-4" />
          {t('teacher.tabs.leaderboard')} ({leaderboard.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('stats')}
          className={`pb-3 text-sm font-semibold inline-flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'stats'
              ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          {t('teacher.tabs.stats')}
        </button>
      </div>

      {activeTab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <form
              onSubmit={handleAddQuestion}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4 sticky top-20"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                {t('teacher.addQuestion')}
              </h2>

              {formError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('teacher.questionText')}
                </label>
                <textarea
                  rows={2}
                  required
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('teacher.fourChoices')}
                </label>
                {choices.map((val, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctChoice"
                      checked={Number(correctIndex) === idx}
                      onChange={() => setCorrectIndex(idx)}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <input
                      type="text"
                      required
                      value={val}
                      onChange={(e) => {
                        const updated = [...choices];
                        updated[idx] = e.target.value;
                        setChoices(updated);
                      }}
                      placeholder={t('teacher.choicePlaceholder', { num: idx + 1 })}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('teacher.category')}
                </label>
                <select
                  value={category || quiz?.category || 'INFORMATIQUE'}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  {CATEGORY_LIST.map((cat) => (
                    <option key={cat} value={cat}>
                      {t(`categories.${cat}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('import.openTdbDifficulty')}
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className={inputClass}
                  >
                    <option value="FACILE">{t('difficulty.FACILE')}</option>
                    <option value="MOYEN">{t('difficulty.MOYEN')}</option>
                    <option value="DIFFICILE">{t('difficulty.DIFFICILE')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('teacher.points')}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    required
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingQ}
                className="w-full py-2 px-4 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {submittingQ ? t('teacher.saving') : t('teacher.saveQuestion')}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {questions.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('teacher.noQuestions')}
              </div>
            ) : (
              questions.map((q, index) => (
                <div
                  key={q.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-400">
                        #{index + 1}
                      </span>
                      <CategoryBadge category={q.category} size="xs" />
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          DIFFICULTY_STYLES[q.difficulty] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {t(`difficulty.${q.difficulty}`)}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                        {q.source}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {Number(q.points)} pts
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      title={t('teacher.delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {q.text}
                  </p>

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.choices.map((choice, cIdx) => {
                      const isCorrect = cIdx === q.correct_index;
                      return (
                        <div
                          key={cIdx}
                          className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold'
                              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {isCorrect && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                          <span>{choice}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'leaderboard' && <LeaderboardTable entries={leaderboard} />}

      {activeTab === 'stats' && stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: t('teacher.stats.totalAttempts'), val: stats.total_attempts, cls: 'text-slate-900 dark:text-white' },
            { label: t('teacher.stats.graded'), val: stats.graded_attempts, cls: 'text-emerald-700 dark:text-emerald-400' },
            { label: t('teacher.stats.inProgress'), val: stats.in_progress_attempts, cls: 'text-amber-700 dark:text-amber-400' },
            { label: t('teacher.stats.rejected'), val: stats.rejected_attempts, cls: 'text-rose-700 dark:text-rose-400' },
            {
              label: t('teacher.stats.averageScore'),
              val: stats.average_score !== null ? Number(stats.average_score).toFixed(2) : '—',
              cls: 'text-indigo-700 dark:text-indigo-400',
            },
            {
              label: t('teacher.stats.highestScore'),
              val: stats.highest_score !== null ? Number(stats.highest_score).toFixed(2) : '—',
              cls: 'text-slate-900 dark:text-white',
            },
            {
              label: t('teacher.stats.lowestScore'),
              val: stats.lowest_score !== null ? Number(stats.lowest_score).toFixed(2) : '—',
              cls: 'text-slate-900 dark:text-white',
            },
            { label: t('teacher.stats.questionCount'), val: stats.question_count, cls: 'text-slate-900 dark:text-white' },
          ].map((card) => (
            <div
              key={card.label}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">{card.label}</p>
              <p className={`text-2xl font-bold mt-1 tabular-nums ${card.cls}`}>{card.val}</p>
            </div>
          ))}
        </div>
      )}

      {showImportModal && (
        <ImportModal
          quizId={quizId}
          onClose={() => setShowImportModal(false)}
          onImported={loadAll}
        />
      )}
      {showOpenTdbModal && (
        <OpenTdbModal
          quizId={quizId}
          onClose={() => setShowOpenTdbModal(false)}
          onImported={loadAll}
        />
      )}
    </main>
  );
}
