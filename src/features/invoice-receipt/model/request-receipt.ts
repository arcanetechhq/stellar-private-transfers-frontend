import {
  type AccountProof,
  fetchInvoiceReceipt,
  findInvoiceReceiptByNote,
  type InvoiceReceipt,
  invoiceReceiptProofMessage,
  receiptByNoteProofMessage,
} from "@/entities/invoice";

export type ReceiptRequester = {
  apiBaseUrl: string;
  accountAddress: string;
  now: () => Date;
  sign: (message: string) => Promise<string>;
};

async function accountProof(
  requester: ReceiptRequester,
  message: (proof: { accountAddress: string; time: string }) => string,
): Promise<AccountProof> {
  const { accountAddress } = requester;
  const time = requester.now().toISOString();
  const signature = await requester.sign(message({ accountAddress, time }));
  return { accountAddress, time, signature };
}

// NOTE: The operation id made for the payment already proves the payer, so the wallet signs only when this browser does not have it.
export async function requestReceipt(
  requester: ReceiptRequester,
  asked: { invoiceId: string; operationId?: string },
): Promise<InvoiceReceipt | undefined> {
  const { invoiceId, operationId } = asked;
  const { apiBaseUrl } = requester;
  if (operationId) {
    const receipt = await fetchInvoiceReceipt({
      apiBaseUrl,
      invoiceId,
      proof: { operationId },
    });
    if (receipt) {
      return receipt;
    }
  }
  if (!requester.accountAddress) {
    return undefined;
  }
  return fetchInvoiceReceipt({
    apiBaseUrl,
    invoiceId,
    proof: await accountProof(requester, (proof) =>
      invoiceReceiptProofMessage({ invoiceId, ...proof }),
    ),
  });
}

export async function requestReceiptByNote(
  requester: ReceiptRequester,
  noteCommitment: string,
): Promise<InvoiceReceipt | undefined> {
  const commitment = noteCommitment.trim().toLowerCase().replace(/^0x/u, "");
  return findInvoiceReceiptByNote({
    apiBaseUrl: requester.apiBaseUrl,
    commitment,
    proof: await accountProof(requester, (proof) =>
      receiptByNoteProofMessage({ commitment, ...proof }),
    ),
  });
}
