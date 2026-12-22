import { loadDefaultStellarBrowserAssets } from "@arcanetech/privacy-sdk-stellar/transact";

export async function loadSdkWasm(): Promise<Uint8Array<ArrayBuffer>> {
  const { sdkWasm } = await loadDefaultStellarBrowserAssets();
  return new Uint8Array(sdkWasm);
}
