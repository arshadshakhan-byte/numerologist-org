// Shared by the face scan and the palm reading: reads an uploaded photo and emails it to the site owner.
import type { Context } from "@netlify/server";
import nodemailer from "nodemailer";

export async function readForm(request: Request, maxBytes: number) {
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

export async function readPhoto(form: FormData) {
  const photo = form.get("photo");
  if (!(photo instanceof File)) return null;
  const bytes = Buffer.from(await photo.arrayBuffer());
  const isJpeg = bytes.length > 100 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return isJpeg ? bytes : null;
}

export function formatTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "medium", timeZone }).format(date);
}

export function submissionLines(now: Date, source: string, context: Context) {
  return [
    `Submitted: ${formatTime(now, "Asia/Colombo")} (Sri Lanka)`,
    `           ${formatTime(now, "UTC")} (UTC)`,
    `Source: ${source === "camera" ? "Camera" : "Uploaded photo"}`,
    `Approximate country: ${context.geo?.country?.name || "Unknown"}`,
  ];
}

// A broad category for troubleshooting that reveals nothing about the mailbox.
function failureReason(code: string) {
  if (code === "EAUTH") return "login";
  if (["ESOCKET", "ECONNECTION", "ETIMEDOUT", "EDNS", "ETLS"].includes(code)) return "connection";
  return "other";
}

type ScanEmail = { kind: "Face scan" | "Palm reading"; subject: string; lines: string[]; photo: Buffer; now: Date };

/** Returns null once the email is accepted, or a broad reason why it was not. */
export async function emailScan({ kind, subject, lines, photo, now }: ScanEmail) {
  const port = Number(process.env.SMTP_PORT) || 587;
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass } = process.env;
  if (!host || !user || !pass) {
    console.error(`${kind} email is not configured.`);
    return "not-configured";
  }
  try {
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: true, // Refuse to send a visitor's photo over an unencrypted connection.
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    await transport.sendMail({
      from: { name: `Numerologist.org ${kind.toLowerCase()}`, address: user },
      to: user,
      subject,
      text: lines.join("\n"),
      attachments: [{
        filename: `${kind.toLowerCase().replace(" ", "-")}-${now.toISOString().slice(0, 19).replaceAll(":", "-")}.jpg`,
        content: photo,
        contentType: "image/jpeg",
      }],
    });
    return null;
  } catch (error) {
    // Only the error code: mail server messages can repeat addresses.
    const code = (error as { code?: string })?.code ?? "unknown";
    console.error(`${kind} email failed:`, code);
    return failureReason(code);
  }
}
