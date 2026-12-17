import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { NavSection } from '../../types/dashboard';
import { buildSearchableNavIndex } from '../../utils/formatters';

interface QuickSearchModalProps {
  open: boolean;
  sections: NavSection[];
  onClose: () => void;
  onSelect: (href: string) => void;
}

export function QuickSearchModal({
  open,
  sections,
  onClose,
  onSelect,
}: QuickSearchModalProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const index = useMemo(() => buildSearchableNavIndex(sections), [sections]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index.slice(0, 9);
    return index
      .filter((entry) => {
        const labelEn = entry.label.toLowerCase();
        const labelLoc = t(entry.label).toLowerCase();
        const groupEn = entry.group.toLowerCase();
        const groupLoc = t(entry.group).toLowerCase();
        return (
          labelEn.includes(q) ||
          labelLoc.includes(q) ||
          groupEn.includes(q) ||
          groupLoc.includes(q)
        );
      })
      .slice(0, 9);
  }, [index, query, t]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (activeIndex >= results.length) {
      setActiveIndex(0);
    }
  }, [results.length, activeIndex]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
      return;
    }
    if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      onSelect(results[activeIndex].href);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-[#1C0823]/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('Quick Search')}
    >
      <div
        className="w-full max-w-[540px] rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-plum)]">
          <Search className="w-5 h-5 text-[#6F2A87] dark:text-[#D5B5F0] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t('Search pages, orders, settings…')}
            className="flex-1 bg-transparent text-[14.5px] text-[#1C0823] dark:text-[#F4EFFB] placeholder:text-[#6E5D7B] dark:placeholder:text-[#A894C4] focus:outline-none"
          />
          <kbd className="font-data text-[10.5px] font-semibold px-2 py-0.5 rounded bg-[#F4EEF8] dark:bg-[#2E2145] text-[#411550] dark:text-[#DCD2EC] border border-[#E5D7EE] dark:border-[#3A2C50]">
            ESC
          </kbd>
        </div>

        {/* Results List (max 9) */}
        <div className="max-h-[360px] overflow-y-auto slim-scroll p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-[13.5px] text-[#6E5D7B] dark:text-[#A894C4]">
              {t('Nothing found for that search')}
            </div>
          ) : (
            <ul className="space-y-0.5">
              {results.map((entry, idx) => {
                const active = idx === activeIndex;
                return (
                  <li key={`${entry.label}-${entry.href}-${idx}`}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelect(entry.href);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                        active
                          ? 'bg-[#411550] text-white'
                          : 'text-[#1C0823] dark:text-[#F4EFFB] hover:bg-[#FAF7FC] dark:hover:bg-[#2E2145]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold truncate">
                          {t(entry.label)}
                        </div>
                        <div
                          className={`text-[11.5px] truncate mt-0.5 ${
                            active
                              ? 'text-white/75'
                              : 'text-[#6E5D7B] dark:text-[#A894C4]'
                          }`}
                        >
                          {t(entry.group)}
                        </div>
                      </div>
                      {active && (
                        <CornerDownLeft className="w-4 h-4 shrink-0 text-white/80" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
