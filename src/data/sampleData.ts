import sampleDataRaw from './sample-data.json';
import type {
  BookingDoneData,
  DashboardData,
  EarningsResponse,
  NavSection,
  ScenarioName,
  ShellSharedProps,
  ShellVariant,
} from '../types/dashboard';
import type { SampleDataset } from '../preview/dashboardPreviewState';

export const SAMPLE_DATASET = sampleDataRaw as unknown as SampleDataset;

export const TODAY_ISO = SAMPLE_DATASET.scenarios.normal.dashboard.my.to as string;

export const ASK_TOPICS = [
  {
    q: 'How do I connect a courier?',
    a: 'Go to Settings → API Connection → Courier Integration. Open your courier (Pathao, Steadfast and others), put in the account details from your own courier account, and save. Delivery charges are set on the same card.',
    href: '/settings?group=api',
    link: 'Open Courier Integration',
  },
  {
    q: 'How do I change the default courier?',
    a: 'Settings → API Connection → Courier Integration - the Default Courier choice at the bottom of the page. New orders suggest this courier first in Ready to Ship.',
    href: '/settings?group=api',
    link: 'Open Courier Integration',
  },
  {
    q: 'How does AI reply work?',
    a: 'Settings → AI & Auto Reply is where everything is set: Rule Brain holds your ready answers, AI Reply sets how much the AI may do alone, and Price & Negotiation sets the discount steps and the lowest price. Messages is only for daily work.',
    href: '/settings?group=ai',
    link: 'Open AI & Auto Reply',
  },
  {
    q: 'How do I connect WhatsApp?',
    a: 'Settings → API Connection → Messaging Channels. WhatsApp connects through the guided sign-up - you do not need to type any long keys. One WhatsApp account per shop.',
    href: '/settings?group=api',
    link: 'Open Messaging Channels',
  },
  {
    q: 'Where do I see low stock?',
    a: 'Inventory → Inventory Dashboard has a Low Stock tab with every product that is running out, so you can purchase or transfer stock in time.',
    href: '/inventory/dashboard',
    link: 'Open Inventory',
  },
  {
    q: 'An order is not going to the courier',
    a: 'Open Delivery → Ready to Ship. Approved orders wait there. Pick the courier and press Send to Courier - if a booking fails, the reason shows on the row and you can press Retry.',
    href: '/delivery/ready',
    link: 'Open Ready to Ship',
  },
] as const;

export const SAMPLE_BOOKING_DONE: BookingDoneData = {
  method: 'Steadfast',
  invoice: 'SAMPLE-1042',
  tracking_id: 'SF-88941204',
  order_id: 1042,
};

export const EMPTY_EARNINGS_SAMPLE: EarningsResponse = {
  year: 2026,
  months: [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ].map((label) => ({ label, revenue: 0, profit: 0 })),
};

const PLATFORM_SECTIONS: NavSection[] = [
  {
    sec: null,
    items: [{ label: 'Platform Home', icon: 'grid', href: '/dashboard' }],
  },
  {
    sec: 'Platform',
    items: [
      {
        label: 'Sellers',
        icon: 'users',
        href: '/admin',
        children: [
          { label: 'Seller Dashboard', href: '/admin' },
          { label: 'All Sellers', href: '/admin/sellers' },
          { label: 'Seller Verification', href: '/admin/claims', badgeKey: 'sellers_pending' },
        ],
      },
      { label: 'All Storefronts', icon: 'store', href: '/admin/storefronts' },
      {
        label: 'Call Center',
        icon: 'phone',
        href: '/admin/call-center',
        children: [
          { label: 'Overview', href: '/admin/call-center' },
          { label: 'Approvals', href: '/admin/call-center/approvals', badgeKey: 'callcenter_pending_payments' },
          { label: 'Seller Accounts', href: '/admin/call-center/sellers' },
          { label: 'Number Stock', href: '/admin/call-center/number-stock' },
          { label: 'Packages & Pricing', href: '/admin/call-center/packages-pricing' },
          { label: 'Usage Reports', href: '/admin/call-center/usage-reports' },
          { label: 'Contact Leads', href: '/admin/call-center/contact-leads', badgeKey: 'callcenter_new_leads' },
          { label: 'Activity Log', href: '/admin/call-center/activity-log' },
        ],
      },
      {
        label: 'Settings',
        icon: 'gear',
        href: '/settings',
        settings: true,
        children: [
          { label: 'API Connection', g: 'api' },
          { label: 'AI & Auto Reply', g: 'ai' },
          { label: 'Security & Records', g: 'security' },
          { label: 'Audit Log', href: '/admin/audit-log' },
        ],
      },
    ],
  },
];

