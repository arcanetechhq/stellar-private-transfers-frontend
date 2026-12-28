import {
  bindInvoicePayment,
  releaseInvoicePayment,
  reserveInvoicePayment,
  signInvoiceMessage,
} from "@/entities/invoice";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { thisClientPaymentRecords } from "../model/payment-records";
import type { SettlementPorts } from "../model/settle-invoice-payment";

const OPERATION_BYTES = 32;
const HEX_RADIX = 16;
const HEX_BYTE_LENGTH = 2;

function newOperationId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(OPERATION_BYTES));
  return Array.from(bytes, (byte) =>
    byte.toString(HEX_RADIX).padStart(HEX_BYTE_LENGTH, "0"),
  ).join("");
}

export function settlementPorts(input: {
  invoiceId: string;
  accountAddress: string;
  submit: SettlementPorts["submit"];
}): SettlementPorts {
  const { invoiceId, accountAddress, submit } = input;
  const call = { apiBaseUrl: getRequiredApiBaseUrl(), invoiceId };
  return {
    newOperationId,
    now: () => new Date(),
    sign: (message) => signInvoiceMessage({ message, accountAddress }),
    remember: (operationId) =>
      thisClientPaymentRecords().remember(invoiceId, { operationId }),
    reserve: (consent) => reserveInvoicePayment({ ...call, ...consent }),
    bind: (binding) => bindInvoicePayment({ ...call, ...binding }),
    release: (operationId) => releaseInvoicePayment({ ...call, operationId }),
    submit,
  };
}
