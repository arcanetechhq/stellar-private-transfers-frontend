import {
  getInvoicePayeeAccount,
  invoicePayeeAccountProofMessage,
} from "@/shared/lib/invoice/invoice-api";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { signPayeeAccountWithWallet } from "./sign-payee-account";

export async function fetchPayeeAccountForInvoice(input: {
  invoiceId: string;
  payerAccountAddress: string;
  now: () => Date;
}): Promise<string> {
  const time = input.now().toISOString();
  const message = invoicePayeeAccountProofMessage({
    invoiceId: input.invoiceId,
    accountAddress: input.payerAccountAddress,
    time,
  });
  const signature = await signPayeeAccountWithWallet({
    message,
    accountAddress: input.payerAccountAddress,
  });
  const { accountAddress } = await getInvoicePayeeAccount({
    apiBaseUrl: getRequiredApiBaseUrl(),
    invoiceId: input.invoiceId,
    payerAccountAddress: input.payerAccountAddress,
    time,
    signature,
  });
  return accountAddress;
}
