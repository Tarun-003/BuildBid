export function Logo({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={`group/logo inline-flex items-center gap-2.5 font-semibold tracking-tight ${className}`}
    >
      <span className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-champagne/45 bg-gradient-to-br from-charcoal to-graphite shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/logo:scale-105">
        <svg viewBox="0 0 32 32" className="size-5" aria-hidden>
          <path d="M7 16 16 8.5l9 7.5v8.5H7z" className="fill-[#F4F0E8]" />
          <rect x="13.5" y="17.5" width="5" height="7" rx="1" className="fill-[#C6A875]" />
        </svg>
      </span>
      <span
        className={`overflow-hidden whitespace-nowrap font-bold tracking-tight text-foreground transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          compact ? "w-0 opacity-0" : "w-auto opacity-100"
        }`}
      >
        Build<span className="text-champagne-ink">Bid</span>
      </span>
    </span>
  );
}
