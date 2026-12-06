export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path d="M8 16 16 9l8 7v8H8z" className="fill-primary-foreground" />
        <rect x="14" y="18" width="4" height="6" className="fill-success" />
      </svg>
      BuildBid
    </span>
  );
}
