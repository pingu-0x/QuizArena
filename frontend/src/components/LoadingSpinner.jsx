import { Loader2 } from 'lucide-react';
import { useTranslation } from '../store/i18nStore';

export function LoadingSpinner({ label = null }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center py-14 text-slate-500 dark:text-slate-400">
      <Loader2 className="w-7 h-7 animate-spin text-indigo-600 dark:text-indigo-400 mb-3" />
      <p className="text-sm font-medium">{label || t('app.loading')}</p>
    </div>
  );
}
