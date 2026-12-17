import {
  getInvoicePayeeAccount,
  invoicePayeeAccountProofMessage,
  type InvoiceFetch,
} from "./invoice-api";

const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const HTTP_SUCCESS_MIN = 200;
const HTTP_REDIRECT_MIN = 300;
const API_BASE = "https://transfers.example";
const INVOICE_ID = "abc123invoice";
const PAYEE_ACCOUNT = "GPAYEEACCOUNTADDRESSPAYEEACCOUNTADDRESS1234";
const PAYER_ACCOUNT = "GPAYERACCOUNTADDRESSPAYERACCOUNTADDRESS1234";
const TIME = "2026-12-17T12:00:00.000Z";
const SIGNATURE = "ZmFrZS1zaWc=";

type CapturedRequest = {
  url: string;
  method: string;
  body: unknown;
};

function captureFetch(response: { status: number; body: string }): {
  fetchInvoice: InvoiceFetch;
  requests: CapturedRequest[];
} {
  const requests: CapturedRequest[] = [];
  return {
    requests,
    fetchInvoice: async (url, init) => {
      requests.push({
        url,
        method: init.method,
        body: init.body ? (JSON.parse(init.body) as unknown) : undefined,
      });
      return {
        ok:
          response.status >= HTTP_SUCCESS_MIN &&
          response.status < HTTP_REDIRECT_MIN,
        status: response.status,
        text: async () => response.body,
      };
    },
  };
}

async function expectPayeeAccountPostsTheSignedPayerAndReturnsThePayeeAddress(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_OK,
    body: JSON.stringify({ accountAddress: PAYEE_ACCOUNT }),
  });

  const result = await getInvoicePayeeAccount({
    apiBaseUrl: API_BASE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    time: TIME,
    signature: SIGNATURE,
    fetchInvoice: captured.fetchInvoice,
  });

  expect(result).toEqual({ accountAddress: PAYEE_ACCOUNT });
  expect(captured.requests).toHaveLength(1);
  const [request] = captured.requests;
  expect(request.method).toBe("POST");
  expect(request.url).toBe(
    `${API_BASE}/api/invoices/${INVOICE_ID}/payee-account`,
  );
  expect(request.body).toEqual({
    accountAddress: PAYER_ACCOUNT,
    time: TIME,
    signature: SIGNATURE,
  });
}

async function expectPayeeAccountThrowsWhenServerRefuses(): Promise<void> {
  const captured = captureFetch({ status: HTTP_NOT_FOUND, body: "" });

  await expect(
    getInvoicePayeeAccount({
      apiBaseUrl: API_BASE,
      invoiceId: INVOICE_ID,
      payerAccountAddress: PAYER_ACCOUNT,
      time: TIME,
      signature: SIGNATURE,
      fetchInvoice: captured.fetchInvoice,
    }),
  ).rejects.toThrow();
}

function expectPayeeAccountProofMessageOrdersTheFields(): void {
  const message = invoicePayeeAccountProofMessage({
    invoiceId: INVOICE_ID,
    accountAddress: PAYER_ACCOUNT,
    time: TIME,
  });

  expect(message).toBe(
    ["invoice-payee-account", INVOICE_ID, PAYER_ACCOUNT, TIME].join("\n"),
  );
}

describe("Seam: invoice payee-account http", () => {
  it(
    "posts the payer's signed proof to learn the payee account address",
    expectPayeeAccountPostsTheSignedPayerAndReturnsThePayeeAddress,
  );
  it(
    "throws when the payee-account seam refuses",
    expectPayeeAccountThrowsWhenServerRefuses,
  );
  it(
    "signs the payee-account tag, the invoice id, the payer account and the time",
    expectPayeeAccountProofMessageOrdersTheFields,
  );
});
