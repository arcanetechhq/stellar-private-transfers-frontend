import { resolveZkConfigNonceFromEnvironment } from "@/shared/lib/privacy-sdk/build-transact-environment.js";
import { submitAndAwaitPrivateOperation } from "./await-relay-settlement.js";
import { registerDirectSubmitter } from "./direct-submitter-registry.js";
import { throwIfRelayUnsuccessful } from "./protocol-relay-client-error.js";
import {
  SUBMISSION_PATH,
  type ProtocolRelayPorts,
  type RelayPackageJson,
  type SafeDisplayMetadata,
} from "./types.js";

const EMPTY_ARTIFACT = "00";

export async function routeSignedEnvelope(input: {
  ports: ProtocolRelayPorts;
  walletPublicKey: string;
  envelope: string;
  poolContractId: string;
  display: SafeDisplayMetadata;
}): Promise<{ txId: string }> {
  const operationId = crypto.randomUUID();
  registerDirectSubmitter(operationId, input.ports.submitDirect);
  const result = await submitAndAwaitPrivateOperation({
    ports: input.ports,
    operation: {
      id: operationId,
      walletPublicKey: input.walletPublicKey,
      submissionPath: SUBMISSION_PATH.relay,
      display: input.display,
      snapshot: { consumedRecordIds: [], outputRecords: [] },
      deliveryOutbox: [],
      relayPackage: signedPackage(input),
    },
  });
  return throwIfRelayUnsuccessful(result);
}

function signedPackage(input: {
  envelope: string;
  poolContractId: string;
}): RelayPackageJson {
  return Object.assign(emptyPackage(input.poolContractId), {
    placementEnvelope: input.envelope,
  });
}

function emptyPackage(poolContractId: string): RelayPackageJson {
  return {
    version: 1,
    poolSelector: poolContractId,
    zkConfigNonce: resolveZkConfigNonceFromEnvironment().toString(),
    proofBytes: EMPTY_ARTIFACT,
    publicSignals: EMPTY_ARTIFACT,
    applicationIdHints: [],
  };
}
