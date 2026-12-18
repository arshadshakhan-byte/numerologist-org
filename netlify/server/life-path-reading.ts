import OpenAI from "openai";

const themes = new Map([
  ["1", "initiative and asking for help"],
  ["2", "partnership and self-advocacy"],
  ["3", "creative expression and follow-through"],
  ["4", "structure and flexibility"],
  ["5", "variety and commitment"],
  ["6", "care for others and personal boundaries"],
  ["7", "inquiry and sharing what you learn"],
  ["8", "responsibility and a healthy relationship with achievement"],
  ["9", "generosity and knowing when to let go"],
  ["11", "intuition and grounding an idea in everyday life"],
  ["22", "turning an ambitious idea into a practical plan"],
  ["33", "teaching or service without overextending yourself"],
]);

const noStore = { "Cache-Control": "no-store" };
const reuseFor = 86400;
const readings = new Map<string, { expires: number; pending: Promise<string> }>();

async function explain(number: string, theme: string) {
  const ai = new OpenAI({ timeout: 6500, maxRetries: 0 });
  const completion = await ai.chat.completions.create({
    model: "gpt-4.1-mini",
    max_completion_tokens: 230,
    store: false,
    messages: [
      { role: "system", content: "Write a short companion note for a numerology calculator. Treat numerology as a symbolic tradition, not a way to determine someone's personality, diagnose anything, or predict events. Use plain text only and no headings. In the first paragraph explain the given theme and give one everyday example in 50–75 words, without claiming it describes the reader. In the second paragraph ask one concrete reflection question. Do not give health, legal, financial, or major life advice." },
      { role: "user", content: `Life Path ${number}. The site's traditional theme is ${theme}.` },
    ],
  });
  const choice = completion.choices[0];
  const explanation = choice?.message.content?.trim();
  if (choice?.finish_reason !== "stop" || !explanation || explanation.length > 1500) {
    throw new Error("No usable reading");
  }
  return explanation;
}

export async function lifePathReading(request: Request, url: URL) {
  if (request.method !== "GET") {
    return new Response(null, { status: 405, headers: { ...noStore, Allow: "GET" } });
  }
  const number = url.pathname.slice("/api/life-path-reading/".length);
  const theme = themes.get(number);
  if (!theme || url.search) {
    return new Response(null, { status: 404, headers: noStore });
  }

  try {
    let reading = readings.get(number);
    if (!reading || reading.expires <= Date.now()) {
      const entry = { expires: Date.now() + reuseFor * 1000, pending: explain(number, theme) };
      entry.pending.catch(() => { entry.expires = Date.now() + 30_000; });
      readings.set(number, entry);
      reading = entry;
    }
    return Response.json({ explanation: await reading.pending }, {
      headers: {
        "Cache-Control": "public, max-age=300",
        "Netlify-CDN-Cache-Control": `public, durable, s-maxage=${reuseFor}`,
      },
    });
  } catch {
    return Response.json({ error: "AI explanations are temporarily unavailable." }, { status: 503, headers: noStore });
  }
}
