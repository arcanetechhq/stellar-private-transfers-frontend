type GroupTarget = {
  protocolId: string;
  assetId: string;
};

export function groupControlId(group: GroupTarget): string {
  return `group:${group.protocolId}:${group.assetId}`;
}

export function lineControlId(account: string): string {
  return `line:${account}`;
}
