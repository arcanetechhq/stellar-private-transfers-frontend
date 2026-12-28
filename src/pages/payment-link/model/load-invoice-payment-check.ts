import { assetLegToTokenAddress } from "@arcanetech/privacy-sdk-stellar";
import { getInvoice } from "@/shared/lib/invoice/invoice-api";
import {
  checkInvoicePayment,
  type InvoicePaymentCheck,
  type OpenedPaymentNote,
} from "@/shared/lib/invoice/invoice-payment-check";
import {
  PRIVATE_NOTE_KIND,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import {
  getRequiredApiBaseUrl,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";

type DecryptedPaymentNote = {
  value: string;
  assetHi: string;
  assetLo: string;
  recomputedCommitment: string;
};

async function orUndefined<T>(load: () => Promise<T>): Promise<T | undefined> {
  try {
    return await load();
  } catch {
    return undefined;
  }
}

function openedPaymentNote(note: DecryptedPaymentNote): OpenedPaymentNote {
  return {
    asset: assetLegToTokenAddress(note.assetHi, note.assetLo),
    value: note.value,
    recomputedCommitment: note.recomputedCommitment,
  };
}

export async function loadInvoicePaymentCheck(input: {
  read: PrivatePaymentLinkRead;
  walletAddress: string;
  decrypted: DecryptedPaymentNote | undefined;
}): Promise<InvoicePaymentCheck> {
  const { read, decrypted } = input;
  if (!read.known || read.kind !== PRIVATE_NOTE_KIND || !decrypted) {
    return { status: "unchecked" };
  }
  const { invoiceId, transactionId } = read;
  if (!invoiceId || !transactionId) {
    return { status: "unchecked" };
  }
  const [transaction, invoice] = await Promise.all([
    orUndefined(() =>
      getPrivacySdkClientOrThrow().getTransactionDetails(transactionId),
    ),
    orUndefined(() =>
      getInvoice({ apiBaseUrl: getRequiredApiBaseUrl(), invoiceId }),
    ),
  ]);
  const check = await orUndefined(async () =>
    checkInvoicePayment({
      walletAddress: input.walletAddress,
      poolContract: getRequiredPrivacyPoolContractId(),
      linkCommitment: read.commitment,
      note: openedPaymentNote(decrypted),
      transaction,
      invoice,
    }),
  );
  return check ?? { status: "unchecked" };
}
