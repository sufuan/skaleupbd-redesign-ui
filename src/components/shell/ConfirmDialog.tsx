import { useI18n } from '../../context/I18nContext';

interface ConfirmDialogProps {
  open: boolean;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  message,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const { t } = useI18n();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C0823]/55 backdrop-blur-[2px]"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label={t('Confirm')}
    >
      <div
        className="w-full max-w-[400px] rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[14.5px] font-medium text-[#1C0823] dark:text-[#F4EFFB] leading-relaxed">
          {message}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-[var(--border-plum)] bg-white dark:bg-[#251A38] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB] text-[13px] font-semibold transition-colors"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-semibold transition-colors"
          >
            {t('Yes, continue')}
          </button>
        </div>
      </div>
    </div>
  );
}
