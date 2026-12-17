import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastEntry {
  id: number;
  kind: 'success' | 'error';
  message: string;
}

interface ToastHostProps {
  toasts: ToastEntry[];
  onDismiss: (id: number) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 right-4 z-50 flex flex-col gap-2 max-w-[360px] w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => {
        const isError = toast.kind === 'error';
        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-[13px] font-medium ${
              isError
                ? 'bg-[#FDECEC] dark:bg-[#3A1B24] border-[#F3B4B4] dark:border-[#6B2A38] text-[#8B1E1E] dark:text-[#FCD5D5]'
                : 'bg-[#E5F6EE] dark:bg-[#16362B] border-[#A7E2C6] dark:border-[#245945] text-[#0B6E4B] dark:text-[#A7F3D0]'
            }`}
          >
            {isError ? (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
