import { useState } from 'react';
import { AlertCircle, CheckCircle2, Globe, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { quizzesApi } from '../api/quizzes';
import { extractErrorMessage } from '../api/client';
import { useTranslation } from '../store/i18nStore';

const OPENTDB_CATEGORIES = [
  { value: '', label: 'All / Toutes' },
  { value: '18', label: 'Science: Computers / Informatique' },
  { value: '19', label: 'Science: Mathematics / Mathematiques' },
  { value: '17', label: 'Science & Nature' },
  { value: '9', label: 'General Knowledge / Culture Generale' },
  { value: '23', label: 'History / Histoire' },
];

export function OpenTdbModal({ quizId, onClose, onImported }) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState(5);
  const [category, setCategory] = useState('18');
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleImport = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const params = { amount: Number(amount) };
      if (category) params.category = Number(category);
      if (difficulty) params.difficulty = difficulty;
      const data = await quizzesApi.importOpenTdb(quizId, params);
      setResult(data);
      if (data.imported_count > 0) {
        toast.success(t('import.openTdbSuccess', { count: data.imported_count }));
        if (onImported) onImported();
      }
    } catch (err) {
      const msg = extractErrorMessage(err, t('app.errorUnexpected'));
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-md border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {t('import.openTdbTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleImport} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t('import.openTdbSuccess', { count: result.imported_count })}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('import.amountLabel')}
            </label>
            <input
              type="number"
              min={1}
              max={20}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('import.openTdbCategory')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              {OPENTDB_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('import.openTdbDifficulty')}
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className={inputClass}
            >
              <option value="">{t('difficulty.ALL')}</option>
              <option value="easy">{t('difficulty.FACILE')}</option>
              <option value="medium">{t('difficulty.MOYEN')}</option>
              <option value="hard">{t('difficulty.DIFFICILE')}</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {t('import.close')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t('import.importing') : t('import.importBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
