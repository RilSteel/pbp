import { shiftCalendarDate } from "@/lib/report-range";

export type ReportFilterValues = {
  from: string;
  to: string;
  channel?: string;
  paymentMethod?: string;
};

export function buildReportQuery(values: ReportFilterValues): string {
  const params = new URLSearchParams({ from: values.from, to: values.to });
  if (values.channel) params.set("channel", values.channel);
  if (values.paymentMethod) params.set("paymentMethod", values.paymentMethod);
  return params.toString();
}

export function getPresetQuery(
  days: 1 | 7 | 30,
  today: string,
  currentFilters?: Pick<ReportFilterValues, "channel" | "paymentMethod">,
): string {
  return buildReportQuery({
    from: shiftCalendarDate(today, -(days - 1)),
    to: today,
    ...currentFilters,
  });
}
