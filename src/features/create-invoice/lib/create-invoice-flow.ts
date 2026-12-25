import {
  invoiceCreateProofMessage,
  postInvoice as defaultPostInvoice,
} from "@/shared/lib/invoice/invoice-api";

export type InvoiceDraft = {
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  expiresInDays: number;
};

export type SignInvoiceCreate = (input: {
  message: string;
  accountAddress: string;
}) => Promise<string>;

export type PostInvoice = (input: {
  apiBaseUrl: string;
  accountAddress: string;
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
  signature: string;
}) => Promise<{ invoiceId: string }>;

export type CreateInvoiceResult = {
  invoiceId: string;
  shareUrl: string;
};

export type CreateInvoiceErrorReason =
  | "not-connected"
  | "missing-asset"
  | "non-positive-amount"
  | "server-refused";

export class CreateInvoiceError extends Error {
  readonly reason: CreateInvoiceErrorReason;

  constructor(reason: CreateInvoiceErrorReason, message?: string) {
    super(message ?? reason);
    this.reason = reason;
    this.name = "CreateInvoiceError";
  }
}

const POSITIVE_DECIMAL = /^\d+(\.\d+)?$/;

function amountIsPositive(amount: string): boolean {
  if (!POSITIVE_DECIMAL.test(amount)) {
    return false;
  }
  return Number(amount) > 0;
}

function normalizedDraft(draft: InvoiceDraft): InvoiceDraft {
  return {
    asset: draft.asset.trim(),
    amount: draft.amount.trim(),
    description: draft.description,
    addressReveal: draft.addressReveal,
    expiresInDays: draft.expiresInDays,
  };
}

export async function createInvoiceFlow(input: {
  accountAddress: string | undefined;
  draft: InvoiceDraft;
  now: () => Date;
  apiBaseUrl: string;
  appOrigin: string;
  sign: SignInvoiceCreate;
  postInvoice?: PostInvoice;
}): Promise<CreateInvoiceResult> {
  const accountAddress = input.accountAddress?.trim();
  if (!accountAddress) {
    throw new CreateInvoiceError("not-connected");
  }

  const draft = normalizedDraft(input.draft);
  if (draft.asset.length === 0) {
    throw new CreateInvoiceError("missing-asset");
  }
  if (!amountIsPositive(draft.amount)) {
    throw new CreateInvoiceError("non-positive-amount");
  }

  const time = input.now().toISOString();
  const message = invoiceCreateProofMessage({
    accountAddress,
    asset: draft.asset,
    amount: draft.amount,
    description: draft.description,
    addressReveal: draft.addressReveal,
    expiresInDays: draft.expiresInDays,
    time,
  });
  const signature = await input.sign({ message, accountAddress });
  const post = input.postInvoice ?? defaultPostInvoice;

  try {
    const { invoiceId } = await post({
      apiBaseUrl: input.apiBaseUrl,
      accountAddress,
      asset: draft.asset,
      amount: draft.amount,
      description: draft.description,
      addressReveal: draft.addressReveal,
      expiresInDays: draft.expiresInDays,
      time,
      signature,
    });
    return {
      invoiceId,
      shareUrl: `${input.appOrigin}/pay/${invoiceId}`,
    };
  } catch (error) {
    throw new CreateInvoiceError(
      "server-refused",
      error instanceof Error ? error.message : undefined,
    );
  }
}
