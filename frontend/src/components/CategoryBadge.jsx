import { CATEGORY_CONFIG } from '../constants/categories';
import { useTranslation } from '../store/i18nStore';

export function CategoryBadge({ category, size = 'sm' }) {
  const { t } = useTranslation();
  const cfg = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.INFORMATIQUE;
  const Icon = cfg.icon;
  const sizeClass = size === 'xs' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${sizeClass} ${cfg.badge}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{t(`categories.${category}`)}</span>
    </span>
  );
}
