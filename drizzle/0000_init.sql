CREATE TABLE "matchups" (
	"id" serial PRIMARY KEY NOT NULL,
	"tech1_id" integer NOT NULL,
	"tech2_id" integer NOT NULL,
	"pair_key" text NOT NULL,
	"tech1_votes" integer DEFAULT 0 NOT NULL,
	"tech2_votes" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_vote_at" timestamp with time zone,
	CONSTRAINT "matchups_distinct_techs" CHECK ("matchups"."tech1_id" <> "matchups"."tech2_id")
);
--> statement-breakpoint
CREATE TABLE "techs" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"category" text NOT NULL,
	CONSTRAINT "techs_name_unique" UNIQUE("name"),
	CONSTRAINT "techs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" serial PRIMARY KEY NOT NULL,
	"matchup_id" integer NOT NULL,
	"voter_id" uuid NOT NULL,
	"choice" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "votes_choice_valid" CHECK ("votes"."choice" in (1, 2))
);
--> statement-breakpoint
ALTER TABLE "matchups" ADD CONSTRAINT "matchups_tech1_id_techs_id_fk" FOREIGN KEY ("tech1_id") REFERENCES "public"."techs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matchups" ADD CONSTRAINT "matchups_tech2_id_techs_id_fk" FOREIGN KEY ("tech2_id") REFERENCES "public"."techs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_matchup_id_matchups_id_fk" FOREIGN KEY ("matchup_id") REFERENCES "public"."matchups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "matchups_pair_key_idx" ON "matchups" USING btree ("pair_key");--> statement-breakpoint
CREATE INDEX "matchups_created_at_idx" ON "matchups" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "votes_matchup_voter_idx" ON "votes" USING btree ("matchup_id","voter_id");