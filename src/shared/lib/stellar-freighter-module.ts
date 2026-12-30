import { FreighterModule } from "@creit-tech/stellar-wallets-kit/modules/freighter";
import { getAddress, requestAccess } from "@stellar/freighter-api";
import { assertSignedBy } from "./wallet/assert-signed-by";

type SignOptions = Parameters<FreighterModule["signTransaction"]>[1];

export class DirectFreighterModule extends FreighterModule {
  async runChecks(): Promise<void> {
    return;
  }

  async getAddress(params: {
    skipRequestAccess?: boolean;
  }): Promise<{ address: string }> {
    if (params?.skipRequestAccess !== true) {
      const access = await requestAccess();
      if (access.error) {
        throw access.error;
      }
    }

    const { address, error } = await getAddress();
    if (error) {
      throw error;
    }
    if (!address) {
      throw {
        code: -3,
        message:
          "Getting the address from Freighter is not allowed, please request access first.",
      };
    }
    return { address };
  }

  async signTransaction(xdr: string, options?: SignOptions) {
    const signed = await super.signTransaction(xdr, options);
    if (!signed.signedTxXdr) {
      throw new Error("signedTxXdr returned from Freighter is undefined.");
    }
    assertSignedBy(options?.address, signed.signerAddress);
    return signed;
  }

  async signAuthEntry(authEntry: string, options?: SignOptions) {
    const signed = await super.signAuthEntry(authEntry, options);
    assertSignedBy(options?.address, signed.signerAddress);
    return signed;
  }

  async signMessage(message: string, options?: SignOptions) {
    const signed = await super.signMessage(message, options);
    assertSignedBy(options?.address, signed.signerAddress);
    return signed;
  }
}
