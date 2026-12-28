// Browsers set Sec-Fetch-Site themselves, so another site's page cannot forge it.
// Older browsers do not send it; compare their Origin header instead.
export function isSameOrigin(request: Request, url: URL) {
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  return fetchSite ? fetchSite === "same-origin" : request.headers.get("Origin") === url.origin;
}
