import type { AppDispatch } from "@/store";
import { addTransaction, buildUserTransaction } from "@/entities/transaction";
import { createLocalPendingPrivateOperationStore } from "@/entities/pending-private-operation";
import { bindProtocolRelayPorts } from "@/shared/lib/protocol-relay/bind-protocol-relay-ports";
import { readDirectSubmitter } from "@/shared/lib/protocol-relay/direct-submitter-registry";
import { persistIfCurrentWallet } from "@/shared/lib/protocol-relay/persist-if-current-wallet";
import type {
  PendingPrivateOperation,
  ProtocolRelayPorts,
  SafeDisplayMetadata,
} from "./types.js";

function transactionTypeFor(
  kind: SafeDisplayMetadata["kind"],
): "sent" | "withdrawal" | "deposit" {
  if (kind === "withdraw") {
    return "withdrawal";
  }
  if (kind === "deposit") {
    return "deposit";
  }
  return "sent";
}

export function createAppRelayPorts(input: {
  dispatch: AppDispatch;
  submitDirect: ProtocolRelayPorts["submitDirect"];
}): ProtocolRelayPorts {
  return bindProtocolRelayPorts({
    store: createLocalPendingPrivateOperationStore(),
    submitDirect: input.submitDirect,
    async drainDeliveries() {
      return;
    },
    persistUserTransaction(parameters) {
      persistIfCurrentWallet(parameters.operation.walletPublicKey, () => {
        input.dispatch(
          addTransaction(
            buildUserTransaction({
              txId: parameters.txId,
              type: transactionTypeFor(parameters.operation.display.kind),
              assetId: parameters.operation.display.assetId,
              amount: parameters.operation.display.amountDisplay,
              counterparty: parameters.operation.display.counterparty,
              senderPrivateAddress:
                parameters.operation.display.senderPrivateAddress,
            }),
          ),
        );
      });
    },
  });
}

export function createResumeRelayPorts(dispatch: AppDispatch): ProtocolRelayPorts {
  return createAppRelayPorts({
    dispatch,
    async submitDirect(operation: PendingPrivateOperation) {
      const submitter = readDirectSubmitter(operation.id);
      if (!submitter) {
        throw new Error("Direct submission fallback is unavailable after reload.");
      }
      return submitter(operation);
    },
  });
}
