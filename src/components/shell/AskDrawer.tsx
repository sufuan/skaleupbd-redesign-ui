import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { ASK_TOPICS } from '../../data/sampleData';

interface AskDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (href: string) => void;
}

export function AskDrawer({ open, onClose, onNavigate }: AskDrawerProps) {
  const { t } = useI18n();
  const [filter, setFilter] = useState('');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const filteredTopics = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return ASK_TOPICS.map((topic, idx) => ({ topic, idx })).filter(({ topic }) => {
      if (!q) return true;
      return (
        topic.q.toLowerCase().includes(q) ||
        t(topic.q).toLowerCase().includes(q) ||
        topic.a.toLowerCase().includes(q)
      );
    });
  }, [filter, t]);

  const activeTopic =
    selectedIndex !== null ? ASK_TOPICS[selectedIndex] ?? null : null;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C0823]/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('Ask Scalenow Bd')}
    >
      <div
        className="w-full max-w-[420px] h-full bg-white dark:bg-[#211831] border-l border-[var(--border-plum)] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Head */}
        <div className="px-5 py-4 border-b border-[var(--border-plum)] flex items-start justify-between gap-3 bg-[#FAF7FC] dark:bg-[#251A38]">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#411550] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15.5px] font-bold text-[#1C0823] dark:text-[#F4EFFB] leading-tight">
                {t('Ask Scalenow Bd')}
              </h2>
              <p className="text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4] mt-0.5 leading-snug">
                {t('Quick help, straight from your own settings')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close')}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#6E5D7B] dark:text-[#A894C4] hover:bg-[#F4EEF8] dark:hover:bg-[#2E2145] hover:text-[#1C0823] dark:hover:text-[#F4EFFB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E5D7B] dark:text-[#A894C4] mb-2.5">
              {t('Common questions')}
            </div>

            {filteredTopics.length === 0 ? (
              <div className="py-8 text-center rounded-xl border border-dashed border-[var(--border-plum)] text-[13px] text-[#6E5D7B] dark:text-[#A894C4]">
                {t('Nothing found for that search')}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {filteredTopics.map(({ topic, idx }) => {
                  const selected = selectedIndex === idx;
                  return (
                    <button
                      key={topic.q}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      className={`text-left px-3 py-2 rounded-lg text-[12.5px] font-medium border transition-colors ${
                        selected
                          ? 'bg-[#411550] border-[#411550] text-white'
                          : 'bg-[#FAF7FC] dark:bg-[#251A38] border-[#E5D7EE] dark:border-[#3A2C50] text-[#1C0823] dark:text-[#F4EFFB] hover:border-[#6F2A87]'
                      }`}
                    >
                      {t(topic.q)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Answer Card */}
          {activeTopic && (
            <div className="rounded-2xl p-4 bg-[#FAF7FC] dark:bg-[#251A38] border border-[#E5D7EE] dark:border-[#3A2C50] space-y-3">
              <div className="text-[14px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
                {t(activeTopic.q)}
              </div>
              <p className="text-[13.5px] text-[#3B2545] dark:text-[#DCD2EC] leading-relaxed">
                {t(activeTopic.a)}
              </p>
              <a
                href={activeTopic.href}
                onClick={(e) => {
                  e.preventDefault();
                  onClose();
                  onNavigate(activeTopic.href);
                }}
                className="btn-plum-sweep inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#411550] hover:bg-[#571D6B] text-white text-[13px] font-semibold"
              >
                <span>{t(activeTopic.link)}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>

        {/* Footer Live Filter Input */}
        <div className="p-4 border-t border-[var(--border-plum)] bg-white dark:bg-[#1D1430]">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('Type a question…')}
            className="w-full h-10 px-3.5 rounded-lg border border-[var(--border-plum)] bg-[#FAF7FC] dark:bg-[#251A38] text-[13.5px] text-[#1C0823] dark:text-[#F4EFFB] placeholder:text-[#6E5D7B] dark:placeholder:text-[#A894C4] focus:outline-none focus:border-[#411550]"
          />
        </div>
      </div>
    </div>
  );
}
