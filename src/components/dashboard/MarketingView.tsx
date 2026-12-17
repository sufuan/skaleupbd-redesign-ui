import { useI18n } from '../../context/I18nContext';
import type { MarketingData } from '../../types/dashboard';
import { formatHourShort, formatTaka } from '../../utils/formatters';

interface MarketingViewProps {
  mkt: MarketingData;
}

export function MarketingView({ mkt }: MarketingViewProps) {
  const { t } = useI18n();

  const profitDays = mkt.profit_days || [];
  const maxAbsProfit = Math.max(
    1,
    ...profitDays.map((d) => Math.abs(Number(d.profit) || 0)),
  );

  const heatmap = Array.from({ length: 24 }, (_, h) =>
    Number(mkt.heatmap_hours?.[h] || 0),
  );

  const getHeatClass = (count: number): string => {
    if (count <= 0) {
      return 'bg-[#FAF7FC] dark:bg-[#251A38] border-[#E5D7EE] dark:border-[#3A2C50] text-[#6E5D7B] dark:text-[#A894C4]';
    }
    if (count === 1) {
      return 'bg-[#F4EEF8] dark:bg-[#33224F] border-[#D8C0EA] dark:border-[#4F3678] text-[#411550] dark:text-[#E5D7EE]';
    }
    if (count <= 3) {
      return 'bg-[#6F2A87] dark:bg-[#6F2A87] border-[#6F2A87] text-white';
    }
    return 'bg-[#411550] dark:bg-[#9B57C4] border-[#411550] dark:border-[#9B57C4] text-white font-bold';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Ad Spend Vs Profit */}
      <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col justify-between">
        <div>
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Ad Spend Vs Profit')}
          </h2>
          <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5 mb-5">
            {t('No campaign data')}
          </p>

          <div className="space-y-3">
            {profitDays.map((item, idx) => {
              const val = Number(item.profit) || 0;
              const isNeg = val < 0;
              const pct = val === 0 ? 0 : Math.max(4, (Math.abs(val) / maxAbsProfit) * 100);
              return (
                <div key={`${item.label}-${idx}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="font-data text-[#3B2545] dark:text-[#DCD2EC]">
                      {item.label}
                    </span>
                    <span
                      className={`font-data font-bold ${
                        isNeg
                          ? 'text-[#8B1E1E] dark:text-[#FCA5A5]'
                          : val > 0
                            ? 'text-[#0B6E4B] dark:text-[#6EE7B7]'
                            : 'text-[#6E5D7B] dark:text-[#A894C4]'
                      }`}
                    >
                      {formatTaka(val)}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F4EEF8] dark:bg-[#2E2145] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isNeg ? 'bg-[#DC2626]' : 'bg-[#0F8A5F]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fixed footer — invent no ROAS (CHECKLIST §B6) */}
        <div className="mt-5 pt-3.5 border-t border-[var(--border-plum)] font-data text-[12px] text-[#6E5D7B] dark:text-[#A894C4] flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>
            {t('Ad Spend')} {formatTaka(mkt.ad_spend)}
          </span>
          <span>·</span>
          <span>
            {t('Revenue from ads')} {formatTaka(mkt.ad_revenue)}
          </span>
          <span>·</span>
          <span>{t('True ROAS')} -</span>
        </div>
      </section>

      {/* Hourly Order Heatmap (24 cells 12a..11p, 4 intensity levels) */}
      <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
        <div className="mb-4">
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Hourly Order Heatmap')}
          </h2>
          <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
            {mkt.heatmap_weekday} · {t('orders per hour')}
          </p>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {heatmap.map((count, hour) => (
            <div
              key={hour}
              className={`rounded-xl border px-2.5 py-2.5 text-center font-data text-[12px] transition-colors ${getHeatClass(
                count,
              )}`}
            >
              <span>{formatHourShort(hour)}</span>
              {count > 0 && <span className="ml-1">· {count}</span>}
            </div>
          ))}
        </div>

        {/* Minimal intensity legend */}
        <div className="mt-4 pt-3 border-t border-[var(--border-plum)] flex items-center justify-end gap-2 text-[11px] text-[#6E5D7B] dark:text-[#A894C4]">
          <span>0</span>
          <span className="w-4 h-3 rounded bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50]" />
          <span>1</span>
          <span className="w-4 h-3 rounded bg-[#F4EEF8] dark:bg-[#33224F] border border-[#D8C0EA]" />
          <span>2-3</span>
          <span className="w-4 h-3 rounded bg-[#6F2A87]" />
          <span>4+</span>
          <span className="w-4 h-3 rounded bg-[#411550] dark:bg-[#9B57C4]" />
        </div>
      </section>
    </div>
  );
}
