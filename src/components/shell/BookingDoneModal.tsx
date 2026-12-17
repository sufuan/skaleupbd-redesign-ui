import { CheckCircle2, Printer } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { BookingDoneData } from '../../types/dashboard';

interface BookingDoneModalProps {
  booking: BookingDoneData | null;
  onClose: () => void;
  onPrintAction: (label: string, href: string) => void;
}

export function BookingDoneModal({
  booking,
  onClose,
  onPrintAction,
}: BookingDoneModalProps) {
  const { t } = useI18n();

  if (!booking) return null;

  const invoiceHref = `/orders/${booking.order_id}/invoice`;
  const packingHref = `/orders/${booking.order_id}/packing-slip`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C0823]/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Booked with ${booking.method}`}
    >
      <div
        className="w-full max-w-[440px] rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-2xl p-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 mx-auto rounded-full bg-[#E5F6EE] dark:bg-[#16362B] text-[#0B6E4B] dark:text-[#6EE7B7] inline-flex items-center justify-center">
          <CheckCircle2 className="w-7 h-7" />
        </div>

        <h3 className="mt-4 text-[18px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
          {t('Booked with')} {booking.method}
        </h3>

        <p className="mt-1.5 text-[13.5px] text-[#3B2545] dark:text-[#DCD2EC]">
          <span className="font-data font-semibold">{booking.invoice}</span> ·{' '}
          {t('The order has moved to Shipped.')}
        </p>

        {booking.tracking_id && (
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50] text-[13px] text-[#3B2545] dark:text-[#DCD2EC]">
            <span>{t('Tracking:')}</span>
            <strong className="font-data font-bold text-[#1C0823] dark:text-[#F4EFFB]">
              {booking.tracking_id}
            </strong>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-[var(--border-plum)]">
          <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mb-3">
            {t('Print the paper for the parcel:')}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <a
              href={invoiceHref}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => {
                e.preventDefault();
                onPrintAction(t('Print Invoice'), invoiceHref);
              }}
              className="h-10 px-4 rounded-lg border border-[var(--border-plum)] bg-white dark:bg-[#251A38] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Printer className="w-4 h-4 text-[#6F2A87] dark:text-[#D5B5F0]" />
              <span>{t('Print Invoice')}</span>
            </a>

            <a
              href={packingHref}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => {
                e.preventDefault();
                onPrintAction(t('Print Packing Slip'), packingHref);
              }}
              className="btn-plum-sweep h-10 px-4 rounded-lg bg-[#411550] hover:bg-[#571D6B] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>{t('Print Packing Slip')}</span>
            </a>
          </div>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={onClose}
            className="text-[13px] font-semibold text-[#6E5D7B] dark:text-[#A894C4] hover:text-[#1C0823] dark:hover:text-[#F4EFFB] px-4 py-1.5"
          >
            {t('Done')}
          </button>
        </div>
      </div>
    </div>
  );
}
