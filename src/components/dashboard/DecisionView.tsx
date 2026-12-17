import { ArrowRight } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import type { DecisionData } from '../../types/dashboard';
import { DonutChart } from './DonutChart';

interface DecisionViewProps {
  dc: DecisionData;
  onNavigate: (href: string) => void;
}

export function DecisionView({ dc, onNavigate }: DecisionViewProps) {
  const { t } = useI18n();

  const verdictText =
    dc.verdict === 'major'
      ? t('Major rule breach: act now')
      : dc.verdict === 'some'
        ? t('Some rules need attention')
        : t('No major rule breach');

  const verdictBadgeClass =
    dc.verdict === 'major'
      ? 'bg-[#FDECEC] dark:bg-[#3A1B24] border-[#F3B4B4] dark:border-[#6B2A38] text-[#8B1E1E] dark:text-[#FCD5D5]'
      : dc.verdict === 'some'
        ? 'bg-[#FFF6E0] dark:bg-[#332713] border-[#F0D48A] dark:border-[#664E22] text-[#7A5200] dark:text-[#F6DC99]'
        : 'bg-[#E5F6EE] dark:bg-[#16362B] border-[#A7E2C6] dark:border-[#245945] text-[#0B6E4B] dark:text-[#A7F3D0]';

  const ringColor =
    dc.verdict === 'major'
      ? '#DC2626'
      : dc.verdict === 'some'
        ? '#C27D16'
        : '#0F8A5F';

  const confidence = Math.max(0, Math.min(100, Math.round(dc.confidence || 0)));

  return (
    <section className="rounded-2xl bg-white dark:bg-[#211831] border border-[var(--border-plum)] shadow-[var(--shadow-card)] p-6 sm:p-8 max-w-[780px]">
      <h2 className="text-[17px] font-bold text-[#1C0823] dark:text-[#F4EFFB] mb-6">
        {t('Decision Box')}
      </h2>

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8">
        <DonutChart
          size={164}
          strokeWidth={18}
          ariaLabel={`${confidence}% ${t('Confidence')}`}
          segments={[
            { label: 'Confidence', value: confidence, color: ringColor },
            {
              label: 'Gap',
              value: Math.max(0, 100 - confidence),
              color: 'transparent',
            },
          ]}
          centerLabel={`${confidence}%`}
          centerSub={t('Confidence')}
        />

        <div className="flex-1 text-center sm:text-left space-y-3.5">
          <div className="text-[14px] font-bold text-[#1C0823] dark:text-[#F4EFFB]">
            {t('Confidence')}
          </div>

          <p className="text-[13.5px] text-[#3B2545] dark:text-[#DCD2EC] leading-relaxed">
            {t(
              "How much of today's rules are working properly (orders, stock and courier together).",
            )}
          </p>

          <div>
            <span
              className={`inline-flex items-center px-3 py-1.5 rounded-lg border text-[13px] font-bold ${verdictBadgeClass}`}
            >
              {verdictText}
            </span>
          </div>

          <div className="font-data text-[12.5px] text-[#6E5D7B] dark:text-[#A894C4]">
            {dc.breaching} / {dc.live_rules} {t('rules need attention')} ·{' '}
            {dc.open_tasks} {t('open tasks')} · {dc.critical_open}{' '}
            {t('critical')}
          </div>

          <div className="pt-2">
            <a
              href="/work-inbox/control"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/work-inbox/control');
              }}
              className="btn-plum-sweep inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#411550] hover:bg-[#571D6B] text-white text-[13.5px] font-semibold"
            >
              <span>{t('Open Work Inbox')}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
