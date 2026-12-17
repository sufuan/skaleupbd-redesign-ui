import React from 'react';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: React.ReactNode;
  centerSub?: React.ReactNode;
  ariaLabel?: string;
}

export function DonutChart({
  segments,
  size = 152,
  strokeWidth = 20,
  centerLabel,
  centerSub,
  ariaLabel = 'Donut chart',
}: DonutChartProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);

  let cumulativeOffset = 0;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={ariaLabel}
        className="-rotate-90"
      >
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--donut-track)"
          strokeWidth={strokeWidth}
        />

        {/* Data segments */}
        {total > 0 &&
          segments.map((seg, idx) => {
            const val = Math.max(0, seg.value);
            if (val <= 0) return null;
            const fraction = val / total;
            const dashLength = fraction * circumference;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += dashLength;

            return (
              <circle
                key={`${seg.label}-${idx}`}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
              />
            );
          })}
      </svg>

      {(centerLabel || centerSub) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
          {centerLabel && (
            <div className="font-data text-[20px] font-bold text-[#1C0823] dark:text-[#F4EFFB] leading-tight">
              {centerLabel}
            </div>
          )}
          {centerSub && (
            <div className="text-[11px] font-medium text-[#6E5D7B] dark:text-[#A894C4] mt-0.5 leading-tight">
              {centerSub}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
