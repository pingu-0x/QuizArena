import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useTranslation } from '../store/i18nStore';

export function NotFoundPage() {
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();
  const homePath = user ? (user.role === 'ENSEIGNANT' ? '/teacher' : '/student') : '/login';

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center shadow-sm">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
          <Compass className="w-7 h-7" />
        </div>
        <p className="text-sm font-mono font-bold text-indigo-600 dark:text-indigo-400">
          {t('notFound.code')}
        </p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
          {t('notFound.title')}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          {t('notFound.description')}
        </p>
        <Link
          to={homePath}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
        >
          <Home className="w-4 h-4" />
          {t('notFound.goHome')}
        </Link>
      </div>
    </main>
  );
}
