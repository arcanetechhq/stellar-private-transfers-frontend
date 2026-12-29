import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";

export function hasApprovedRequests(account: SharedAccountView): boolean {
  return account.requests.some(
    ({ status, approvedBy }) => status === "open" && approvedBy.length > 0,
  );
}
