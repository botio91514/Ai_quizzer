import { db } from "./connection";
import { eq, and, or, desc, asc, count, sql } from "drizzle-orm";
import { users, quizzes, questions, questionAnswers, quizAttempts, categories, achievements, leaderboard } from "./schema";
import type { User, Quiz, Question, Category, QuizAttempt } from "./schema";

// User utilities
export async function getUserById(id: string): Promise<User | null> {
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0] || null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result[0] || null;
}

export async function getUserByUsername(username: string): Promise<User | null> {
  const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return result[0] || null;
}

export async function getUsersWithStats(limit = 10, offset = 0) {
  const result = await db
    .select({
      user: users,
      totalQuizzes: count(quizAttempts.id),
      totalScore: sql<number>`COALESCE(SUM(${quizAttempts.score}), 0)`,
      averageScore: sql<number>`COALESCE(AVG(${quizAttempts.score}), 0)`,
    })
    .from(users)
    .leftJoin(quizAttempts, eq(users.id, quizAttempts.userId))
    .groupBy(users.id)
    .orderBy(desc(sql`totalScore`))
    .limit(limit)
    .offset(offset);

  return result;
}

// Quiz utilities
export async function getQuizById(id: string) {
  const result = await db
    .select({
      quiz: quizzes,
      category: categories,
      creator: users,
      questionCount: count(questions.id),
    })
    .from(quizzes)
    .leftJoin(categories, eq(quizzes.categoryId, categories.id))
    .leftJoin(users, eq(quizzes.createdBy, users.id))
    .leftJoin(questions, eq(quizzes.id, questions.quizId))
    .where(eq(quizzes.id, id))
    .groupBy(quizzes.id, categories.id, users.id);

  return result[0] || null;
}

