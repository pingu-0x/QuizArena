import { useId, useRef } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from '../store/i18nStore';

export function CollapsibleSection({
  title,
  icon: Icon = null,
  iconClassName = 'w-5 h-5 text-indigo-600 dark:text-indigo-400',
  badge = null,
  isOpen,
  onToggle,
  children,
  flushBody = false,
}) {
  const { t } = useTranslation();
  const panelId = useId();
  const sectionRef = useRef(null);

  const handleToggle = () => {
    onToggle();
    // Keep section header comfortably in view after layout height changes
    window.requestAnimationFrame(() => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const stickyOffset = 80;
      if (rect.top < stickyOffset || rect.top > window.innerHeight - 120) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  return (
    <section
      ref={sectionRef}
      className="scroll-mt-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden transition-colors"
    >
      <div className="px-6 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && <Icon className={`${iconClassName} shrink-0`} />}
          <h2 className="text-base font-semibold text-slate-900 dark:text-white truncate">
            {title}
          </h2>
          {badge !== null && badge !== undefined && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
              {badge}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors shrink-0"
        >
          <span>{isOpen ? t('profile.hideSection') : t('profile.showSection')}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      <div
        id={panelId}
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div
            className={
              flushBody
                ? 'border-t border-slate-100 dark:border-slate-800'
                : 'px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800'
            }
          >
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
