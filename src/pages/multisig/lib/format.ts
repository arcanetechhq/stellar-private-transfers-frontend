export { formatStroops as formatAmount } from "@/shared/lib/stellar/format-stroops";

export function formatMoment(time: number): string {
  return new Date(time).toLocaleString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const DEADLINE = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "medium",
});

export function formatDeadline(time: Date): string {
  return DEADLINE.format(time);
}

export const HIDDEN_AMOUNT = "••••••";
