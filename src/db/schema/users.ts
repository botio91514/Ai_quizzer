import { pgTable, text, timestamp, uuid, boolean, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { quizzes } from "./quizzes";
import { quizAttempts } from "./quiz-attempts";
import { achievements } from "./achievements";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  avatar: text("avatar"),
  isActive: boolean("is_active").default(true),
  isVerified: boolean("is_verified").default(false),
  role: text("role").default("user").$type<"user" | "admin" | "moderator">(),
  preferences: text("preferences"), // JSON string for user preferences
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").default(new Date()).notNull(),
  updatedAt: timestamp("updated_at").default(new Date()).notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  quizzes: many(quizzes),
  quizAttempts: many(quizAttempts),
  achievements: many(achievements),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
