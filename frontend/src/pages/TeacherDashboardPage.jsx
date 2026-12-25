import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { quizzesApi } from '../api/quizzes';
import { extractErrorMessage } from '../api/client';
import { CATEGORY_LIST } from '../constants/categories';
import { translate, useTranslation } from '../store/i18nStore';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { QuizFormModal } from '../components/QuizFormModal';
import { CategoryBadge } from '../components/CategoryBadge';

export function TeacherDashboardPage() {
  const { t } = useTranslation();
  const [quizzes, setQuizzes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);

  const loadQuizzes = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      const data = await quizzesApi.list(params);
      setQuizzes(data);
    } catch (err) {
      setError(extractErrorMessage(err, translate('app.errorUnexpected')));
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const handleSaveQuiz = async (payload) => {
    if (editingQuiz) {
      await quizzesApi.update(editingQuiz.id, payload);
    } else {
      await quizzesApi.create(payload);
    }
    toast.success(t('teacher.quizSaved'));
    await loadQuizzes();
  };

  const handleTogglePublish = async (quiz) => {
    try {
      await quizzesApi.update(quiz.id, { is_published: !quiz.is_published });
      toast.success(t('teacher.quizPublished'));
      await loadQuizzes();
    } catch (err) {
      toast.error(extractErrorMessage(err, t('app.errorUnexpected')));
    }
  };

  const handleDelete = async (quiz) => {
    if (!window.confirm(t('teacher.deleteQuizConfirm', { title: quiz.title }))) return;
    try {
      await quizzesApi.remove(quiz.id);
      toast.success(t('teacher.quizDeleted'));
      await loadQuizzes();
    } catch (err) {
      toast.error(extractErrorMessage(err, t('app.errorUnexpected')));
    }
  };

  const filteredQuizzes = quizzes.filter((q) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      q.title.toLowerCase().includes(term) || (q.description || '').toLowerCase().includes(term)
    );
  });

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('teacher.title')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t('teacher.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/teacher/question-bank"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm"
          >
            <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            {t('nav.questionBank')}
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingQuiz(null);
              setShowModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            {t('teacher.newQuiz')}
          </button>
        </div>
      </div>

      {/* Search + Category Filter Chips */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('teacher.searchPlaceholder')}
            className="w-full ps-10 pe-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none"
          />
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
      ) : filteredQuizzes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {t('teacher.emptyTitle')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('teacher.emptySubtitle')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredQuizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <CategoryBadge category={quiz.category} size="xs" />
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                      {quiz.title}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${
                      quiz.is_published
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {quiz.is_published ? t('status.PUBLISHED') : t('status.DRAFT')}
                  </span>
                </div>

                {quiz.description && (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                    {quiz.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {quiz.duration_max_seconds}s ({t('teacher.marginLabel', { margin: quiz.network_margin_seconds })})
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    {t('teacher.gradingRule', {
                      correct: Number(quiz.correct_points),
                      wrong: Number(quiz.wrong_points),
                    })}
                  </span>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {t('teacher.quotasPool', { total: quiz.available_questions.total })}
                    </span>
                    {quiz.can_start ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t('status.READY')}
                      </span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-400 font-semibold">
                        {t('status.INSUFFICIENT')}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center pt-1">
                    {['FACILE', 'MOYEN', 'DIFFICILE'].map((diff) => {
                      const quota =
                        diff === 'FACILE'
                          ? quiz.facile_count
                          : diff === 'MOYEN'
                            ? quiz.moyen_count
                            : quiz.difficile_count;
                      return (
                        <div
                          key={diff}
                          className="bg-white dark:bg-slate-900 rounded-lg py-1 border border-slate-200 dark:border-slate-700"
                        >
                          <span className="text-slate-500 dark:text-slate-400 block">
                            {t(`difficulty.${diff}`)}
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {quiz.available_questions[diff]} / {quota}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <Link
                  to={`/teacher/quizzes/${quiz.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-sm font-semibold transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  {t('teacher.manageQuestions')}
                </Link>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title={quiz.is_published ? t('teacher.unpublish') : t('teacher.publish')}
                    onClick={() => handleTogglePublish(quiz)}
                    className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {quiz.is_published ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    title={t('teacher.edit')}
                    onClick={() => {
                      setEditingQuiz(quiz);
                      setShowModal(true);
                    }}
                    className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    title={t('teacher.delete')}
                    onClick={() => handleDelete(quiz)}
                    className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <QuizFormModal
          initialQuiz={editingQuiz}
          onClose={() => setShowModal(false)}
          onSubmit={handleSaveQuiz}
        />
      )}
    </main>
  );
}
