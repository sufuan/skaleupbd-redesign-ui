import { useMemo, useState } from 'react';
import { Calendar, History, Package } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type {
  CountingBasis,
  EarningsResponse,
  HistorySummaryData,
  MyDashboardData,
} from '../../types/dashboard';
import { formatCount, formatTaka } from '../../utils/formatters';
import { DeltaIndicator } from './DeltaIndicator';
import { DonutChart } from './DonutChart';

interface MyDashboardViewProps {
  my: MyDashboardData;
  history: HistorySummaryData | null;
  earnings: EarningsResponse | null;
  earningsLoading: boolean;
  onChangeBasis: (basis: CountingBasis) => void;
  onLoadEarnings: () => void;
}

const BASIS_OPTIONS: Array<{ value: CountingBasis; label: string }> = [
  { value: 'approved', label: 'Approved date' },
  { value: 'created', label: 'Web order date' },
  { value: 'courier', label: 'Courier date' },
];

const SOURCE_PALETTE = [
  '#411550',
  '#0F8A5F',
  '#6F2A87',
  '#C27D16',
  '#3B5998',
  '#8C4A7E',
  '#2F6F6D',
];

const HOUR_TICKS = [
  { hour: 0, label: '12 AM' },
  { hour: 3, label: '3 AM' },
  { hour: 6, label: '6 AM' },
  { hour: 9, label: '9 AM' },
  { hour: 12, label: '12 PM' },
  { hour: 15, label: '3 PM' },
  { hour: 18, label: '6 PM' },
  { hour: 21, label: '9 PM' },
];

