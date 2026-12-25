import { useState } from 'react';
import { X } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { CATEGORY_LIST } from '../constants/categories';
import { useTranslation } from '../store/i18nStore';

export function QuizFormModal({ initialQuiz = null, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    title: initialQuiz?.title || '',
    description: initialQuiz?.description || '',
    category: initialQuiz?.category || 'INFORMATIQUE',
    duration_max_seconds: initialQuiz?.duration_max_seconds ?? 300,
    network_margin_seconds: initialQuiz?.network_margin_seconds ?? 5,
    correct_points: initialQuiz?.correct_points ?? '2.00',
    wrong_points: initialQuiz?.wrong_points ?? '-0.50',
    facile_count: initialQuiz?.facile_count ?? 2,
    moyen_count: initialQuiz?.moyen_count ?? 2,
    difficile_count: initialQuiz?.difficile_count ?? 1,
    is_published: initialQuiz?.is_published ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const total =
      Number(form.facile_count) + Number(form.moyen_count) + Number(form.difficile_count);
    if (total <= 0) {
      setError(t('teacher.quotaError'));
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        duration_max_seconds: Number(form.duration_max_seconds),
        network_margin_seconds: Number(form.network_margin_seconds),
        correct_points: Number(form.correct_points),
        wrong_points: Number(form.wrong_points),
        facile_count: Number(form.facile_count),
        moyen_count: Number(form.moyen_count),
        difficile_count: Number(form.difficile_count),
        is_published: Boolean(form.is_published),
      });
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, t('app.errorUnexpected')));
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {initialQuiz ? t('teacher.editQuiz') : t('teacher.createQuiz')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('teacher.quizTitle')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={200}
                value={form.title}
                onChange={(e) => handleChange('title', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('teacher.category')}
              </label>
              <select
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className={inputClass}
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`categories.${cat}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('teacher.quizDescription')}
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('teacher.durationSeconds')}
              </label>
              <input
                type="number"
                min={10}
                max={14400}
                required
                value={form.duration_max_seconds}
                onChange={(e) => handleChange('duration_max_seconds', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('teacher.networkMargin')}
              </label>
              <input
                type="number"
                min={0}
                max={60}
                required
                value={form.network_margin_seconds}
                onChange={(e) => handleChange('network_margin_seconds', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('teacher.correctPoints')}
              </label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                required
                value={form.correct_points}
                onChange={(e) => handleChange('correct_points', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('teacher.wrongPoints')}
              </label>
              <input
                type="number"
                step="0.25"
                max="0"
                required
                value={form.wrong_points}
                onChange={(e) => handleChange('wrong_points', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              {t('teacher.stratifiedQuotas')}
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t('difficulty.FACILE')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={form.facile_count}
                  onChange={(e) => handleChange('facile_count', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t('difficulty.MOYEN')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={form.moyen_count}
                  onChange={(e) => handleChange('moyen_count', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t('difficulty.DIFFICILE')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={form.difficile_count}
                  onChange={(e) => handleChange('difficile_count', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => handleChange('is_published', e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm text-slate-700 dark:text-slate-300">
              {t('teacher.publishCheckbox')}
            </span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {t('teacher.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving
                ? t('teacher.saving')
                : initialQuiz
                  ? t('teacher.update')
                  : t('teacher.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
