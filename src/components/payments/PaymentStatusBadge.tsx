import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  FlaskConical,
  Loader2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { PaymentGatewayConfig, PaymentStatus } from "@/lib/payments";

const STATUS_STYLES: Record<PaymentStatus, { cls: string; icon: typeof Clock }> = {
  Pending: {
    cls: "bg-gold/15 text-warning-foreground border-gold/40 dark:text-gold",
    icon: Clock,
  },
  Processing: {
    cls: "bg-primary/15 text-champagne-ink border-primary/40",
    icon: Loader2,
  },
  Paid: {
    cls: "bg-success/12 text-success border-success/35",
    icon: CheckCircle2,
  },
  Failed: {
    cls: "bg-destructive/12 text-destructive border-destructive/35",
    icon: XCircle,
  },
  Overdue: {
    cls: "bg-destructive/15 text-destructive border-destructive/45",
    icon: AlertTriangle,
  },
  Refunded: {
    cls: "bg-secondary/80 text-foreground border-border",
    icon: RotateCcw,
  },
  Cancelled: {
    cls: "bg-muted text-muted-foreground border-border",
    icon: Ban,
  },
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { translateEnum } = useI18n();
  const cfg = STATUS_STYLES[status];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-md transition-colors duration-200 ${cfg.cls}`}
    >
      <Icon className={`size-3 ${status === "Processing" ? "animate-spin" : ""}`} />
      {translateEnum("paymentStatuses", status)}
    </span>
  );
}

export function TestDataBadge({ isTest }: { isTest: boolean }) {
  const { dict } = useI18n();
  if (!isTest) return null;
  return (
    <span
      title={dict.payments.testBadge}
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-warning-foreground dark:text-gold"
    >
      <FlaskConical className="size-2.5" />
      {dict.payments.testBadge}
    </span>
  );
}

export function GatewayStatusPill({ config }: { config: PaymentGatewayConfig }) {
  const { dict } = useI18n();
  if (!config.configured) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs font-medium text-muted-foreground">
        <Clock className="size-3.5 text-champagne-ink" />
        {dict.payments.manualOfflineMode}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-success/35 bg-success/10 px-3 py-1 text-xs font-medium text-success">
      <ShieldCheck className="size-3.5" />
      {config.provider === "razorpay" ? "Razorpay" : "Stripe"} (
      {config.mode === "live" ? dict.payments.liveMode : dict.payments.testMode})
    </span>
  );
}
