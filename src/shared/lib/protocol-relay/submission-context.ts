import type { ProtocolRelayPorts, RelayPackageJson } from "./types.js";

// NOTE: The client passes the context on without reading it. The server that owns this kind checks the package before the relay sends it.
export type SubmissionContext = { kind: string; reference: string };

export function attachSubmissionContext(
  relayPackage: RelayPackageJson,
  context: SubmissionContext | undefined,
): RelayPackageJson {
  return context
    ? Object.assign(relayPackage, { submissionContext: context })
    : relayPackage;
}

// NOTE: A direct submission would skip the server check, so a package with a context goes through the relay or not at all.
export function portsForSubmission(
  ports: ProtocolRelayPorts,
  context: SubmissionContext | undefined,
): ProtocolRelayPorts {
  if (!context) {
    return ports;
  }
  return {
    ...ports,
    submitDirect: async () => {
      throw new Error("This payment can only be sent through the relay.");
    },
  };
}