export function applyShellVariant(
  baseShared: ShellSharedProps,
  variant: ShellVariant,
): ShellSharedProps {
  if (variant === 'seller') {
    return baseShared;
  }

  if (variant === 'viewAs') {
    // View-as-seller: full power (not read-only), plum banner, no pointsBalance chip/plan card,
    // no Staff & Roles in Settings, topbar quick actions off per CHECKLIST §A3
    const sections = baseShared.nav.sections.map((sec) => ({
      ...sec,
      items: sec.items.map((item) => {
        if (!item.settings || !item.children) return item;
        return {
          ...item,
          children: item.children.filter(
            (c) => !(typeof c === 'object' && c.g === 'staff'),
          ),
        };
      }),
    }));

    return {
      ...baseShared,
      auth: {
        ...baseShared.auth,
        context: 'shop',
        user: {
          ...baseShared.auth.user,
          name: 'Platform Admin',
          email: 'admin@example.com',
          is_platform_admin: true,
        },
      },
      pointsBalance: null,
      viewAs: {
        business_id: 1,
        shop_name: baseShared.auth.business?.name || 'Sample Fashion Shop',
        owner_name: 'Sample Owner',
        started_at: '2026-12-17T15:40:00Z',
        expires_at: '2026-12-17T16:40:00Z',
        seconds_left: 2520,
      },
      nav: {
        sections,
        topbar: { new_order: false, order_list: false, send_message: false },
      },
    };
  }

  if (variant === 'platform') {
    // Platform admin shell: Platform sections + full shop menu, pointsBalance null, topbar actions off
    const shopSectionsWithoutTopDash = baseShared.nav.sections.filter(
      (sec) => !(sec.sec === null && sec.items.length === 1 && sec.items[0].href === '/dashboard'),
    );
    return {
      ...baseShared,
      auth: {
        ...baseShared.auth,
        context: 'platform',
        business: null,
        user: {
          ...baseShared.auth.user,
          name: 'Platform Admin',
          email: 'admin@example.com',
          is_platform_admin: true,
        },
      },
      pointsBalance: null,
      tokenGate: null,
      viewAs: null,
      sidebarCounts: {
        ...baseShared.sidebarCounts,
        sellers_pending: 3,
        callcenter_pending_payments: 2,
        callcenter_new_leads: 5,
      },
      nav: {
        sections: [...PLATFORM_SECTIONS, ...shopSectionsWithoutTopDash],
        topbar: { new_order: false, order_list: false, send_message: false },
      },
    };
  }

  // variant === 'locked' (Store setup incomplete: extra Store Setup item on top, all other items locked, topbar off)
  const lockedSections: NavSection[] = [
    {
      sec: null,
      items: [{ label: 'Store Setup', icon: 'store', href: '/storefront/setup' }],
    },
    ...baseShared.nav.sections.map((sec) => ({
      ...sec,
      items: sec.items.map((item) => ({
        ...item,
        locked: true,
        children: [],
      })),
    })),
  ];

  return {
    ...baseShared,
    storeSetup: { complete: false },
    nav: {
      sections: lockedSections,
      topbar: { new_order: false, order_list: false, send_message: false },
    },
  };
}

export function getScenarioDashboard(scenario: ScenarioName): DashboardData {
  return SAMPLE_DATASET.scenarios[scenario].dashboard as unknown as DashboardData;
}
