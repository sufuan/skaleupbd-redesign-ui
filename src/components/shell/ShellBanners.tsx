import { AlertTriangle, Eye, ShieldAlert } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { TokenGateData, ViewAsData } from '../../types/dashboard';
import { formatPoints } from '../../utils/formatters';

interface ShellBannersProps {
  viewAs: ViewAsData | null;
  tokenGate: TokenGateData | null;
  onExitViewAs: () => void;
  onNavigate: (href: string) => void;
}

export function ShellBanners({
  viewAs,
  tokenGate,
  onExitViewAs,
  onNavigate,
}: ShellBannersProps) {
  const { t } = useI18n();

  const showViewAs = Boolean(viewAs);
  const showBlocked = Boolean(tokenGate && tokenGate.blocked && !tokenGate.pending);
  const showLow = Boolean(
    tokenGate && tokenGate.low && !tokenGate.blocked && !tokenGate.pending,
  );

  if (!showViewAs && !showBlocked && !showLow) return null;

  const minutesLeft = viewAs
    ? Math.max(1, Math.ceil((viewAs.seconds_left || 0) / 60))
    : 0;

  return (
    <div className="space-y-0 border-b border-[var(--border-plum)]">
      {/* 1. View-as plum banner (CHECKLIST §A8 — full power, NOT read-only) */}
      {showViewAs && viewAs && (
        <div className="bg-[#411550] text-white px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Eye className="w-4 h-4 text-[#E5D7EE] shrink-0" />
            <span className="leading-snug">
              <strong className="font-bold">{viewAs.shop_name}</strong> -{' '}
              {t('You are working in this shop as its owner')}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-data text-[12px] px-2 py-0.5 rounded bg-white/15 text-[#F4EEF8]">
              {minutesLeft} {t('minutes left')}
            </span>
            <button
              type="button"
              onClick={onExitViewAs}
              className="h-7 px-3 rounded-lg bg-white text-[#411550] hover:bg-[#F4EEF8] text-[12px] font-bold transition-colors"
            >
              {t('Exit view')}
            </button>
          </div>
        </div>
      )}

      {/* 2. Zero-balance red view-only strip (CHECKLIST §A8) */}
      {showBlocked && (
        <div
          role="alert"
          className="bg-[#FDECEC] dark:bg-[#3A1B24] border-b border-[#F3B4B4] dark:border-[#6B2A38] text-[#8B1E1E] dark:text-[#FCD5D5] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span className="leading-snug">
              <strong className="font-bold">
                {t('Points finished - your shop is view-only.')}
              </strong>{' '}
              {t('New orders and changes are paused until you top up.')}
            </span>
          </div>
          <a
            href="/billing"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/billing');
            }}
            className="shrink-0 font-semibold underline underline-offset-2 hover:opacity-80"
          >
            {t('See Points & Billing')}
          </a>
        </div>
      )}

      {/* 3. Low-points amber strip (CHECKLIST §A8) */}
      {showLow && tokenGate && (
        <div
          role="status"
          className="bg-[#FFF6E0] dark:bg-[#332713] border-b border-[#F0D48A] dark:border-[#664E22] text-[#7A5200] dark:text-[#F6DC99] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="leading-snug">
              <strong className="font-bold">{t('Points are running low')}</strong> (
              <span className="font-data font-semibold">
                {formatPoints(tokenGate.balance)}
              </span>{' '}
              {t('left')}). {t('Top up soon so your orders never stop.')}
            </span>
          </div>
          <a
            href="/billing"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/billing');
            }}
            className="shrink-0 font-semibold underline underline-offset-2 hover:opacity-80"
          >
            {t('See Points & Billing')}
          </a>
        </div>
      )}
    </div>
  );
}
