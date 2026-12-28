import {
  analyseName, birthNumbers, buildProfile, chaldeanName, compatibility, dateProblem, dayForecast, longDate, nameProblem, yearForecast,
} from "../../../public/ai-numerology-consultant/engine.js";
import { meanings } from "./knowledge.ts";

export type Person = { name: string; birthDate: string; usedName?: string };
/** A calculation shown to the visitor beside the reply: label, result, working. */
export type Card = { title: string; rows: [string, string, string][] };
type Result = { output: unknown; card?: Card };

const text = (description: string) => ({ type: "string", description });
const optional = (description: string) => ({ type: ["string", "null"], description });
const tool = (name: string, description: string, properties: Record<string, object>) => ({
  type: "function" as const, name, description, strict: true,
  parameters: { type: "object", properties, required: Object.keys(properties), additionalProperties: false },
});

const birthDate = optional("Birth date as YYYY-MM-DD, or null to use VISITOR PROFILE");

export const tools = [
  tool("analyse_name", "Calculate every Pythagorean and Chaldean number for any name: another person, a new spelling, a married name, a baby or business name.", { name: text("The name exactly as the visitor wrote it, in Latin letters") }),
  tool("calculate_person", "Calculate a full chart for someone else, or for the visitor when there is no VISITOR PROFILE and they gave their birth date in the chat. Without a name it returns the birth-date numbers only.", { name: optional("Full birth name, or null if not given"), birth_date: text("YYYY-MM-DD") }),
  tool("compare_people", "Compare two people for relationship compatibility.", {
    first_name: optional("First person's name; null for the visitor or if unknown"),
    first_birth_date: optional("First person's YYYY-MM-DD; null to use the visitor"),
    second_name: optional("Second person's name, or null if unknown"),
    second_birth_date: text("Second person's YYYY-MM-DD"),
  }),
  tool("forecast_day", "Personal Year, Month, and Day on one date.", { date: text("YYYY-MM-DD"), birth_date: birthDate }),
  tool("forecast_year", "Personal Year and all twelve Personal Months in one calendar year.", { birth_date: birthDate, year: { type: "integer", description: "Four-digit year, 1900 to 2100" } }),
  tool("look_up_meaning", "Read reference meanings from the knowledge database.", {
    topic: { type: "string", enum: ["number", "position", "method", "debt", "lesson", "year", "day", "pair", "planet", "compound"] },
    key: text("Usually the number, such as 7 or 23. For position: life_path, destiny, soul_urge, personality, birthday, maturity, balance, hidden_passion, karmic_lesson, karmic_debt, pinnacle, personal_year, personal_month, personal_day, chaldean_name, chaldean_birth. For method: pythagorean, chaldean, comparing, name_change, limits. For pair: same_number, same_rhythm, builders_free, builders_heart, free_heart, rhythms."),
  }),
];

type Part = { number: number; working: string } | null;
const row = (label: string, part: Part): [string, string, string][] => part ? [[label, String(part.number), part.working]] : [];

function check(problem: string | null) {
  if (problem) throw new RangeError(problem);
}

export async function profileMeanings(person: Person, today: string) {
  const profile = buildProfile(person);
  const now = dayForecast(person.birthDate, today);
  const core = [profile.lifePath, profile.destiny, profile.soulUrge, profile.personality, profile.maturity, profile.balance];
  const notes = await meanings(
    ...core.map((part) => part && `number:${part.number}`),
    `number:${profile.birthday.root}`,
    ...profile.debts.map(({ number }) => `debt:${number}`),
    ...profile.karmicLessons.map((digit) => `lesson:${digit}`),
    ...profile.hiddenPassion.map((digit) => `number:${digit}`),
    `compound:${profile.chaldean.compound}`, `planet:${profile.chaldean.root}`, `planet:${profile.chaldean.birthRoot}`,
    `year:${now.personalYear}`, `day:${now.personalDay}`,
  );
  return { profile, today: now, notes };
}

