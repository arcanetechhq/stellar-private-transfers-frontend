import { watchDirectSubmission } from "./direct-submission.js";
import { operationOutcome } from "./operation-outcome.js";
import type {
  NewPrivateOperation,
  PendingPrivateOperation,
  ProtocolRelayPorts,
  SubmitPrivateOperationResult,
} from "./types.js";

type Submission = {
  ports: ProtocolRelayPorts;
  operation: NewPrivateOperation;
};

function watchRelaySubmission(relayApi: ProtocolRelayPorts["relayApi"]): {
  ports: Pick<ProtocolRelayPorts, "relayApi">;
  isAccepted: () => boolean;
} {
  let isAccepted = false;
  if (!relayApi) {
    return { ports: {}, isAccepted: () => isAccepted };
  }
  return {
    isAccepted: () => isAccepted,
    ports: {
      relayApi: {
        ...relayApi,
        createRequest: async (relayPackage) => {
          const accepted = await relayApi.createRequest(relayPackage);
          isAccepted = true;
          return accepted;
        },
      },
    },
  };
}

function isUnclear(operation: PendingPrivateOperation): boolean {
  const { kind } = operationOutcome(operation);
  return kind === "waiting" || kind === "unknown";
}

// NOTE: An error is not always a failure. The connection can break after the relay or the network took the operation, and then nobody knows the outcome yet.
export async function submitWithKnownOutcome(
  input: Submission & {
    submit: (submission: Submission) => Promise<SubmitPrivateOperationResult>;
    unknownOutcome: () => Error;
  },
): Promise<SubmitPrivateOperationResult> {
  const { operation, ports } = input;
  const direct = watchDirectSubmission(ports.submitDirect);
  const relay = watchRelaySubmission(ports.relayApi);
  let result: SubmitPrivateOperationResult;
  try {
    result = await input.submit({
      ports: { ...ports, ...relay.ports, submitDirect: direct.submitDirect },
      operation,
    });
  } catch (error) {
    if (direct.mayBeSent() || relay.isAccepted()) {
      console.error("The outcome of the operation is unknown:", error);
      throw input.unknownOutcome();
    }
    throw error;
  }
  if (isUnclear(result.operation)) {
    throw input.unknownOutcome();
  }
  return result;
}
