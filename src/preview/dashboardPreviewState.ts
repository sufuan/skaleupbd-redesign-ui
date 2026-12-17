export type ScenarioName = 'normal' | 'range7' | 'empty' | 'zeroBalance' | 'lowPoints';
export type CountingBasis = 'approved' | 'created' | 'courier';
export type LocaleCode = 'en' | 'bn';

export interface NotificationItem {
  id: number;
  kind: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  link?: string;
}

export interface NotificationsState {
  unread: number;
  items: NotificationItem[];
}

export interface FlashState {
  success: string | null;
  error: string | null;
  booking_done: unknown | null;
}

export interface DashboardProps {
  billing: any;
  my: any;
  history: any;
  ov: any;
  dc: any;
  ops: any;
  prod: any;
  mkt: any;
  team: any;
  act: any;
}

export interface SampleDataset {
  sharedProps: Record<string, any>;
  scenarios: Record<
    ScenarioName,
    {
      dashboard: DashboardProps;
      sharedOverrides?: Record<string, any>;
    }
  >;
  earningsEndpointSample: {
    year: number;
    months: Array<{ label: string; revenue: number; profit: number }>;
  };
  sidebarCountsEndpointSample: Record<string, number>;
}

export interface PreviewState {
  scenario: ScenarioName;
  from: string;
  to: string;
  basis: CountingBasis;
  locale: LocaleCode;
  notifications: NotificationsState;
  sidebarCounts: Record<string, number>;
  flash: FlashState;
  url: string;
}

const VALID_SCENARIOS: ReadonlySet<string> = new Set([
  'normal',
  'range7',
  'empty',
  'zeroBalance',
  'lowPoints',
]);

const VALID_BASES: ReadonlySet<string> = new Set(['approved', 'created', 'courier']);

const BASIS_SCALE: Record<CountingBasis, number> = {
  approved: 1,
  created: 1.09,
  courier: 0.91,
};

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function isValidIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function diffDaysInclusive(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return 1;
  return Math.max(1, Math.round((toMs - fromMs) / 86400000) + 1);
}

export function addIsoDays(iso: string, deltaDays: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return date.toISOString().slice(0, 10);
}

export function formatShortDate(iso: string): string {
  const [, mm, dd] = iso.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(mm) - 1));
  return `${Number(dd)} ${MONTHS_SHORT[monthIdx]}`;
}

export function formatFullDate(iso: string): string {
  const [yyyy, mm, dd] = iso.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(mm) - 1));
  return `${Number(dd)} ${MONTHS_SHORT[monthIdx]} ${yyyy}`;
}

export function formatMonthDay(iso: string): string {
  const [, mm, dd] = iso.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(mm) - 1));
  return `${MONTHS_SHORT[monthIdx]} ${Number(dd)}`;
}

export function formatRangeLabels(fromIso: string, toIso: string): {
  range_label: string;
  range_short: string;
} {
  if (fromIso === toIso) {
    return {
      range_label: formatFullDate(fromIso),
      range_short: formatShortDate(fromIso),
    };
  }
  const sameYear = fromIso.slice(0, 4) === toIso.slice(0, 4);
  return {
    range_label: sameYear
      ? `${formatShortDate(fromIso)} – ${formatFullDate(toIso)}`
      : `${formatFullDate(fromIso)} – ${formatFullDate(toIso)}`,
    range_short: `${formatShortDate(fromIso)} – ${formatShortDate(toIso)}`,
  };
}

function buildDeterministicSeries(
  fromIso: string,
  toIso: string,
  baseDailyWeb: number,
  baseDailyInc: number,
): Array<{ date: string; web: number; inc: number }> {
  const totalDays = Math.min(31, diffDaysInclusive(fromIso, toIso));
  const items: Array<{ date: string; web: number; inc: number }> = [];
  for (let i = 0; i < totalDays; i++) {
    const iso = addIsoDays(fromIso, i);
    const seed = Number(iso.slice(8, 10)) + Number(iso.slice(5, 7)) * 3;
    const wave = 0.78 + ((seed * 7) % 11) * 0.045;
    items.push({
      date: formatMonthDay(iso),
      web: Math.max(0, Math.round(baseDailyWeb * wave)),
      inc: Math.max(0, Math.round(baseDailyInc * wave)),
    });
  }
  return items;
}

