import { bigint, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const countryVisits = pgTable("country_visits", {
  country: varchar("country", { length: 2 }).primaryKey(),
  visits: bigint("visits", { mode: "number" }).notNull(),
});

export const universeClaims = pgTable("universe_claims", {
  plot: varchar("plot", { length: 8 }).primaryKey(),
  reference: uuid("reference").notNull().unique(),
  issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
});
