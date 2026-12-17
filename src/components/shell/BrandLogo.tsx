interface BrandLogoProps {
  inverted?: boolean;
  compact?: boolean;
  iconOnly?: boolean;
}

export function BrandLogo({
  inverted = false,
  compact = false,
  iconOnly = false,
}: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="8"
          fill={inverted ? '#FFFFFF' : '#411550'}
        />
        <path
          d="M9.5 21.5L15.2 15.8L18.4 19L23 11.5"
          stroke={inverted ? '#411550' : '#FFFFFF'}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18.8 11.5H23V15.7"
          stroke={inverted ? '#0F8A5F' : '#8CE2BF'}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!iconOnly && (
        <span
          className={`font-bold tracking-[-0.025em] whitespace-nowrap shrink-0 ${
            compact ? 'text-[16px]' : 'text-[18px]'
          } ${
            inverted
              ? 'text-white'
              : 'text-[#1C0823] dark:text-[#F4EFFB]'
          }`}
          style={{ fontFamily: 'var(--font-en)' }}
        >
          Scalenow Bd
        </span>
      )}
    </span>
  );
}
