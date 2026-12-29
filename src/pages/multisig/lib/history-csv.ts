import type {
  SharedAccountDeposit,
  SharedAccountRequest,
} from "@arcanetech/privacy-sdk-stellar";
import { type HistoryItem } from "./activity";
import { closedTime } from "./closed-time";

export type CsvLabels = {
  asset: (contract: string) => string;
  amount: (value: bigint) => string;
  person: (address: string) => string;
  text: (key: string) => string;
};

const COLUMNS = [
  "date",
  "operation",
  "status",
  "amount",
  "asset",
  "fee",
  "recipient",
  "author",
  "approvedBy",
  "transaction",
] as const;

type CsvCells = Partial<Record<(typeof COLUMNS)[number], string>>;

function safeCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/u.test(value) ? `'${value}` : value;
  return `"${guarded.replaceAll('"', '""')}"`;
}

const dateOf = (time: number | undefined): string =>
  time === undefined ? "" : new Date(time).toISOString();

function depositCells(
  { asset, amount, receipt }: SharedAccountDeposit,
  labels: CsvLabels,
): CsvCells {
  return {
    date: dateOf(receipt?.time),
    operation: labels.text("kind.deposit"),
    status: labels.text("status.done"),
    amount: labels.amount(amount),
    asset: labels.asset(asset),
    transaction: receipt?.txHash,
  };
}

function moneyCells(
  { summary, recipient }: SharedAccountRequest,
  labels: CsvLabels,
): CsvCells {
  return summary.asset
    ? {
        amount: labels.amount(summary.amount),
        asset: labels.asset(summary.asset),
        fee: labels.amount(summary.fee),
        recipient,
      }
    : {};
}

function requestCells(
  request: SharedAccountRequest,
  labels: CsvLabels,
): CsvCells {
  return {
    ...moneyCells(request, labels),
    date: dateOf(closedTime(request)),
    operation: labels.text(`kind.${request.kind}`),
    status: labels.text(`status.${request.status}`),
    author: request.author && labels.person(request.author),
    approvedBy: request.approvedBy
      .map((address) => labels.person(address))
      .join("; "),
    transaction: request.receipt?.txHash,
  };
}

function cellsOf(item: HistoryItem, labels: CsvLabels): string[] {
  const cells =
    item.kind === "deposit"
      ? depositCells(item.deposit, labels)
      : requestCells(item.request, labels);
  return COLUMNS.map((column) => cells[column] ?? "");
}

export function historyCsv(
  items: readonly HistoryItem[],
  labels: CsvLabels,
): string {
  const header = COLUMNS.map((column) => labels.text(`csv.${column}`));
  return [header, ...items.map((item) => cellsOf(item, labels))]
    .map((cells) => cells.map((cell) => safeCell(cell)).join(","))
    .join("\r\n");
}
