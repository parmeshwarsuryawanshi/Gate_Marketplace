export function GateMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M6 27V9.5M26 27V9.5M6 11.5h20M8.5 11.5c1.2 6.2 4.2 9.5 7.5 9.5s6.3-3.3 7.5-9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
