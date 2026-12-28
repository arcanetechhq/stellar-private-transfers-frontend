import {
  attachSubmissionContext,
  portsForSubmission,
} from "./submission-context";
import type { ProtocolRelayPorts, RelayPackageJson } from "./types";

const CONTEXT = { kind: "invoice", reference: "ab" };
const NO_CONTEXT = undefined;

function portsWith(submitDirect: jest.Mock): ProtocolRelayPorts {
  return { submitDirect } as unknown as ProtocolRelayPorts;
}

describe("submission context", () => {
  it("travels in the relay package", () => {
    const relayPackage = { operationKind: "transfer" };
    expect(
      attachSubmissionContext(
        relayPackage as unknown as RelayPackageJson,
        CONTEXT,
      ),
    ).toMatchObject({ ...relayPackage, submissionContext: CONTEXT });
  });

  it("does not let the package skip the server check", async () => {
    const submitDirect = jest.fn();
    const ports = portsForSubmission(portsWith(submitDirect), CONTEXT);
    await expect(
      ports.submitDirect(undefined as never),
    ).rejects.toThrow("only be sent through the relay");
    expect(submitDirect).not.toHaveBeenCalled();
  });

  it("leaves an ordinary transfer as it was", () => {
    const ports = portsWith(jest.fn());
    expect(portsForSubmission(ports, NO_CONTEXT)).toBe(ports);
    const relayPackage = {} as unknown as RelayPackageJson;
    expect(attachSubmissionContext(relayPackage, NO_CONTEXT)).toEqual({});
  });
});
