import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileUp,
  Globe,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { quizzesApi } from '../api/quizzes';
import { extractErrorMessage } from '../api/client';
import { CATEGORY_LIST } from '../constants/categories';
import { translate, useTranslation } from '../store/i18nStore';
import { NavigationHeader } from '../components/NavigationHeader';
import { CategoryBadge } from '../components/CategoryBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ImportModal } from '../components/ImportModal';
import { OpenTdbModal } from '../components/OpenTdbModal';

const DIFFICULTY_STYLES = {
  FACILE: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  MOYEN: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  DIFFICILE: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
};

export function TeacherQuestionBankPage() {
  const { t } = useTranslation();
  const [questions, setQuestions] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [quizIdFilter, setQuizIdFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [importTargetQuizId, setImportTargetQuizId] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [showOpenTdbModal, setShowOpenTdbModal] = useState(false);

  const loadQuizzes = useCallback(async () => {
    try {
      const list = await quizzesApi.list();
      setQuizzes(list);
      if (list.length > 0) {
        setImportTargetQuizId((prev) => prev || String(list[0].id));
      }
    } catch {
      // handled in main load
    }
  }, []);

  const loadBank = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (category) params.category = category;
      if (difficulty) params.difficulty = difficulty;
      if (quizIdFilter) params.quiz_id = Number(quizIdFilter);
      if (search.trim()) params.search = search.trim();
      const data = await quizzesApi.listQuestionBank(params);
      setQuestions(data);
      setSelectedIds([]);
    } catch (err) {
      setError(extractErrorMessage(err, translate('app.errorUnexpected')));
    } finally {
      setLoading(false);
    }
  }, [category, difficulty, quizIdFilter, search]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadBank();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadBank]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === questions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(questions.map((q) => q.id));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(t('questionBank.bulkDeleteConfirm', { count: selectedIds.length }))) return;
    try {
      const res = await quizzesApi.bulkDeleteQuestions(selectedIds);
      toast.success(t('questionBank.bulkDeleted', { count: res.deleted_count }));
      await loadBank();
    } catch (err) {
      toast.error(extractErrorMessage(err, t('app.errorUnexpected')));
    }
  };

  const controlClass =
    'h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none transition-colors';

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Row 1: Back button (start) + Breadcrumb (end) */}
      <NavigationHeader
        backTo="/teacher"
        breadcrumbs={[
          { label: t('nav.dashboard'), to: '/teacher' },
          { label: t('questionBank.title') },
        ]}
      />

      {/* Row 2: Title & Description (start) + Aligned Import Toolbar (end) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Database className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>{t('questionBank.title')}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('questionBank.subtitle')}
          </p>
        </div>

        {/* Direct Import Toolbar */}
        {quizzes.length > 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2.5 shadow-sm flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <label
                htmlFor="import-target-quiz"
                className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
              >
                {t('questionBank.selectQuizForImport')}
              </label>
              <select
                id="import-target-quiz"
                value={importTargetQuizId}
                onChange={(e) => setImportTargetQuizId(e.target.value)}
                className={`${controlClass} w-52 sm:w-64 truncate`}
              >
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold whitespace-nowrap transition-colors"
              >
                <FileUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>{t('teacher.importCsvJson')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowOpenTdbModal(true)}
                className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
              >
                <Globe className="w-4 h-4 shrink-0" />
                <span>{t('teacher.importOpenTdb')}</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            {t('questionBank.noQuizForImport')}
          </p>
        )}
      </div>

      {/* Row 3: Filters & Bulk Selection Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('questionBank.searchPlaceholder')}
              className={`${controlClass} w-full ps-9 pe-3`}
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`${controlClass} w-full`}
          >
            <option value="">{t('categories.ALL')}</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {t(`categories.${cat}`)}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className={`${controlClass} w-full`}
          >
            <option value="">{t('difficulty.ALL')}</option>
            <option value="FACILE">{t('difficulty.FACILE')}</option>
            <option value="MOYEN">{t('difficulty.MOYEN')}</option>
            <option value="DIFFICILE">{t('difficulty.DIFFICILE')}</option>
          </select>

          <select
            value={quizIdFilter}
            onChange={(e) => setQuizIdFilter(e.target.value)}
            className={`${controlClass} w-full`}
          >
            <option value="">{t('questionBank.allQuizzes')}</option>
            {quizzes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.title}
              </option>
            ))}
          </select>
        </div>

        {questions.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedIds.length === questions.length && questions.length > 0}
                onChange={toggleSelectAll}
                className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
              />
              <span>
                {t('questionBank.selectAll')} ({questions.length})
              </span>
            </label>

            {selectedIds.length > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {t('questionBank.selectedCount', { count: selectedIds.length })}
                </span>
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('questionBank.bulkDelete')}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : questions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <Database className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {t('questionBank.emptyTitle')}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('questionBank.emptySubtitle')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => {
            const checked = selectedIds.includes(q.id);
            return (
              <div
                key={q.id}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm transition-colors ${
                  checked
                    ? 'border-indigo-500 ring-1 ring-indigo-500'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSelect(q.id)}
                    className="mt-1 rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CategoryBadge category={q.category} size="xs" />
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          DIFFICULTY_STYLES[q.difficulty] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {t(`difficulty.${q.difficulty}`)}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {q.source}
                      </span>
                      <Link
                        to={`/teacher/quizzes/${q.quiz_id}`}
                        className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline truncate"
                      >
                        {q.quiz_title}
                      </Link>
                    </div>

                    <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                      {q.text}
                    </p>

                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {q.choices.map((choice, cIdx) => {
                        const isCorrect = cIdx === q.correct_index;
                        return (
                          <div
                            key={cIdx}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 ${
                              isCorrect
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold'
                                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {isCorrect && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                            <span className="truncate">{choice}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showImportModal && importTargetQuizId && (
        <ImportModal
          quizId={importTargetQuizId}
          onClose={() => setShowImportModal(false)}
          onImported={loadBank}
        />
      )}
      {showOpenTdbModal && importTargetQuizId && (
        <OpenTdbModal
          quizId={importTargetQuizId}
          onClose={() => setShowOpenTdbModal(false)}
          onImported={loadBank}
        />
      )}
    </main>
  );
}
