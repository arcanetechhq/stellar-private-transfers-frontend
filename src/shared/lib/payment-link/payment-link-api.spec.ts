import {
  paymentLinkProofMessage,
  postEscrowPaymentLink,
  postPrivatePaymentLink,
  postPrivatePaymentLinkRead,
} from "./payment-link-api";

const HTTP_CREATED = 201;
const HTTP_OK = 200;
const HTTP_UNKNOWN = 404;
const HTTP_SUCCESS_MIN = 200;
const HTTP_REDIRECT_MIN = 300;
const API_BASE = "https://transfers.example";
const LINK_ID = "abc123link";
const ACCOUNT = "GACCOUNT";
const PRIVATE_ADDRESS = "stpl1owner";
const TIME = "2026-12-17T12:00:00.000Z";
const SEALED = {
  encryptedData: "aabb",
  ephemeralX: "ex",
  ephemeralY: "ey",
  commitment: "cc",
};

type CapturedRequest = {
  url: string;
  body: unknown;
};

function captureFetch(response: { status: number; body: string }): {
  fetchPaymentLink: (
    url: string,
    init: { body: string },
  ) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>;
  requests: CapturedRequest[];
} {
  const requests: CapturedRequest[] = [];
  return {
    requests,
    fetchPaymentLink: async (url, init) => {
      requests.push({ url, body: JSON.parse(init.body) as unknown });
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

describe("Seam: private payment link http", () => {
  it("posts only the sealed private note and returns the link id", expectCreatePostsSealedNote);
  it(
    "posts an escrow note as the nonce and the transaction id",
    expectCreatePostsEscrowNote,
  );
  it("reads an unknown link as an empty result", expectUnknownReadIsEmpty);
  it("keeps the opened note out of a successful read", expectReadDropsOpenedNote);
  it(
    "reads an escrow note as the nonce and the transaction id",
    expectEscrowReadKeepsAddressesOut,
  );
  it(
    "signs the payment link, the link id, the private address, the account address, and the time",
    expectProofMessage,
  );
});

async function expectCreatePostsSealedNote(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_CREATED,
    body: JSON.stringify({ linkId: LINK_ID }),
  });
  const created = await postPrivatePaymentLink({
    apiBaseUrl: API_BASE,
    accountAddress: ACCOUNT,
    ...SEALED,
    fetchPaymentLink: captured.fetchPaymentLink,
  });
  expect(created).toEqual({ linkId: LINK_ID });
  expect(captured.requests).toEqual([
    {
      url: `${API_BASE}/api/payment-links`,
      body: { accountAddress: ACCOUNT, ...SEALED },
    },
  ]);
}

async function expectCreatePostsEscrowNote(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_CREATED,
    body: JSON.stringify({ linkId: LINK_ID }),
  });
  const created = await postEscrowPaymentLink({
    apiBaseUrl: API_BASE,
    accountAddress: ACCOUNT,
    nonce: "4",
    transactionId: "tx-escrow",
    fetchPaymentLink: captured.fetchPaymentLink,
  });
  expect(created).toEqual({ linkId: LINK_ID });
  expect(captured.requests).toEqual([
    {
      url: `${API_BASE}/api/payment-links`,
      body: {
        accountAddress: ACCOUNT,
        nonce: "4",
        transactionId: "tx-escrow",
      },
    },
  ]);
  expect(JSON.stringify(captured.requests[0]?.body)).not.toContain(PRIVATE_ADDRESS);
}

async function expectUnknownReadIsEmpty(): Promise<void> {
  const captured = captureFetch({ status: HTTP_UNKNOWN, body: "" });
  const read = await postPrivatePaymentLinkRead({
    apiBaseUrl: API_BASE,
    linkId: LINK_ID,
    accountAddress: ACCOUNT,
    privateAddress: PRIVATE_ADDRESS,
    signature: "c2ln",
    time: TIME,
    fetchPaymentLink: captured.fetchPaymentLink,
  });
  expect(read).toEqual({ known: false });
  expect(captured.requests[0]?.url).toBe(
    `${API_BASE}/api/payment-links/${LINK_ID}`,
  );
}

async function expectReadDropsOpenedNote(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_OK,
    body: JSON.stringify({
      kind: "private note",
      ...SEALED,
      accountAddress: ACCOUNT,
      privateAddress: PRIVATE_ADDRESS,
      openedSecret: "secret",
      nullifier: "null",
      value: "1",
    }),
  });
  const read = await postPrivatePaymentLinkRead({
    apiBaseUrl: API_BASE,
    linkId: LINK_ID,
    accountAddress: ACCOUNT,
    privateAddress: PRIVATE_ADDRESS,
    signature: "c2ln",
    time: TIME,
    fetchPaymentLink: captured.fetchPaymentLink,
  });
  expect(read).toEqual({ known: true, kind: "private note", ...SEALED });
}

async function expectEscrowReadKeepsAddressesOut(): Promise<void> {
  const captured = captureFetch({
    status: HTTP_OK,
    body: JSON.stringify({
      kind: "escrow note",
      nonce: "4",
      transactionId: "tx-escrow",
      accountAddress: ACCOUNT,
      privateAddress: PRIVATE_ADDRESS,
      openedSecret: "secret",
    }),
  });
  const read = await postPrivatePaymentLinkRead({
    apiBaseUrl: API_BASE,
    linkId: LINK_ID,
    accountAddress: ACCOUNT,
    privateAddress: PRIVATE_ADDRESS,
    signature: "c2ln",
    time: TIME,
    fetchPaymentLink: captured.fetchPaymentLink,
  });
  expect(read).toEqual({
    known: true,
    kind: "escrow note",
    nonce: "4",
    transactionId: "tx-escrow",
  });
}

function expectProofMessage(): void {
  expect(
    paymentLinkProofMessage({
      linkId: LINK_ID,
      privateAddress: PRIVATE_ADDRESS,
      accountAddress: ACCOUNT,
      time: TIME,
    }),
  ).toBe(`payment link\n${LINK_ID}\n${PRIVATE_ADDRESS}\n${ACCOUNT}\n${TIME}`);
}
