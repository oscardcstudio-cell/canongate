CREATE TABLE "recits" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"auteur" text NOT NULL,
	"maj" timestamp with time zone DEFAULT now() NOT NULL
);
