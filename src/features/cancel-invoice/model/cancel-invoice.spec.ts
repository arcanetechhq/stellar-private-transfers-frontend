import { cancelInvoice, type InvoiceCanceller } from "./cancel-invoice";

const HTTP_NO_CONTENT = 204;
const HTTP_CONFLICT = 409;
const HTTP_UNAVAILABLE = 503;
const TIME = "2026-12-29T10:00:00.000Z";

async function rejectInWallet(): Promise<string> {
  throw new Error("User rejected the request");
}

function canceller(sign: InvoiceCanceller["sign"]): InvoiceCanceller {
  return {
    apiBaseUrl: "http://transfers.test/api",
    accountAddress: "GPAYEE",
    now: () => new Date(TIME),
    sign,
  };
}

function serverAnswers(status: number): jest.SpyInstance {
  return jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => new Response(undefined, { status }));
}

describe("cancelInvoice", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("sends the request the payee has signed", async () => {
    const fetchMock = serverAnswers(HTTP_NO_CONTENT);
    const sign = jest.fn(async () => "signature");
    await expect(cancelInvoice(canceller(sign), "invoice-1")).resolves.toBe(
      "cancelled",
    );
    expect(sign).toHaveBeenCalledWith(
      `invoice-cancel\ninvoice-1\nGPAYEE\n${TIME}`,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "http://transfers.test/api/invoices/invoice-1/cancel",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          accountAddress: "GPAYEE",
          time: TIME,
          signature: "signature",
        }),
      }),
    );
  });

  it.each([
    [HTTP_CONFLICT, "beingPaid"],
    [HTTP_UNAVAILABLE, "failed"],
  ])("reads the answer %s as %s", async (status, result) => {
    serverAnswers(status);
    await expect(
      cancelInvoice(canceller(async () => "signature"), "invoice-1"),
    ).resolves.toBe(result);
  });

  it("asks the server nothing without a signature", async () => {
    const fetchMock = serverAnswers(HTTP_NO_CONTENT);
    await expect(
      cancelInvoice(canceller(rejectInWallet), "invoice-1"),
    ).resolves.toBe("notSigned");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
