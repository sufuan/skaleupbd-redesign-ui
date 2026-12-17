import { useI18n } from '../../context/I18nContext';
import type { MyDashboardData, OverviewData } from '../../types/dashboard';
import { formatCount, formatTaka } from '../../utils/formatters';
import { DeltaIndicator } from './DeltaIndicator';

interface OverviewViewProps {
  ov: OverviewData;
  my: MyDashboardData;
}

export function OverviewView({ ov, my }: OverviewViewProps) {
  const { t } = useI18n();
  const rangeLabel = my.is_today ? t('Today') : my.range_label;

  const funnelRows = [
    { label: t('Web Orders'), value: ov.web, color: 'bg-[#411550] dark:bg-[#A662C9]' },
    { label: t('Incomplete'), value: ov.incomplete, color: 'bg-[#C27D16]' },
    { label: t('Processing'), value: ov.processing, color: 'bg-[#0F8A5F]' },
  ];
  const funnelMax = Math.max(1, ...funnelRows.map((r) => r.value));

  const countRows = [
    { label: t('Created'), value: ov.received, color: 'bg-[#411550] dark:bg-[#A662C9]' },
    { label: t('Sent to Courier'), value: ov.sent, color: 'bg-[#0F8A5F]' },
  ];
  const countsMax = Math.max(1, ...countRows.map((r) => r.value));

  return (
    <div className="space-y-5">
      {/* All 12 KPI cards (CHECKLIST §B2) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Orders Received */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Orders Received')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-1.5">
            {formatCount(ov.received)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {rangeLabel}
          </div>
        </div>

        {/* 2. Approved Orders */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Approved Orders')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-1.5">
            {formatCount(ov.approved)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {t('Processing + Shipped + Delivered')}
          </div>
        </div>

        {/* 3. Processing */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Processing')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-1.5">
            {formatCount(ov.processing)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {rangeLabel}
          </div>
        </div>

        {/* 4. Shipped */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Shipped')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-1.5">
            {formatCount(ov.shipped)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {rangeLabel}
          </div>
        </div>

        {/* 5. Delivered */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Delivered')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#0B6E4B] dark:text-[#6EE7B7] mt-1.5">
            {formatCount(ov.delivered)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {rangeLabel}
          </div>
        </div>

        {/* 6. Cancelled */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Cancelled')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#8B1E1E] dark:text-[#FCA5A5] mt-1.5">
            {formatCount(ov.cancelled)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            <span className="font-data">{ov.cancelled_pct}%</span> {t('of total')}
          </div>
        </div>

        {/* 7. Return */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Return')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#7A5200] dark:text-[#F6DC99] mt-1.5">
            {formatCount(ov.returned)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {rangeLabel}
          </div>
        </div>

        {/* 8. Revenue (with delta vs previous, same null rule) */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Revenue')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#0B6E4B] dark:text-[#6EE7B7] mt-1.5">
            {formatTaka(ov.revenue)}
          </div>
          <div className="mt-1">
            <DeltaIndicator pct={ov.revenue_pct} prev={ov.revenue_prev} isMoney />
          </div>
        </div>

        {/* 9. Profit (sub "Estimated") */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Profit')}
          </div>
          <div
            className={`font-data text-[24px] font-bold mt-1.5 ${
              ov.profit < 0
                ? 'text-[#8B1E1E] dark:text-[#FCA5A5]'
                : 'text-[#1C0823] dark:text-[#F4EFFB]'
            }`}
          >
            {formatTaka(ov.profit)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {t('Estimated')}
          </div>
        </div>

        {/* 10. Ad Spend (fixed sub-label "No ad accounts connected") */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Ad Spend')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-1.5">
            {formatTaka(ov.ad_spend)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {t('No ad accounts connected')}
          </div>
        </div>

        {/* 11. Courier Cost */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Courier Cost')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-1.5">
            {formatTaka(ov.courier_cost)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {rangeLabel}
          </div>
        </div>

        {/* 12. Pending COD */}
        <div className="rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-4">
          <div className="text-[12.5px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
            {t('Pending COD')}
          </div>
          <div className="font-data text-[24px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-1.5">
            {formatTaka(ov.pending_cod)}
          </div>
          <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
            {t('COD receivable')}
          </div>
        </div>
      </div>

      {/* 2-col Order Funnel & Order Counts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Order Funnel */}
        <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
          <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Order Funnel')}
          </h2>
          <p className="text-[12px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5 mb-5">
            {rangeLabel} · {t('Web orders only')}
          </p>

          <div className="space-y-4">
            {funnelRows.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[#1C0823] dark:text-[#F4EFFB]">
                    {row.label}
                  </span>
                  <span className="font-data font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                    {formatCount(row.value)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F4EEF8] dark:bg-[#2E2145] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{
                      width: `${row.value > 0 ? Math.max(4, (row.value / funnelMax) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Order Counts */}
        <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
          <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Order Counts')}
          </h2>
          <p className="text-[12px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5 mb-5">
            {rangeLabel}
          </p>

          <div className="space-y-4">
            {countRows.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[#1C0823] dark:text-[#F4EFFB]">
                    {row.label}
                  </span>
                  <span className="font-data font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                    {formatCount(row.value)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F4EEF8] dark:bg-[#2E2145] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{
                      width: `${row.value > 0 ? Math.max(4, (row.value / countsMax) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
