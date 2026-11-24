import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { requiredSubmissionMethod } from "@arcanetech/privacy-sdk-stellar/transact";
import { resolveZkConfigNonceFromEnvironment } from "@/shared/lib/privacy-sdk/build-transact-environment.js";
import { deliveryOutboxFromRecords } from "./map-delivery-outbox.js";
import { inspectPreparedRelayPackage } from "./inspect-prepared-relay-package.js";
import { submitAndAwaitPrivateOperation } from "./await-relay-settlement.js";
import { throwIfRelayUnsuccessful } from "./protocol-relay-client-error.js";
import { registerDirectSubmitter } from "./direct-submitter-registry.js";
import type {
  ProtocolRelayPorts,
  RelayPackageJson,
  SafeDisplayMetadata,
} from "./types.js";

function attachPlacementEnvelope(
  relayPackage: RelayPackageJson,
  envelope: string | undefined,
): RelayPackageJson {
  if (!envelope) {
    return relayPackage;
  }
  return Object.assign(relayPackage, { placementEnvelope: envelope });
}

function preparedForSubmission(
  prepared: StellarPreparedOperation,
  escrowSend?: boolean,
): StellarPreparedOperation {
  if (!escrowSend) {
    return prepared;
  }
  return {
    ...prepared,
    transactArtifacts: {
      ...prepared.transactArtifacts,
      escrowSend: true,
      spendSource: "escrow",
    },
  };
}

export async function routePreparedTransact(input: {
  ports: ProtocolRelayPorts;
  walletPublicKey: string;
  prepared: StellarPreparedOperation;
  display: SafeDisplayMetadata;
  escrowSend?: boolean;
  placementEnvelope?: string;
}): Promise<{ txId: string; coinDeliveryWarning?: string }> {
  const prepared = preparedForSubmission(input.prepared, input.escrowSend);
  const relayPackage = attachPlacementEnvelope(
    inspectPreparedRelayPackage(prepared),
    input.placementEnvelope,
  );
  const outbox = deliveryOutboxFromRecords(prepared.outputRecords);
  const operationId = crypto.randomUUID();
  registerDirectSubmitter(operationId, input.ports.submitDirect);
  const result = await submitAndAwaitPrivateOperation({
    ports: input.ports,
    operation: {
      id: operationId,
      walletPublicKey: input.walletPublicKey,
      submissionPath: requiredSubmissionMethod(
        prepared,
        prepared.transactArtifacts?.zkConfigNonce ??
          resolveZkConfigNonceFromEnvironment(),
      ),
      display: input.display,
      snapshot: {
        consumedRecordIds: prepared.consumedRecords.map((record) => record.id),
        outputRecords: outbox,
      },
      deliveryOutbox: outbox,
      relayPackage,
      ...(input.escrowSend ? { escrowSend: true } : {}),
    },
  });
  return throwIfRelayUnsuccessful(result);
}
