CREATE TABLE "email_otps" (
	"email" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"attempts" integer DEFAULT 0,
	"created_at" timestamp DEFAULT '2025-08-27 16:36:04.948' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "achievements" ALTER COLUMN "unlocked_at" SET DEFAULT '2025-08-27 16:36:04.942';--> statement-breakpoint
ALTER TABLE "achievements" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.942';--> statement-breakpoint
ALTER TABLE "achievements" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.942';--> statement-breakpoint
ALTER TABLE "attempt_answers" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.935';--> statement-breakpoint
ALTER TABLE "attempt_answers" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.935';--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.941';--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.941';--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.942';--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.942';--> statement-breakpoint
ALTER TABLE "quizzes" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.942';--> statement-breakpoint
ALTER TABLE "quizzes" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.942';--> statement-breakpoint
ALTER TABLE "questions" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.923';--> statement-breakpoint
ALTER TABLE "questions" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.923';--> statement-breakpoint
ALTER TABLE "question_answers" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.921';--> statement-breakpoint
ALTER TABLE "question_answers" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.921';--> statement-breakpoint
ALTER TABLE "quiz_attempts" ALTER COLUMN "started_at" SET DEFAULT '2025-08-27 16:36:04.935';--> statement-breakpoint
ALTER TABLE "quiz_attempts" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.935';--> statement-breakpoint
ALTER TABLE "quiz_attempts" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.935';--> statement-breakpoint
ALTER TABLE "leaderboard" ALTER COLUMN "last_updated" SET DEFAULT '2025-08-27 16:36:04.957';--> statement-breakpoint
ALTER TABLE "leaderboard" ALTER COLUMN "created_at" SET DEFAULT '2025-08-27 16:36:04.957';--> statement-breakpoint
ALTER TABLE "leaderboard" ALTER COLUMN "updated_at" SET DEFAULT '2025-08-27 16:36:04.957';