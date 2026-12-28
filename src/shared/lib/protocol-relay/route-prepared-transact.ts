import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { requiredSubmissionMethod } from "@arcanetech/privacy-sdk-stellar/transact";
import { i18n } from "@/shared/config/i18n-instance.js";
import { resolveZkConfigNonceFromEnvironment } from "@/shared/lib/privacy-sdk/build-transact-environment.js";
import { deliveryOutboxFromRecords } from "./map-delivery-outbox.js";
import { inspectPreparedRelayPackage } from "./inspect-prepared-relay-package.js";
import { submitAndAwaitPrivateOperation } from "./await-relay-settlement.js";
import { throwIfRelayUnsuccessful } from "./protocol-relay-client-error.js";
import { registerDirectSubmitter } from "./direct-submitter-registry.js";
import { OutcomeUnknownError } from "./outcome-unknown.js";
import { submitWithKnownOutcome } from "./submit-with-known-outcome.js";
import {
  attachSubmissionContext,
  portsForSubmission,
  type SubmissionContext,
} from "./submission-context.js";
import {
  SUBMISSION_PATH,
  type ProtocolRelayPorts,
  type RelayPackageJson,
  type SafeDisplayMetadata,
  type SubmissionPath,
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

function attachPlacementSetup(
  relayPackage: RelayPackageJson,
  setup: string | undefined,
): RelayPackageJson {
  if (!setup) {
    return relayPackage;
  }
  return Object.assign(relayPackage, { placementSetup: setup });
}

export type SpendKeyOnboarding = {
  owner: string;
  publicKeyXHex: string;
  publicKeyYHex: string;
};

function attachSpendKeyOnboarding(
  relayPackage: RelayPackageJson,
  onboarding: SpendKeyOnboarding | undefined,
): RelayPackageJson {
  if (!onboarding) {
    return relayPackage;
  }
  return Object.assign(relayPackage, { spendKeyOnboarding: onboarding });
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
  operationId?: string;
  escrowSend?: boolean;
  submissionContext?: SubmissionContext;
  placementEnvelope?: string;
  placementSetup?: string;
  spendKeyOnboarding?: SpendKeyOnboarding;
}): Promise<{ txId: string; coinDeliveryWarning?: string }> {
  const prepared = preparedForSubmission(input.prepared, input.escrowSend);
  const relayPackage = attachSubmissionContext(
    attachSpendKeyOnboarding(
      attachPlacementSetup(
        attachPlacementEnvelope(
          inspectPreparedRelayPackage(prepared),
          input.placementEnvelope,
        ),
        input.placementSetup,
      ),
      input.spendKeyOnboarding,
    ),
    input.submissionContext,
  );
  const ports = portsForSubmission(input.ports, input.submissionContext);
  const outbox = deliveryOutboxFromRecords(prepared.outputRecords);
  const operationId = input.operationId ?? crypto.randomUUID();
  registerDirectSubmitter(operationId, ports.submitDirect);
  const result = await submitWithKnownOutcome({
    submit: submitAndAwaitPrivateOperation,
    unknownOutcome: () =>
      new OutcomeUnknownError(i18n.t("outcomeUnknown", { ns: "relay" })),
    ports,
    operation: {
      id: operationId,
      walletPublicKey: input.walletPublicKey,
      submissionPath: submissionPathForEnvelope({
        envelope: input.placementEnvelope,
        context: input.submissionContext,
        prepared,
      }),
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

export function submissionPathForEnvelope(input: {
  envelope?: string;
  context?: SubmissionContext;
  prepared: StellarPreparedOperation;
}): SubmissionPath {
  if (input.envelope || input.context) {
    return SUBMISSION_PATH.relay;
  }
  return requiredSubmissionMethod(
    input.prepared,
    input.prepared.transactArtifacts?.zkConfigNonce ??
      resolveZkConfigNonceFromEnvironment(),
  );
}
