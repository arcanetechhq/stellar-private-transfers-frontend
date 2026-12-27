import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { invoicePaymentBindingMessage } from "@arcanetech/privacy-sdk-stellar";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import {
  rememberInvoicePayerBinding,
  type InvoicePayerBinding,
} from "./invoice-payer-binding-store";

function requiredArtifact(value: string | undefined, label: string): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) {
    throw new Error(`Invoice payment is missing ${label}.`);
  }
  return trimmed;
}

function passageInputFromPrepared(input: {
  owner: string;
  prepared: StellarPreparedOperation;
}): {
  owner: string;
  publicSignals: string;
  zkConfigNonce?: bigint;
  ciphertextHex?: string;
} {
  const artifacts = input.prepared.transactArtifacts;
  return {
    owner: input.owner.trim(),
    publicSignals: requiredArtifact(artifacts?.publicHex, "public signals"),
    ...(artifacts?.zkConfigNonce === undefined
      ? {}
      : { zkConfigNonce: artifacts.zkConfigNonce }),
    ...(artifacts?.ciphertextHex
      ? { ciphertextHex: artifacts.ciphertextHex }
      : {}),
  };
}

function bindingFromPrepared(input: {
  prepared: StellarPreparedOperation;
  passageId: string;
  payerPrivateAddress: string;
  message: string;
  signature: string;
  owner: string;
  publicSignals: string;
}): InvoicePayerBinding {
  const artifacts = input.prepared.transactArtifacts;
  return {
    passageId: input.passageId,
    payerPrivateAddress: input.payerPrivateAddress,
    payerBindingMessage: input.message,
    payerBindingSignature: input.signature,
    publicSignals: input.publicSignals,
    owner: input.owner,
    ...(artifacts?.commitmentHex
      ? { commitment: artifacts.commitmentHex }
      : {}),
    ...(artifacts?.ciphertextHex
      ? { ciphertextHex: artifacts.ciphertextHex }
      : {}),
    ...(artifacts?.zkConfigNonce === undefined
      ? {}
      : { zkConfigNonce: artifacts.zkConfigNonce.toString() }),
  };
}

export async function bindInvoicePaymentFromPrepared(input: {
  invoiceId: string;
  owner: string;
  prepared: StellarPreparedOperation;
  spendScalarHex: string;
  payerPrivateAddress: string;
}): Promise<InvoicePayerBinding> {
  const passageInput = passageInputFromPrepared({
    owner: input.owner,
    prepared: input.prepared,
  });
  const client = getPrivacySdkClientOrThrow();
  const passageId = client.deriveKytPassageId(passageInput);
  const payerPrivateAddress = input.payerPrivateAddress.trim();
  const message = invoicePaymentBindingMessage({
    invoiceId: input.invoiceId,
    passageId,
    privateAddress: payerPrivateAddress,
  });
  const signature = await client.signPrivateAddressMessage({
    spendScalarHex: input.spendScalarHex,
    message,
  });
  const binding = bindingFromPrepared({
    prepared: input.prepared,
    passageId,
    payerPrivateAddress,
    message,
    signature,
    owner: passageInput.owner,
    publicSignals: passageInput.publicSignals,
  });
  rememberInvoicePayerBinding({ invoiceId: input.invoiceId, binding });
  return binding;
}
