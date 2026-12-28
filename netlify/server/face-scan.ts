import type { Context } from "@netlify/server";
import nodemailer from "nodemailer";
import { FACE_MEANINGS } from "../../public/face-meanings.js";
import { isSameOrigin } from "./same-origin.ts";

const headers = { "Cache-Control": "no-store" };
// The scanner sends a 480 × 600 JPEG, which is far smaller than this.
const maxBytes = 1_000_000;

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

async function readForm(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      // Keep reading without storing, so the sender still gets a proper answer.
      if (size <= maxBytes) chunks.push(value);
      else chunks.length = 0;
      if (size > maxBytes * 10) {
        await reader.cancel();
        return null;
      }
    }
    if (size > maxBytes) return null;
    const type = request.headers.get("Content-Type") ?? "";
    return await new Response(Buffer.concat(chunks), { headers: { "Content-Type": type } }).formData();
  } catch {
    return null;
  }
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

async function readPhoto(form: FormData) {
  const photo = form.get("photo");
  if (!(photo instanceof File)) return null;
  const bytes = Buffer.from(await photo.arrayBuffer());
  const isJpeg = bytes.length > 100 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return isJpeg ? bytes : null;
}

function formatTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "medium", timeZone }).format(date);
}

// A broad category for troubleshooting that reveals nothing about the mailbox.
function failureReason(code: string) {
  if (code === "EAUTH") return "login";
  if (["ESOCKET", "ECONNECTION", "ETIMEDOUT", "EDNS", "ETLS"].includes(code)) return "connection";
  return "other";
}

export async function faceScan(request: Request, url: URL, context: Context) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
  if (!isSameOrigin(request, url)) return reply({ error: "Use the face scan on Numerologist.org." }, 403);

  const form = await readForm(request);
  if (!form) return reply({ error: "The scan could not be read." }, 400);
  if (form.get("consent") !== "yes") return reply({ error: "Consent is required." }, 403);

  const results = readResults(form);
  const photo = await readPhoto(form);
  const source = form.get("source");
  if (!results || !photo || (source !== "camera" && source !== "photo")) {
    return reply({ error: "The scan is incomplete." }, 400);
  }

  const port = Number(process.env.SMTP_PORT) || 587;
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass } = process.env;
  if (!host || !user || !pass) {
    console.error("Face scan email is not configured.");
    return reply({ error: "The scan could not be sent." }, 503);
  }

  const now = new Date();
  try {
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: true, // Refuse to send a face photo over an unencrypted connection.
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    await transport.sendMail({
      from: { name: "Numerologist.org face scan", address: user },
      to: user,
      subject: `Face scan: Face Number ${results.number}, ${formatTime(now, "Asia/Colombo")}`,
      text: [
        "A visitor agreed to the consent statement and completed a face scan. The photo is attached.",
        "",
        `Submitted: ${formatTime(now, "Asia/Colombo")} (Sri Lanka)`,
        `           ${formatTime(now, "UTC")} (UTC)`,
        `Source: ${source === "camera" ? "Camera" : "Uploaded photo"}`,
        `Approximate country: ${context.geo?.country?.name || "Unknown"}`,
        "",
        `Face Number: ${results.number}, ${results.title}`,
        `Reading: ${results.meaning}`,
        `Harmony score: ${results.harmony} / 100`,
        `Light: ${results.light}`,
        `Warmth: ${results.warmth}`,
        `Balance: ${results.balance} (${results.mirror}% mirror match)`,
      ].join("\n"),
      attachments: [{
        filename: `face-scan-${now.toISOString().slice(0, 19).replaceAll(":", "-")}.jpg`,
        content: photo,
        contentType: "image/jpeg",
      }],
    });
    return reply({ sent: true });
  } catch (error) {
    // Only the error code: mail server messages can repeat addresses.
    const code = (error as { code?: string })?.code ?? "unknown";
    console.error("Face scan email failed:", code);
    return reply({ error: "The scan could not be sent.", reason: failureReason(code) }, 502);
  }
}
