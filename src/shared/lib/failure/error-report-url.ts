const TESTNET = "Test SDF Network ; September 2015";

export function errorReportUrl(settings: {
  url: string | undefined;
  networkPassphrase: string | undefined;
}): string | undefined {
  const network = settings.networkPassphrase ?? TESTNET;
  return network === TESTNET ? settings.url : undefined;
}