export function MyDashboardView({
  my,
  history,
  earnings,
  earningsLoading,
  onChangeBasis,
  onLoadEarnings,
}: MyDashboardViewProps) {
  const { t } = useI18n();

  // Web Order Report tabs
  const [webTab, setWebTab] = useState<'web' | 'inc'>('web');

  // Orders by Source toggles
  const [sourceGroup, setSourceGroup] = useState<'source' | 'channel'>('source');
  const [sourceDisplay, setSourceDisplay] = useState<'chart' | 'table'>('chart');

  // Order Counts client-side slice (default Last 30 days — independent of page range)
  const [countsWindow, setCountsWindow] = useState<30 | 7 | 1>(30);

  // Hourly Combined toggles
  const [hourlyMetric, setHourlyMetric] = useState<'combined' | 'web' | 'inc'>('combined');
  const [hourlyPeriod, setHourlyPeriod] = useState<'current' | 'prev'>('current');

  const basisLabel =
    BASIS_OPTIONS.find((b) => b.value === my.basis)?.label || 'Approved date';
  const dayPillText = my.is_today ? t('Today') : my.range_short;

  // Web Order Report data
  const webSeries = my.web_series || [];
  const webValues = webSeries.map((d) => (webTab === 'web' ? d.web : d.inc));
  const webTotal = webValues.reduce((s, v) => s + v, 0);
  const webMax = Math.max(1, ...webValues);
  const webLabelStep = Math.max(1, Math.ceil(webSeries.length / 10));

  // Orders by Source / Channel data
  const sourceRows = sourceGroup === 'source' ? my.sources || [] : my.channels || [];
  const sourceTotalCount = sourceRows.reduce((s, r) => s + (r.count || 0), 0);
  const sourceTotalValue = sourceRows.reduce((s, r) => s + (r.value || 0), 0);

  // Order Counts client-side slice of counts30
  const countsSlice = useMemo(() => {
    const all = my.counts30 || [];
    return all.slice(-countsWindow);
  }, [my.counts30, countsWindow]);

  const countsCreatedSum = countsSlice.reduce((s, d) => s + (d.created || 0), 0);
  const countsSentSum = countsSlice.reduce((s, d) => s + (d.sent || 0), 0);
  const countsMax = Math.max(
    1,
    ...countsSlice.map((d) => Math.max(d.created || 0, d.sent || 0)),
  );

  // Earning Reports computed months (hide zero months where revenue=0 && profit=0)
  const visibleEarningMonths = useMemo(() => {
    if (!earnings) return [];
    return (earnings.months || []).filter(
      (m) => (m.revenue || 0) > 0 || (m.profit || 0) !== 0,
    );
  }, [earnings]);

  const earningTotalRevenue = visibleEarningMonths.reduce(
    (s, m) => s + (m.revenue || 0),
    0,
  );
  const earningTotalProfit = visibleEarningMonths.reduce(
    (s, m) => s + (m.profit || 0),
    0,
  );

  // Hourly Combined series (24 points)
  const hourlySeries = useMemo(() => {
    const bucket = hourlyPeriod === 'current' ? my.hourly_day : my.hourly_prev;
    const arr = bucket?.[hourlyMetric] || [];
    return Array.from({ length: 24 }, (_, h) => Number(arr[h] || 0));
  }, [my.hourly_day, my.hourly_prev, hourlyMetric, hourlyPeriod]);

  const hourlyMax = Math.max(4, ...hourlySeries);
  const hourlyTicks = [
    hourlyMax,
    Math.round(hourlyMax * 0.75),
    Math.round(hourlyMax * 0.5),
    Math.round(hourlyMax * 0.25),
    0,
  ];

  // Top Selling Products (max 5)
  const topProducts = (my.top_products || []).slice(0, 5);
  const topProductMaxQty = Math.max(1, ...topProducts.map((p) => p.qty || 0));

  const renderBasisSelect = () => (
    <select
      aria-label={t('Counted on')}
      title={t('Counted on')}
      value={my.basis}
      onChange={(e) => onChangeBasis(e.target.value as CountingBasis)}
      className="h-7 px-2 rounded-lg border border-[var(--border-plum)] bg-[#FAF7FC] dark:bg-[#251A38] text-[11.5px] font-semibold text-[#411550] dark:text-[#E5D7EE] focus:outline-none focus:border-[#411550]"
    >
      {BASIS_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {t(opt.label)}
        </option>
      ))}
    </select>
  );

  const renderDayPill = () => (
    <span className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#DCD2EC] text-[11.5px] font-medium whitespace-nowrap">
      <Calendar className="w-3 h-3 opacity-75 shrink-0" />
      <span>{dayPillText}</span>
    </span>
  );

  const renderBasisChip = () => (
    <span className="inline-flex items-center h-7 px-2 rounded-lg border border-[#E5D7EE] dark:border-[#3A2C50] bg-[#FAF7FC] dark:bg-[#251A38] text-[#6F2A87] dark:text-[#D5B5F0] text-[11.5px] font-semibold whitespace-nowrap">
      {t(basisLabel)}
    </span>
  );

  // SVG coordinates for 24-hour line chart
  const svgW = 560;
  const svgH = 196;
  const padL = 36;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const linePoints = hourlySeries.map((val, h) => {
    const x = padL + (h / 23) * plotW;
    const y = padT + plotH - (val / hourlyMax) * plotH;
    return { x, y, val, h };
  });

  const polylinePath = linePoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    linePoints.length > 0
      ? `M ${linePoints[0].x} ${padT + plotH} ` +
        linePoints.map((p) => `L ${p.x} ${p.y}`).join(' ') +
        ` L ${linePoints[linePoints.length - 1].x} ${padT + plotH} Z`
      : '';

  const hourlySubRange =
    hourlyPeriod === 'current'
      ? `${my.from} – ${my.to}`
      : `${my.prev_from} – ${my.prev_to}`;

  const showTodaySoFar =
    hourlyPeriod === 'current' && my.is_today && my.until_hour < 23;
  const untilHourText = `${String(my.until_hour).padStart(2, '0')}:00`;

  return (
    <div className="space-y-5">
      {/* KPI Row: Balanced 3 primary basis-driven cards + 2 secondary cards */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Total Orders */}
          <div className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13px] font-semibold text-[#6E5D7B] dark:text-[#A894C4] truncate">
                  {t('Total Orders')}
                </div>
                {renderDayPill()}
              </div>
              <div>{renderBasisSelect()}</div>
            </div>
            <div>
              <div className="font-data text-[28px] sm:text-[32px] font-bold tracking-tight text-[#1C0823] dark:text-[#F4EFFB] leading-none">
                {formatCount(my.kpis.orders.value)}
              </div>
              <div className="mt-2.5">
                <DeltaIndicator
                  pct={my.kpis.orders.pct}
                  prev={my.kpis.orders.prev}
                />
              </div>
            </div>
          </div>

          {/* 2. Revenue */}
          <div className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13px] font-semibold text-[#6E5D7B] dark:text-[#A894C4] truncate">
                  {t('Revenue')}
                </div>
                {renderDayPill()}
              </div>
              <div>{renderBasisSelect()}</div>
            </div>
            <div>
              <div className="font-data text-[28px] sm:text-[32px] font-bold tracking-tight text-[#0B6E4B] dark:text-[#6EE7B7] leading-none">
                {formatTaka(my.kpis.revenue.value)}
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
                <DeltaIndicator
                  pct={my.kpis.revenue.pct}
                  prev={my.kpis.revenue.prev}
                  isMoney
                />
                <span className="text-[11px] font-medium text-[#6E5D7B] dark:text-[#A894C4]">
                  {t('Delivered orders only')}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Profit */}
          <div className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13px] font-semibold text-[#6E5D7B] dark:text-[#A894C4] truncate">
                  {t('Profit')}
                </div>
                {renderDayPill()}
              </div>
              <div>{renderBasisSelect()}</div>
            </div>
            <div>
              <div
                className={`font-data text-[28px] sm:text-[32px] font-bold tracking-tight leading-none ${
                  my.kpis.profit.value < 0
                    ? 'text-[#8B1E1E] dark:text-[#FCA5A5]'
                    : 'text-[#1C0823] dark:text-[#F4EFFB]'
                }`}
              >
                {formatTaka(my.kpis.profit.value)}
              </div>
              <div className="mt-2.5">
                <DeltaIndicator
                  pct={my.kpis.profit.pct}
                  prev={my.kpis.profit.prev}
                  isMoney
                />
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: 2 Equal Cards — Pending Web Orders + Total Revenue (All time) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 4. Pending Web Orders (day pill only, no basis dropdown, blank sub-line) */}
          <div className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[13px] font-semibold text-[#6E5D7B] dark:text-[#A894C4]">
                {t('Pending Web Orders')}
              </div>
              {renderDayPill()}
            </div>
            <div>
              <div className="font-data text-[28px] font-bold tracking-tight text-[#1C0823] dark:text-[#F4EFFB] leading-none">
                {formatCount(my.pending_web)}
              </div>
              <div className="h-[18px] mt-2" aria-hidden="true" />
            </div>
          </div>

          {/* 5. Total Revenue (All time) */}
          <div className="rounded-2xl bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50] shadow-[var(--shadow-card)] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[13px] font-semibold text-[#411550] dark:text-[#E5D7EE]">
                {t('Total Revenue')}
              </div>
              <span className="inline-flex items-center h-7 px-2.5 rounded-lg bg-[#411550] text-white text-[11.5px] font-semibold">
                {t('All time')}
              </span>
            </div>
            <div>
              <div className="font-data text-[28px] font-bold tracking-tight text-[#0B6E4B] dark:text-[#6EE7B7] leading-none">
                {formatTaka(my.revenue_all_time)}
              </div>
              <div className="text-[12px] text-[#6E5D7B] dark:text-[#A894C4] mt-2">
                {t('Delivered orders only')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Conditional "Before Scalenow Bd" History Card (CHECKLIST §B1) */}
      {history !== null && (
        <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#E5D7EE] inline-flex items-center justify-center shrink-0">
              <History className="w-[18px] h-[18px]" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {t('Before Scalenow Bd')}
              </h2>
              <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
                {t(
                  'Your store history from before connecting. The numbers above count only after connecting.',
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: t('Total Orders'), val: formatCount(history.orders) },
              { label: t('Order Value'), val: formatTaka(history.booked_value) },
              { label: t('Delivered'), val: formatCount(history.delivered) },
              { label: t('Revenue'), val: formatTaka(history.revenue), mint: true },
              { label: t('Returned'), val: formatCount(history.returned) },
              { label: t('Cancelled'), val: formatCount(history.cancelled) },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50] px-3.5 py-3"
              >
                <div className="text-[11.5px] font-medium text-[#6E5D7B] dark:text-[#A894C4]">
                  {item.label}
                </div>
                <div
                  className={`font-data text-[17px] font-bold mt-1 ${
                    item.mint
                      ? 'text-[#0B6E4B] dark:text-[#6EE7B7]'
                      : 'text-[#1C0823] dark:text-[#F4EFFB]'
                  }`}
                >
                  {item.val}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Middle Analytics Grid: Web Order Report + Orders by Source */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Web Order Report (7 cols) */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {t('Web Order Report')}
              </h2>
              {renderDayPill()}
            </div>

            <div className="inline-flex p-0.5 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] border border-[#E5D7EE] dark:border-[#3A2C50]">
              <button
                type="button"
                onClick={() => setWebTab('web')}
                className={`px-3 py-1.5 rounded-md text-[12px] font-semibold transition-colors ${
                  webTab === 'web'
                    ? 'bg-[#411550] text-white'
                    : 'text-[#6E5D7B] dark:text-[#A894C4] hover:text-[#1C0823] dark:hover:text-[#F4EFFB]'
                }`}
              >
                {t('Web Orders')}
              </button>
              <button
                type="button"
                onClick={() => setWebTab('inc')}
                className={`px-3 py-1.5 rounded-md text-[12px] font-semibold transition-colors ${
                  webTab === 'inc'
                    ? 'bg-[#411550] text-white'
                    : 'text-[#6E5D7B] dark:text-[#A894C4] hover:text-[#1C0823] dark:hover:text-[#F4EFFB]'
                }`}
              >
                {t('Incomplete Orders')}
              </button>
            </div>
          </div>

          {webTotal === 0 ? (
            <div className="flex-1 min-h-[220px] rounded-xl border border-dashed border-[var(--border-plum-strong)] bg-[#FAF7FC] dark:bg-[#251A38]/60 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-11 h-11 rounded-xl bg-[#F4EEF8] dark:bg-[#2E2145] text-[#6F2A87] dark:text-[#D5B5F0] inline-flex items-center justify-center mb-3">
                <Package className="w-5 h-5" />
              </div>
              <div className="text-[14px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {t('No web orders in this period')}
              </div>
              <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-1 max-w-[300px]">
                {t('The selected date range has no web orders to chart.')}
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-end pt-4">
              <div className="relative h-[200px] flex items-end justify-around gap-1.5 sm:gap-2 px-1 border-b border-[var(--border-plum)]">
                {/* Subtle horizontal gridlines */}
                <div className="absolute inset-0 pointer-events-none flex flex-col justify-between pb-0">
                  {[0, 1, 2, 3].map((line) => (
                    <div
                      key={line}
                      className="border-t border-dashed border-[var(--border-plum)]/60 w-full"
                    />
                  ))}
                </div>

                {webSeries.map((pt, idx) => {
                  const val = webTab === 'web' ? pt.web : pt.inc;
                  const pctHeight = Math.max(val > 0 ? 6 : 0, (val / webMax) * 100);
                  return (
                    <div
                      key={`${pt.date}-${idx}`}
                      title={pt.date}
                      className="relative z-10 flex-1 max-w-[54px] h-full flex flex-col items-center justify-end group"
                    >
                      {val > 0 && (
                        <span className="font-data text-[11px] font-semibold text-[#1C0823] dark:text-[#F4EFFB] mb-1">
                          {val}
                        </span>
                      )}
                      <div
                        style={{ height: `${pctHeight}%` }}
                        className={`w-full rounded-t-lg transition-all ${
                          webTab === 'web'
                            ? 'bg-[#411550] group-hover:bg-[#571D6B] dark:bg-[#8E4AB0] dark:group-hover:bg-[#A662C9]'
                            : 'bg-[#C27D16] group-hover:bg-[#A86A0F]'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Thinned Date Labels (~10 max) */}
              <div className="flex items-center justify-around gap-1.5 sm:gap-2 px-1 pt-2">
                {webSeries.map((pt, idx) => {
                  const showLabel =
                    idx % webLabelStep === 0 || idx === webSeries.length - 1;
                  return (
                    <div
                      key={`lbl-${pt.date}-${idx}`}
                      className="flex-1 max-w-[54px] text-center font-data text-[10.5px] text-[#6E5D7B] dark:text-[#A894C4] truncate"
                    >
                      {showLabel ? pt.date : ''}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Orders by Source (5 cols) */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
              {t('Orders by Source')}
            </h2>
            <div className="flex items-center gap-1.5 flex-wrap">
              {renderBasisChip()}
              {renderDayPill()}
            </div>
          </div>

          {/* VIEW segmented controls: Source/Channel & Chart/Table */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[var(--border-plum)]">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#6E5D7B] dark:text-[#A894C4]">
              {t('VIEW')}
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex p-0.5 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] border border-[#E5D7EE] dark:border-[#3A2C50]">
                <button
                  type="button"
                  onClick={() => setSourceGroup('source')}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-colors ${
                    sourceGroup === 'source'
                      ? 'bg-[#411550] text-white'
                      : 'text-[#6E5D7B] dark:text-[#A894C4]'
                  }`}
                >
                  {t('Source')}
                </button>
                <button
                  type="button"
                  onClick={() => setSourceGroup('channel')}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-colors ${
                    sourceGroup === 'channel'
                      ? 'bg-[#411550] text-white'
                      : 'text-[#6E5D7B] dark:text-[#A894C4]'
                  }`}
                >
                  {t('Channel')}
                </button>
              </div>

              <div className="inline-flex p-0.5 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] border border-[#E5D7EE] dark:border-[#3A2C50]">
                <button
                  type="button"
                  onClick={() => setSourceDisplay('chart')}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-colors ${
                    sourceDisplay === 'chart'
                      ? 'bg-[#411550] text-white'
                      : 'text-[#6E5D7B] dark:text-[#A894C4]'
                  }`}
                >
                  {t('Chart')}
                </button>
                <button
                  type="button"
                  onClick={() => setSourceDisplay('table')}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-colors ${
                    sourceDisplay === 'table'
                      ? 'bg-[#411550] text-white'
                      : 'text-[#6E5D7B] dark:text-[#A894C4]'
                  }`}
                >
                  {t('Table')}
                </button>
              </div>
            </div>
          </div>

          {sourceDisplay === 'chart' ? (
            <div className="flex-1 flex flex-col sm:flex-row items-center gap-5">
              <div className="flex flex-col items-center shrink-0">
                <DonutChart
                  size={148}
                  strokeWidth={20}
                  ariaLabel={t('Orders by Source')}
                  segments={sourceRows.map((row, i) => ({
                    label: row.label,
                    value: row.count,
                    color: SOURCE_PALETTE[i % SOURCE_PALETTE.length],
                  }))}
                  centerLabel={formatCount(sourceTotalCount)}
                  centerSub={t('Orders')}
                />
                <div className="mt-3 text-center space-y-0.5 text-[12px]">
                  <div className="text-[#3B2545] dark:text-[#DCD2EC]">
                    {t('Total Orders')}:{' '}
                    <span className="font-data font-bold">
                      {formatCount(sourceTotalCount)}
                    </span>
                  </div>
                  <div className="text-[#0B6E4B] dark:text-[#6EE7B7]">
                    {t('Total Value')}:{' '}
                    <span className="font-data font-bold">
                      {formatTaka(sourceTotalValue)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2">
                {sourceRows.length === 0 ? (
                  <div className="py-6 text-center text-[13px] text-[#6E5D7B] dark:text-[#A894C4]">
                    {t('No orders in this period')}
                  </div>
                ) : (
                  sourceRows.map((row, idx) => (
                    <div
                      key={`${row.label}-${idx}`}
                      className="flex items-center justify-between gap-2 text-[12.5px] py-1 border-b border-[var(--border-plum)]/60 last:border-b-0"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              SOURCE_PALETTE[idx % SOURCE_PALETTE.length],
                          }}
                        />
                        <span className="truncate font-medium text-[#1C0823] dark:text-[#F4EFFB]">
                          {row.label} ({formatCount(row.count)})
                        </span>
                      </span>
                      <span className="font-data font-semibold text-[#3B2545] dark:text-[#DCD2EC] shrink-0">
                        {formatTaka(row.value)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-plum)] text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#6E5D7B] dark:text-[#A894C4]">
                    <th className="py-2 pr-2">{t('Source')}</th>
                    <th className="py-2 px-2 text-right">{t('Orders')}</th>
                    <th className="py-2 pl-2 text-right">{t('Value')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-plum)]/60">
                  {sourceRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-8 text-center text-[#6E5D7B] dark:text-[#A894C4]"
                      >
                        {t('No orders in this period')}
                      </td>
                    </tr>
                  ) : (
                    sourceRows.map((row, idx) => (
                      <tr key={`${row.label}-${idx}`}>
                        <td className="py-2.5 pr-2 font-medium text-[#1C0823] dark:text-[#F4EFFB]">
                          {row.label}
                        </td>
                        <td className="py-2.5 px-2 text-right font-data text-[#3B2545] dark:text-[#DCD2EC]">
                          {formatCount(row.count)}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-data font-semibold text-[#0B6E4B] dark:text-[#6EE7B7]">
                          {formatTaka(row.value)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Second Analytics Grid: Order Counts + Earning Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Order Counts (7 cols) */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {t('Order Counts')}
              </h2>
              <p className="text-[12px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
                {t('Orders created vs sent to courier in the selected range')}
              </p>
            </div>
            <select
              aria-label={t('Order Counts range')}
              value={countsWindow}
              onChange={(e) =>
                setCountsWindow(Number(e.target.value) as 30 | 7 | 1)
              }
              className="h-8 px-2.5 rounded-lg border border-[var(--border-plum)] bg-[#FAF7FC] dark:bg-[#251A38] text-[12px] font-semibold text-[#1C0823] dark:text-[#F4EFFB] focus:outline-none focus:border-[#411550]"
            >
              <option value={30}>{t('Last 30 days')}</option>
              <option value={7}>{t('Last 7 days')}</option>
              <option value={1}>{t('Today')}</option>
            </select>
          </div>

          {/* Legend summary boxes */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-xl bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50] px-3.5 py-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#3B2545] dark:text-[#DCD2EC]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#411550] dark:bg-[#A662C9]" />
                <span>{t('Created')}</span>
              </span>
              <span className="font-data text-[16px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {formatCount(countsCreatedSum)}
              </span>
            </div>
            <div className="rounded-xl bg-[#E5F6EE]/65 dark:bg-[#16362B]/60 border border-[#BFEAD5] dark:border-[#245945] px-3.5 py-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#0B6E4B] dark:text-[#A7F3D0]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0F8A5F]" />
                <span>{t('Sent to Courier')}</span>
              </span>
              <span className="font-data text-[16px] font-bold text-[#0B6E4B] dark:text-[#6EE7B7]">
                {formatCount(countsSentSum)}
              </span>
            </div>
          </div>

          {/* Paired Bars */}
          <div className="overflow-x-auto slim-scroll pb-1">
            <div className="min-w-[420px]">
              <div className="h-[168px] flex items-end justify-between gap-1 border-b border-[var(--border-plum)] px-1">
                {countsSlice.map((pt, idx) => {
                  const createdH = Math.max(
                    pt.created > 0 ? 4 : 0,
                    (pt.created / countsMax) * 100,
                  );
                  const sentH = Math.max(
                    pt.sent > 0 ? 4 : 0,
                    (pt.sent / countsMax) * 100,
                  );
                  const tooltip = `${pt.date} - ${t('Created')} ${pt.created} · ${t('Sent to Courier')} ${pt.sent}`;
                  return (
                    <div
                      key={`${pt.date}-${idx}`}
                      title={tooltip}
                      className="flex-1 max-w-[36px] h-full flex items-end justify-center gap-[2px] group"
                    >
                      <div
                        style={{ height: `${createdH}%` }}
                        className="flex-1 rounded-t bg-[#411550] dark:bg-[#8E4AB0] group-hover:opacity-85 transition-opacity"
                      />
                      <div
                        style={{ height: `${sentH}%` }}
                        className="flex-1 rounded-t bg-[#0F8A5F] group-hover:opacity-85 transition-opacity"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-1 px-1 pt-2">
                {countsSlice.map((pt, idx) => (
                  <div
                    key={`clbl-${pt.date}-${idx}`}
                    className="flex-1 max-w-[36px] text-center font-data text-[9.5px] text-[#6E5D7B] dark:text-[#A894C4] truncate"
                  >
                    {countsSlice.length <= 7 || idx % 2 === 0 ? pt.date : ''}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Earning Reports (5 cols) — Initially NOT loaded (CHECKLIST §B1) */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
              {t('Earning Reports')}
            </h2>
            <span className="inline-flex items-center h-7 px-2.5 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#E5D7EE] text-[11.5px] font-semibold">
              {t('Year')}
            </span>
          </div>

          {!earnings ? (
            <div className="flex-1 min-h-[210px] rounded-xl border border-dashed border-[var(--border-plum-strong)] bg-[#FAF7FC] dark:bg-[#251A38]/60 p-6 flex flex-col items-center justify-center text-center gap-4">
              <p className="text-[13px] text-[#3B2545] dark:text-[#DCD2EC] max-w-[300px] leading-relaxed">
                {t(
                  "This report is loaded only when you ask for it. Press the button to load this year's earnings.",
                )}
              </p>
              <button
                type="button"
                disabled={earningsLoading}
                onClick={onLoadEarnings}
                className="btn-plum-sweep h-10 px-5 rounded-lg bg-[#411550] hover:bg-[#571D6B] disabled:opacity-60 text-white text-[13px] font-semibold"
              >
                {earningsLoading ? t('Loading...') : t('Load Earning Reports')}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-plum)] text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#6E5D7B] dark:text-[#A894C4]">
                    <th className="py-2 pr-2">
                      {t('Month')} {earnings.year}
                    </th>
                    <th className="py-2 px-2 text-right">{t('Revenue')}</th>
                    <th className="py-2 pl-2 text-right">{t('Profit')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-plum)]/60">
                  {visibleEarningMonths.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-6 text-center text-[#6E5D7B] dark:text-[#A894C4]"
                      >
                        {t('No earnings recorded this year yet.')}
                      </td>
                    </tr>
                  ) : (
                    visibleEarningMonths.map((row) => (
                      <tr key={row.label}>
                        <td className="py-2 pr-2 font-medium text-[#1C0823] dark:text-[#F4EFFB]">
                          {row.label}
                        </td>
                        <td className="py-2 px-2 text-right font-data text-[#0B6E4B] dark:text-[#6EE7B7]">
                          {formatTaka(row.revenue)}
                        </td>
                        <td
                          className={`py-2 pl-2 text-right font-data font-medium ${
                            row.profit < 0
                              ? 'text-[#8B1E1E] dark:text-[#FCA5A5]'
                              : 'text-[#1C0823] dark:text-[#F4EFFB]'
                          }`}
                        >
                          {formatTaka(row.profit)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[var(--border-plum-strong)] font-bold bg-[#FAF7FC] dark:bg-[#251A38]">
                    <td className="py-2.5 pr-2 text-[#1C0823] dark:text-[#F4EFFB]">
                      {t('Total')}
                    </td>
                    <td className="py-2.5 px-2 text-right font-data text-[#0B6E4B] dark:text-[#6EE7B7]">
                      {formatTaka(earningTotalRevenue)}
                    </td>
                    <td
                      className={`py-2.5 pl-2 text-right font-data ${
                        earningTotalProfit < 0
                          ? 'text-[#8B1E1E] dark:text-[#FCA5A5]'
                          : 'text-[#1C0823] dark:text-[#F4EFFB]'
                      }`}
                    >
                      {formatTaka(earningTotalProfit)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Hourly Combined + Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Hourly Combined (7 cols) */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {t('Hourly Combined')}
              </h2>
              <p className="font-data text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
                {hourlySubRange}
                {showTodaySoFar && ` · ${t('Today so far')} (${untilHourText})`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={t('Hourly metric')}
                value={hourlyMetric}
                onChange={(e) =>
                  setHourlyMetric(e.target.value as 'combined' | 'web' | 'inc')
                }
                className="h-8 px-2.5 rounded-lg border border-[var(--border-plum)] bg-[#FAF7FC] dark:bg-[#251A38] text-[12px] font-semibold text-[#1C0823] dark:text-[#F4EFFB]"
              >
                <option value="combined">{t('Combined')}</option>
                <option value="web">{t('Web Orders')}</option>
                <option value="inc">{t('Incomplete Orders')}</option>
              </select>

              <div className="inline-flex p-0.5 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] border border-[#E5D7EE] dark:border-[#3A2C50]">
                <button
                  type="button"
                  onClick={() => setHourlyPeriod('current')}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-colors ${
                    hourlyPeriod === 'current'
                      ? 'bg-[#411550] text-white'
                      : 'text-[#6E5D7B] dark:text-[#A894C4]'
                  }`}
                >
                  {my.is_today ? t('Today') : my.range_short}
                </button>
                <button
                  type="button"
                  onClick={() => setHourlyPeriod('prev')}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-colors ${
                    hourlyPeriod === 'prev'
                      ? 'bg-[#411550] text-white'
                      : 'text-[#6E5D7B] dark:text-[#A894C4]'
                  }`}
                >
                  {my.is_today ? t('Yesterday') : my.prev_short}
                </button>
              </div>
            </div>
          </div>

          <div className="w-full overflow-x-auto slim-scroll">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[380px] h-auto"
              role="img"
              aria-label={t('Hourly Combined')}
            >
              <defs>
                <linearGradient id="hourlyPlumFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6F2A87" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#6F2A87" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* 5 Y-axis ticks & horizontal gridlines */}
              {hourlyTicks.map((tickVal, idx) => {
                const y = padT + (idx / 4) * plotH;
                return (
                  <g key={`ytick-${idx}`}>
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={y}
                      y2={y}
                      stroke="var(--border-plum)"
                      strokeDasharray={idx === 4 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#6E5D7B] dark:fill-[#A894C4] text-[10px]"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              {/* Area fill + Line */}
              <path d={areaPath} fill="url(#hourlyPlumFill)" />
              <polyline
                fill="none"
                stroke="#411550"
                className="dark:stroke-[#C89AE8]"
                strokeWidth="2.4"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polylinePath}
              />

              {/* Data points */}
              {linePoints.map((pt) => (
                <circle
                  key={`pt-${pt.h}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.val > 0 ? 3.2 : 1.8}
                  className="fill-[#411550] dark:fill-[#E5D7EE]"
                >
                  <title>{`${pt.h}:00 - ${pt.val}`}</title>
                </circle>
              ))}

              {/* X-axis labels every 3 hours (12 AM, 3 AM, ..., 9 PM) */}
              {HOUR_TICKS.map((ht) => {
                const x = padL + (ht.hour / 23) * plotW;
                return (
                  <text
                    key={ht.label}
                    x={x}
                    y={svgH - 6}
                    textAnchor="middle"
                    className="fill-[#6E5D7B] dark:fill-[#A894C4] text-[10px]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {ht.label}
                  </text>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Top Selling Products (5 cols, max 5 ranked rows) */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {t('Top Selling Products')}
              </h2>
              {topProducts.length > 0 && (
                <span className="font-data text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F4EEF8] dark:bg-[#2E2145] text-[#6E5D7B] dark:text-[#DCD2EC]">
                  {t('Top')} {topProducts.length}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {renderBasisChip()}
              {renderDayPill()}
            </div>
          </div>

          {topProducts.length === 0 ? (
            <div className="flex-1 min-h-[180px] flex items-center justify-center text-[13.5px] text-[#6E5D7B] dark:text-[#A894C4]">
              {t('No products sold in this period')}
            </div>
          ) : (
            <div className="space-y-3.5">
              {topProducts.map((prod, idx) => {
                const pctBar = Math.max(4, (prod.qty / topProductMaxQty) * 100);
                return (
                  <div
                    key={`${prod.sku}-${idx}`}
                    className="rounded-xl p-3 bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE]/70 dark:border-[#3A2C50]"
                  >
                    <div className="flex items-center gap-3">
                      {/* Rank Circle 1-5 */}
                      <span className="font-data w-6 h-6 rounded-full bg-[#411550] text-white text-[11.5px] font-bold inline-flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>

                      {/* Product box SVG tile (no photo in data) */}
                      <span className="w-9 h-9 rounded-lg bg-white dark:bg-[#2E2145] border border-[var(--border-plum)] text-[#6F2A87] dark:text-[#D5B5F0] inline-flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4" />
                      </span>

                      <div className="flex-1 min-w-0">
                        <div className="text-[13.5px] font-semibold text-[#1C0823] dark:text-[#F4EFFB] truncate">
                          {prod.name}
                        </div>
                        <div className="font-data text-[11px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5">
                          SKU {prod.sku} - {t('Return')} {prod.return_pct}%
                        </div>
                      </div>

                      {/* Qty Pill */}
                      <span className="font-data px-2.5 py-1 rounded-lg bg-[#E5F6EE] dark:bg-[#16362B] text-[#0B6E4B] dark:text-[#6EE7B7] text-[12px] font-bold shrink-0">
                        {formatCount(prod.qty)}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-2.5 h-1.5 rounded-full bg-[#E5D7EE] dark:bg-[#3A2C50] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#411550] dark:bg-[#A662C9]"
                        style={{ width: `${pctBar}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
