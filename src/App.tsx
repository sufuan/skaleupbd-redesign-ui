import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { AppShell } from './components/shell/AppShell';
import type { ToastEntry } from './components/shell/ToastHost';
import { I18nProvider } from './context/I18nContext';
import langBn from './data/lang-bn.json';
import langEn from './data/lang-en.json';
import {
  applyShellVariant,
  EMPTY_EARNINGS_SAMPLE,
  SAMPLE_BOOKING_DONE,
  SAMPLE_DATASET,
  TODAY_ISO,
} from './data/sampleData';
import {
  applyDashboardQuery,
  createInitialPreviewState,
  markAllNotificationsRead,
  markNotificationRead,
  markSidebarKeySeen,
  resolveDashboardProps,
  resolveSharedProps,
} from './preview/dashboardPreviewState';
import type {
  BookingDoneData,
  CountingBasis,
  DashboardData,
  DashboardTabId,
  EarningsResponse,
  LocaleCode,
  NotificationItem,
  ScenarioName,
  ShellSharedProps,
  ShellVariant,
  ThemeMode,
} from './types/dashboard';

const TRANSLATIONS_BY_LOCALE: Record<LocaleCode, Record<string, string>> = {
  en: langEn as Record<string, string>,
  bn: langBn as Record<string, string>,
};

const VALID_SHELL_VARIANTS: ReadonlySet<string> = new Set([
  'seller',
  'viewAs',
  'platform',
  'locked',
]);

