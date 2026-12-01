// The header every one of our own forms sends with a write. A form on another site cannot set a
// custom header, and a script on another site that tries triggers a CORS preflight our API never
// answers, so the browser drops the request. It is what the server checks (`isOwnRequest`),
// because the `Origin` header is rewritten by EAS Hosting's edge and cannot be compared.
export const OWN_REQUEST_HEADER = "x-penzija-2060";

/** Headers for a JSON write to our own API. */
export const ownRequestHeaders = (): Record<string, string> => ({
  "content-type": "application/json",
  [OWN_REQUEST_HEADER]: "1",
});
