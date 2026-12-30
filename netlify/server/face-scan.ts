import type { Context } from "@netlify/server";
import { FACE_MEANINGS } from "../../public/face-meanings.js";
import { isSameOrigin } from "./same-origin.ts";
import { emailScan, formatTime, readForm, readPhoto, submissionLines } from "./scan-email.ts";

const headers = { "Cache-Control": "no-store" };
// The scanner sends a 480 × 600 JPEG, which is far smaller than this.
const maxBytes = 1_000_000;

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

function wholeNumber(form: FormData, name: string, min: number, max: number) {
  const value = form.get(name);
  if (typeof value !== "string" || !/^\d{1,3}$/.test(value)) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}

function readResults(form: FormData) {
  const number = wholeNumber(form, "number", 1, 33);
  const meaning = number === null ? undefined : (FACE_MEANINGS as Record<number, string[]>)[number];
  const harmony = wholeNumber(form, "harmony", 0, 100);
  const light = wholeNumber(form, "lightDigit", 1, 9);
  const warmth = wholeNumber(form, "warmthDigit", 1, 9);
  const balance = wholeNumber(form, "balanceDigit", 1, 9);
  const mirror = wholeNumber(form, "balancePct", 0, 100);
  if (!meaning || harmony === null || light === null || warmth === null || balance === null || mirror === null) return null;
  return { number, title: meaning[0], meaning: meaning[1], harmony, light, warmth, balance, mirror };
}

export async function faceScan(request: Request, url: URL, context: Context) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
  if (!isSameOrigin(request, url)) return reply({ error: "Use the face scan on Numerologist.org." }, 403);

  const form = await readForm(request, maxBytes);
  if (!form) return reply({ error: "The scan could not be read." }, 400);
  if (form.get("consent") !== "yes") return reply({ error: "Consent is required." }, 403);

  const results = readResults(form);
  const photo = await readPhoto(form);
  const source = form.get("source");
  if (!results || !photo || (source !== "camera" && source !== "photo")) {
    return reply({ error: "The scan is incomplete." }, 400);
  }

  const now = new Date();
  const failure = await emailScan({
    kind: "Face scan",
    subject: `Face scan: Face Number ${results.number}, ${formatTime(now, "Asia/Colombo")}`,
    lines: [
      "A visitor agreed to the consent statement and completed a face scan. The photo is attached.",
      "",
      ...submissionLines(now, source, context),
      "",
      `Face Number: ${results.number}, ${results.title}`,
      `Reading: ${results.meaning}`,
      `Harmony score: ${results.harmony} / 100`,
      `Light: ${results.light}`,
      `Warmth: ${results.warmth}`,
      `Balance: ${results.balance} (${results.mirror}% mirror match)`,
    ],
    photo,
    now,
  });
  if (!failure) return reply({ sent: true });
  if (failure === "not-configured") return reply({ error: "The scan could not be sent." }, 503);
  return reply({ error: "The scan could not be sent.", reason: failure }, 502);
}
