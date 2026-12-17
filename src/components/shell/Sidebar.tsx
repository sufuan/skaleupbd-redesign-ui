import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Lock,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { NavItem, ShellSharedProps } from '../../types/dashboard';
import {
  computeGroupBadgeSum,
  formatPoints,
  getInitials,
  resolveChildHref,
  resolveWinningNavHref,
} from '../../utils/formatters';
import { BrandLogo } from './BrandLogo';
import { NavIcon } from './NavIcon';

interface SidebarProps {
  shared: ShellSharedProps;
  currentUrl: string;
  rail: boolean;
  onToggleRail: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenSearch: () => void;
  onNavigate: (href: string, badgeKey?: string) => void;
  onLogout: () => void;
}

const SCROLL_STORAGE_KEY = 'scalenow_sidebar_scroll';

export function Sidebar({
  shared,
  currentUrl,
  rail,
  onToggleRail,
  mobileOpen,
  onCloseMobile,
  onOpenSearch,
  onNavigate,
  onLogout,
}: SidebarProps) {
  const { t } = useI18n();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const activeItemRef = useRef<HTMLAnchorElement | null>(null);

  const sections = shared.nav.sections || [];
  const counts = shared.sidebarCounts || {};
  const isPlatform = shared.auth.context === 'platform';
  const isViewAs = Boolean(shared.viewAs);

  // Global longest-match active arbitration (CHECKLIST §A1)
  const winningHref = useMemo(
    () => resolveWinningNavHref(sections, currentUrl),
    [sections, currentUrl],
  );

  // Groups opened manually stay open across navigation in the session
  const [manualOpen, setManualOpen] = useState<Record<string, boolean>>({});

  // Determine which groups contain the active route
  const isGroupHoldingActive = (item: NavItem): boolean => {
    if (!winningHref || !item.children || item.children.length === 0) return false;
    if (item.href.split('?')[0] === winningHref) return true;
    return item.children.some((child) => {
      if (typeof child === 'object' && child.note) return false;
      const href = resolveChildHref(item, child).split('?')[0];
      return href === winningHref;
    });
  };

  // Restore scroll position & scroll active item into view smoothly
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    try {
      const saved = sessionStorage.getItem(SCROLL_STORAGE_KEY);
      if (saved) el.scrollTop = Number(saved) || 0;
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (activeItemRef.current) {
      try {
        activeItemRef.current.scrollIntoView({ block: 'nearest' });
      } catch {
        // ignore in jsdom/older browsers
      }
    }
  }, [currentUrl]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    try {
      sessionStorage.setItem(SCROLL_STORAGE_KEY, String(el.scrollTop));
    } catch {
      // ignore storage errors
    }
  };

  const toggleGroup = (key: string, currentlyOpen: boolean) => {
    setManualOpen((prev) => ({
      ...prev,
      [key]: !currentlyOpen,
    }));
  };

  // Workspace header info (CHECKLIST §A1)
  const workspaceName = isPlatform
    ? t('Platform Admin')
    : isViewAs
      ? shared.viewAs?.shop_name || shared.auth.business?.name || 'Shop'
      : shared.auth.business?.name || 'Scalenow Bd';

  const workspaceCaption = isPlatform
    ? t('Not a shop')
    : isViewAs
      ? t('Shop view - full access')
      : t('Workspace');

  const workspaceInitial = isPlatform ? 'P' : getInitials(workspaceName).slice(0, 1);

  const showPlanCard =
    shared.pointsBalance !== null &&
    shared.pointsBalance !== undefined &&
    !isPlatform &&
    !isViewAs;

  const isCollapsedDesktop = rail && !mobileOpen;

  const handleLinkClick = (
    e: React.MouseEvent,
    href: string,
    badgeKey?: string,
  ) => {
    e.preventDefault();
    onNavigate(href, badgeKey);
    onCloseMobile();
  };

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const collapsed = !isMobileDrawer && rail;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#1D1430] border-r border-[var(--border-plum)] select-none">
        {/* Brand + Mobile Close */}
        <div
          className={`flex items-center h-16 shrink-0 border-b border-[var(--border-plum)] ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <a
            href="/dashboard"
            onClick={(e) => handleLinkClick(e, '/dashboard')}
            className="flex items-center min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#411550] rounded-lg"
            title="Scalenow Bd"
          >
            <BrandLogo compact iconOnly={collapsed} />
          </a>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={t('Close')}
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#6E5D7B] hover:bg-[#F4EEF8] hover:text-[#1C0823] dark:text-[#A894C4] dark:hover:bg-[#2E2145] dark:hover:text-[#F4EFFB]"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Workspace Header (Display only, not a menu — CHECKLIST §A1) */}
        <div className={`px-3 pt-3 pb-2 shrink-0 ${collapsed ? 'px-2' : ''}`}>
          <div
            className={`flex items-center gap-2.5 rounded-xl border transition-colors ${
              collapsed ? 'justify-center p-2' : 'px-3 py-2.5'
            } ${
              isPlatform
                ? 'bg-[#411550] border-[#411550] text-white'
                : 'bg-[#FAF7FC] dark:bg-[#251A38] border-[#E5D7EE] dark:border-[#3A2C50]'
            }`}
            title={collapsed ? `${workspaceName} - ${workspaceCaption}` : undefined}
          >
            <span
              className={`w-8 h-8 rounded-lg shrink-0 inline-flex items-center justify-center font-bold text-[13px] ${
                isPlatform
                  ? 'bg-white/15 text-white border border-white/25'
                  : 'bg-[#411550] text-white'
              }`}
            >
              {workspaceInitial}
            </span>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-[13px] font-semibold leading-tight truncate ${
                      isPlatform ? 'text-white' : 'text-[#1C0823] dark:text-[#F4EFFB]'
                    }`}
                  >
                    {workspaceName}
                  </div>
                  <div
                    className={`text-[11px] leading-tight truncate mt-0.5 ${
                      isPlatform
                        ? 'text-white/75'
                        : isViewAs
                          ? 'text-[#6F2A87] dark:text-[#D5B5F0] font-medium'
                          : 'text-[#6E5D7B] dark:text-[#A894C4]'
                    }`}
                  >
                    {workspaceCaption}
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 opacity-60 ${
                    isPlatform ? 'text-white' : 'text-[#6E5D7B] dark:text-[#A894C4]'
                  }`}
                  aria-hidden="true"
                />
              </>
            )}
          </div>
        </div>

        {/* Quick Search Trigger (Hidden in 64px rail — CHECKLIST §A1) */}
        {!collapsed && (
          <div className="px-3 pb-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenSearch();
              }}
              className="w-full h-10 px-3 rounded-lg border border-[var(--border-plum)] bg-white dark:bg-[#211831] hover:bg-[#FAF7FC] dark:hover:bg-[#2A1F3E] text-[#6E5D7B] dark:text-[#A894C4] flex items-center justify-between gap-2 text-[13px] transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-4 h-4 shrink-0 text-[#6E5D7B] dark:text-[#A894C4]" />
                <span className="truncate">{t('Quick Search')}</span>
              </span>
              <kbd className="font-data text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#DCD2EC] border border-[#E5D7EE] dark:border-[#3A2C50] shrink-0">
                CTRL K
              </kbd>
            </button>
          </div>
        )}

        {/* Scrollable Navigation Sections */}
        <nav
          ref={scrollRef}
          onScroll={handleScroll}
          aria-label="Sidebar Navigation"
          className="flex-1 overflow-y-auto slim-scroll px-2.5 py-2 space-y-4"
        >
          {sections.map((section, secIdx) => (
            <div key={`${section.sec ?? 'root'}-${secIdx}`} className="space-y-0.5">
              {section.sec && !collapsed && (
                <div className="px-2.5 pb-1 pt-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#6E5D7B] dark:text-[#A894C4]">
                  {t(section.sec)}
                </div>
              )}

              {section.items.map((item, itemIdx) => {
                const itemKey = `${secIdx}-${item.label}-${item.href}-${itemIdx}`;
                const children = item.children || [];
                const hasChildren = children.length > 0 && !item.locked;
                const holdsActive = isGroupHoldingActive(item);
                const isGroupOpen =
                  hasChildren &&
                  (manualOpen[itemKey] !== undefined ? manualOpen[itemKey] : holdsActive);

                const itemCleanHref = item.href.split('?')[0];
                const isDirectActive =
                  !item.locked && !hasChildren && winningHref === itemCleanHref;

                const groupBadgeSum = computeGroupBadgeSum(item, counts);
                const staticBadge = item.badge;
                const showParentBadge = !collapsed && !isGroupOpen && groupBadgeSum > 0;

                // Locked state (CHECKLIST §A1 / §A2)
                if (item.locked) {
                  return (
                    <div
                      key={itemKey}
                      title={t('Locked - finish your store setup first')}
                      aria-disabled="true"
                      className={`flex items-center rounded-lg text-[#9D8EB0] dark:text-[#6E5D84] opacity-65 cursor-not-allowed ${
                        collapsed
                          ? 'justify-center h-10 w-10 mx-auto'
                          : 'justify-between px-2.5 py-2 gap-2.5'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <NavIcon name={item.icon} className="w-[18px] h-[18px] shrink-0" />
                        {!collapsed && (
                          <span className="text-[13.5px] font-medium truncate">
                            {t(item.label)}
                          </span>
                        )}
                      </span>
                      {!collapsed && <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    </div>
                  );
                }

                // Group with children (click toggles submenu, does not navigate)
                if (hasChildren) {
                  return (
                    <div key={itemKey} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (collapsed) {
                            onToggleRail();
                            setManualOpen((prev) => ({ ...prev, [itemKey]: true }));
                          } else {
                            toggleGroup(itemKey, isGroupOpen);
                          }
                        }}
                        title={collapsed ? t(item.label) : undefined}
                        aria-expanded={isGroupOpen}
                        className={`w-full flex items-center rounded-lg transition-colors min-h-[40px] ${
                          collapsed
                            ? 'justify-center w-10 mx-auto px-0'
                            : 'justify-between px-2.5 py-2 gap-2'
                        } ${
                          holdsActive
                            ? 'bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#F4EFFB] font-semibold'
                            : 'text-[#3B2545] dark:text-[#DCD2EC] hover:bg-[#FAF7FC] dark:hover:bg-[#261B3B] font-medium'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <NavIcon
                            name={item.icon}
                            className={`w-[18px] h-[18px] shrink-0 ${
                              holdsActive
                                ? 'text-[#411550] dark:text-[#E5D7EE]'
                                : 'text-[#6E5D7B] dark:text-[#A894C4]'
                            }`}
                          />
                          {!collapsed && (
                            <span className="text-[13.5px] truncate">{t(item.label)}</span>
                          )}
                        </span>

                        {!collapsed && (
                          <span className="inline-flex items-center gap-1.5 shrink-0">
                            {showParentBadge && (
                              <span className="font-data text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-[#DC2626] text-white leading-none">
                                {groupBadgeSum}
                              </span>
                            )}
                            {staticBadge !== undefined && staticBadge !== '' && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#F4EEF8] dark:bg-[#3A2C50] text-[#411550] dark:text-[#E5D7EE] leading-none">
                                {String(staticBadge)}
                              </span>
                            )}
                            <ChevronRight
                              className={`w-4 h-4 text-[#6E5D7B] dark:text-[#A894C4] transition-transform duration-150 ${
                                isGroupOpen ? 'rotate-90' : ''
                              }`}
                            />
                          </span>
                        )}
                      </button>

                      {/* Indented sub-items with left border */}
                      {!collapsed && isGroupOpen && (
                        <div className="ml-[18px] pl-3 border-l border-[#E5D7EE] dark:border-[#3A2C50] space-y-0.5 py-0.5">
                          {children.map((child, childIdx) => {
                            if (typeof child === 'object' && child.note) {
                              return (
                                <div
                                  key={`${itemKey}-note-${childIdx}`}
                                  className="px-2.5 py-1.5 text-[12px] text-[#6E5D7B] dark:text-[#A894C4] leading-snug"
                                >
                                  {t(child.note)}
                                </div>
                              );
                            }

                            const childLabel =
                              typeof child === 'string'
                                ? child
                                : child.label || item.label;
                            const childHref = resolveChildHref(item, child);
                            const childCleanHref = childHref.split('?')[0];
                            const childQuery = childHref.includes('?')
                              ? childHref.split('?')[1]
                              : null;
                            const currentQuery = currentUrl.includes('?')
                              ? currentUrl.split('?')[1]
                              : null;

                            const isChildActive =
                              winningHref === childCleanHref &&
                              (childQuery ? childQuery === currentQuery : true) &&
                              // When multiple string children share parent.href, only highlight first if parent matches
                              (typeof child !== 'string' || childIdx === 0);

                            const childBadgeKey =
                              typeof child === 'object' ? child.badgeKey : undefined;
                            const childBadgeVal = childBadgeKey
                              ? Number(counts[childBadgeKey] || 0)
                              : 0;
                            const childBadgeTitle =
                              typeof child === 'object' ? child.badgeTitle : undefined;

                            return (
                              <a
                                key={`${itemKey}-child-${childIdx}`}
                                ref={isChildActive ? activeItemRef : undefined}
                                href={childHref}
                                onClick={(e) =>
                                  handleLinkClick(e, childHref, childBadgeKey)
                                }
                                title={childBadgeTitle ? t(childBadgeTitle) : undefined}
                                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] min-h-[36px] transition-colors ${
                                  isChildActive
                                    ? 'bg-[#411550] text-white font-semibold'
                                    : 'text-[#3B2545] dark:text-[#DCD2EC] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145]'
                                }`}
                              >
                                <span className="truncate">{t(childLabel)}</span>
                                {childBadgeVal > 0 && (
                                  <span
                                    title={childBadgeTitle ? t(childBadgeTitle) : undefined}
                                    className={`font-data text-[11px] font-semibold px-1.5 py-0.5 rounded-md leading-none shrink-0 ${
                                      isChildActive
                                        ? 'bg-white text-[#411550]'
                                        : 'bg-[#DC2626] text-white'
                                    }`}
                                  >
                                    {childBadgeVal}
                                  </span>
                                )}
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // Plain link item (no children)
                const ownBadge = item.badgeKey ? Number(counts[item.badgeKey] || 0) : 0;

                return (
                  <a
                    key={itemKey}
                    ref={isDirectActive ? activeItemRef : undefined}
                    href={item.href}
                    onClick={(e) => handleLinkClick(e, item.href, item.badgeKey)}
                    title={collapsed ? t(item.label) : undefined}
                    className={`flex items-center rounded-lg transition-colors min-h-[40px] ${
                      collapsed
                        ? 'justify-center w-10 mx-auto px-0'
                        : 'justify-between px-2.5 py-2 gap-2'
                    } ${
                      isDirectActive
                        ? 'bg-[#411550] text-white font-semibold shadow-sm'
                        : 'text-[#3B2545] dark:text-[#DCD2EC] hover:bg-[#FAF7FC] dark:hover:bg-[#261B3B] font-medium'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <NavIcon
                        name={item.icon}
                        className={`w-[18px] h-[18px] shrink-0 ${
                          isDirectActive
                            ? 'text-white'
                            : 'text-[#6E5D7B] dark:text-[#A894C4]'
                        }`}
                      />
                      {!collapsed && (
                        <span className="text-[13.5px] truncate">{t(item.label)}</span>
                      )}
                    </span>

                    {!collapsed && (
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {ownBadge > 0 && (
                          <span
                            className={`font-data text-[11px] font-semibold px-1.5 py-0.5 rounded-md leading-none ${
                              isDirectActive
                                ? 'bg-white text-[#411550]'
                                : 'bg-[#DC2626] text-white'
                            }`}
                          >
                            {ownBadge}
                          </span>
                        )}
                        {staticBadge !== undefined && staticBadge !== '' && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#F4EEF8] dark:bg-[#3A2C50] text-[#411550] dark:text-[#E5D7EE] leading-none">
                            {String(staticBadge)}
                          </span>
                        )}
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom area: Conditional "Your Plan" card + Collapse + Log out */}
        <div className="shrink-0 border-t border-[var(--border-plum)] p-2.5 space-y-2 bg-white dark:bg-[#1D1430]">
          {showPlanCard && !collapsed && (
            <div className="rounded-xl p-3 bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50]">
              <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-[#6F2A87] dark:text-[#D5B5F0]">
                {t('Your Plan')}
              </div>
              <div className="font-data text-[18px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mt-0.5">
                {formatPoints(shared.pointsBalance)} {t('points')}
              </div>
              <div className="text-[11.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5 leading-snug">
                {t('Points left for orders and calls')}
              </div>
              <a
                href="/billing"
                onClick={(e) => handleLinkClick(e, '/billing')}
                className="mt-2.5 w-full inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#411550] hover:bg-[#571D6B] text-white text-[12px] font-semibold transition-colors"
              >
                {t('Top up')}
              </a>
            </div>
          )}

          <div className="space-y-1">
            {/* Collapse / Expand button (Desktop only) */}
            {!isMobileDrawer && (
              <button
                type="button"
                onClick={onToggleRail}
                title={collapsed ? t('Expand') : t('Collapse')}
                className={`w-full flex items-center rounded-lg min-h-[38px] text-[13px] font-medium text-[#6E5D7B] dark:text-[#A894C4] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] hover:text-[#1C0823] dark:hover:text-[#F4EFFB] transition-colors ${
                  collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                }`}
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-[18px] h-[18px] shrink-0" />
                ) : (
                  <PanelLeftClose className="w-[18px] h-[18px] shrink-0" />
                )}
                {!collapsed && <span>{t('Collapse')}</span>}
              </button>
            )}

            {/* Log out */}
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onLogout();
              }}
              title={collapsed ? t('Log out') : undefined}
              className={`w-full flex items-center rounded-lg min-h-[38px] text-[13px] font-medium text-[#8B1E1E] dark:text-[#F8B4B4] hover:bg-[#FDECEC] dark:hover:bg-[#3A1B24] transition-colors ${
                collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
              }`}
            >
              <LogOut className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span>{t('Log out')}</span>}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar (268px expanded / 64px rail) */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-200 z-30 ${
          isCollapsedDesktop ? 'w-[64px]' : 'w-[268px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Off-Canvas Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1C0823]/55 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[284px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
}
