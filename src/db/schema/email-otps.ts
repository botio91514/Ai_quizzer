import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";

export const emailOtps = pgTable("email_otps", {
  email: text("email").primaryKey().notNull(),
  code: text("code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  attempts: integer("attempts").default(0),
  createdAt: timestamp("created_at").default(new Date()).notNull(),
});

export type EmailOtp = typeof emailOtps.$inferSelect;
export type NewEmailOtp = typeof emailOtps.$inferInsert;


