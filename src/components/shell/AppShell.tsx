import React, { useCallback, useEffect, useState } from 'react';
import type {
  BookingDoneData,
  LocaleCode,
  NotificationItem,
  ScenarioName,
  ShellSharedProps,
  ShellVariant,
  ThemeMode,
} from '../../types/dashboard';
import { AskDrawer } from './AskDrawer';
import { BookingDoneModal } from './BookingDoneModal';
import { ConfirmDialog } from './ConfirmDialog';
import {
  NotificationsPanel,
  type CallAlertsPushState,
} from './NotificationsPanel';
import { PhoneHostSlot } from './PhoneHostSlot';
import { PrototypeControls } from './PrototypeControls';
import { QuickSearchModal } from './QuickSearchModal';
import { ShellBanners } from './ShellBanners';
import { Sidebar } from './Sidebar';
import { ToastHost, type ToastEntry } from './ToastHost';
import { Topbar } from './Topbar';

interface AppShellProps {
  shared: ShellSharedProps;
  currentUrl: string;
  theme: ThemeMode;
  locale: LocaleCode;
  scenario: ScenarioName;
  shellVariant: ShellVariant;
  showHistory: boolean;
  emptyEarningsYear: boolean;
  bookingModal: BookingDoneData | null;
  confirmState: { open: boolean; message: string; onConfirm: () => void };
  toasts: ToastEntry[];
  onDismissToast: (id: number) => void;
  onCloseBookingModal: () => void;
  onPrintAction: (label: string, href: string) => void;
  onCloseConfirm: () => void;
  onToggleTheme: () => void;
  onChangeLocale: (loc: LocaleCode) => void;
  onNavigate: (href: string, badgeKey?: string) => void;
  onLogout: () => void;
  onExitViewAs: () => void;
  onMarkNotifRead: (item: NotificationItem) => void;
  onMarkAllNotifRead: () => void;
  onChangeScenario: (s: ScenarioName) => void;
  onChangeShellVariant: (v: ShellVariant) => void;
  onToggleHistory: () => void;
  onToggleEmptyEarnings: () => void;
  onTriggerBookingModal: () => void;
  onTriggerConfirm: () => void;
  onTriggerSuccessToast: () => void;
  onTriggerErrorToast: () => void;
  children: React.ReactNode;
}

const RAIL_STORAGE_KEY = 'sb-rail';

