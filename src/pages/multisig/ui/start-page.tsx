import React from "react";
import { Navigate } from "react-router";
import { useSharedAccounts } from "@/features/shared-accounts";
import { firstPage } from "../lib/last-account";
import { MultisigAllPage } from "./home-page";

export function MultisigHomePage(): React.JSX.Element {
  const { accounts } = useSharedAccounts();
  const page = firstPage(accounts);
  return page ? <Navigate to={page} replace /> : <MultisigAllPage />;
}
