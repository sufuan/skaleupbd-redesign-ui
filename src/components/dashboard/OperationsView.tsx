import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { OperationsData, OperationsStuckBox } from '../../types/dashboard';
import { formatCount } from '../../utils/formatters';

interface OperationsViewProps {
  ops: OperationsData;
  onNavigate: (href: string) => void;
}

function buildStuckHref(box: OperationsStuckBox): string {
  if (box.assignee) {
    return `/work-inbox/control?assignee=${encodeURIComponent(box.assignee)}`;
  }
  if (box.rules && box.rules.length > 0) {
    return `/work-inbox/control?rule=${encodeURIComponent(box.rules.join(','))}`;
  }
  return '/work-inbox/control';
}

export function OperationsView({ ops, onNavigate }: OperationsViewProps) {
  const { t } = useI18n();
  const stuckBoxes = ops.stuck || [];
  const courierRows = (ops.courier_rows || []).slice(0, 5);
  const couriersList = (ops.couriers || []).filter(Boolean).join(', ');

  return (
    <div className="space-y-5">
      {/* Stuck Orders: 10 clickable boxes */}
      <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
        <div className="mb-4">
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Stuck Orders')}
          </h2>
          <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
            {t('Open a box to see the work in Work Inbox')}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {stuckBoxes.map((box, idx) => {
            const href = buildStuckHref(box);
            const hasIssues = (box.count || 0) > 0;
            return (
              <a
                key={`${box.label}-${idx}`}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(href);
                }}
                className={`group rounded-xl p-3.5 border transition-all flex flex-col justify-between min-h-[96px] ${
                  hasIssues
                    ? 'bg-[#FAF7FC] dark:bg-[#251A38] border-[#E5D7EE] dark:border-[#3A2C50] hover:border-[#411550] dark:hover:border-[#A662C9]'
                    : 'bg-white dark:bg-[#211831] border-[var(--border-plum)] hover:border-[#6F2A87]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`font-data text-[24px] font-bold leading-none ${
                      hasIssues
                        ? 'text-[#411550] dark:text-[#E5D7EE]'
                        : 'text-[#6E5D7B] dark:text-[#A894C4]'
                    }`}
                  >
                    {formatCount(box.count)}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#6E5D7B] dark:text-[#A894C4] opacity-60 group-hover:opacity-100 group-hover:text-[#411550] dark:group-hover:text-[#E5D7EE] transition-all shrink-0" />
                </div>
                <div className="text-[12.5px] font-semibold text-[#1C0823] dark:text-[#F4EFFB] mt-3 leading-snug">
                  {t(box.label)}
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Courier Table - Orders Not Sent To Courier (Rows are NOT links per CHECKLIST §B4) */}
      <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
        <div className="mb-4">
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Courier Table - Orders Not Sent To Courier')}
          </h2>
          <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
            <span className="font-data font-semibold">
              {formatCount(ops.not_sent_total)}
            </span>{' '}
            {t('orders waiting')}
            {couriersList && ` · ${couriersList}`}
          </p>
        </div>

        {courierRows.length === 0 ? (
          <div className="py-10 text-center rounded-xl border border-dashed border-[var(--border-plum)] text-[13.5px] text-[#6E5D7B] dark:text-[#A894C4]">
            {t('No orders are waiting')}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-[var(--border-plum)] text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#6E5D7B] dark:text-[#A894C4]">
                    <th className="py-2.5 pr-3">{t('Invoice')}</th>
                    <th className="py-2.5 px-3">{t('Customer')}</th>
                    <th className="py-2.5 px-3">{t('Courier')}</th>
                    <th className="py-2.5 pl-3 text-right">{t('Status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-plum)]/70">
                  {courierRows.map((row, idx) => {
                    const isPending = row.status === 'Pending';
                    return (
                      <tr key={`${row.invoice}-${idx}`}>
                        <td className="py-3 pr-3 font-data font-semibold text-[#1C0823] dark:text-[#F4EFFB]">
                          {row.invoice}
                        </td>
                        <td className="py-3 px-3 text-[#3B2545] dark:text-[#DCD2EC]">
                          {row.name}
                        </td>
                        <td className="py-3 px-3 font-data text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4]">
                          {row.courier || '-'}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11.5px] font-semibold ${
                              isPending
                                ? 'bg-[#FFF6E0] dark:bg-[#332713] text-[#7A5200] dark:text-[#F6DC99] border border-[#F0D48A] dark:border-[#664E22]'
                                : 'bg-[#EEF2FF] dark:bg-[#1E2749] text-[#1D4ED8] dark:text-[#93C5FD] border border-[#C7D2FE] dark:border-[#374885]'
                            }`}
                          >
                            {t(row.status)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="sm:hidden space-y-2.5">
              {courierRows.map((row, idx) => {
                const isPending = row.status === 'Pending';
                return (
                  <div
                    key={`m-${row.invoice}-${idx}`}
                    className="rounded-xl p-3.5 bg-[#FAF7FC] dark:bg-[#251A38] border border-[var(--border-plum)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-data text-[13px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                        {row.invoice}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          isPending
                            ? 'bg-[#FFF6E0] dark:bg-[#332713] text-[#7A5200] dark:text-[#F6DC99]'
                            : 'bg-[#EEF2FF] dark:bg-[#1E2749] text-[#1D4ED8] dark:text-[#93C5FD]'
                        }`}
                      >
                        {t(row.status)}
                      </span>
                    </div>
                    <div className="text-[13px] font-medium text-[#3B2545] dark:text-[#DCD2EC]">
                      {row.name}
                    </div>
                    <div className="text-[12px] text-[#6E5D7B] dark:text-[#A894C4]">
                      {t('Courier')}:{' '}
                      <span className="font-data">{row.courier || '-'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