export function AppShell({
  shared,
  currentUrl,
  theme,
  locale,
  scenario,
  shellVariant,
  showHistory,
  emptyEarningsYear,
  bookingModal,
  confirmState,
  toasts,
  onDismissToast,
  onCloseBookingModal,
  onPrintAction,
  onCloseConfirm,
  onToggleTheme,
  onChangeLocale,
  onNavigate,
  onLogout,
  onExitViewAs,
  onMarkNotifRead,
  onMarkAllNotifRead,
  onChangeScenario,
  onChangeShellVariant,
  onToggleHistory,
  onToggleEmptyEarnings,
  onTriggerBookingModal,
  onTriggerConfirm,
  onTriggerSuccessToast,
  onTriggerErrorToast,
  children,
}: AppShellProps) {
  const [rail, setRail] = useState<boolean>(() => {
    try {
      return localStorage.getItem(RAIL_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Push call-alerts UI state (CHECKLIST §A5 — safe, no /sw.js network 404)
  const [pushState, setPushState] = useState<CallAlertsPushState>('off');
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);

  const handleToggleRail = useCallback(() => {
    setRail((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(RAIL_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Global Ctrl/Cmd+K shortcut for Quick Search (CHECKLIST §A6)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNotifOpen(false);
        setUserMenuOpen(false);
        setSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAllowPush = () => {
    setPushBusy(true);
    setPushError(null);
    setTimeout(() => {
      setPushBusy(false);
      setPushState('on');
    }, 350);
  };

  const handleCloseMenus = useCallback(() => {
    setNotifOpen(false);
    setUserMenuOpen(false);
  }, []);

  const handleToggleNotif = useCallback(() => {
    setUserMenuOpen(false);
    setNotifOpen((prev) => !prev);
  }, []);

  const handleToggleUserMenu = useCallback(() => {
    setNotifOpen(false);
    setUserMenuOpen((prev) => !prev);
  }, []);

  const handleNotifClick = (item: NotificationItem) => {
    setNotifOpen(false);
    onMarkNotifRead(item);
  };

  return (
    <div className="min-h-screen flex bg-[#FCFBFD] dark:bg-[#16101F] text-[#1C0823] dark:text-[#F4EFFB]">
      {/* Sidebar (Desktop Sticky / Rail + Mobile Drawer) */}
      <Sidebar
        shared={shared}
        currentUrl={currentUrl}
        rail={rail}
        onToggleRail={handleToggleRail}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenSearch={() => setSearchOpen(true)}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          shared={shared}
          theme={theme}
          locale={locale}
          notifOpen={notifOpen}
          userMenuOpen={userMenuOpen}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenAsk={() => setAskOpen(true)}
          onToggleNotif={handleToggleNotif}
          onToggleUserMenu={handleToggleUserMenu}
          onCloseMenus={handleCloseMenus}
          onToggleTheme={onToggleTheme}
          onChangeLocale={onChangeLocale}
          onNavigate={onNavigate}
          onLogout={onLogout}
          notificationsPanel={
            <NotificationsPanel
              items={shared.notifications?.items || []}
              unread={shared.notifications?.unread || 0}
              pushState={pushState}
              pushBusy={pushBusy}
              pushError={pushError}
              onAllowPush={handleAllowPush}
              onMarkAllRead={onMarkAllNotifRead}
              onClickItem={handleNotifClick}
            />
          }
        />

        {/* Banners / strips under header in exact CHECKLIST §A8 order */}
        <ShellBanners
          viewAs={shared.viewAs}
          tokenGate={shared.tokenGate}
          onExitViewAs={onExitViewAs}
          onNavigate={onNavigate}
        />

        {/* Main Workspace Content */}
        <main className="flex-1 min-w-0 px-3.5 sm:px-6 lg:px-7 pt-5 sm:pt-6 pb-16 max-w-[1520px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Overlays, Modals, Toasts & Reserved Phone Slot */}
      <QuickSearchModal
        open={searchOpen}
        sections={shared.nav.sections || []}
        onClose={() => setSearchOpen(false)}
        onSelect={(href) => onNavigate(href)}
      />

      <AskDrawer
        open={askOpen}
        onClose={() => setAskOpen(false)}
        onNavigate={(href) => onNavigate(href)}
      />

      <BookingDoneModal
        booking={bookingModal}
        onClose={onCloseBookingModal}
        onPrintAction={onPrintAction}
      />

      <ConfirmDialog
        open={confirmState.open}
        message={confirmState.message}
        onCancel={onCloseConfirm}
        onConfirm={() => {
          confirmState.onConfirm();
          onCloseConfirm();
        }}
      />

      <ToastHost toasts={toasts} onDismiss={onDismissToast} />
      <PhoneHostSlot currentUrl={currentUrl} />

      <PrototypeControls
        scenario={scenario}
        shellVariant={shellVariant}
        showHistory={showHistory}
        emptyEarningsYear={emptyEarningsYear}
        onChangeScenario={onChangeScenario}
        onChangeShellVariant={onChangeShellVariant}
        onToggleHistory={onToggleHistory}
        onToggleEmptyEarnings={onToggleEmptyEarnings}
        onTriggerBookingModal={onTriggerBookingModal}
        onTriggerConfirm={onTriggerConfirm}
        onTriggerSuccessToast={onTriggerSuccessToast}
        onTriggerErrorToast={onTriggerErrorToast}
      />
    </div>
  );
}
