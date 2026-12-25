import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '../store/i18nStore';

export function NavigationHeader({ backTo, backLabel, breadcrumbs = [], onBeforeBack = null }) {
  const navigate = useNavigate();
  const { t, isRtl } = useTranslation();

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const CrumbSeparator = isRtl ? ChevronLeft : ChevronRight;

  const handleBack = () => {
    if (onBeforeBack && !onBeforeBack()) return;
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-4">
      <button
        type="button"
        onClick={handleBack}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shadow-sm"
      >
        <BackIcon className="w-4 h-4" />
        <span>{backLabel || t('nav.back')}</span>
      </button>

      {breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5">
                {idx > 0 && <CrumbSeparator className="w-3.5 h-3.5 text-slate-400" />}
                {crumb.to && !isLast ? (
                  <Link
                    to={crumb.to}
                    className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[220px]">
                    {crumb.label}
                  </span>
                )}
              </span>
            );
          })}
        </nav>
      )}
    </div>
  );
}