function scaleKpiEntry(entry: { value: number; prev: number; pct: number | null }, mult: number) {
  if (mult === 1) return entry;
  const value = Math.round(entry.value * mult);
  const prev = Math.round(entry.prev * mult);
  const pct = prev > 0 ? Number((((value - prev) / prev) * 100).toFixed(1)) : null;
  return { value, prev, pct };
}

export function createInitialPreviewState(
  dataset: SampleDataset,
  searchParams?: URLSearchParams,
): PreviewState {
  const rawScenario = searchParams?.get('scenario') ?? 'normal';
  const scenario: ScenarioName = VALID_SCENARIOS.has(rawScenario)
    ? (rawScenario as ScenarioName)
    : 'normal';

  const baseDashboard = dataset.scenarios[scenario].dashboard;
  const defaultFrom = baseDashboard.my.from as string;
  const defaultTo = baseDashboard.my.to as string;

  const qFrom = searchParams?.get('from');
  const qTo = searchParams?.get('to');
  const from = isValidIsoDate(qFrom) ? qFrom : defaultFrom;
  const to = isValidIsoDate(qTo) ? qTo : isValidIsoDate(qFrom) ? qFrom : defaultTo;

  const qBasis = searchParams?.get('basis');
  const basis: CountingBasis = qBasis && VALID_BASES.has(qBasis)
    ? (qBasis as CountingBasis)
    : (baseDashboard.my.basis as CountingBasis) || 'approved';

  const qLocale = searchParams?.get('locale');
  const locale: LocaleCode = qLocale === 'bn' ? 'bn' : 'en';

  const overrides = dataset.scenarios[scenario].sharedOverrides ?? {};
  const baseNotifications: NotificationsState =
    overrides.notifications ?? dataset.sharedProps.notifications ?? { unread: 0, items: [] };
  const baseCounts: Record<string, number> = {
    ...(dataset.sharedProps.sidebarCounts ?? {}),
    ...(overrides.sidebarCounts ?? {}),
  };

  return {
    scenario,
    from: from <= to ? from : to,
    to: from <= to ? to : from,
    basis,
    locale,
    notifications: {
      unread: baseNotifications.unread,
      items: baseNotifications.items.map((item) => ({ ...item })),
    },
    sidebarCounts: baseCounts,
    flash: {
      success: null,
      error: null,
      booking_done: null,
    },
    url: '/dashboard',
  };
}

export function applyDashboardQuery(
  state: PreviewState,
  todayIso: string,
  params: Record<string, unknown> = {},
): PreviewState {
  let from = isValidIsoDate(params.from) ? params.from : todayIso;
  let to = isValidIsoDate(params.to) ? params.to : from;

  if (from > to) {
    [from, to] = [to, from];
  }
  if (to > todayIso) {
    to = todayIso;
  }
  if (from > to) {
    from = to;
  }
  if (diffDaysInclusive(from, to) > 92) {
    from = addIsoDays(to, -91);
  }

  const basis: CountingBasis =
    typeof params.basis === 'string' && VALID_BASES.has(params.basis)
      ? (params.basis as CountingBasis)
      : 'approved';

  const days = diffDaysInclusive(from, to);
  let nextScenario = state.scenario;
  if (state.scenario === 'normal' || state.scenario === 'range7') {
    nextScenario = days === 7 && to === todayIso ? 'range7' : 'normal';
  }

  return {
    ...state,
    scenario: nextScenario,
    from,
    to,
    basis,
    url: '/dashboard',
  };
}

export function markNotificationRead(state: PreviewState, id: number): PreviewState {
  const items = state.notifications.items.map((item) =>
    item.id === id ? { ...item, read: true } : item,
  );
  const unread = items.filter((item) => !item.read).length;
  return {
    ...state,
    notifications: { unread, items },
  };
}

export function markAllNotificationsRead(state: PreviewState): PreviewState {
  const items = state.notifications.items.map((item) => ({ ...item, read: true }));
  return {
    ...state,
    notifications: { unread: 0, items },
  };
}

export function markSidebarKeySeen(state: PreviewState, key: string): PreviewState {
  if (!(key in state.sidebarCounts)) return state;
  return {
    ...state,
    sidebarCounts: {
      ...state.sidebarCounts,
      [key]: 0,
    },
  };
}

