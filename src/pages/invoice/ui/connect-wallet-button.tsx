import { Loader2 } from "lucide-react";
import React, { useState } from "react";
import { useAppDispatch } from "@/store";
import {
  connectFreighterWallet,
  isWalletPickerUiEnabled,
  useStellarWalletModal,
} from "@/features/stellar-wallet-connect";

export function ConnectWalletButton(properties: {
  label: string;
}): React.JSX.Element {
  const dispatch = useAppDispatch();
  const { openPicker } = useStellarWalletModal();
  const [connecting, setConnecting] = useState(false);
  return (
    <button
      type="button"
      className="pl-primary"
      disabled={connecting}
      onClick={() => {
        if (isWalletPickerUiEnabled) {
          openPicker();
          return;
        }
        setConnecting(true);
        void connectFreighterWallet(dispatch).finally(() => {
          setConnecting(false);
        });
      }}
    >
      {connecting ? (
        <Loader2 className="animate-spin" size={18} />
      ) : undefined}
      {properties.label}
    </button>
  );
}
