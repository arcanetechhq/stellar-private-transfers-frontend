import { createAsyncThunk } from "@reduxjs/toolkit";
import { StellarWalletsKit } from "@creit-tech/stellar-wallets-kit";
import { StellarWalletsKit as StellarWalletsKitSdk } from "@creit-tech/stellar-wallets-kit/sdk";
import {
  clearWallet,
  setPublicKey,
  setWalletKitLoaded,
  setWalletProviderName,
} from "@/entities/wallet";
import { reportFailure } from "@/shared/lib/failure";
import { rememberKitActiveAddress } from "@/shared/lib/wallet/remember-kit-active-address";
import { FREIGHTER_WALLET_ID } from "../lib/wallet-options";
import { readWalletProviderNameFromKit } from "../lib/read-wallet-provider-name";

export const syncWalletAddressFromKit = createAsyncThunk(
  "wallet/syncWalletAddressFromKit",
  async (_argument: undefined, { dispatch }) => {
    try {
      StellarWalletsKitSdk.setWallet(FREIGHTER_WALLET_ID);
      const { address } = await StellarWalletsKitSdk.selectedModule.getAddress({
        skipRequestAccess: true,
      });
      const trimmed = address?.trim();
      if (!trimmed) {
        return;
      }
      rememberKitActiveAddress(trimmed);
      dispatch(setPublicKey(trimmed));
      const providerName = readWalletProviderNameFromKit();
      if (providerName) {
        dispatch(setWalletProviderName(providerName));
      }
    } catch {
      await Promise.resolve();
    } finally {
      dispatch(setWalletKitLoaded());
    }
  },
);

export const connectStellarWallet = createAsyncThunk(
  "wallet/connectStellarWallet",
  async (_argument: undefined, { dispatch }) => {
    try {
      const { address } = await StellarWalletsKit.authModal();
      if (!address) {
        return;
      }
      rememberKitActiveAddress(address);
      dispatch(setPublicKey(address));
      const providerName = readWalletProviderNameFromKit();
      if (providerName) {
        dispatch(setWalletProviderName(providerName));
      }
      return address;
    } catch (error: unknown) {
      reportFailure("connect", error);
      return;
    }
  },
);

export const connectStellarWalletModule = createAsyncThunk(
  "wallet/connectStellarWalletModule",
  async (moduleId: string, { dispatch }) => {
    try {
      StellarWalletsKitSdk.setWallet(moduleId);
      const { address } = await StellarWalletsKitSdk.fetchAddress();
      rememberKitActiveAddress(address);
      dispatch(setPublicKey(address));
      const providerName = readWalletProviderNameFromKit();
      if (providerName) {
        dispatch(setWalletProviderName(providerName));
      }
      return address;
    } catch (error: unknown) {
      reportFailure("connect", error);
      return;
    }
  },
);

export const disconnectStellarWallet = createAsyncThunk(
  "wallet/disconnectStellarWallet",
  async (_argument: undefined, { dispatch }) => {
    await StellarWalletsKit.disconnect();
    dispatch(clearWallet());
  },
);
