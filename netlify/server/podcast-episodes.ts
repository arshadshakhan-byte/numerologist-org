// Latest episodes of the featured podcast, read from the show's public RSS feed
// so the home page can play them in a native audio player.
const FEED_URL = "https://natolson.com/feed/podcast/";
const MAX_EPISODES = 12;

type Episode = { title: string; date: string; duration: string; audio: string; summary: string; link: string };

const decode = (text: string) =>
  text
    .replace(/^<!\[CDATA\[|\]\]>$/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#039;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const tag = (xml: string, name: string) => {
  const match = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return match ? decode(match[1].trim()) : "";
};

const httpsUrl = (value: string | undefined) => {
  if (!value) return "";
  try {
    const url = new URL(value.replace(/&amp;/g, "&"));
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};

const formatDuration = (raw: string) => {
  const parts = raw.split(":").map(Number);
  if (parts.some(Number.isNaN)) return "";
  const seconds = parts.reduce((total, part) => total * 60 + part, 0);
  if (!seconds) return "";
  const minutes = Math.round(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes} min`;
};

const parseFeed = (xml: string): Episode[] =>
  (xml.match(/<item>[\s\S]*?<\/item>/g) ?? [])
    .map((item) => {
      const audio = httpsUrl(item.match(/<enclosure\b[^>]*\burl="([^"]+)"/)?.[1]);
      const published = new Date(tag(item, "pubDate"));
      const summary = tag(item, "itunes:summary") || tag(item, "description");
      return {
        title: tag(item, "title"),
        date: Number.isNaN(published.getTime()) ? "" : published.toISOString(),
        duration: formatDuration(tag(item, "itunes:duration")),
        audio,
        summary: summary.length > 220 ? `${summary.slice(0, 217).replace(/\s+\S*$/, "")}…` : summary,
        link: httpsUrl(tag(item, "link")),
      };
    })
    .filter((episode) => episode.title && episode.audio)
    .slice(0, MAX_EPISODES);

export const podcastEpisodes = async (request: Request) => {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  try {
    const response = await fetch(FEED_URL, {
      headers: { Accept: "application/rss+xml, application/xml", "User-Agent": "Numerologist.org podcast player" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Feed returned ${response.status}`);
    const episodes = parseFeed(await response.text());
    if (!episodes.length) throw new Error("Feed had no playable episodes");
    return Response.json({ episodes }, {
      headers: {
        "Cache-Control": "public, max-age=300",
        "Netlify-CDN-Cache-Control": "public, max-age=900, stale-while-revalidate=86400, durable",
      },
    });
  } catch {
    return Response.json({ error: "Episodes are temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
};
