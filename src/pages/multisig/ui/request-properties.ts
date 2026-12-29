import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";

export type RequestProperties = {
  account: SharedAccountView;
  request: SharedAccountRequest;
};