export function resolveDashboardProps(
  dataset: SampleDataset,
  state: PreviewState,
): DashboardProps {
  const todayIso = dataset.scenarios.normal.dashboard.my.to as string;
  const days = diffDaysInclusive(state.from, state.to);

  // Pick the richest base scenario for the requested date window
  const useRange7Base =
    (state.scenario === 'normal' || state.scenario === 'range7') && days > 1;
  const baseDashboard = useRange7Base
    ? dataset.scenarios.range7.dashboard
    : dataset.scenarios[state.scenario].dashboard;

  const isExactBaseWindow =
    baseDashboard.my.from === state.from &&
    baseDashboard.my.to === state.to &&
    baseDashboard.my.basis === state.basis;

  if (isExactBaseWindow) {
    return baseDashboard;
  }

  const baseDays = Math.max(1, Number(baseDashboard.my.days) || 1);
  const windowMult = state.scenario === 'empty' ? 0 : days / baseDays;
  const basisMult = state.scenario === 'empty' ? 0 : BASIS_SCALE[state.basis] ?? 1;
  const totalMult = windowMult * basisMult;

  const isToday = state.from === todayIso && state.to === todayIso;
  const { range_label, range_short } = formatRangeLabels(state.from, state.to);
  const prevTo = addIsoDays(state.from, -1);
  const prevFrom = addIsoDays(prevTo, -(days - 1));
  const prevLabels = formatRangeLabels(prevFrom, prevTo);

  const webSeries =
    state.scenario === 'empty'
      ? buildDeterministicSeries(state.from, state.to, 0, 0)
      : days === 7 && state.to === todayIso && baseDashboard.my.web_series?.length === 7
        ? baseDashboard.my.web_series
        : buildDeterministicSeries(state.from, state.to, 28, 6);

  const scaledKpis = {
    orders: scaleKpiEntry(baseDashboard.my.kpis.orders, totalMult),
    revenue: scaleKpiEntry(baseDashboard.my.kpis.revenue, totalMult),
    profit: scaleKpiEntry(baseDashboard.my.kpis.profit, totalMult),
  };

  const scaledTopProducts = (baseDashboard.my.top_products ?? []).map((p: any) => ({
    ...p,
    qty: Math.max(0, Math.round((Number(p.qty) || 0) * totalMult)),
  }));

  const scaledSources = (baseDashboard.my.sources ?? []).map((s: any) => ({
    ...s,
    count: Math.max(0, Math.round((Number(s.count) || 0) * totalMult)),
    value: Math.max(0, Math.round((Number(s.value) || 0) * totalMult)),
  }));

  const scaledChannels = (baseDashboard.my.channels ?? []).map((c: any) => ({
    ...c,
    count: Math.max(0, Math.round((Number(c.count) || 0) * totalMult)),
    value: Math.max(0, Math.round((Number(c.value) || 0) * totalMult)),
  }));

  return {
    ...baseDashboard,
    my: {
      ...baseDashboard.my,
      from: state.from,
      to: state.to,
      days,
      is_today: isToday,
      day: state.to,
      range_label,
      range_short,
      day_label: range_label,
      day_short: range_short,
      prev_from: prevFrom,
      prev_to: prevTo,
      prev_label: prevLabels.range_label,
      prev_short: prevLabels.range_short,
      prev_iso: prevTo,
      basis: state.basis,
      kpis: scaledKpis,
      web_series: webSeries,
      sources: scaledSources,
      channels: scaledChannels,
      top_products: scaledTopProducts,
    },
  };
}

export function resolveSharedProps(
  dataset: SampleDataset,
  state: PreviewState,
  translationsByLocale: Record<LocaleCode, Record<string, string>>,
): Record<string, any> {
  const overrides = dataset.scenarios[state.scenario].sharedOverrides ?? {};
  return {
    ...dataset.sharedProps,
    ...overrides,
    locale: state.locale,
    translations: translationsByLocale[state.locale] ?? {},
    translations_version: `preview-${state.locale}-v1`,
    notifications: state.notifications,
    sidebarCounts: state.sidebarCounts,
    flash: state.flash,
  };
}