export async function runTool(name: string, args: Record<string, any>, visitor: Person | null, today: string): Promise<Result> {
  if (name === "analyse_name") {
    check(nameProblem(args.name));
    const result = analyseName(args.name);
    const chaldean = chaldeanName(args.name);
    return {
      output: { name: args.name, pythagorean: result, chaldean, meanings: await meanings(...[result.destiny, result.soulUrge, result.personality].map((part) => part && `number:${part.number}`), `compound:${chaldean.compound}`, `planet:${chaldean.root}`) },
      card: { title: args.name, rows: [...row("Destiny", result.destiny), ...row("Soul Urge", result.soulUrge), ...row("Personality", result.personality), ["Chaldean", String(chaldean.root), chaldean.working]] },
    };
  }
  if (name === "calculate_person") {
    check((args.name ? nameProblem(args.name) : null) ?? dateProblem(args.birth_date));
    if (!args.name) {
      const birth = birthNumbers(args.birth_date);
      return {
        output: { birthDate: args.birth_date, ...birth, meanings: await meanings("position:life_path", `number:${birth.lifePath.number}`, `number:${birth.birthday.root}`, `debt:${birth.lifePath.debt}`, `debt:${birth.birthday.debt}`) },
        card: { title: longDate(args.birth_date), rows: [...row("Life Path", birth.lifePath), ...row("Birthday", birth.birthday)] },
      };
    }
    const { profile, notes } = await profileMeanings({ name: args.name, birthDate: args.birth_date }, today);
    return {
      output: { profile, meanings: notes },
      card: { title: `${args.name}, ${longDate(args.birth_date)}`, rows: [...row("Life Path", profile.lifePath), ...row("Destiny", profile.destiny), ...row("Soul Urge", profile.soulUrge), ...row("Personality", profile.personality), ...row("Birthday", profile.birthday), ["Chaldean", String(profile.chaldean.root), profile.chaldean.working]] },
    };
  }
  if (name === "compare_people") {
    const first = args.first_birth_date ? { name: args.first_name, birthDate: args.first_birth_date } : visitor;
    if (!first) throw new RangeError("Ask for the first person's date of birth.");
    const second = { name: args.second_name, birthDate: args.second_birth_date };
    for (const person of [first, second]) check(dateProblem(person.birthDate) ?? (person.name ? nameProblem(person.name) : null));
    const result = compatibility(first, second);
    const [a, b] = result.people;
    const rhythms = [a.rhythm, b.rhythm];
    const pair = result.relation === "same number" ? "same_number" : result.relation === "same rhythm" ? "same_rhythm"
      : !rhythms.includes("Free spirits") ? "builders_heart" : rhythms.includes("Builders") ? "builders_free" : "free_heart";
    const labels = [first.name || "First person", second.name || "Second person"];
    return {
      output: { ...result, meanings: await meanings(`pair:${pair}`, "pair:rhythms", ...result.people.flatMap((person) => [person.lifePath, person.destiny, person.soulUrge].map((part) => part && `number:${part.number}`))) },
      card: { title: `${labels[0]} and ${labels[1]}`, rows: [[`${labels[0]}: Life Path`, String(a.lifePath.number), `${a.lifePath.working} (${a.rhythm})`], [`${labels[1]}: Life Path`, String(b.lifePath.number), `${b.lifePath.working} (${b.rhythm})`], ["Rhythm score", `${result.score}%`, `${result.relation}; a playful scale, not a verdict`]] },
    };
  }
  if (name === "forecast_day" || name === "forecast_year") {
    const born = args.birth_date ?? visitor?.birthDate;
    if (!born) throw new RangeError("Ask the visitor for their date of birth.");
    check(dateProblem(born));
    if (name === "forecast_day") {
      check(dateProblem(args.date, "2100-12-31"));
      const result = dayForecast(born, args.date);
      return {
        output: { ...result, meanings: await meanings(`year:${result.personalYear}`, `number:${result.personalMonth}`, `day:${result.personalDay}`) },
        card: { title: longDate(args.date), rows: [["Personal Day", String(result.personalDay), result.working.day], ["Personal Month", String(result.personalMonth), result.working.month], ["Personal Year", String(result.personalYear), result.working.year]] },
      };
    }
    if (!Number.isInteger(args.year) || args.year < 1900 || args.year > 2100) throw new RangeError("Use a year from 1900 to 2100.");
    const result = yearForecast(born, args.year);
    return {
      output: { ...result, meanings: await meanings(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => `year:${number}`)) },
      card: { title: `Personal Year ${args.year}`, rows: [["Personal Year", String(result.personalYear), result.working], ["Universal Year", String(result.universalYear.number), result.universalYear.working], ...result.months.map(({ month, number }, index): [string, string, string] => [month, String(number), `${result.personalYear} + ${index + 1}`])] },
    };
  }
  if (name === "look_up_meaning") {
    const found = await meanings(`${args.topic}:${args.key}`);
    return { output: found.length ? found : "No entry in the knowledge database. Say so rather than inventing one." };
  }
  throw new RangeError("Unknown tool");
}
