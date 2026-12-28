import type { Config, Context } from "@netlify/server";
import { asc, notInArray, sql } from "drizzle-orm";
import { db } from "../../db/index.ts";
import { countryVisits } from "../../db/schema.ts";
import { lifePathReading } from "./life-path-reading.ts";
import { digitalUniverse } from "./digital-universe.ts";
import { podcastEpisodes } from "./podcast-episodes.ts";
import { isSameOrigin } from "./same-origin.ts";

export const config: Config = { path: ["/api/visitor-stats", "/api/life-path-reading/:number", "/api/digital-universe", "/api/podcast-episodes", "/api/visitor-country"] };

const responseHeaders = { "Cache-Control": "no-store" };
const unknownCountry = "ZZ";
// Still counted, but left out of the public list.
const hiddenCountries = [unknownCountry, "LK"];

async function route(request: Request, context: Context) {
  const url = new URL(request.url);
  if (url.pathname === "/api/visitor-country") {
    // Country only, derived from the request's IP geolocation. The IP itself is never returned or stored.
    const name = context.geo?.country?.name ?? "";
    const code = context.geo?.country?.code ?? "";
    return Response.json({ country: name || code || "Unknown" }, { headers: responseHeaders });
  }
  if (url.pathname === "/api/podcast-episodes") return podcastEpisodes(request);
  if (url.pathname === "/api/digital-universe") return digitalUniverse(request, url);
  if (url.pathname.startsWith("/api/life-path-reading/")) {
    return lifePathReading(request, url);
  }
  if (url.pathname !== "/api/visitor-stats") {
    return new Response(null, { status: 404 });
  }

  if (request.method !== "GET" && request.method !== "POST") {
    return new Response(null, { status: 405, headers: { ...responseHeaders, Allow: "GET, POST" } });
  }

  if (request.method === "POST" && !isSameOrigin(request, url)) {
    return new Response(null, { status: 403, headers: responseHeaders });
  }

  try {
    const privacyOptOut = request.headers.get("Sec-GPC") === "1" || request.headers.get("DNT") === "1";
    if (request.method === "POST" && !privacyOptOut) {
      const code = context.geo?.country?.code ?? "";
      const country = /^[A-Z]{2}$/.test(code) ? code : unknownCountry;
      await db.insert(countryVisits).values({ country, visits: 1 }).onConflictDoUpdate({
        target: countryVisits.country,
        set: { visits: sql`${countryVisits.visits} + 1` },
      });
    }

    const locations = await db.select({ country: countryVisits.country }).from(countryVisits)
      .where(notInArray(countryVisits.country, hiddenCountries))
      .orderBy(asc(countryVisits.country));
    const countries = locations.map((location) => location.country);
    return Response.json({ countries }, { headers: responseHeaders });
  } catch {
    return Response.json({ error: "Visitor statistics are temporarily unavailable." }, { status: 503, headers: responseHeaders });
  }
}

// public/_headers covers static files only, so API responses set their own.
export default async (request: Request, context: Context) => {
  const response = await route(request, context);
  response.headers.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
};
