import { getInvoice, type SealedTerms } from "@/entities/invoice";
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
const DRAFT = {
  asset: ASSET,
  amount: AMOUNT,
  description: DESCRIPTION,
  addressReveal: true,
  expiresInDays: EXPIRES_IN_DAYS,
};
const HTTP_OK = 200;

type RecordedPost = {
  accountAddress: string;
  asset: string;
  sealed: SealedTerms;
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

function openPosted(
  posted: RecordedPost,
  key: string,
): ReturnType<typeof getInvoice> {
  const { sealed, ...rest } = posted;
  return getInvoice({
    apiBaseUrl: API_BASE_URL,
    invoiceId: INVOICE_ID,
    key,
    fetchInvoice: async () => ({
      ok: true,
      status: HTTP_OK,
      text: async () => JSON.stringify({ ...rest, ...sealed }),
    }),
  });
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
    draft: DRAFT,
    now: () => NOW,
    apiBaseUrl: API_BASE_URL,
    appOrigin: APP_ORIGIN,
    sign: signing.sign,
    postInvoice: posting.post,
  });

  expect(result.invoiceId).toBe(INVOICE_ID);
  expect(result.shareUrl).toBe(
    `${APP_ORIGIN}/pay/${INVOICE_ID}#${result.key}`,
  );
  expect(result.shareUrl).not.toContain(ACCOUNT);
  expect(result.shareUrl).not.toContain(ASSET);
  expect(result.shareUrl).not.toContain(AMOUNT);
  expect(result.shareUrl).not.toContain(DESCRIPTION);

  expect(posting.calls).toHaveLength(1);
  expect(posting.calls[0]).toEqual({
    apiBaseUrl: API_BASE_URL,
    accountAddress: ACCOUNT,
    asset: ASSET,
    sealed: posting.calls[0].sealed,
    addressReveal: true,
    expiresInDays: EXPIRES_IN_DAYS,
    time: NOW.toISOString(),
    signature: SIGNATURE,
  });
  const sent = JSON.stringify(posting.calls[0]) + signing.calls[0].message;
  expect(sent).not.toContain(DESCRIPTION);
  expect(sent).not.toContain(result.key);
  expect(signing.calls[0].message).toContain(
    posting.calls[0].sealed.amountHash,
  );
  await expect(openPosted(posting.calls[0], result.key)).resolves.toMatchObject(
    { known: true, amount: AMOUNT, description: DESCRIPTION },
  );
  expect(signing.calls).toHaveLength(1);
  expect(signing.calls[0].accountAddress).toBe(ACCOUNT);
}

async function expectEmptyDescriptionIsAccepted(): Promise<void> {
  const signing = fakeSign();
  const posting = fakePostInvoice();

  const result = await createInvoiceFlow({
    accountAddress: ACCOUNT,
    draft: { ...DRAFT, description: "" },
    now: () => NOW,
    apiBaseUrl: API_BASE_URL,
    appOrigin: APP_ORIGIN,
    sign: signing.sign,
    postInvoice: posting.post,
  });

  expect(result.invoiceId).toBe(INVOICE_ID);
  await expect(openPosted(posting.calls[0], result.key)).resolves.toMatchObject(
    { known: true, description: "" },
  );
}

async function expectAnUnconnectedAccountCannotCreate(): Promise<void> {
  const signing = fakeSign();
  const posting = fakePostInvoice();

  await expect(
    createInvoiceFlow({
      accountAddress: undefined,
      draft: DRAFT,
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

  for (const amount of [
    "0",
    "-1",
    "",
    "abc",
    "1.23456789",
    "123456789012.1234567",
  ]) {
    await expect(
      createInvoiceFlow({
        accountAddress: ACCOUNT,
        draft: { ...DRAFT, amount },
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
      draft: { ...DRAFT, asset: "" },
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
      draft: DRAFT,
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
  it("sends the link key sealed for the payee", async () => {
    const { sign } = fakeSign();
    const { post, calls } = fakePostInvoice();
    const sealed: string[] = [];

    const created = await createInvoiceFlow({
      accountAddress: ACCOUNT,
      draft: DRAFT,
      now: () => NOW,
      apiBaseUrl: API_BASE_URL,
      appOrigin: APP_ORIGIN,
      sign,
      sealKey: async ({ key }) => {
        sealed.push(key);
        return "sealed-key";
      },
      postInvoice: post,
    });

    expect(sealed).toEqual([created.key]);
    expect(calls[0]).toMatchObject({ ownerKey: "sealed-key" });
  });

  it(
    "sends only sealed terms and puts the key in the link",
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
    "refuses an amount nobody can pay without asking the wallet to sign",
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
