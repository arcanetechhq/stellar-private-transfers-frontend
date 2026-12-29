import { useCallback, useState } from "react";
import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { failureMessage, reportFailure } from "@/shared/lib/failure";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import { logRegisterPrivateAddressError } from "./register-private-address-flow-error";
import { useWalletPrivateAddress } from "./wallet-private-address-context";

export type RegisterPrivateAddressFlowStatus =
  | "idle"
  | "creating"
  | "registering"
  | "success"
  | "error";

export function useRegisterWalletPrivateAddress() {
  const publicKey = useAppSelector(selectWalletPublicKey);
  const { ensureWalletPrivateAddress, ensureWalletScalar, refreshRegistryStatus } =
    useWalletPrivateAddress();
  const [status, setStatus] = useState<RegisterPrivateAddressFlowStatus>("idle");
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const reset = useCallback(() => {
    setStatus("idle");
    setHasError(false);
    setErrorMessage("");
  }, []);

  const registerOrThrow = useCallback(async (): Promise<void> => {
    const trimmedPublicKey = publicKey?.trim();
    if (!trimmedPublicKey) {
      throw new Error("Wallet not connected");
    }
    setHasError(false);
    setErrorMessage("");
    setStatus("creating");
    try {
      const privateAddress = await ensureWalletPrivateAddress();
      const spendScalarHex = await ensureWalletScalar();
      setStatus("registering");
      const privacyClient = getPrivacySdkClientOrThrow();
      await privacyClient.registerPrivateAddress({
        owner: trimmedPublicKey,
        walletPublicKey: trimmedPublicKey,
        privateAddressStpl1: privateAddress,
        spendScalarHex,
      });
      await refreshRegistryStatus();
      setStatus("success");
    } catch (error: unknown) {
      logRegisterPrivateAddressError(error);
      setStatus("error");
      setHasError(true);
      setErrorMessage(failureMessage(error, ""));
      reportFailure("register", error);
      throw error;
    }
  }, [publicKey, ensureWalletPrivateAddress, ensureWalletScalar, refreshRegistryStatus]);

  const register = useCallback(async (): Promise<boolean> => {
    try {
      await registerOrThrow();
      return true;
    } catch {
      return false;
    }
  }, [registerOrThrow]);

  return {
    register,
    registerOrThrow,
    reset,
    status,
    hasError,
    errorMessage,
  };
}
