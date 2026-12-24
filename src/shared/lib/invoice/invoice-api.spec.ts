import {
  getInvoice,
  invoiceCreateProofMessage,
  postInvoice,
  type InvoiceFetch,
} from "./invoice-api";

const HTTP_CREATED = 201;
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const HTTP_SUCCESS_MIN = 200;
const HTTP_REDIRECT_MIN = 300;
const API_BASE = "https://transfers.example";
const INVOICE_ID = "abc123invoice";
const ACCOUNT = "GPAYEEACCOUNT";
const ASSET = "CASSET";
const AMOUNT = "40";
const DESCRIPTION = "Coffee and a croissant";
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

async function expectCreatePostsSignedFieldsAndReturnsId(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_CREATED,
    body: JSON.stringify({ invoiceId: INVOICE_ID }),
  });

  const created = await postInvoice({
    apiBaseUrl: API_BASE,
    accountAddress: ACCOUNT,
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
    time: TIME,
    signature: SIGNATURE,
    fetchInvoice: captured.fetchInvoice,
  });

  expect(created).toEqual({ invoiceId: INVOICE_ID });
  expect(captured.requests).toHaveLength(1);
  const [request] = captured.requests;
  expect(request.method).toBe("POST");
  expect(request.url).toBe(`${API_BASE}/invoices`);
  expect(request.body).toEqual({
    accountAddress: ACCOUNT,
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
    time: TIME,
    signature: SIGNATURE,
  });
}

async function expectCreateErrorsWhenServerRefuses(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_NOT_FOUND,
    body: "",
  });

  await expect(
    postInvoice({
      apiBaseUrl: API_BASE,
      accountAddress: ACCOUNT,
      asset: ASSET,
      amount: AMOUNT,
      description: DESCRIPTION,
      addressReveal: true,
      time: TIME,
      signature: SIGNATURE,
      fetchInvoice: captured.fetchInvoice,
    }),
  ).rejects.toThrow();
}

async function expectReadReturnsTheThreeFieldsAndNoAccount(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_OK,
    body: JSON.stringify({
      asset: ASSET,
      amount: AMOUNT,
      description: DESCRIPTION,
    }),
  });

  const read = await getInvoice({
    apiBaseUrl: API_BASE,
    invoiceId: INVOICE_ID,
    fetchInvoice: captured.fetchInvoice,
  });

  expect(read).toEqual({
    known: true,
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
  });
  expect(captured.requests).toHaveLength(1);
  const [request] = captured.requests;
  expect(request.method).toBe("GET");
  expect(request.url).toBe(`${API_BASE}/invoices/${INVOICE_ID}`);
  expect(request.body).toBeUndefined();
}

async function expectReadKeepsEmptyDescription(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_OK,
    body: JSON.stringify({
      asset: ASSET,
      amount: AMOUNT,
      description: "",
    }),
  });

  const read = await getInvoice({
    apiBaseUrl: API_BASE,
    invoiceId: INVOICE_ID,
    fetchInvoice: captured.fetchInvoice,
  });

  expect(read).toEqual({
    known: true,
    asset: ASSET,
    amount: AMOUNT,
    description: "",
    addressReveal: true,
  });
}

async function expectUnknownInvoiceReadsAsNotKnown(): Promise<void> {
  const captured = captureFetch({ status: HTTP_NOT_FOUND, body: "" });

  const read = await getInvoice({
    apiBaseUrl: API_BASE,
    invoiceId: INVOICE_ID,
    fetchInvoice: captured.fetchInvoice,
  });

  expect(read).toEqual({ known: false });
}

function expectProofMessageOrdersTheFields(): void {
  const message = invoiceCreateProofMessage({
    accountAddress: ACCOUNT,
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
    time: TIME,
  });

  expect(message).toBe(
    ["invoice", ACCOUNT, ASSET, AMOUNT, DESCRIPTION, "reveal", TIME].join("\n"),
  );
}

describe("Seam: invoice http", () => {
  it(
    "posts the signed fields on create and returns the invoice id",
    expectCreatePostsSignedFieldsAndReturnsId,
  );
  it(
    "throws when the server refuses the create",
    expectCreateErrorsWhenServerRefuses,
  );
  it(
    "reads the asset, amount and description with no account",
    expectReadReturnsTheThreeFieldsAndNoAccount,
  );
  it("keeps an empty description on read", expectReadKeepsEmptyDescription);
  it(
    "reads an unknown invoice id as not-known",
    expectUnknownInvoiceReadsAsNotKnown,
  );
  it(
    "signs the invoice tag, the account, the asset, the amount, the description and the time",
    expectProofMessageOrdersTheFields,
  );
});