export async function getQuizzesByCategory(categoryId: string, limit = 20, offset = 0) {
  return await db
    .select({
      quiz: quizzes,
      category: categories,
      creator: users,
      questionCount: count(questions.id),
      attemptCount: count(quizAttempts.id),
    })
    .from(quizzes)
    .leftJoin(categories, eq(quizzes.categoryId, categories.id))
    .leftJoin(users, eq(quizzes.createdBy, users.id))
    .leftJoin(questions, eq(quizzes.id, questions.quizId))
    .leftJoin(quizAttempts, eq(quizzes.id, quizAttempts.quizId))
    .where(and(eq(quizzes.categoryId, categoryId), eq(quizzes.isActive, true)))
    .groupBy(quizzes.id, categories.id, users.id)
    .orderBy(desc(quizzes.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function searchQuizzes(query: string, limit = 20, offset = 0) {
  const searchTerm = `%${query}%`;
  
  return await db
    .select({
      quiz: quizzes,
      category: categories,
      creator: users,
      questionCount: count(questions.id),
    })
    .from(quizzes)
    .leftJoin(categories, eq(quizzes.categoryId, categories.id))
    .leftJoin(users, eq(quizzes.createdBy, users.id))
    .leftJoin(questions, eq(quizzes.id, questions.quizId))
    .where(
      and(
        eq(quizzes.isActive, true),
        or(
          sql`${quizzes.title} ILIKE ${searchTerm}`,
          sql`${quizzes.description} ILIKE ${searchTerm}`,
          sql`${quizzes.tags}::text ILIKE ${searchTerm}`
        )
      )
    )
    .groupBy(quizzes.id, categories.id, users.id)
    .orderBy(desc(quizzes.createdAt))
    .limit(limit)
    .offset(offset);
}

// Question utilities
export async function getQuestionsByQuizId(quizId: string) {
  return await db
    .select({
      question: questions,
      answers: questionAnswers,
    })
    .from(questions)
    .leftJoin(questionAnswers, eq(questions.id, questionAnswers.questionId))
    .where(and(eq(questions.quizId, quizId), eq(questions.isActive, true)))
    .orderBy(questions.order, asc(questionAnswers.order));
}

// Quiz attempt utilities
export async function getUserQuizAttempts(userId: string, limit = 20, offset = 0) {
  return await db
    .select({
      attempt: quizAttempts,
      quiz: quizzes,
      category: categories,
    })
    .from(quizAttempts)
    .leftJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
    .leftJoin(categories, eq(quizzes.categoryId, categories.id))
    .where(eq(quizAttempts.userId, userId))
    .orderBy(desc(quizAttempts.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getQuizAttemptById(attemptId: string) {
  return await db
    .select({
      attempt: quizAttempts,
      quiz: quizzes,
      user: users,
      category: categories,
    })
    .from(quizAttempts)
    .leftJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
    .leftJoin(users, eq(quizAttempts.userId, users.id))
    .leftJoin(categories, eq(quizzes.categoryId, categories.id))
    .where(eq(quizAttempts.id, attemptId))
    .limit(1);
}

// Category utilities
export async function getAllCategories() {
  return await db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(categories.order, asc(categories.name));
}

export async function getCategoryWithQuizCount(categoryId: string) {
  const result = await db
    .select({
      category: categories,
      quizCount: count(quizzes.id),
    })
    .from(categories)
    .leftJoin(quizzes, eq(categories.id, quizzes.categoryId))
    .where(eq(categories.id, categoryId))
    .groupBy(categories.id);

  return result[0] || null;
}

// Achievement utilities
export async function getUserAchievements(userId: string) {
  return await db
    .select()
    .from(achievements)
    .where(eq(achievements.userId, userId))
    .orderBy(desc(achievements.unlockedAt));
}

// Leaderboard utilities
export async function getLeaderboard(limit = 50, offset = 0) {
  return await db
    .select({
      user: users,
      leaderboard: leaderboard,
    })
    .from(leaderboard)
    .leftJoin(users, eq(leaderboard.userId, users.id))
    .orderBy(desc(leaderboard.totalScore), asc(leaderboard.rank))
    .limit(limit)
    .offset(offset);
}

// Statistics utilities
export async function getQuizStatistics(quizId: string) {
  const result = await db
    .select({
      totalAttempts: count(quizAttempts.id),
      averageScore: sql<number>`COALESCE(AVG(${quizAttempts.score}), 0)`,
      completionRate: sql<number>`COALESCE(
        (COUNT(CASE WHEN ${quizAttempts.isCompleted} = true THEN 1 END) * 100.0 / COUNT(*)), 0
      )`,
      averageTime: sql<number>`COALESCE(AVG(${quizAttempts.timeSpent}), 0)`,
    })
    .from(quizAttempts)
    .where(eq(quizAttempts.quizId, quizId));

  return result[0] || null;
}

export async function getUserStatistics(userId: string) {
  const result = await db
    .select({
      totalQuizzes: count(quizAttempts.id),
      totalScore: sql<number>`COALESCE(SUM(${quizAttempts.score}), 0)`,
      averageScore: sql<number>`COALESCE(AVG(${quizAttempts.score}), 0)`,
      totalTime: sql<number>`COALESCE(SUM(${quizAttempts.timeSpent}), 0)`,
      completionRate: sql<number>`COALESCE(
        (COUNT(CASE WHEN ${quizAttempts.isCompleted} = true THEN 1 END) * 100.0 / COUNT(*)), 0
      )`,
    })
    .from(quizAttempts)
    .where(eq(quizAttempts.userId, userId));

  return result[0] || null;
}

// Search and filter utilities
export async function getQuizzesWithFilters(filters: {
  categoryId?: string;
  difficulty?: string;
  search?: string;
  limit?: number;
  offset?: number;
}) {
  const { categoryId, difficulty, search, limit = 20, offset = 0 } = filters;
  
  let whereConditions = [eq(quizzes.isActive, true)];
  
  if (categoryId) {
    whereConditions.push(eq(quizzes.categoryId, categoryId));
  }
  
  if (difficulty) {
    whereConditions.push(eq(quizzes.difficulty, difficulty));
  }
  
  if (search) {
    const searchTerm = `%${search}%`;
    whereConditions.push(
      or(
        sql`${quizzes.title} ILIKE ${searchTerm}`,
        sql`${quizzes.description} ILIKE ${searchTerm}`,
        sql`${quizzes.tags}::text ILIKE ${searchTerm}`
      )
    );
  }

  return await db
    .select({
      quiz: quizzes,
      category: categories,
      creator: users,
      questionCount: count(questions.id),
      attemptCount: count(quizAttempts.id),
    })
    .from(quizzes)
    .leftJoin(categories, eq(quizzes.categoryId, categories.id))
    .leftJoin(users, eq(quizzes.createdBy, users.id))
    .leftJoin(questions, eq(quizzes.id, questions.quizId))
    .leftJoin(quizAttempts, eq(quizzes.id, quizAttempts.quizId))
    .where(and(...whereConditions))
    .groupBy(quizzes.id, categories.id, users.id)
    .orderBy(desc(quizzes.createdAt))
    .limit(limit)
    .offset(offset);
}

// Pagination utility
export async function getPaginatedResults<T>(
  queryFn: () => Promise<T[]>,
  page: number = 1,
  pageSize: number = 20
) {
  const offset = (page - 1) * pageSize;
  const results = await queryFn();
  
  return {
    data: results.slice(offset, offset + pageSize),
    pagination: {
      page,
      pageSize,
      total: results.length,
      totalPages: Math.ceil(results.length / pageSize),
      hasNext: offset + pageSize < results.length,
      hasPrev: page > 1,
    },
  };
}
