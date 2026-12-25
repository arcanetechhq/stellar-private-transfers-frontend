import {
  createInvoiceFlow,
  CreateInvoiceError,
  type PostInvoice,
  type SignInvoiceCreate,
} from "./create-invoice-flow";

const ACCOUNT = "GPAYEEACCOUNTGPAYEEACCOUNTGPAYEEACCOUNTGPAYEEACCOUNT0001";
const ASSET = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const AMOUNT = "40";
const DESCRIPTION = "Coffee and a croissant";
const NOW = new Date("2026-12-17T12:00:00.000Z");
const INVOICE_ID = "abc123invoice-id";
const SIGNATURE = "ZmFrZS1zaWc=";
const APP_ORIGIN = "https://pay.example";
const API_BASE_URL = "https://transfers.example";
const EXPIRES_IN_DAYS = 7;

type RecordedPost = {
  accountAddress: string;
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
  signature: string;
  apiBaseUrl: string;
};

type RecordedSign = { message: string; accountAddress: string };

function fakeSign(): {
  sign: SignInvoiceCreate;
  calls: RecordedSign[];
} {
  const calls: RecordedSign[] = [];
  return {
    calls,
    sign: async ({ message, accountAddress }) => {
      calls.push({ message, accountAddress });
      return SIGNATURE;
    },
  };
}

function fakePostInvoice(): {
  post: PostInvoice;
  calls: RecordedPost[];
} {
  const calls: RecordedPost[] = [];
  return {
    calls,
    post: async (input) => {
      calls.push(input);
      return { invoiceId: INVOICE_ID };
    },
  };
}

const refuseEveryPost: PostInvoice = () =>
  Promise.reject(new Error("The invoice was not created."));

async function expectConnectedAccountCreatesAnInvoiceAndShareLink(): Promise<
  void
> {
  const signing = fakeSign();
  const posting = fakePostInvoice();

  const result = await createInvoiceFlow({
    accountAddress: ACCOUNT,
    draft: {
      asset: ASSET,
      amount: AMOUNT,
      description: DESCRIPTION,
      addressReveal: true,
      expiresInDays: EXPIRES_IN_DAYS,
    },
    now: () => NOW,
    apiBaseUrl: API_BASE_URL,
    appOrigin: APP_ORIGIN,
    sign: signing.sign,
    postInvoice: posting.post,
  });

  expect(result.invoiceId).toBe(INVOICE_ID);
  expect(result.shareUrl).toBe(`${APP_ORIGIN}/pay/${INVOICE_ID}`);
  expect(result.shareUrl).not.toContain(ACCOUNT);
  expect(result.shareUrl).not.toContain(ASSET);
  expect(result.shareUrl).not.toContain(AMOUNT);
  expect(result.shareUrl).not.toContain(DESCRIPTION);

  expect(posting.calls).toHaveLength(1);
  expect(posting.calls[0]).toEqual({
    apiBaseUrl: API_BASE_URL,
    accountAddress: ACCOUNT,
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
    expiresInDays: EXPIRES_IN_DAYS,
    time: NOW.toISOString(),
    signature: SIGNATURE,
  });
  expect(signing.calls).toHaveLength(1);
  expect(signing.calls[0].accountAddress).toBe(ACCOUNT);
}

async function expectEmptyDescriptionIsAccepted(): Promise<void> {
  const signing = fakeSign();
  const posting = fakePostInvoice();

  const result = await createInvoiceFlow({
    accountAddress: ACCOUNT,
    draft: {
      asset: ASSET,
      amount: AMOUNT,
      description: "",
      addressReveal: true,
      expiresInDays: EXPIRES_IN_DAYS,
    },
    now: () => NOW,
    apiBaseUrl: API_BASE_URL,
    appOrigin: APP_ORIGIN,
    sign: signing.sign,
    postInvoice: posting.post,
  });

  expect(result.invoiceId).toBe(INVOICE_ID);
  expect(posting.calls[0].description).toBe("");
}

