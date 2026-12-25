import { Loader2, Server } from 'lucide-react';
import { useUiStore } from '../store/uiStore';
import { useTranslation } from '../store/i18nStore';

export function ColdStartBanner() {
  const coldStartWaiting = useUiStore((s) => s.coldStartWaiting);
  const { t } = useTranslation();

  if (!coldStartWaiting) {
    return null;
  }

  return (
    <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5">
      <div className="max-w-6xl mx-auto flex items-center justify-center gap-2.5 text-sm text-amber-900 dark:text-amber-200">
        <Loader2 className="w-4 h-4 animate-spin text-amber-600 dark:text-amber-400 shrink-0" />
        <Server className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
        <span>{t('app.coldStart')}</span>
      </div>
    </div>
  );
}
