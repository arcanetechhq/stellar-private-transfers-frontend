import type { HistoryStatus } from "@/entities/invoice";

export const STATUS_TONE: Record<HistoryStatus, string> = {
  free: "active",
  reserved: "processing",
  submitting: "pending",
  paid: "paid",
  cancelled: "cancelled",
  expired: "expired",
};
