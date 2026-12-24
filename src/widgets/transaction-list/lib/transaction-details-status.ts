import type { Transaction } from "@/entities/transaction";

export type TransactionStatusTone =
  | "positive"
  | "warning"
  | "danger"
  | "accent"
  | "neutral";

export function isIncomingType(type: Transaction["type"]): boolean {
  return type === "received" || type === "deposit" || type === "claim";
}

export function isPendingStatus(status: Transaction["status"]): boolean {
  return (
    status === "pending" ||
    status === "processing" ||
    status === "created"
  );
}

export function formatTransactionDateTime(
  dateRaw: string,
  locale: string,
): {
  dateLabel: string;
  timeLabel: string;
} {
  const parsed = new Date(dateRaw);
  return {
    dateLabel: parsed.toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
    }),
    timeLabel: parsed.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export function resolveTransactionStatusTone(
  status: Transaction["status"],
): TransactionStatusTone {
  switch (status) {
    case "completed": {
      return "positive";
    }
    case "pending":
    case "processing":
    case "created": {
      return "warning";
    }
    case "failed": {
      return "danger";
    }
    default: {
      return "neutral";
    }
  }
}

export function resolveTransactionAmountTone(input: {
  status: Transaction["status"];
  isPending: boolean;
  isIncoming: boolean;
}): TransactionStatusTone {
  if (input.status === "failed") {
    return "danger";
  }
  if (input.isPending) {
    return "warning";
  }
  if (input.isIncoming) {
    return "positive";
  }
  return "danger";
}
