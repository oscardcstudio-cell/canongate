CREATE TABLE "change_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"author" text NOT NULL,
	"origin" text NOT NULL,
	"table_name" text NOT NULL,
	"row_id" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"undone_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "document_links" (
	"document_id" text NOT NULL,
	"target_table" text NOT NULL,
	"target_id" text NOT NULL,
	CONSTRAINT "document_links_document_id_target_table_target_id_pk" PRIMARY KEY("document_id","target_table","target_id")
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"kind" text NOT NULL,
	"date" jsonb,
	"storage_key" text NOT NULL,
	"transcript" text DEFAULT '' NOT NULL,
	"status" text NOT NULL,
	"uploaded_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_persons" (
	"event_id" text NOT NULL,
	"person_id" text NOT NULL,
	"role" text NOT NULL,
	CONSTRAINT "event_persons_event_id_person_id_role_pk" PRIMARY KEY("event_id","person_id","role")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"date" jsonb,
	"place_id" text,
	"title" text NOT NULL,
	"status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fact_sources" (
	"fact_table" text NOT NULL,
	"fact_id" text NOT NULL,
	"source_id" text NOT NULL,
	CONSTRAINT "fact_sources_fact_table_fact_id_source_id_pk" PRIMARY KEY("fact_table","fact_id","source_id")
);
--> statement-breakpoint
CREATE TABLE "filiations" (
	"parent_id" text NOT NULL,
	"child_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	CONSTRAINT "filiations_parent_id_child_id_pk" PRIMARY KEY("parent_id","child_id")
);
--> statement-breakpoint
CREATE TABLE "persons" (
	"id" text PRIMARY KEY NOT NULL,
	"given" text NOT NULL,
	"surname" text NOT NULL,
	"name_variants" text[] DEFAULT '{}' NOT NULL,
	"sex" text DEFAULT '' NOT NULL,
	"living" boolean DEFAULT false NOT NULL,
	"portrait_doc_id" text,
	"notes" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "places" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"historic_names" text[] DEFAULT '{}' NOT NULL,
	"lat" real,
	"lng" real,
	"kind" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "residences" (
	"id" text PRIMARY KEY NOT NULL,
	"person_id" text NOT NULL,
	"place_id" text NOT NULL,
	"from" jsonb,
	"to" jsonb,
	"status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"url" text,
	"kind" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unions" (
	"id" text PRIMARY KEY NOT NULL,
	"a_id" text NOT NULL,
	"b_id" text NOT NULL,
	"kind" text NOT NULL,
	"date" jsonb
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"role" text NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "document_links" ADD CONSTRAINT "document_links_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_persons" ADD CONSTRAINT "event_persons_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_persons" ADD CONSTRAINT "event_persons_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fact_sources" ADD CONSTRAINT "fact_sources_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "filiations" ADD CONSTRAINT "filiations_parent_id_persons_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."persons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "filiations" ADD CONSTRAINT "filiations_child_id_persons_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."persons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "residences" ADD CONSTRAINT "residences_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "residences" ADD CONSTRAINT "residences_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unions" ADD CONSTRAINT "unions_a_id_persons_id_fk" FOREIGN KEY ("a_id") REFERENCES "public"."persons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unions" ADD CONSTRAINT "unions_b_id_persons_id_fk" FOREIGN KEY ("b_id") REFERENCES "public"."persons"("id") ON DELETE no action ON UPDATE no action;