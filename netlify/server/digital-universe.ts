import { eq } from "drizzle-orm";
import { db } from "../../db/index.ts";
import { universeClaims } from "../../db/schema.ts";
import { plotExists } from "../../public/digital-universe/catalog.js";

const headers = { "Cache-Control": "no-store" };
const referencePattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

async function readClaim(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  }
}

export async function digitalUniverse(request: Request, url: URL) {
  if (request.method !== "GET" && request.method !== "POST") {
    return new Response(null, { status: 405, headers: { ...headers, Allow: "GET, POST" } });
  }

  const fetchSite = request.headers.get("Sec-Fetch-Site");
  const sameOrigin = fetchSite ? fetchSite === "same-origin" : request.headers.get("Origin") === url.origin;
  if (request.method === "POST" && !sameOrigin) {
    return reply({ error: "Open the atlas on Numerologist.org to claim a plot." }, 403);
  }

  try {
    if (request.method === "GET") {
      const claims = await db.select({ plot: universeClaims.plot }).from(universeClaims);
      return reply({ claimed: claims.map(({ plot }) => plot) });
    }

    if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return reply({ error: "Claims must be sent as JSON." }, 415);
    }
    const claim = await readClaim(request);
    if (!claim || typeof claim.plot !== "string" || !plotExists(claim.plot) ||
        typeof claim.reference !== "string" || !referencePattern.test(claim.reference)) {
      return reply({ error: "Choose a valid plot in the atlas and try again." }, 400);
    }

    const reference = claim.reference.toLowerCase();
    const [created] = await db.insert(universeClaims).values({ plot: claim.plot, reference })
      .onConflictDoNothing().returning();
    if (created) return reply({ claim: created }, 201);

    const [existing] = await db.select().from(universeClaims).where(eq(universeClaims.plot, claim.plot));
    if (existing?.reference === reference) return reply({ claim: existing });
    return reply({ error: existing ? "That plot has already been claimed. Choose another on the map." : "Start a new claim from the map.", taken: Boolean(existing) }, 409);
  } catch {
    return reply({ error: "The plot registry is temporarily unavailable. Please try again." }, 503);
  }
}
