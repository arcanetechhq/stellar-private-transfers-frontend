import { useEffect, useState } from "react";
import {
  defaultInvoicePaySource,
  type InvoicePaySource,
  invoicePaySourceOnPrivateAddressChange,
} from "./invoice-pay-gate";

export function usePaySource(hasPrivateAddress: boolean): {
  selectedSource: InvoicePaySource;
  selectSource: (source: InvoicePaySource) => void;
} {
  const [selectedSource, setSelectedSource] = useState<InvoicePaySource>(() =>
    defaultInvoicePaySource(hasPrivateAddress),
  );
  const [chosenByPayer, setChosenByPayer] = useState(false);
  useEffect(() => {
    setSelectedSource((current) =>
      invoicePaySourceOnPrivateAddressChange({
        hasPrivateAddress,
        selectedSource: current,
        sourceChosenByPayer: chosenByPayer,
      }),
    );
  }, [hasPrivateAddress, chosenByPayer]);
  return {
    selectedSource,
    selectSource: (source) => {
      setChosenByPayer(true);
      setSelectedSource(source);
    },
  };
}
