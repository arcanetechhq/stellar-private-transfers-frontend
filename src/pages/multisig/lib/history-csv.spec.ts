import { describe, expect, it, jest } from "@jest/globals";
import type { SharedAccountRequest } from "@arcanetech/privacy-sdk-stellar";
import { formatAmount } from "./format";
import { historyCsv } from "./history-csv";
import { fileNameOf } from "./save-file";

jest.mock("@/shared/lib/stellar/is-valid-stellar-public-address", () => ({
  isValidStellarPublicAddress: (value: string) => /^[GM]_[A-Z]+$/u.test(value),
}));

const CSV_COLUMNS = 10;
const LARGE_AMOUNT = 12_345_678_900_000_001n;
const NO_AMOUNT = 0n;
const first = "G_FIRST";
const second = "G_SECOND";

function request(patch: Partial<SharedAccountRequest>): SharedAccountRequest {
  return {
    id: "1",
    kind: "payment",
    status: "done",
    author: first,
    expiresAt: 0,
    summary: {
      asset: "XLM",
      amount: 15_000_000n,
      waitsForClaim: false,
      fee: 10n,
    },
    recipient: "G_SHOP",
    approvedBy: [],
    approvalsNeeded: 0,
    confirmedBy: [],
    declinedBy: [],
    isStopLate: false,
    canCancel: false,
    canConfirm: false,
    canApprove: false,
    canSend: false,
    willApprove: false,
    isUnsent: false,
    ...patch,
  };
}

describe("export", () => {
  const labels = {
    asset: (contract: string) => contract,
    amount: formatAmount,
    person: (address: string) => address,
    text: (key: string) => key,
  };

  it("does not let a name become a formula", () => {
    const text = historyCsv(
      [
        {
          kind: "request",
          time: 0,
          request: request({
            status: "done",
            author: '=HYPERLINK("x")',
            approvedBy: [first, second],
            receipt: { time: 0, txHash: "abc" },
          }),
        },
      ],
      labels,
    );
    const [header, row] = text.split("\r\n");
    expect(header.split(",")).toHaveLength(CSV_COLUMNS);
    expect(row).toContain(`"'=HYPERLINK(""x"")"`);
    expect(row).toContain(`"${first}; ${second}"`);
    expect(row).toContain('"1.50"');
    expect(row).toContain('"1970-01-01T00:00:00.000Z"');
  });

  it("keeps every digit of an amount", () => {
    expect(formatAmount(LARGE_AMOUNT)).toBe("1,234,567,890.0000001");
    expect(formatAmount(NO_AMOUNT)).toBe("0.00");
  });

  it("makes a safe file name", () => {
    expect(fileNameOf("../Team / 1")).not.toMatch(/[/\\]/u);
    expect(fileNameOf("???").length).toBeGreaterThan(0);
  });
});
