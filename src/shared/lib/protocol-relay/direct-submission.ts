import {
  forgetWalletSignature,
  hasWalletSigned,
} from "@/shared/lib/privacy-sdk/wallet-signature";
import type { ProtocolRelayPorts } from "./types.js";

const REFUSED_BY_NETWORK = "sending the transaction to the network failed";
const ALREADY_IN_NETWORK = "duplicate";

function isRefusedByNetwork(error: unknown): boolean {
  const message = (
    error instanceof Error ? error.message : String(error)
  ).toLowerCase();
  return (
    message.includes(REFUSED_BY_NETWORK) &&
    !message.includes(ALREADY_IN_NETWORK)
  );
}

// NOTE: The wallet submits a direct operation without the relay. After its signature the transaction may be in the network even when the client sees an error.
export function watchDirectSubmission(
  submitDirect: ProtocolRelayPorts["submitDirect"],
): {
  submitDirect: ProtocolRelayPorts["submitDirect"];
  mayBeSent: () => boolean;
} {
  let isPossiblySent = false;
  return {
    mayBeSent: () => isPossiblySent,
    submitDirect: async (operation) => {
      forgetWalletSignature();
      try {
        const receipt = await submitDirect(operation);
        isPossiblySent = true;
        return receipt;
      } catch (error) {
        isPossiblySent = hasWalletSigned() && !isRefusedByNetwork(error);
        throw error;
      }
    },
  };
}
