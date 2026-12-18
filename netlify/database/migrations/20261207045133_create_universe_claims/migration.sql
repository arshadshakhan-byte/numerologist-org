CREATE TABLE "universe_claims" (
	"plot" varchar(8) PRIMARY KEY,
	"reference" uuid NOT NULL UNIQUE,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL
);