async function expectAnUnconnectedAccountCannotCreate(): Promise<void> {
  const signing = fakeSign();
  const posting = fakePostInvoice();

  await expect(
    createInvoiceFlow({
      accountAddress: undefined,
      draft: {
      asset: ASSET,
      amount: AMOUNT,
      description: DESCRIPTION,
      addressReveal: true,
      expiresInDays: EXPIRES_IN_DAYS,
    },
      now: () => NOW,
      apiBaseUrl: API_BASE_URL,
      appOrigin: APP_ORIGIN,
      sign: signing.sign,
      postInvoice: posting.post,
    }),
  ).rejects.toBeInstanceOf(CreateInvoiceError);

  expect(posting.calls).toHaveLength(0);
  expect(signing.calls).toHaveLength(0);
}

async function expectANonPositiveAmountIsRefusedWithoutASignature(): Promise<void> {
  const signing = fakeSign();
  const posting = fakePostInvoice();

  for (const amount of ["0", "-1", "", "abc"]) {
    await expect(
      createInvoiceFlow({
        accountAddress: ACCOUNT,
        draft: {
          asset: ASSET,
          amount,
          description: DESCRIPTION,
          addressReveal: true,
          expiresInDays: EXPIRES_IN_DAYS,
        },
        now: () => NOW,
        apiBaseUrl: API_BASE_URL,
        appOrigin: APP_ORIGIN,
        sign: signing.sign,
        postInvoice: posting.post,
      }),
    ).rejects.toBeInstanceOf(CreateInvoiceError);
  }

  expect(signing.calls).toHaveLength(0);
  expect(posting.calls).toHaveLength(0);
}

async function expectAMissingAssetIsRefusedWithoutASignature(): Promise<void> {
  const signing = fakeSign();
  const posting = fakePostInvoice();

  await expect(
    createInvoiceFlow({
      accountAddress: ACCOUNT,
      draft: {
        asset: "",
        amount: AMOUNT,
        description: DESCRIPTION,
        addressReveal: true,
        expiresInDays: EXPIRES_IN_DAYS,
      },
      now: () => NOW,
      apiBaseUrl: API_BASE_URL,
      appOrigin: APP_ORIGIN,
      sign: signing.sign,
      postInvoice: posting.post,
    }),
  ).rejects.toBeInstanceOf(CreateInvoiceError);

  expect(signing.calls).toHaveLength(0);
  expect(posting.calls).toHaveLength(0);
}

async function expectAServerRefusalSurfaces(): Promise<void> {
  const signing = fakeSign();

  await expect(
    createInvoiceFlow({
      accountAddress: ACCOUNT,
      draft: {
      asset: ASSET,
      amount: AMOUNT,
      description: DESCRIPTION,
      addressReveal: true,
      expiresInDays: EXPIRES_IN_DAYS,
    },
      now: () => NOW,
      apiBaseUrl: API_BASE_URL,
      appOrigin: APP_ORIGIN,
      sign: signing.sign,
      postInvoice: refuseEveryPost,
    }),
  ).rejects.toBeInstanceOf(CreateInvoiceError);

  expect(signing.calls).toHaveLength(1);
}

describe("createInvoiceFlow", () => {
  it(
    "creates an invoice and a share link carrying only the invoice id",
    expectConnectedAccountCreatesAnInvoiceAndShareLink,
  );
  it(
    "accepts an empty description",
    expectEmptyDescriptionIsAccepted,
  );
  it(
    "refuses to create for an account that is not connected",
    expectAnUnconnectedAccountCannotCreate,
  );
  it(
    "refuses a non-positive amount without asking the wallet to sign",
    expectANonPositiveAmountIsRefusedWithoutASignature,
  );
  it(
    "refuses a missing asset without asking the wallet to sign",
    expectAMissingAssetIsRefusedWithoutASignature,
  );
  it(
    "surfaces a server refusal as a create error",
    expectAServerRefusalSurfaces,
  );
});
