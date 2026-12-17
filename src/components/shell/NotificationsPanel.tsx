import { BellRing } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { NotificationItem } from '../../types/dashboard';
import { NavIcon } from './NavIcon';

export type CallAlertsPushState = 'off' | 'denied' | 'on' | 'unsupported';

interface NotificationsPanelProps {
  items: NotificationItem[];
  unread: number;
  pushState: CallAlertsPushState;
  pushBusy: boolean;
  pushError: string | null;
  onAllowPush: () => void;
  onMarkAllRead: () => void;
  onClickItem: (item: NotificationItem) => void;
}

export function NotificationsPanel({
  items,
  unread,
  pushState,
  pushBusy,
  pushError,
  onAllowPush,
  onMarkAllRead,
  onClickItem,
}: NotificationsPanelProps) {
  const { t } = useI18n();
  const visibleItems = items.slice(0, 8);
  const showCallAlertsRow = pushState === 'off' || pushState === 'denied';

  return (
    <div
      role="dialog"
      aria-label={t('Notifications')}
      className="fixed sm:absolute right-3 left-3 sm:left-auto sm:right-0 top-[70px] sm:top-auto sm:mt-2 sm:w-[372px] rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-2xl overflow-hidden z-50"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--border-plum)] flex items-center justify-between gap-2 bg-[#FAF7FC] dark:bg-[#251A38]">
        <div className="flex items-center gap-2">
          <h3 className="text-[14px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Notifications')}
          </h3>
          {unread > 0 && (
            <span className="font-data text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-[#411550] text-white leading-none">
              {unread}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          className="text-[12px] font-semibold text-[#6F2A87] dark:text-[#D5B5F0] hover:underline"
        >
          {t('Mark all read')}
        </button>
      </div>

      {/* Conditional Call-Alerts Push Row (CHECKLIST §A5) */}
      {showCallAlertsRow && (
        <div className="px-4 py-3 border-b border-[var(--border-plum)] bg-[#FFF6E0]/75 dark:bg-[#312615] flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#FFF6E0] dark:bg-[#423218] border border-[#F0D48A] dark:border-[#6A5226] text-[#7A5200] dark:text-[#F3D58D] inline-flex items-center justify-center shrink-0 mt-0.5">
            <BellRing className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center flex-wrap gap-1.5">
              <span className="text-[12.5px] font-semibold text-[#1C0823] dark:text-[#F4EFFB]">
                {t('Call alerts are off')}
              </span>
              <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-[#F0D48A]/50 dark:bg-[#57411D] text-[#7A5200] dark:text-[#F3D58D]">
                {pushState === 'denied' ? t('Blocked') : t('Off')}
              </span>
            </div>
            <p className="text-[12px] text-[#3B2545] dark:text-[#DCD2EC] mt-0.5 leading-snug">
              {t('Allow notifications so incoming calls ring on this device.')}
            </p>
            {pushState === 'denied' && (
              <p className="text-[11.5px] text-[#8B1E1E] dark:text-[#F8B4B4] mt-1 leading-snug">
                {t('Notifications are blocked in your browser settings. Enable them from the address bar icon.')}
              </p>
            )}
            {pushError && (
              <p className="text-[11.5px] text-[#8B1E1E] dark:text-[#F8B4B4] mt-1 leading-snug">
                {pushError}
              </p>
            )}
          </div>
          {pushState !== 'denied' && (
            <button
              type="button"
              disabled={pushBusy}
              onClick={onAllowPush}
              className="shrink-0 h-8 px-3 rounded-lg bg-[#411550] hover:bg-[#571D6B] disabled:opacity-60 text-white text-[12px] font-semibold transition-colors"
            >
              {pushBusy ? t('Working...') : t('Allow')}
            </button>
          )}
        </div>
      )}

      {/* Items List (up to 8) */}
      <div className="max-h-[380px] overflow-y-auto slim-scroll divide-y divide-[var(--border-plum)]">
        {visibleItems.length === 0 ? (
          <div className="px-4 py-10 text-center text-[13px] text-[#6E5D7B] dark:text-[#A894C4]">
            {t('No notifications yet')}
          </div>
        ) : (
          visibleItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onClickItem(item)}
              className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[#FAF7FC] dark:hover:bg-[#2A1F3E] ${
                !item.read ? 'bg-[#F4EEF8]/55 dark:bg-[#291D3F]' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 mt-0.5 ${
                  !item.read
                    ? 'bg-[#411550] text-white'
                    : 'bg-[#F4EEF8] dark:bg-[#2E2145] text-[#6F2A87] dark:text-[#D5B5F0]'
                }`}
              >
                <NavIcon name={item.kind || 'bell'} className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-[13px] leading-snug ${
                      !item.read
                        ? 'font-semibold text-[#1C0823] dark:text-[#F4EFFB]'
                        : 'font-medium text-[#3B2545] dark:text-[#DCD2EC]'
                    }`}
                  >
                    {item.title}
                  </span>
                  {!item.read && (
                    <span
                      className="w-2 h-2 rounded-full bg-[#411550] dark:bg-[#D5B5F0] shrink-0 mt-1.5"
                      aria-label="Unread"
                    />
                  )}
                </div>
                {item.body && (
                  <p className="text-[12px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5 line-clamp-2 leading-snug">
                    {item.body}
                  </p>
                )}
                <div className="text-[11px] text-[#6E5D7B] dark:text-[#A894C4] mt-1">
                  {item.time}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
