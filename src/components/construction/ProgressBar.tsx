export function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div
      className={`h-2.5 w-full overflow-hidden rounded-full border border-border bg-secondary/75 p-0.5 ${className}`}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          value === 100 ? "bg-success" : "bg-gradient-to-r from-[#A88C58] to-[#C6A875]"
        }`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
