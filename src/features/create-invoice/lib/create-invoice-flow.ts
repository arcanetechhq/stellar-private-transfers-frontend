import {
  invoiceSealedProofMessage,
  invoiceShareUrl,
  postInvoice as defaultPostInvoice,
  type SealedTerms,
  sealTerms,
} from "@/entities/invoice";
import { isExactAmount } from "@/shared/lib/stellar/stroops";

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
  sealed: SealedTerms;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
  signature: string;
  ownerKey?: string | undefined;
}) => Promise<{ invoiceId: string }>;

export type SealOwnerKey = (input: {
  accountAddress: string;
  key: string;
  amountHash: string;
}) => Promise<string>;

export type CreateInvoiceResult = {
  invoiceId: string;
  key: string;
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

const PAYABLE_DECIMAL = /^\d+(\.\d{1,7})?$/;

// NOTE: The server cannot read a sealed amount, so an amount that nobody can pay has to be refused here.
function amountIsPayable(amount: string): boolean {
  return PAYABLE_DECIMAL.test(amount) && isExactAmount(amount);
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
  sealKey?: SealOwnerKey;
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
  if (!amountIsPayable(draft.amount)) {
    throw new CreateInvoiceError("non-positive-amount");
  }

  const time = input.now().toISOString();
  const { key, sealed } = await sealTerms({ ...draft, accountAddress });
  const ownerKey = await input.sealKey?.({
    accountAddress,
    key,
    amountHash: sealed.amountHash,
  });
  const message = invoiceSealedProofMessage({
    accountAddress,
    asset: draft.asset,
    ...sealed,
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
      sealed,
      addressReveal: draft.addressReveal,
      expiresInDays: draft.expiresInDays,
      time,
      signature,
      ownerKey,
    });
    return {
      invoiceId,
      key,
      shareUrl: invoiceShareUrl({ origin: input.appOrigin, invoiceId, key }),
    };
  } catch (error) {
    throw new CreateInvoiceError(
      "server-refused",
      error instanceof Error ? error.message : undefined,
    );
  }
}
