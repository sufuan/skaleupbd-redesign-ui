import { useI18n } from '../../context/I18nContext';
import type { MyDashboardData, ProductsData } from '../../types/dashboard';
import { formatCount } from '../../utils/formatters';

interface ProductsViewProps {
  prod: ProductsData;
  my: MyDashboardData;
}

export function ProductsView({ prod, my }: ProductsViewProps) {
  const { t } = useI18n();
  const rangeLabel = my.is_today ? t('Today') : my.range_label;

  const topItems = (prod.top || []).slice(0, 8);
  const topMax = Math.max(1, ...topItems.map((p) => p.qty || 0));

  const lowRows = (prod.low_rows || []).slice(0, 10);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Top Selling Products (up to 8 horizontal bars) */}
      <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
        <div className="mb-4">
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Top Selling Products')}
          </h2>
          <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
            {rangeLabel}
          </p>
        </div>

        {topItems.length === 0 ? (
          <div className="py-12 text-center rounded-xl border border-dashed border-[var(--border-plum)] text-[13.5px] text-[#6E5D7B] dark:text-[#A894C4]">
            {t('No products sold in this period')}
          </div>
        ) : (
          <div className="space-y-3.5">
            {topItems.map((item, idx) => {
              const pct = Math.max(4, (item.qty / topMax) * 100);
              return (
                <div key={`${item.name}-${idx}`} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[#1C0823] dark:text-[#F4EFFB] truncate">
                      {item.name}
                    </span>
                    <span className="font-data font-bold text-[#411550] dark:text-[#E5D7EE] shrink-0">
                      {formatCount(item.qty)}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F4EEF8] dark:bg-[#2E2145] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#411550] dark:bg-[#A662C9]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Low And Dead Stock (max 10 rows, lowest stock first) */}
      <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
        <div className="mb-4">
          <h2 className="text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Low And Dead Stock')}
          </h2>
          <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
            <span className="font-data font-semibold">
              {formatCount(prod.low_total_stock)}
            </span>{' '}
            {t('in stock')} ·{' '}
            <span className="font-data font-semibold">
              {formatCount(prod.low_count)}
            </span>{' '}
            {t('at or below alert level')} ·{' '}
            <span className="font-data font-semibold">
              {formatCount(prod.total_sold)}
            </span>{' '}
            {t('sold all time')}
          </p>
        </div>

        {lowRows.length === 0 ? (
          <div className="py-12 text-center rounded-xl border border-dashed border-[var(--border-plum)] text-[13.5px] text-[#6E5D7B] dark:text-[#A894C4]">
            {t('No low stock products')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-plum)] text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#6E5D7B] dark:text-[#A894C4]">
                  <th className="py-2 pr-2">{t('Product')}</th>
                  <th className="py-2 px-2 text-right">{t('Stock')}</th>
                  <th className="py-2 pl-2 text-right">{t('Sold')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-plum)]/60">
                {lowRows.map((row, idx) => (
                  <tr key={`${row.name}-${idx}`}>
                    <td className="py-2.5 pr-2 font-medium text-[#1C0823] dark:text-[#F4EFFB]">
                      {row.name}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <span
                        className={`font-data font-bold px-2 py-0.5 rounded-md text-[12px] ${
                          row.stock <= 0
                            ? 'bg-[#FDECEC] dark:bg-[#3A1B24] text-[#8B1E1E] dark:text-[#FCD5D5]'
                            : 'bg-[#FFF6E0] dark:bg-[#332713] text-[#7A5200] dark:text-[#F6DC99]'
                        }`}
                      >
                        {formatCount(row.stock)}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-right font-data text-[#3B2545] dark:text-[#DCD2EC]">
                      {formatCount(row.sold)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
