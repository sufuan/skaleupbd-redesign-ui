import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type {
  BillingProps,
  DashboardTabId,
  MyDashboardData,
} from '../../types/dashboard';
import { addIsoDays, diffDaysInclusive } from '../../preview/dashboardPreviewState';
import { formatPoints } from '../../utils/formatters';

export const DASHBOARD_TABS: DashboardTabId[] = [
  'My Dashboard',
  'Overview',
  'Decision',
  'Operations',
  'Products',
  'Marketing',
  'Customers & Team',
  'Activity',
];

const WEEKDAYS_MON_FIRST = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

interface DashboardToolbarProps {
  billing: BillingProps | null;
  my: MyDashboardData;
  todayIso: string;
  activeTab: DashboardTabId;
  refreshing: boolean;
  onSelectTab: (tab: DashboardTabId) => void;
  onSelectRange: (from: string, to: string) => void;
  onRefresh: () => void;
  onNavigate: (href: string) => void;
}

function formatDhakaClock(now: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(now);
  } catch {
    return now.toLocaleTimeString('en-US');
  }
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function DashboardToolbar({
  billing,
  my,
  todayIso,
  activeTab,
  refreshing,
  onSelectTab,
  onSelectRange,
  onRefresh,
  onNavigate,
}: DashboardToolbarProps) {
  const { t } = useI18n();
  const [clockText, setClockText] = useState<string>(() =>
    formatDhakaClock(new Date()),
  );
  const [calOpen, setCalOpen] = useState(false);
  const [pickStart, setPickStart] = useState<string | null>(null);
  const calContainerRef = useRef<HTMLDivElement | null>(null);

  // Calendar displayed month (defaults to end date's month)
  const [viewYear, setViewYear] = useState<number>(() =>
    Number(my.to.slice(0, 4)),
  );
  const [viewMonth, setViewMonth] = useState<number>(
    () => Number(my.to.slice(5, 7)) - 1,
  );

  // Live Asia/Dhaka clock ticking every 1 second (CHECKLIST §B0)
  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(formatDhakaClock(new Date()));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync displayed calendar month when opening
  useEffect(() => {
    if (calOpen) {
      setViewYear(Number(my.to.slice(0, 4)));
      setViewMonth(Number(my.to.slice(5, 7)) - 1);
      setPickStart(null);
    }
  }, [calOpen, my.to]);

  // Outside click & Escape closes calendar popover
  useEffect(() => {
    if (!calOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        calContainerRef.current &&
        !calContainerRef.current.contains(e.target as Node)
      ) {
        setCalOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCalOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [calOpen]);

  // Conditional low/ending-soon amber banner (CHECKLIST §B0 — NOT shown when blocked)
  const showBillingBanner = Boolean(
    billing && !billing.blocked && (billing.low || billing.ending_soon),
  );

  const rangeDays = diffDaysInclusive(my.from, my.to);
  const isEndingToday = my.to >= todayIso;
  const isTodayActive = my.from === todayIso && my.to === todayIso;
  const isLast7Active =
    my.to === todayIso && my.from === addIsoDays(todayIso, -6);
  const isLast30Active =
    my.to === todayIso && my.from === addIsoDays(todayIso, -29);

  const handlePrevPeriod = () => {
    const newTo = addIsoDays(my.from, -1);
    const newFrom = addIsoDays(newTo, -(rangeDays - 1));
    onSelectRange(newFrom, newTo);
  };

  const handleNextPeriod = () => {
    if (isEndingToday) return;
    let newFrom = addIsoDays(my.to, 1);
    let newTo = addIsoDays(newFrom, rangeDays - 1);
    if (newTo > todayIso) {
      newTo = todayIso;
      newFrom = addIsoDays(newTo, -(rangeDays - 1));
    }
    onSelectRange(newFrom, newTo);
  };

  const todayYear = Number(todayIso.slice(0, 4));
  const todayMonth = Number(todayIso.slice(5, 7)) - 1;
  const isCurrentMonth =
    viewYear > todayYear || (viewYear === todayYear && viewMonth >= todayMonth);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1));
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    // Monday-first offset: JS getUTCDay() is 0=Sun..6=Sat -> Mon=0..Sun=6
    const monOffset = (firstDay.getUTCDay() + 6) % 7;

    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < monOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIsoDate(viewYear, viewMonth, d), day: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handleDayClick = (iso: string) => {
    if (iso > todayIso) return;
    if (!pickStart) {
      setPickStart(iso);
    } else {
      const from = pickStart <= iso ? pickStart : iso;
      const to = pickStart <= iso ? iso : pickStart;
      setPickStart(null);
      setCalOpen(false);
      onSelectRange(from, to);
    }
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (isCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="space-y-4 mb-5">
      {/* Conditional Amber Banner (CHECKLIST §B0) */}
      {showBillingBanner && billing && (
        <div
          role="status"
          className="rounded-xl bg-[#FFF6E0] dark:bg-[#332713] border border-[#F0D48A] dark:border-[#664E22] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#7A5200] dark:text-[#F6DC99]"
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong className="font-bold">{t('Points are running low')}</strong>:{' '}
              <span className="font-data font-semibold">
                {formatPoints(billing.balance)}
              </span>{' '}
              {t('points left')}
              {billing.cycle_end && (
                <>
                  {' '}
                  · {t('pack resets')}{' '}
                  <span className="font-data font-medium">{billing.cycle_end}</span>
                </>
              )}
              {billing.wallet_expires_at && (
                <>
                  {' '}
                  · {t('wallet ends')}{' '}
                  <span className="font-data font-medium">
                    {billing.wallet_expires_at}
                  </span>
                </>
              )}
              .
            </span>
          </div>
          <a
            href="/billing"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/billing');
            }}
            className="font-bold underline underline-offset-2 hover:opacity-80 shrink-0"
          >
            {t('Top up')}
          </a>
        </div>
      )}

      {/* Row 1: Single-row scrollable 8 view tabs */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-plum)]">
        <div
          role="tablist"
          aria-label={t('Dashboard views')}
          className="flex items-center gap-1 overflow-x-auto slim-scroll -mb-px pb-0.5 w-full"
        >
          {DASHBOARD_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(tab)}
                className={`relative shrink-0 whitespace-nowrap px-3.5 py-2.5 text-[13.5px] font-semibold rounded-t-lg transition-colors min-h-[42px] ${
                  active
                    ? 'text-[#411550] dark:text-[#F4EFFB] bg-[#F4EEF8]/80 dark:bg-[#2E2145]'
                    : 'text-[#6E5D7B] dark:text-[#A894C4] hover:text-[#1C0823] dark:hover:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#251A38]'
                }`}
              >
                {t(tab)}
                {active && (
                  <span className="absolute left-2 right-2 bottom-0 h-[2.5px] rounded-full bg-[#411550] dark:bg-[#D5B5F0]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Dhaka Clock + Date Range Picker + Presets + Refresh */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Live Asia/Dhaka Clock Box */}
        <div className="inline-flex items-center gap-2.5 self-start px-3.5 py-2 rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)]">
          <Clock className="w-4 h-4 text-[#6F2A87] dark:text-[#D5B5F0] shrink-0" />
          <div className="flex items-baseline gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#6E5D7B] dark:text-[#A894C4]">
              {t('DHAKA TIME')}
            </span>
            <span className="font-data text-[13.5px] font-semibold text-[#1C0823] dark:text-[#F4EFFB]">
              {clockText}
            </span>
          </div>
        </div>

        {/* Date Controls Cluster */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Prev ‹ + Calendar Range Button + Next › */}
          <div ref={calContainerRef} className="relative inline-flex items-center">
            <div className="inline-flex items-center rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] overflow-hidden">
              <button
                type="button"
                onClick={handlePrevPeriod}
                aria-label={t('Previous period')}
                title={t('Previous period')}
                className="w-9 h-10 inline-flex items-center justify-center text-[#3B2545] dark:text-[#DCD2EC] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] border-r border-[var(--border-plum)] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setCalOpen((o) => !o)}
                aria-expanded={calOpen}
                className="h-10 px-3 inline-flex items-center gap-2 text-[13px] font-semibold text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-[#6F2A87] dark:text-[#D5B5F0] shrink-0" />
                <span className="font-data text-[12.5px]">{my.range_label}</span>
              </button>

              <button
                type="button"
                onClick={handleNextPeriod}
                disabled={isEndingToday}
                aria-label={t('Next period')}
                title={t('Next period')}
                className="w-9 h-10 inline-flex items-center justify-center text-[#3B2545] dark:text-[#DCD2EC] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] disabled:opacity-35 disabled:cursor-not-allowed border-l border-[var(--border-plum)] transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Calendar Range Popover (CHECKLIST §B0) */}
            {calOpen && (
              <div
                role="dialog"
                aria-label={t('Select date range')}
                className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[296px] rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-2xl p-4 z-40"
              >
                {/* Month Nav */}
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={goPrevMonth}
                    aria-label={t('Previous month')}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="text-[13.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                    {MONTH_NAMES[viewMonth]} {viewYear}
                  </div>
                  <button
                    type="button"
                    onClick={goNextMonth}
                    disabled={isCurrentMonth}
                    aria-label={t('Next month')}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] disabled:opacity-30 disabled:cursor-not-allowed text-[#1C0823] dark:text-[#F4EFFB]"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Monday-first weekday headers */}
                <div className="grid grid-cols-7 gap-1 mb-1">
                  {WEEKDAYS_MON_FIRST.map((wd) => (
                    <div
                      key={wd}
                      className="text-center text-[11px] font-bold text-[#6E5D7B] dark:text-[#A894C4] py-1"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                {/* Day Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((cell, idx) => {
                    if (!cell) {
                      return <div key={`empty-${idx}`} className="h-8" />;
                    }
                    const isFuture = cell.iso > todayIso;
                    const isTodayCell = cell.iso === todayIso;
                    const rangeFrom = pickStart ? pickStart : my.from;
                    const rangeTo = pickStart ? pickStart : my.to;
                    const isEdge = cell.iso === rangeFrom || cell.iso === rangeTo;
                    const isInRange = cell.iso > rangeFrom && cell.iso < rangeTo;

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={isFuture}
                        onClick={() => handleDayClick(cell.iso)}
                        className={`h-8 rounded-lg font-data text-[12px] transition-colors ${
                          isFuture
                            ? 'text-[#6E5D7B]/35 dark:text-[#A894C4]/30 cursor-not-allowed'
                            : isEdge
                              ? 'bg-[#411550] text-white font-bold'
                              : isInRange
                                ? 'bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#F4EFFB] font-semibold'
                                : 'text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#2A1F3E]'
                        } ${isTodayCell && !isEdge ? 'font-bold ring-1 ring-[#411550] dark:ring-[#D5B5F0]' : ''}`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>

                {/* Two-step hint text */}
                <p className="mt-3 pt-2.5 border-t border-[var(--border-plum)] text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] leading-snug">
                  {pickStart
                    ? `${t('From')} ${pickStart} - ${t('now click the end day (same day = single date)')}`
                    : t(
                        'Click a day, then another day for a range. Same day twice = single date.',
                      )}
                </p>
              </div>
            )}
          </div>

          {/* Preset Range Buttons: Today, Last 7 days, Last 30 days */}
          <div className="inline-flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onSelectRange(todayIso, todayIso)}
              className={`h-10 px-3 rounded-xl border text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                isTodayActive
                  ? 'bg-[#411550] border-[#411550] text-white'
                  : 'bg-white dark:bg-[#211831] border-[var(--border-plum)] text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{t('Today')}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectRange(addIsoDays(todayIso, -6), todayIso)}
              className={`h-10 px-3 rounded-xl border text-[12.5px] font-semibold transition-colors ${
                isLast7Active
                  ? 'bg-[#411550] border-[#411550] text-white'
                  : 'bg-white dark:bg-[#211831] border-[var(--border-plum)] text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145]'
              }`}
            >
              {t('Last 7 days')}
            </button>

            <button
              type="button"
              onClick={() => onSelectRange(addIsoDays(todayIso, -29), todayIso)}
              className={`h-10 px-3 rounded-xl border text-[12.5px] font-semibold transition-colors ${
                isLast30Active
                  ? 'bg-[#411550] border-[#411550] text-white'
                  : 'bg-white dark:bg-[#211831] border-[var(--border-plum)] text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145]'
              }`}
            >
              {t('Last 30 days')}
            </button>

            {/* Refresh Icon Button (spins + disabled while reloading) */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label={t('Refresh')}
              title={t('Refresh')}
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl border border-[var(--border-plum)] bg-white dark:bg-[#211831] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] text-[#411550] dark:text-[#E5D7EE] disabled:opacity-60 transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
