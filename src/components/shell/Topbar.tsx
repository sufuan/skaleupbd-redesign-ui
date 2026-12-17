import React, { useEffect, useRef } from 'react';
import {
  Bell,
  LayoutGrid,
  Lightbulb,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Plus,
  Search,
  Sparkles,
  Sun,
  User,
  Wallet,
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { LocaleCode, ShellSharedProps, ThemeMode } from '../../types/dashboard';
import { formatPoints, getInitials } from '../../utils/formatters';

interface TopbarProps {
  shared: ShellSharedProps;
  theme: ThemeMode;
  locale: LocaleCode;
  notifOpen: boolean;
  userMenuOpen: boolean;
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
  onOpenAsk: () => void;
  onToggleNotif: () => void;
  onToggleUserMenu: () => void;
  onCloseMenus: () => void;
  onToggleTheme: () => void;
  onChangeLocale: (loc: LocaleCode) => void;
  onNavigate: (href: string) => void;
  onLogout: () => void;
  notificationsPanel: React.ReactNode;
}

export function Topbar({
  shared,
  theme,
  locale,
  notifOpen,
  userMenuOpen,
  onOpenMobileMenu,
  onOpenSearch,
  onOpenAsk,
  onToggleNotif,
  onToggleUserMenu,
  onCloseMenus,
  onToggleTheme,
  onChangeLocale,
  onNavigate,
  onLogout,
  notificationsPanel,
}: TopbarProps) {
  const { t } = useI18n();
  const rightAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!notifOpen && !userMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (rightAreaRef.current && !rightAreaRef.current.contains(e.target as Node)) {
        onCloseMenus();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMenus();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen, userMenuOpen, onCloseMenus]);

  const isPlatform = shared.auth.context === 'platform';
  const isViewAs = Boolean(shared.viewAs);
  const topbarPerms = shared.nav.topbar;

  const showPointsChip =
    shared.pointsBalance !== null &&
    shared.pointsBalance !== undefined &&
    !isPlatform &&
    !isViewAs;

  const hasBillingPerm =
    shared.auth.permissions?.includes('billing') ||
    shared.auth.permissions?.includes('settings') ||
    shared.auth.user.role === 'owner';

  const showUserBillingLink =
    hasBillingPerm && Boolean(shared.auth.business) && !isViewAs && !isPlatform;

  const unreadCount = shared.notifications?.unread || 0;
  const userInitials = getInitials(shared.auth.user?.name);

  const handleLink = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    onCloseMenus();
    onNavigate(href);
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#1D1430]/95 backdrop-blur-md border-b border-[var(--border-plum)]">
      <div className="h-full px-3 sm:px-5 flex items-center justify-between gap-2">
        {/* Left cluster: Burger + Dashboard grid + Search + Permission quick actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {/* Mobile drawer burger (>=44px tap target) */}
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={t('Open menu')}
            className="lg:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Dashboard grid icon link (hidden on small screens — CHECKLIST §A4) */}
          <a
            href="/dashboard"
            onClick={(e) => handleLink(e, '/dashboard')}
            title={t('Dashboard')}
            aria-label={t('Dashboard')}
            className="hidden sm:inline-flex w-9 h-9 items-center justify-center rounded-lg text-[#411550] dark:text-[#E5D7EE] bg-[#F4EEF8] dark:bg-[#2E2145] hover:bg-[#E5D7EE] dark:hover:bg-[#3A2C50] transition-colors shrink-0"
          >
            <LayoutGrid className="w-[18px] h-[18px]" />
          </a>

          {/* Search button (label hidden on small screens) */}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={t('Search')}
            className="h-10 sm:h-9 px-2.5 sm:px-3 inline-flex items-center gap-2 rounded-lg border border-[var(--border-plum)] bg-[#FAF7FC] dark:bg-[#251A38] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] text-[#6E5D7B] dark:text-[#A894C4] text-[13px] font-medium transition-colors shrink-0"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline">{t('Search')}</span>
          </button>

          {/* Conditional quick action buttons (hidden on small screens — CHECKLIST §A4) */}
          <div className="hidden xl:flex items-center gap-1.5 ml-1">
            {topbarPerms.new_order && (
              <a
                href="/orders/create"
                onClick={(e) => handleLink(e, '/orders/create')}
                className="btn-plum-sweep h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#411550] hover:bg-[#571D6B] text-white text-[13px] font-semibold shadow-sm whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{t('New Order')}</span>
              </a>
            )}
            {topbarPerms.order_list && (
              <a
                href="/orders"
                onClick={(e) => handleLink(e, '/orders')}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-plum)] bg-white dark:bg-[#211831] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB] text-[13px] font-medium transition-colors whitespace-nowrap"
              >
                <Package className="w-4 h-4 text-[#6F2A87] dark:text-[#D5B5F0]" />
                <span>{t('Order List')}</span>
              </a>
            )}
            {topbarPerms.send_message && (
              <a
                href="/messages/inbox"
                onClick={(e) => handleLink(e, '/messages/inbox')}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-plum)] bg-white dark:bg-[#211831] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB] text-[13px] font-medium transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 text-[#6F2A87] dark:text-[#D5B5F0]" />
                <span>{t('Send Message')}</span>
              </a>
            )}
          </div>
        </div>

        {/* Right cluster: Points chip, EN|বাংলা, Ask Scalenow Bd, Support, Bell, Dark/Light, Avatar */}
        <div ref={rightAreaRef} className="relative flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Points chip (Seller only) */}
          {showPointsChip && (
            <a
              href="/billing"
              onClick={(e) => handleLink(e, '/billing')}
              title={t('Points & Billing')}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] border border-[#E5D7EE] dark:border-[#3A2C50] text-[#411550] dark:text-[#F4EFFB] hover:border-[#6F2A87] transition-colors whitespace-nowrap"
            >
              <span className="font-data text-[12.5px] font-semibold">
                {formatPoints(shared.pointsBalance)}
              </span>
              <span className="text-[12px] font-medium text-[#6E5D7B] dark:text-[#A894C4]">
                {t('points')}
              </span>
            </a>
          )}

          {/* Language Switch: EN | বাংলা */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#F4EEF8] dark:bg-[#2E2145] border border-[#E5D7EE] dark:border-[#3A2C50] h-9"
          >
            <button
              type="button"
              onClick={() => onChangeLocale('en')}
              aria-pressed={locale === 'en'}
              className={`h-full px-2 sm:px-2.5 rounded-md text-[12px] font-semibold transition-colors ${
                locale === 'en'
                  ? 'bg-[#411550] text-white shadow-xs'
                  : 'text-[#6E5D7B] dark:text-[#A894C4] hover:text-[#1C0823] dark:hover:text-[#F4EFFB]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLocale('bn')}
              aria-pressed={locale === 'bn'}
              className={`h-full px-2 sm:px-2.5 rounded-md text-[12px] font-semibold transition-colors ${
                locale === 'bn'
                  ? 'bg-[#411550] text-white shadow-xs'
                  : 'text-[#6E5D7B] dark:text-[#A894C4] hover:text-[#1C0823] dark:hover:text-[#F4EFFB]'
              }`}
              style={{ fontFamily: 'var(--font-bn)' }}
            >
              বাংলা
            </button>
          </div>

          {/* Ask Scalenow Bd button (SVG sparkle, no emoji) */}
          <button
            type="button"
            onClick={() => {
              onCloseMenus();
              onOpenAsk();
            }}
            aria-label={t('Ask Scalenow Bd')}
            title={t('Ask Scalenow Bd')}
            className="h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#FAF7FC] dark:bg-[#251A38] border border-[#6F2A87]/35 dark:border-[#6F2A87]/60 text-[#411550] dark:text-[#E5D7EE] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] text-[12.5px] font-semibold transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#6F2A87] dark:text-[#D5B5F0] shrink-0" />
            <span className="hidden md:inline">{t('Ask Scalenow Bd')}</span>
          </button>

          {/* Support icon (bulb) -> /module/support */}
          <a
            href="/module/support"
            onClick={(e) => handleLink(e, '/module/support')}
            title={t('Support')}
            aria-label={t('Support')}
            className="hidden sm:inline-flex w-9 h-9 items-center justify-center rounded-lg text-[#6E5D7B] dark:text-[#A894C4] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] hover:text-[#411550] dark:hover:text-[#F4EFFB] transition-colors"
          >
            <Lightbulb className="w-[18px] h-[18px]" />
          </a>

          {/* Notifications bell + unread count badge */}
          <div className="relative">
            <button
              type="button"
              onClick={onToggleNotif}
              aria-label={t('Notifications')}
              aria-expanded={notifOpen}
              className={`relative w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-lg transition-colors ${
                notifOpen
                  ? 'bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#F4EFFB]'
                  : 'text-[#6E5D7B] dark:text-[#A894C4] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] hover:text-[#411550] dark:hover:text-[#F4EFFB]'
              }`}
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="font-data absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold inline-flex items-center justify-center ring-2 ring-white dark:ring-[#1D1430]">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && notificationsPanel}
          </div>

          {/* Dark / Light theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')}
            title={theme === 'dark' ? t('Light mode') : t('Dark mode')}
            className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-lg text-[#6E5D7B] dark:text-[#A894C4] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] hover:text-[#411550] dark:hover:text-[#F4EFFB] transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px] text-[#F0D48A]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* User Avatar + Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={onToggleUserMenu}
              aria-label={shared.auth.user?.name || 'User menu'}
              aria-expanded={userMenuOpen}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg bg-[#411550] hover:bg-[#571D6B] text-white font-bold text-[12.5px] inline-flex items-center justify-center transition-colors ring-2 ring-transparent focus-visible:ring-[#6F2A87]"
            >
              {userInitials}
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-xl py-1.5 z-50">
                <div className="px-3.5 py-2.5 border-b border-[var(--border-plum)]">
                  <div className="text-[13.5px] font-semibold text-[#1C0823] dark:text-[#F4EFFB] truncate">
                    {shared.auth.user?.name}
                  </div>
                  {shared.auth.user?.email && (
                    <div className="text-[12px] text-[#6E5D7B] dark:text-[#A894C4] truncate mt-0.5">
                      {shared.auth.user.email}
                    </div>
                  )}
                </div>

                <div className="py-1">
                  <a
                    href="/profile"
                    onClick={(e) => handleLink(e, '/profile')}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145]"
                  >
                    <User className="w-4 h-4 text-[#6E5D7B] dark:text-[#A894C4]" />
                    <span>{t('My Profile')}</span>
                  </a>

                  {showUserBillingLink && (
                    <a
                      href="/billing"
                      onClick={(e) => handleLink(e, '/billing')}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145]"
                    >
                      <Wallet className="w-4 h-4 text-[#6E5D7B] dark:text-[#A894C4]" />
                      <span>{t('Points & Billing')}</span>
                    </a>
                  )}
                </div>

                <div className="border-t border-[var(--border-plum)] pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onCloseMenus();
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-semibold text-[#8B1E1E] dark:text-[#F8B4B4] hover:bg-[#FDECEC] dark:hover:bg-[#3A1B24] text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t('Log out')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
