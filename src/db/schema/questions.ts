import { pgTable, text, timestamp, uuid, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { quizzes } from "./quizzes";
import { questionAnswers } from "./question-answers";

export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  quizId: uuid("quiz_id").references(() => quizzes.id, { onDelete: "cascade" }).notNull(),
  questionText: text("question_text").notNull(),
  questionType: text("question_type").$type<"multiple_choice" | "true_false" | "fill_blank" | "essay">().default("multiple_choice"),
  points: integer("points").default(1),
  explanation: text("explanation"), // Explanation for the correct answer
  metadata: jsonb("metadata"), // Additional question metadata
  order: integer("order"), // Question order within quiz
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").default(new Date()).notNull(),
  updatedAt: timestamp("updated_at").default(new Date()).notNull(),
});

export const questionsRelations = relations(questions, ({ one, many }) => ({
  quiz: one(quizzes, {
    fields: [questions.quizId],
    references: [quizzes.id],
  }),
  answers: many(questionAnswers),
}));

export type Question = typeof questions.$inferSelect;
export type NewQuestion = typeof questions.$inferInsert;
