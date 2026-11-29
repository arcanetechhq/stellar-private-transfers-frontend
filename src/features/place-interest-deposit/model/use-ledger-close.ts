import { useEffect, useState } from "react";
import { getDefaultStellarNetworkConfig } from "@/shared/stellar/stellar-network-environment";
import { readLedgerCloseSeconds } from "../lib/ledger-close";

const LEDGER_CLOCK_MS = 1000;

export function useLedgerCloseSeconds(enabled: boolean): bigint | undefined {
  const [seconds, setSeconds] = useState<bigint | undefined>();
  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;
    const read = () => {
      void readLedgerCloseSeconds(getDefaultStellarNetworkConfig().sorobanRpcUrl).then(
        (next) => {
          if (!cancelled) {
            setSeconds(next);
          }
        },
        () => {
          if (!cancelled) {
            setSeconds(undefined);
          }
        },
      );
    };
    read();
    const timer = setInterval(read, LEDGER_CLOCK_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled]);
  return seconds;
}
