CREATE TABLE "achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"type" text NOT NULL,
	"icon" text,
	"points" integer DEFAULT 0,
	"metadata" jsonb,
	"unlocked_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attempt_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"user_answer" text,
	"is_correct" boolean,
	"points_earned" integer DEFAULT 0,
	"time_spent" integer,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.366' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.366' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"slug" text NOT NULL,
	"icon" text,
	"color" text,
	"parent_id" uuid,
	"order" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL,
	CONSTRAINT "categories_name_unique" UNIQUE("name"),
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"first_name" text,
	"last_name" text,
	"avatar" text,
	"is_active" boolean DEFAULT true,
	"is_verified" boolean DEFAULT false,
	"role" text DEFAULT 'user',
	"preferences" text,
	"last_login_at" timestamp,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "quizzes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category_id" uuid,
	"difficulty" text DEFAULT 'intermediate',
	"time_limit" integer,
	"passing_score" integer DEFAULT 70,
	"is_public" boolean DEFAULT true,
	"is_active" boolean DEFAULT true,
	"created_by" uuid NOT NULL,
	"tags" jsonb,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.373' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quiz_id" uuid NOT NULL,
	"question_text" text NOT NULL,
	"question_type" text DEFAULT 'multiple_choice',
	"points" integer DEFAULT 1,
	"explanation" text,
	"metadata" jsonb,
	"order" integer,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.354' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.354' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"answer_text" text NOT NULL,
	"is_correct" boolean DEFAULT false,
	"order" integer,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.353' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.353' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quiz_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"quiz_id" uuid NOT NULL,
	"score" integer,
	"max_score" integer,
	"percentage" integer,
	"time_spent" integer,
	"is_completed" boolean DEFAULT false,
	"started_at" timestamp DEFAULT '2025-08-27 06:17:23.366' NOT NULL,
	"completed_at" timestamp,
	"answers" jsonb,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.366' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.366' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leaderboard" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"total_score" integer DEFAULT 0,
	"total_quizzes" integer DEFAULT 0,
	"average_score" integer DEFAULT 0,
	"streak" integer DEFAULT 0,
	"rank" integer,
	"points" integer DEFAULT 0,
	"metadata" jsonb,
	"last_updated" timestamp DEFAULT '2025-08-27 06:17:23.382' NOT NULL,
	"created_at" timestamp DEFAULT '2025-08-27 06:17:23.382' NOT NULL,
	"updated_at" timestamp DEFAULT '2025-08-27 06:17:23.382' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_attempt_id_quiz_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."quiz_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_answers" ADD CONSTRAINT "question_answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leaderboard" ADD CONSTRAINT "leaderboard_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;