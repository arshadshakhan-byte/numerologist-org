import { getDatabase } from "@netlify/database";

type Entry = { topic: string; key: string; title: string; body: string };

// The entries change only with a migration, and so with a new deploy, so one read per instance is enough.
let loaded: Promise<Map<string, Entry>> | undefined;

async function load() {
  const { rows } = await getDatabase().pool.query("SELECT topic, key, title, body FROM consultant_knowledge");
  if (!rows.length) throw new Error("The numerology knowledge table is empty");
  return new Map((rows as Entry[]).map((entry) => [`${entry.topic}:${entry.key}`, entry]));
}

export async function knowledge() {
  loaded ??= load();
  try {
    return await loaded;
  } catch (error) {
    loaded = undefined;
    throw error;
  }
}

/** Looks up entries such as "number:7", skipping empty and unknown references. */
export async function meanings(...references: (string | null | undefined | false)[]) {
  const entries = await knowledge();
  return [...new Set(references)].flatMap((reference) => {
    const entry = reference ? entries.get(reference) : undefined;
    return entry ? [`[${entry.topic} ${entry.key}] ${entry.title}. ${entry.body}`] : [];
  });
}
