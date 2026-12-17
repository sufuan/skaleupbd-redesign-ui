export type LocaleCode = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark';
export type CountingBasis = 'approved' | 'created' | 'courier';
export type ScenarioName = 'normal' | 'range7' | 'empty' | 'zeroBalance' | 'lowPoints';
export type ShellVariant = 'seller' | 'viewAs' | 'platform' | 'locked';

export type DashboardTabId =
  | 'My Dashboard'
  | 'Overview'
  | 'Decision'
  | 'Operations'
  | 'Products'
  | 'Marketing'
  | 'Customers & Team'
  | 'Activity';

export interface AuthUser {
  id: number;
  name: string;
  email?: string;
  is_platform_admin: boolean;
  role: string;
  business_id: number | null;
}

export interface AuthBusiness {
  id: number;
  name: string;
  public_id: string;
}

export interface AuthContextData {
  user: AuthUser;
  context: 'shop' | 'platform';
  business: AuthBusiness | null;
  permissions: string[];
  permission_ticks: Record<string, any>;
  payroll_enabled: boolean;
}

export interface NavChildObject {
  label?: string;
  href?: string;
  g?: string;
  badgeKey?: string;
  badgeTitle?: string;
  note?: string;
}

export type NavChild = string | NavChildObject;

export interface NavItem {
  label: string;
  icon: string;
  href: string;
  children?: NavChild[];
  badgeKey?: string;
  badge?: string | number;
  settings?: boolean;
  locked?: boolean;
}

export interface NavSection {
  sec: string | null;
  items: NavItem[];
}

export interface NavConfig {
  sections: NavSection[];
  topbar: {
    new_order: boolean;
    order_list: boolean;
    send_message: boolean;
  };
}

export interface NotificationItem {
  id: number;
  kind: 'order' | 'delivery' | 'stock' | 'task' | 'info' | string;
  title: string;
  body?: string | null;
  link?: string | null;
  read: boolean;
  time: string;
}

export interface NotificationsData {
  items: NotificationItem[];
  unread: number;
}

export interface ViewAsData {
  business_id: number;
  shop_name: string;
  owner_name: string;
  started_at: string;
  expires_at: string;
  seconds_left: number;
}

export interface TokenGateData {
  balance: number;
  blocked: boolean;
  low: boolean;
  pending: boolean;
}

export interface BookingDoneData {
  method: string;
  invoice: string;
  tracking_id: string | null;
  order_id: number | string;
}

export interface FlashData {
  success: string | null;
  error: string | null;
  booking_done: BookingDoneData | null;
}

export interface ShellSharedProps {
  auth: AuthContextData;
  nav: NavConfig;
  storeSetup: { complete: boolean } | null;
  pointsBalance: number | null;
  sfMenu: Record<string, any> | null;
  viewAs: ViewAsData | null;
  locale: LocaleCode;
  notifications: NotificationsData;
  sidebarCounts: Record<string, number>;
  tokenGate: TokenGateData | null;
  flash: FlashData;
}

export interface BillingProps {
  balance: number;
  blocked: boolean;
  low: boolean;
  ending_soon: boolean;
  cycle_end: string | null;
  wallet_expires_at: string | null;
}

export interface KpiDelta {
  value?: number;
  prev: number;
  pct: number | null;
}

export interface MyDashboardData {
  from: string;
  to: string;
  days: number;
  range_label: string;
  range_short: string;
  prev_from: string;
  prev_to: string;
  prev_label: string;
  day: string;
  is_today: boolean;
  day_label: string;
  day_short: string;
  prev_short: string;
  prev_iso: string;
  until_hour: number;
  basis: CountingBasis;
  kpis: {
    orders: { value: number; prev: number; pct: number | null };
    revenue: { value: number; prev: number; pct: number | null };
    profit: { value: number; prev: number; pct: number | null };
  };
  pending_web: number;
  revenue_all_time: number;
  web_series: Array<{ date: string; web: number; inc: number }>;
  sources: Array<{ label: string; count: number; value: number }>;
  channels: Array<{ label: string; count: number; value: number }>;
  counts30: Array<{ date: string; created: number; sent: number }>;
  hourly_day: { combined: number[]; web: number[]; inc: number[] };
  hourly_prev: { combined: number[]; web: number[]; inc: number[] };
  top_products: Array<{ name: string; sku: string; qty: number; return_pct: number }>;
}

export interface HistorySummaryData {
  orders: number;
  booked_value: number;
  delivered: number;
  revenue: number;
  returned: number;
  cancelled: number;
}

export interface OverviewData {
  received: number;
  approved: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  cancelled_pct: number;
  returned: number;
  incomplete: number;
  web: number;
  revenue: number;
  revenue_prev: number;
  revenue_pct: number | null;
  profit: number;
  ad_spend: number;
  courier_cost: number;
  pending_cod: number;
  sent: number;
}

export interface DecisionData {
  confidence: number;
  live_rules: number;
  breaching: number;
  open_tasks: number;
  critical_open: number;
  verdict: 'major' | 'some' | 'none';
}

export interface OperationsStuckBox {
  label: string;
  count: number;
  rules?: string[];
  assignee?: string;
}

export interface OperationsCourierRow {
  invoice: string;
  name: string;
  courier: string;
  status: 'Pending' | 'Processing' | string;
}

export interface OperationsData {
  stuck: OperationsStuckBox[];
  not_sent_total: number;
  courier_rows: OperationsCourierRow[];
  couriers: string[];
}

export interface ProductsData {
  top: Array<{ name: string; qty: number }>;
  low_rows: Array<{ name: string; stock: number; sold: number }>;
  low_total_stock: number;
  low_count: number;
  total_sold: number;
}

export interface MarketingData {
  profit_days: Array<{ label: string; profit: number }>;
  ad_spend: number;
  ad_revenue: number;
  heatmap_hours: number[];
  heatmap_weekday: string;
}

export interface TeamData {
  agents: Array<{
    rank: number;
    name: string;
    processed: number;
    processing_pct: number;
    revenue: number;
  }>;
  customers: {
    total: number;
    repeat: number;
    one: number;
    none: number;
    repeat_rate: number;
    district_label: string;
    district_count: number;
  };
}

export interface ActivityData {
  feed: Array<{ text: string; invoice: string; when: string }>;
  web_day: number;
  inc_day: number;
  created_day: number;
  sent_day: number;
}

export interface EarningsResponse {
  year: number;
  months: Array<{ label: string; revenue: number; profit: number }>;
}

export interface DashboardData {
  billing: BillingProps | null;
  my: MyDashboardData;
  history: HistorySummaryData | null;
  ov: OverviewData;
  dc: DecisionData;
  ops: OperationsData;
  prod: ProductsData;
  mkt: MarketingData;
  team: TeamData;
  act: ActivityData;
}
