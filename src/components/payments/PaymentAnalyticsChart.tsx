import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useI18n } from "@/lib/i18n";
import { formatCurrencyINR, type MonthlyPaymentPoint } from "@/lib/payments";

function formatCompactInr(val: number): string {
  if (val === 0) return "₹0";
  if (val >= 10_000_000) return `₹${(val / 10_000_000).toFixed(1)}Cr`;
  if (val >= 100_000) return `₹${(val / 100_000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
  return `₹${val}`;
}

export function PaymentAnalyticsChart({ data }: { data: MonthlyPaymentPoint[] }) {
  const { dict } = useI18n();
  const hasActivity = data.some((d) => d.received > 0 || d.requested > 0 || d.overdue > 0);

  const chartConfig = {
    received: {
      label: dict.payments.receivedSeries,
      color: "#c6a875",
    },
    requested: {
      label: dict.payments.requestedSeries,
      color: "#414247",
    },
    overdue: {
      label: dict.payments.overdueSeries,
      color: "#b9382c",
    },
  } satisfies ChartConfig;

  const seriesLabel = (name: unknown) => {
    const key = String(name);
    if (key === "received") return dict.payments.receivedSeries;
    if (key === "requested") return dict.payments.requestedSeries;
    if (key === "overdue") return dict.payments.overdueSeries;
    return key;
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <BarChart3 className="size-4 text-champagne-ink" />
            {dict.payments.analyticsTitle}
          </h3>
          <p className="text-xs text-muted-foreground">{dict.payments.analyticsSubtitle}</p>
        </div>
      </div>

      {!hasActivity ? (
        <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 p-6 text-center">
          <BarChart3 className="size-8 text-muted-foreground/60" />
          <p className="mt-2 text-sm font-medium">{dict.payments.noAnalyticsTitle}</p>
          <p className="mt-1 text-xs text-muted-foreground">{dict.payments.noAnalyticsDesc}</p>
        </div>
      ) : (
        <ChartContainer config={chartConfig} className="h-64 w-full">
          <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(v) => formatCompactInr(Number(v))}
            />
            <ChartTooltip
              cursor={{ fill: "rgba(198, 168, 117, 0.08)" }}
              content={
                <ChartTooltipContent
                  formatter={(value, name) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <span className="text-muted-foreground">{seriesLabel(name)}</span>
                      <span className="font-mono font-semibold text-foreground">
                        {formatCurrencyINR(Number(value))}
                      </span>
                    </div>
                  )}
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar
              dataKey="received"
              fill="var(--color-received)"
              radius={[6, 6, 0, 0]}
              maxBarSize={32}
            />
            <Bar
              dataKey="requested"
              fill="var(--color-requested)"
              radius={[6, 6, 0, 0]}
              maxBarSize={32}
            />
            <Bar
              dataKey="overdue"
              fill="var(--color-overdue)"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}
