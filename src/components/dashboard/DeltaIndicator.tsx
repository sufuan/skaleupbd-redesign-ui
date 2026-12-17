import { useI18n } from '../../context/I18nContext';
import { formatCount, formatTaka } from '../../utils/formatters';

interface DeltaIndicatorProps {
  pct: number | null;
  prev: number;
  isMoney?: boolean;
}

/**
 * Renders KPI delta strictly following CHECKLIST §B1 & BUSINESS-RULES:
 * - When pct is null (previous = 0), hides percentage and renders only "Previous {prev}".
 * - Uses ↗/↘ text arrow (never emoji) and mint for positive, red for negative.
 */
export function DeltaIndicator({ pct, prev, isMoney = false }: DeltaIndicatorProps) {
  const { t } = useI18n();
  const formattedPrev = isMoney ? formatTaka(prev) : formatCount(prev);

  if (pct === null || pct === undefined || Number.isNaN(pct)) {
    return (
      <div className="flex items-center gap-1.5 text-[12px] text-[#6E5D7B] dark:text-[#A894C4]">
        <span>{t('Previous')}</span>
        <span className="font-data font-medium">{formattedPrev}</span>
      </div>
    );
  }

  const isUp = pct >= 0;
  const absPct = Math.abs(pct);

  return (
    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[12px]">
      <span
        className={`font-data inline-flex items-center gap-0.5 font-semibold ${
          isUp
            ? 'text-[#0B6E4B] dark:text-[#6EE7B7]'
            : 'text-[#8B1E1E] dark:text-[#FCA5A5]'
        }`}
      >
        <span aria-hidden="true">{isUp ? '↗' : '↘'}</span>
        <span>{absPct}%</span>
      </span>
      <span className="text-[#6E5D7B] dark:text-[#A894C4]">
        {t('Previous')}{' '}
        <span className="font-data font-medium">{formattedPrev}</span>
      </span>
    </div>
  );
}
