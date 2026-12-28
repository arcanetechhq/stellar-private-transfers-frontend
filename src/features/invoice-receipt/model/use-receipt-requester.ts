import { signInvoiceMessage } from "@/entities/invoice";
import { selectWalletPublicKey } from "@/entities/wallet";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { useAppSelector } from "@/store";
import type { ReceiptRequester } from "./request-receipt";

export function useReceiptRequester(): ReceiptRequester {
  const accountAddress =
    useAppSelector(selectWalletPublicKey)?.trim() ?? "";
  return {
    apiBaseUrl: getRequiredApiBaseUrl(),
    accountAddress,
    now: () => new Date(),
    sign: (message) => signInvoiceMessage({ message, accountAddress }),
  };
}
