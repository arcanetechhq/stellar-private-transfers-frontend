import React from "react";
import { Outlet } from "react-router";
import { StellarWalletModalProvider } from "@/features/stellar-wallet-connect";

export function PublicPaymentLayout(): React.JSX.Element {
  return (
    <StellarWalletModalProvider>
      <Outlet />
    </StellarWalletModalProvider>
  );
}
