import React, { createContext, useContext, type ReactNode } from "react";
import type { StellarPrivacyClient } from "@arcanetech/privacy-sdk-stellar";

export type PrivacySdkContextValue = {
  client: StellarPrivacyClient | undefined;
  ready: boolean;
  error: Error | undefined;
};

const PrivacySdkContext = createContext<PrivacySdkContextValue>({
  client: undefined,
  ready: false,
  error: undefined,
});

export function PrivacySdkClientProvider(input: {
  value: PrivacySdkContextValue;
  children: ReactNode;
}): React.JSX.Element {
  return (
    <PrivacySdkContext.Provider value={input.value}>
      {input.children}
    </PrivacySdkContext.Provider>
  );
}

export function usePrivacySdkClient(): PrivacySdkContextValue {
  return useContext(PrivacySdkContext);
}
