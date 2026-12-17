import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { ScenarioName, ShellVariant } from '../../types/dashboard';

interface PrototypeControlsProps {
  scenario: ScenarioName;
  shellVariant: ShellVariant;
  showHistory: boolean;
  emptyEarningsYear: boolean;
  onChangeScenario: (s: ScenarioName) => void;
  onChangeShellVariant: (v: ShellVariant) => void;
  onToggleHistory: () => void;
  onToggleEmptyEarnings: () => void;
  onTriggerBookingModal: () => void;
  onTriggerConfirm: () => void;
  onTriggerSuccessToast: () => void;
  onTriggerErrorToast: () => void;
}

/**
 * Collapsed-by-default state switcher for testing every CHECKLIST §C state
 * (Empty shop, Zero-balance, Low points, View-As, Platform Admin, Locked Store Setup,
 * History card toggle, Empty Earnings year, Booking modal, Confirm dialog, Toasts).
 */
export function PrototypeControls({
  scenario,
  shellVariant,
  showHistory,
  emptyEarningsYear,
  onChangeScenario,
  onChangeShellVariant,
  onToggleHistory,
  onToggleEmptyEarnings,
  onTriggerBookingModal,
  onTriggerConfirm,
  onTriggerSuccessToast,
  onTriggerErrorToast,
}: PrototypeControlsProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Switch states"
          aria-label="Open state controls"
          className="h-9 px-3 rounded-full bg-[#2A0D35]/90 hover:bg-[#411550] text-white/95 text-[12px] font-semibold shadow-lg border border-white/15 inline-flex items-center gap-1.5 backdrop-blur-sm transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>States</span>
        </button>
      ) : (
        <div className="w-[304px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-2xl p-4 space-y-3.5 text-[12.5px]">
          <div className="flex items-center justify-between border-b border-[var(--border-plum)] pb-2">
            <span className="font-bold text-[#1C0823] dark:text-[#F4EFFB]">
              State Switcher
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close state controls"
              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#6E5D7B] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Data Scenarios */}
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#6E5D7B] dark:text-[#A894C4] mb-1.5">
              Data Scenario
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['normal', 'Normal (Today)'],
                  ['range7', 'Last 7 days'],
                  ['empty', 'Empty shop'],
                  ['zeroBalance', 'Zero balance'],
                  ['lowPoints', 'Low points'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeScenario(key)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    scenario === key
                      ? 'bg-[#411550] text-white'
                      : 'bg-[#F4EEF8] dark:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#E5D7EE]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Shell Variants */}
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#6E5D7B] dark:text-[#A894C4] mb-1.5">
              Shell Context
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['seller', 'Seller'],
                  ['viewAs', 'View-As'],
                  ['platform', 'Platform Admin'],
                  ['locked', 'Store Setup Locked'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeShellVariant(key)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    shellVariant === key
                      ? 'bg-[#411550] text-white'
                      : 'bg-[#F4EEF8] dark:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#E5D7EE]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Conditionals */}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-[#3B2545] dark:text-[#DCD2EC]">
                Before Scalenow Bd card
              </span>
              <input
                type="checkbox"
                checked={showHistory}
                onChange={onToggleHistory}
                className="accent-[#411550]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-[#3B2545] dark:text-[#DCD2EC]">
                Empty earnings year
              </span>
              <input
                type="checkbox"
                checked={emptyEarningsYear}
                onChange={onToggleEmptyEarnings}
                className="accent-[#411550]"
              />
            </label>
          </div>

          {/* Global Modals & Toasts */}
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#6E5D7B] dark:text-[#A894C4] mb-1.5">
              Overlays & Alerts
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onTriggerBookingModal}
                className="px-2 py-1.5 rounded-md border border-[var(--border-plum)] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB] font-medium"
              >
                Booking Modal
              </button>
              <button
                type="button"
                onClick={onTriggerConfirm}
                className="px-2 py-1.5 rounded-md border border-[var(--border-plum)] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145] text-[#1C0823] dark:text-[#F4EFFB] font-medium"
              >
                Confirm Dialog
              </button>
              <button
                type="button"
                onClick={onTriggerSuccessToast}
                className="px-2 py-1.5 rounded-md border border-[var(--border-plum)] hover:bg-[#E5F6EE] dark:hover:bg-[#16362B] text-[#0B6E4B] dark:text-[#A7F3D0] font-medium"
              >
                Success Toast
              </button>
              <button
                type="button"
                onClick={onTriggerErrorToast}
                className="px-2 py-1.5 rounded-md border border-[var(--border-plum)] hover:bg-[#FDECEC] dark:hover:bg-[#3A1B24] text-[#8B1E1E] dark:text-[#FCD5D5] font-medium"
              >
                Error Toast
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
