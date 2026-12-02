CREATE TABLE "gamification_events" (
	"user_id" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"event_type" text NOT NULL,
	"payload_hash" text NOT NULL,
	"result_json" jsonb,
	"xp_delta" integer DEFAULT 0 NOT NULL,
	"gems_delta" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gamification_events_user_id_idempotency_key_pk" PRIMARY KEY("user_id","idempotency_key"),
	CONSTRAINT "ge_key_nonblank" CHECK (length("gamification_events"."idempotency_key") > 0)
);
--> statement-breakpoint
CREATE TABLE "league_cohorts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"week_key" text NOT NULL,
	"tier" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "league_cohorts_id_week_uq" UNIQUE("id","week_key"),
	CONSTRAINT "lc_tier_valid" CHECK ("tier" in ('peao', 'cavalo', 'bispo', 'torre', 'dama', 'grande_mestre')),
	CONSTRAINT "lc_week_key_format" CHECK ("league_cohorts"."week_key" ~ '^[0-9]{4}-W[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "league_memberships" (
	"cohort_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"week_key" text NOT NULL,
	"weekly_xp" integer DEFAULT 0 NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "league_memberships_cohort_id_user_id_pk" PRIMARY KEY("cohort_id","user_id"),
	CONSTRAINT "league_memberships_user_week_uq" UNIQUE("user_id","week_key"),
	CONSTRAINT "lm_weekly_xp_nonneg" CHECK ("league_memberships"."weekly_xp" >= 0)
);
--> statement-breakpoint
CREATE TABLE "league_xp_events" (
	"user_id" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"cohort_id" uuid NOT NULL,
	"delta" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "league_xp_events_user_id_idempotency_key_pk" PRIMARY KEY("user_id","idempotency_key"),
	CONSTRAINT "lxe_delta_nonneg" CHECK ("league_xp_events"."delta" >= 0)
);
--> statement-breakpoint
CREATE TABLE "user_gamification_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"xp_total" integer DEFAULT 0 NOT NULL,
	"gems" integer DEFAULT 0 NOT NULL,
	"hearts" integer DEFAULT 5 NOT NULL,
	"hearts_updated_at_ms" bigint NOT NULL,
	"is_premium" boolean DEFAULT false NOT NULL,
	"streak_count" integer DEFAULT 0 NOT NULL,
	"streak_last_activity_date" date,
	"streak_timezone" text DEFAULT 'America/Sao_Paulo' NOT NULL,
	"streak_freezes" integer DEFAULT 0 NOT NULL,
	"equipped_board_theme" text DEFAULT 'azure_slate' NOT NULL,
	"league_tier" text DEFAULT 'peao' NOT NULL,
	"league_week_key" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ugp_xp_total_nonneg" CHECK ("user_gamification_profiles"."xp_total" >= 0),
	CONSTRAINT "ugp_gems_nonneg" CHECK ("user_gamification_profiles"."gems" >= 0),
	CONSTRAINT "ugp_hearts_range" CHECK ("user_gamification_profiles"."hearts" between 0 and 5),
	CONSTRAINT "ugp_hearts_updated_nonneg" CHECK ("user_gamification_profiles"."hearts_updated_at_ms" >= 0),
	CONSTRAINT "ugp_streak_count_nonneg" CHECK ("user_gamification_profiles"."streak_count" >= 0),
	CONSTRAINT "ugp_streak_freezes_range" CHECK ("user_gamification_profiles"."streak_freezes" between 0 and 2),
	CONSTRAINT "ugp_streak_timezone_nonblank" CHECK (length(btrim("user_gamification_profiles"."streak_timezone")) > 0),
	CONSTRAINT "ugp_board_theme_valid" CHECK ("equipped_board_theme" in ('azure_slate', 'board_theme_emerald', 'board_theme_classic_wood', 'board_theme_royal_night')),
	CONSTRAINT "ugp_league_tier_valid" CHECK ("league_tier" in ('peao', 'cavalo', 'bispo', 'torre', 'dama', 'grande_mestre')),
	CONSTRAINT "ugp_league_week_key_format" CHECK ("user_gamification_profiles"."league_week_key" is null or "user_gamification_profiles"."league_week_key" ~ '^[0-9]{4}-W[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "user_inventory_items" (
	"user_id" text NOT NULL,
	"item_id" text NOT NULL,
	"acquired_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_inventory_items_user_id_item_id_pk" PRIMARY KEY("user_id","item_id"),
	CONSTRAINT "uii_item_valid" CHECK ("item_id" in ('streak_freeze', 'heart_refill', 'board_theme_emerald', 'board_theme_classic_wood', 'board_theme_royal_night'))
);
--> statement-breakpoint
CREATE TABLE "user_skipped_units" (
	"user_id" text NOT NULL,
	"unit_id" text NOT NULL,
	"skipped_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_skipped_units_user_id_unit_id_pk" PRIMARY KEY("user_id","unit_id")
);
--> statement-breakpoint
CREATE TABLE "user_trail_progress" (
	"user_id" text NOT NULL,
	"lesson_id" text NOT NULL,
	"best_accuracy" integer,
	"completed_at" timestamp with time zone,
	CONSTRAINT "user_trail_progress_user_id_lesson_id_pk" PRIMARY KEY("user_id","lesson_id"),
	CONSTRAINT "utp_best_accuracy_range" CHECK ("user_trail_progress"."best_accuracy" is null or "user_trail_progress"."best_accuracy" between 0 and 100),
	CONSTRAINT "utp_has_signal" CHECK ("user_trail_progress"."best_accuracy" is not null or "user_trail_progress"."completed_at" is not null)
);
--> statement-breakpoint
CREATE TABLE "user_trail_state" (
	"user_id" text PRIMARY KEY NOT NULL,
	"last_played_lesson_id" text
);
--> statement-breakpoint
ALTER TABLE "league_memberships" ADD CONSTRAINT "league_memberships_cohort_week_fk" FOREIGN KEY ("cohort_id","week_key") REFERENCES "public"."league_cohorts"("id","week_key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "league_cohorts_week_tier_idx" ON "league_cohorts" USING btree ("week_key","tier");--> statement-breakpoint
CREATE INDEX "league_memberships_cohort_xp_idx" ON "league_memberships" USING btree ("cohort_id","weekly_xp" desc);