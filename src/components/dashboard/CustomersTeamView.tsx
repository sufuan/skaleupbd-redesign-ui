import { useI18n } from '../../context/I18nContext';
import type { MyDashboardData, TeamData } from '../../types/dashboard';
import { formatCount, formatTaka } from '../../utils/formatters';
import { DonutChart } from './DonutChart';

interface CustomersTeamViewProps {
  team: TeamData;
  my: MyDashboardData;
}

export function CustomersTeamView({ team, my }: CustomersTeamViewProps) {
  const { t } = useI18n();
  const rangeLabel = my.is_today ? t('Today') : my.range_label;
  const agents = team.agents || [];
  const c = team.customers;

  const customerSegments = [
    { label: t('Repeat'), value: c.repeat, color: '#0F8A5F' },
    { label: t('One order'), value: c.one, color: '#411550' },
    { label: t('No orders yet'), value: c.none, color: '#C5B0D6' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Agent Performance (7 cols) */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
        <div className="mb-4">
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Agent Performance')}
          </h2>
          <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
            {rangeLabel}
          </p>
        </div>

        {agents.length === 0 ? (
          <div className="py-12 text-center rounded-xl border border-dashed border-[var(--border-plum)] text-[13.5px] text-[#6E5D7B] dark:text-[#A894C4]">
            {t('No processed orders in this period')}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-plum)] text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#6E5D7B] dark:text-[#A894C4]">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 px-2">{t('Agent')}</th>
                    <th className="py-2 px-2 text-right">{t('Processed')}</th>
                    <th className="py-2 px-2 text-right">{t('Processing')}</th>
                    <th className="py-2 pl-2 text-right">{t('Revenue')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-plum)]/60">
                  {agents.map((agent) => (
                    <tr key={`${agent.rank}-${agent.name}`}>
                      <td className="py-2.5 pr-2 font-data font-bold text-[#6F2A87] dark:text-[#D5B5F0]">
                        {agent.rank}
                      </td>
                      <td className="py-2.5 px-2 font-semibold text-[#1C0823] dark:text-[#F4EFFB]">
                        {agent.name}
                      </td>
                      <td className="py-2.5 px-2 text-right font-data text-[#3B2545] dark:text-[#DCD2EC]">
                        {formatCount(agent.processed)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-data text-[#3B2545] dark:text-[#DCD2EC]">
                        {agent.processing_pct}%
                      </td>
                      <td className="py-2.5 pl-2 text-right font-data font-bold text-[#0B6E4B] dark:text-[#6EE7B7]">
                        {formatTaka(agent.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked List */}
            <div className="sm:hidden space-y-2.5">
              {agents.map((agent) => (
                <div
                  key={`m-${agent.rank}-${agent.name}`}
                  className="rounded-xl p-3.5 bg-[#FAF7FC] dark:bg-[#251A38] border border-[var(--border-plum)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[13.5px] text-[#1C0823] dark:text-[#F4EFFB]">
                      <span className="font-data text-[#6F2A87] dark:text-[#D5B5F0] mr-1.5">
                        #{agent.rank}
                      </span>
                      {agent.name}
                    </span>
                    <span className="font-data font-bold text-[#0B6E4B] dark:text-[#6EE7B7]">
                      {formatTaka(agent.revenue)}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-[12px] text-[#6E5D7B] dark:text-[#A894C4]">
                    <span>
                      {t('Processed')}:{' '}
                      <strong className="font-data text-[#1C0823] dark:text-[#F4EFFB]">
                        {formatCount(agent.processed)}
                      </strong>
                    </span>
                    <span>
                      {t('Processing')}:{' '}
                      <strong className="font-data text-[#1C0823] dark:text-[#F4EFFB]">
                        {agent.processing_pct}%
                      </strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Customer Details (5 cols — all-time customers, not range) */}
      <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
        <div className="mb-4">
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Customer Details')}
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5">
          <DonutChart
            size={148}
            strokeWidth={20}
            ariaLabel={t('Customer Details')}
            segments={customerSegments}
            centerLabel={formatCount(c.total)}
            centerSub={t('Customers')}
          />

          <div className="flex-1 w-full space-y-2.5">
            {customerSegments.map((seg) => (
              <div
                key={seg.label}
                className="flex items-center justify-between gap-2 text-[13px]"
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-medium text-[#1C0823] dark:text-[#F4EFFB]">
                    {seg.label}
                  </span>
                </span>
                <span className="font-data font-bold text-[#3B2545] dark:text-[#DCD2EC]">
                  {formatCount(seg.value)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--border-plum)] space-y-2 text-[13px] text-[#3B2545] dark:text-[#DCD2EC]">
          <div className="flex items-center justify-between gap-2">
            <span>{t('Repeat customers')}</span>
            <span className="font-data font-bold text-[#1C0823] dark:text-[#F4EFFB]">
              - {formatCount(c.repeat)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>{t('Repeat rate')}</span>
            <span className="font-data font-bold text-[#0B6E4B] dark:text-[#6EE7B7]">
              - {c.repeat_rate}%
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>
              {t('District')}: {c.district_label || 'Unknown'}
            </span>
            <span className="font-data font-bold text-[#1C0823] dark:text-[#F4EFFB]">
              - {formatCount(c.district_count)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
