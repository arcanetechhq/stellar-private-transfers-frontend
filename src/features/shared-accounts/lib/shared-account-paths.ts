export const MULTISIG_HOME = "/multisig";
export const ACCOUNT_SETTINGS = "#settings";

const accountPath = (accountId: string): string =>
  `${MULTISIG_HOME}/${accountId}`;

export const sharedAccountPaths = {
  home: MULTISIG_HOME,
  all: `${MULTISIG_HOME}/all`,
  open: `${MULTISIG_HOME}/open`,
  create: `${MULTISIG_HOME}/new`,
  account: accountPath,
  history: (accountId: string) => `${accountPath(accountId)}?tab=history`,
  members: (accountId: string) => `${accountPath(accountId)}/members`,
  change: (accountId: string) => `${accountPath(accountId)}/members/change`,
  settings: (accountId: string) =>
    `${accountPath(accountId)}/members${ACCOUNT_SETTINGS}`,
  propose: (accountId: string) => `${accountPath(accountId)}/propose`,
  receive: (accountId: string) => `${accountPath(accountId)}/receive`,
  transfer: (accountId: string) => `${accountPath(accountId)}/transfer`,
  withdraw: (accountId: string) => `${accountPath(accountId)}/withdraw`,
  request: (accountId: string, requestId: string) =>
    `${accountPath(accountId)}/requests/${requestId}`,
};
