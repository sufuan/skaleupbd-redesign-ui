import { Activity } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { ActivityData, MyDashboardData } from '../../types/dashboard';
import { formatCount, formatTaka } from '../../utils/formatters';
import { DeltaIndicator } from './DeltaIndicator';

interface ActivityViewProps {
  act: ActivityData;
  my: MyDashboardData;
}

export function ActivityView({ act, my }: ActivityViewProps) {
  const { t } = useI18n();
  const feedItems = (act.feed || []).slice(0, 12);
  const bothWebZero = (act.web_day || 0) === 0 && (act.inc_day || 0) === 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Live Activity Feed (7 cols — up to 12 items, non-links, not auto-refreshing) */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#E5D7EE] inline-flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Live Activity Feed')}
          </h2>
        </div>

        {feedItems.length === 0 ? (
          <div className="py-12 text-center rounded-xl border border-dashed border-[var(--border-plum)] text-[13.5px] text-[#6E5D7B] dark:text-[#A894C4]">
            {t('No activity yet')}
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-plum)]/70">
            {feedItems.map((item, idx) => (
              <li key={`${item.invoice}-${idx}`} className="py-3 first:pt-1 last:pb-1">
                <div className="text-[13.5px] font-medium text-[#1C0823] dark:text-[#F4EFFB] leading-snug">
                  {item.text}
                </div>
                <div className="font-data text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
                  {item.invoice} · {item.when}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Right Summary Column (5 cols) */}
      <div className="lg:col-span-5 space-y-5">
        {/* Orders by Date Basis (Total Orders + Total Sales per CHECKLIST §B8) */}
        <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 space-y-4">
          <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Orders by Date Basis')}
          </h2>

          <div className="rounded-xl p-3.5 bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50]">
            <div className="text-[12px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
              {t('Total Orders')}
            </div>
            <div className="font-data text-[24px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-1">
              {formatCount(my.kpis.orders.value)}
            </div>
            <div className="mt-1.5">
              <DeltaIndicator
                pct={my.kpis.orders.pct}
                prev={my.kpis.orders.prev}
              />
            </div>
          </div>

          <div className="rounded-xl p-3.5 bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50]">
            <div className="text-[12px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
              {t('Total Sales')}
            </div>
            <div className="font-data text-[24px] font-bold text-[#0B6E4B] dark:text-[#6EE7B7] mt-1">
              {formatTaka(my.kpis.revenue.value)}
            </div>
            <div className="mt-1.5">
              <DeltaIndicator
                pct={my.kpis.revenue.pct}
                prev={my.kpis.revenue.prev}
                isMoney
              />
            </div>
          </div>
        </section>

        {/* Web Orders / Incomplete */}
        <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
          <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mb-3">
            {t('Web Orders / Incomplete')}
          </h2>

          {bothWebZero ? (
            <div className="py-5 text-center rounded-xl border border-dashed border-[var(--border-plum)] text-[13px] text-[#6E5D7B] dark:text-[#A894C4]">
              {t('No web orders in this period')}
            </div>
          ) : (
            <div className="space-y-2.5 text-[13.5px]">
              <div className="flex items-center justify-between gap-2 py-1.5 border-b border-[var(--border-plum)]/60">
                <span className="text-[#3B2545] dark:text-[#DCD2EC]">
                  {t('Web Orders')}:
                </span>
                <strong className="font-data font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                  {formatCount(act.web_day)}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2 py-1.5">
                <span className="text-[#3B2545] dark:text-[#DCD2EC]">
                  {t('Incomplete Orders')}:
                </span>
                <strong className="font-data font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                  {formatCount(act.inc_day)}
                </strong>
              </div>
            </div>
          )}
        </section>

        {/* Order Counts (numbers only) */}
        <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
          <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mb-3">
            {t('Order Counts')}
          </h2>

          <div className="space-y-2.5 text-[13.5px]">
            <div className="flex items-center justify-between gap-2 py-1.5 border-b border-[var(--border-plum)]/60">
              <span className="text-[#3B2545] dark:text-[#DCD2EC]">
                {t('Created')}
              </span>
              <strong className="font-data font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {formatCount(act.created_day)}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1.5">
              <span className="text-[#3B2545] dark:text-[#DCD2EC]">
                {t('Sent to Courier')}
              </span>
              <strong className="font-data font-bold text-[#0B6E4B] dark:text-[#6EE7B7]">
                {formatCount(act.sent_day)}
              </strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
