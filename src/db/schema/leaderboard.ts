import { pgTable, text, timestamp, uuid, integer, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";

export const leaderboard = pgTable("leaderboard", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  totalScore: integer("total_score").default(0),
  totalQuizzes: integer("total_quizzes").default(0),
  averageScore: integer("average_score").default(0),
  streak: integer("streak").default(0),
  rank: integer("rank"),
  points: integer("points").default(0),
  metadata: jsonb("metadata"), // Additional leaderboard metadata
  lastUpdated: timestamp("last_updated").default(new Date()).notNull(),
  createdAt: timestamp("created_at").default(new Date()).notNull(),
  updatedAt: timestamp("updated_at").default(new Date()).notNull(),
});

export const leaderboardRelations = relations(leaderboard, ({ one }) => ({
  user: one(users, {
    fields: [leaderboard.userId],
    references: [users.id],
  }),
}));

export type LeaderboardEntry = typeof leaderboard.$inferSelect;
export type NewLeaderboardEntry = typeof leaderboard.$inferInsert;