function readInitialSearchParams(): URLSearchParams | undefined {
  try {
    return new URLSearchParams(window.location.search);
  } catch {
    return undefined;
  }
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('skaleup_theme');
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readInitialShellVariant(params?: URLSearchParams): ShellVariant {
  const raw = params?.get('shell') ?? 'seller';
  return VALID_SHELL_VARIANTS.has(raw) ? (raw as ShellVariant) : 'seller';
}

export default function App() {
  const initialParams = useMemo(() => readInitialSearchParams(), []);

  const [previewState, setPreviewState] = useState(() =>
    createInitialPreviewState(SAMPLE_DATASET, initialParams),
  );
  const [shellVariant, setShellVariant] = useState<ShellVariant>(() =>
    readInitialShellVariant(initialParams),
  );
  const [theme, setTheme] = useState<ThemeMode>(() => readInitialTheme());
  const [activeTab, setActiveTab] = useState<DashboardTabId>('My Dashboard');
  const [refreshing, setRefreshing] = useState(false);

  // Earning Reports starts UNLOADED per CHECKLIST §B1
  const [earnings, setEarnings] = useState<EarningsResponse | null>(null);
  const [earningsLoading, setEarningsLoading] = useState(false);
  const [emptyEarningsYear, setEmptyEarningsYear] = useState(false);

  // History card visibility toggle (for §C testing — defaults to true when scenario has history)
  const [forceHideHistory, setForceHideHistory] = useState(false);

  // Global modals & toasts (CHECKLIST §A9)
  const [bookingModal, setBookingModal] = useState<BookingDoneData | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    message: string;
    onConfirm: () => void;
  }>({
    open: false,
    message: '',
    onConfirm: () => {},
  });
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const toastSeqRef = useRef(1);

  // Sync theme to <html data-theme> and .dark class + localStorage 'skaleup_theme'
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('skaleup_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Sync locale to <html lang> so Hind Siliguri / Plus Jakarta Sans activates properly
  useEffect(() => {
    document.documentElement.setAttribute('lang', previewState.locale);
  }, [previewState.locale]);

  const pushToast = useCallback((kind: 'success' | 'error', message: string) => {
    const id = toastSeqRef.current++;
    setToasts((prev) => [...prev, { id, kind, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 6000);
  }, []);

  const handleDismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Resolve shared props & apply active shell variant (seller / viewAs / platform / locked)
  const sharedProps = useMemo<ShellSharedProps>(() => {
    const resolved = resolveSharedProps(
      SAMPLE_DATASET,
      previewState,
      TRANSLATIONS_BY_LOCALE,
    ) as unknown as ShellSharedProps;
    return applyShellVariant(resolved, shellVariant);
  }, [previewState, shellVariant]);

  // Resolve Dashboard data from current scenario, date range, and counting basis
  const dashboardData = useMemo<DashboardData>(() => {
    const resolved = resolveDashboardProps(
      SAMPLE_DATASET,
      previewState,
    ) as unknown as DashboardData;
    if (forceHideHistory) {
      return { ...resolved, history: null };
    }
    return resolved;
  }, [previewState, forceHideHistory]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleChangeLocale = useCallback((loc: LocaleCode) => {
    setPreviewState((prev) => ({ ...prev, locale: loc }));
  }, []);

  const handleSelectRange = useCallback((from: string, to: string) => {
    setPreviewState((prev) =>
      applyDashboardQuery(prev, TODAY_ISO, { from, to, basis: prev.basis }),
    );
  }, []);

  const handleChangeBasis = useCallback((basis: CountingBasis) => {
    setPreviewState((prev) =>
      applyDashboardQuery(prev, TODAY_ISO, {
        from: prev.from,
        to: prev.to,
        basis,
      }),
    );
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 450);
  }, []);

  const handleLoadEarnings = useCallback(() => {
    if (earningsLoading) return;
    setEarningsLoading(true);
    setTimeout(() => {
      const result: EarningsResponse =
        emptyEarningsYear || previewState.scenario === 'empty'
          ? EMPTY_EARNINGS_SAMPLE
          : (SAMPLE_DATASET.earningsEndpointSample as EarningsResponse);
      setEarnings(result);
      setEarningsLoading(false);
    }, 350);
  }, [earningsLoading, emptyEarningsYear, previewState.scenario]);

  const handleNavigate = useCallback(
    (href: string, badgeKey?: string) => {
      setPreviewState((prev) => {
        let next = prev;
        if (badgeKey) {
          next = markSidebarKeySeen(next, badgeKey);
        }
        return { ...next, url: href };
      });
      if (href === '/dashboard') {
        setActiveTab('My Dashboard');
      } else {
        pushToast('success', `Opened ${href}`);
      }
    },
    [pushToast],
  );

  const handleMarkNotifRead = useCallback(
    (item: NotificationItem) => {
      setPreviewState((prev) => markNotificationRead(prev, item.id));
      if (item.link) {
        handleNavigate(item.link);
      }
    },
    [handleNavigate],
  );

  const handleMarkAllNotifRead = useCallback(() => {
    setPreviewState((prev) => markAllNotificationsRead(prev));
  }, []);

  const handleLogout = useCallback(() => {
    setConfirmState({
      open: true,
      message:
        previewState.locale === 'bn'
          ? 'আপনি কি আপনার Scalenow Bd অ্যাকাউন্ট থেকে লগ আউট করতে চান?'
          : 'Are you sure you want to log out of Scalenow Bd?',
      onConfirm: () => {
        pushToast('success', 'Signed out successfully.');
      },
    });
  }, [previewState.locale, pushToast]);

  const handleExitViewAs = useCallback(() => {
    setShellVariant('seller');
    pushToast('success', 'Exited shop view.');
  }, [pushToast]);

  const handleChangeScenario = useCallback((nextScenario: ScenarioName) => {
    const params = new URLSearchParams();
    params.set('scenario', nextScenario);
    setPreviewState((prev) => {
      const next = createInitialPreviewState(SAMPLE_DATASET, params);
      return { ...next, locale: prev.locale };
    });
    setEarnings(null);
    setForceHideHistory(false);
  }, []);

  const handleToggleEmptyEarnings = useCallback(() => {
    setEmptyEarningsYear((prev) => !prev);
    setEarnings(null);
  }, []);

  return (
    <I18nProvider locale={previewState.locale}>
      <AppShell
        shared={sharedProps}
        currentUrl={previewState.url}
        theme={theme}
        locale={previewState.locale}
        scenario={previewState.scenario}
        shellVariant={shellVariant}
        showHistory={!forceHideHistory && dashboardData.history !== null}
        emptyEarningsYear={emptyEarningsYear}
        bookingModal={bookingModal}
        confirmState={confirmState}
        toasts={toasts}
        onDismissToast={handleDismissToast}
        onCloseBookingModal={() => setBookingModal(null)}
        onPrintAction={(label, href) =>
          pushToast('success', `${label} (${href})`)
        }
        onCloseConfirm={() =>
          setConfirmState((prev) => ({ ...prev, open: false }))
        }
        onToggleTheme={handleToggleTheme}
        onChangeLocale={handleChangeLocale}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        onExitViewAs={handleExitViewAs}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifRead={handleMarkAllNotifRead}
        onChangeScenario={handleChangeScenario}
        onChangeShellVariant={setShellVariant}
        onToggleHistory={() => setForceHideHistory((prev) => !prev)}
        onToggleEmptyEarnings={handleToggleEmptyEarnings}
        onTriggerBookingModal={() => setBookingModal(SAMPLE_BOOKING_DONE)}
        onTriggerConfirm={() =>
          setConfirmState({
            open: true,
            message:
              'Send these approved orders to the selected courier now?',
            onConfirm: () =>
              pushToast('success', 'Action confirmed.'),
          })
        }
        onTriggerSuccessToast={() =>
          pushToast('success', 'Order updated and synced with courier.')
        }
        onTriggerErrorToast={() =>
          pushToast('error', 'Courier booking failed - please retry.')
        }
      >
        <DashboardPage
          data={dashboardData}
          todayIso={TODAY_ISO}
          activeTab={activeTab}
          refreshing={refreshing}
          earnings={earnings}
          earningsLoading={earningsLoading}
          onSelectTab={setActiveTab}
          onSelectRange={handleSelectRange}
          onChangeBasis={handleChangeBasis}
          onRefresh={handleRefresh}
          onLoadEarnings={handleLoadEarnings}
          onNavigate={handleNavigate}
        />
      </AppShell>
    </I18nProvider>
  );
}
