import { db } from "../db/connection";
import { quizAttempts, quizzes, questions, questionAnswers, categories, users, leaderboard } from "../db/schema";
import { eq, and, desc, asc, count, sql, inArray } from "drizzle-orm";

export interface SubmitQuizRequest {
  quizId: string;
  answers: {
    questionId: string;
    selectedAnswer: number | string;
    timeSpent: number;
  }[];
  timeSpent: number;
}

export interface QuizAttemptResponse {
  success: boolean;
  message: string;
  attempt?: any;
  attempts?: any[];
}

/**
 * Submit quiz attempt with answers
 */
export async function submitQuizAttempt(
  userId: string, 
  quizData: SubmitQuizRequest
): Promise<QuizAttemptResponse> {
  try {
    // Validate input
    if (!quizData.quizId || !quizData.answers || !Array.isArray(quizData.answers)) {
      return {
        success: false,
        message: "Invalid quiz data provided",
      };
    }

    // Fetch correct answers and points for questions in this quiz
    const questionIds = quizData.answers.map(a => a.questionId);

    // Get question points
    const qs = await db
      .select({ id: questions.id, points: questions.points })
      .from(questions)
      .where(and(eq(questions.quizId, quizData.quizId), inArray(questions.id, questionIds)));

    // Get correct answer order per question
    const corrects = await db
      .select({ questionId: questionAnswers.questionId, order: questionAnswers.order, answerId: questionAnswers.id })
      .from(questionAnswers)
      .where(and(inArray(questionAnswers.questionId, questionIds), eq(questionAnswers.isCorrect, true)));
    
    const questionIdToCorrect = new Map<string, { order: number; answerId: string }>();
    for (const c of corrects) {
      questionIdToCorrect.set(c.questionId, { order: Number(c.order), answerId: String(c.answerId) });
    }

    const questionIdToPoints = new Map<string, number>();
    for (const q of qs) {
      questionIdToPoints.set(q.id, Number(q.points ?? 1));
    }

    // Compute scoring
    let correctAnswers = 0;
    let score = 0;
    let maxScore = 0;
    for (const ans of quizData.answers) {
      const maxPts = questionIdToPoints.get(ans.questionId) ?? 1;
      maxScore += maxPts;
      const correct = questionIdToCorrect.get(ans.questionId);
      const selected = ans.selectedAnswer as any;
      let isCorrect = false;
      if (correct) {
        // Frontend sends 0-based index; DB stores 1-based order
        if (typeof selected === "number") {
          isCorrect = Number(selected) === Number(correct.order - 1) || Number(selected) === Number(correct.order);
        } else {
          isCorrect = String(selected) === String(correct.answerId);
        }
      }
      if (isCorrect) {
        correctAnswers += 1;
        score += maxPts;
      }
    }

    const totalQuestions = qs.length || questionIds.length;
    const incorrectAnswers = Math.max(0, totalQuestions - correctAnswers);
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

    const metadata = {
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
    };

    // Persist attempt with computed fields
    const result = await db.execute(sql`
      INSERT INTO quiz_attempts (
        user_id, quiz_id, score, max_score, percentage, time_spent,
        is_completed, completed_at, answers, metadata
      ) VALUES (
        ${userId}, ${quizData.quizId}, ${score}, ${maxScore}, ${percentage}, ${quizData.timeSpent},
        true, NOW(), ${JSON.stringify(quizData.answers)}, ${JSON.stringify(metadata)}
      ) RETURNING *
    `);

    if (!result[0]) {
      return {
        success: false,
        message: "Failed to submit quiz attempt",
      };
    }

    // Update leaderboard
    await updateLeaderboard(userId);

    return {
      success: true,
      message: "Quiz submitted successfully",
      attempt: result[0],
    };

  } catch (error) {
    console.error("Submit quiz attempt error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Get quiz attempt by ID
 */
export async function getQuizAttemptById(attemptId: string) {
  const result = await db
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

  const row = result[0];
  if (!row) return null;

  // Build per-question correctness breakdown
  const rawAnswers = (row.attempt as any)?.answers;
  const parsedAnswers: Array<{ questionId: string; selectedAnswer: number | string }> =
    typeof rawAnswers === "string" ? (() => { try { return JSON.parse(rawAnswers) } catch { return [] } })() : (rawAnswers || []);

  const questionIds = parsedAnswers.map(a => a.questionId).filter(Boolean);
  if (questionIds.length === 0) return { ...row, questionResults: [] };

  const qs = await db.select().from(questions).where(inArray(questions.id, questionIds));
  const ans = await db.select().from(questionAnswers).where(inArray(questionAnswers.questionId, questionIds)).orderBy(questionAnswers.order);

  const questionResults = qs.map(q => {
    const selected = parsedAnswers.find(a => a.questionId === q.id)?.selectedAnswer;
    const answersForQ = ans.filter(a => a.questionId === q.id).map(a => ({
      id: a.id,
      answerText: a.answerText,
      isCorrect: Boolean(a.isCorrect),
      order: a.order,
    }));
    return {
      questionId: q.id,
      questionText: q.questionText,
      selectedAnswer: selected,
      answers: answersForQ,
    } as any;
  });

  return { ...row, questionResults } as any;
}

/**
 * Get user's quiz attempts with filters
 */
export async function getUserQuizAttempts(filters: {
  userId: string;
  quizId?: string;
  isCompleted?: boolean;
  page?: number;
  limit?: number;
}): Promise<QuizAttemptResponse> {
  try {
    const { userId, quizId, isCompleted, page = 1, limit = 20 } = filters;
    const offset = (page - 1) * limit;

    let whereConditions = [eq(quizAttempts.userId, userId)];

    if (quizId) {
      whereConditions.push(eq(quizAttempts.quizId, quizId));
    }

    if (isCompleted !== undefined) {
      whereConditions.push(eq(quizAttempts.isCompleted, isCompleted));
    }

    const result = await db
      .select({
        attempt: quizAttempts,
        quiz: quizzes,
        category: categories,
      })
      .from(quizAttempts)
      .leftJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
      .leftJoin(categories, eq(quizzes.categoryId, categories.id))
      .where(and(...whereConditions))
      .orderBy(desc(quizAttempts.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      success: true,
      message: "Quiz attempts retrieved successfully",
      attempts: result,
    };

  } catch (error) {
    console.error("Get user quiz attempts error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Update leaderboard for user
 */
async function updateLeaderboard(userId: string) {
  try {
    // Get user statistics using raw SQL
    const statsResult = await db.execute(sql`
      SELECT 
        COALESCE(SUM(score), 0) as total_score,
        COUNT(*) as total_quizzes,
        COALESCE(AVG(score), 0) as average_score
      FROM quiz_attempts 
      WHERE user_id = ${userId}
    `);

    const userStats = statsResult[0] as any;

    // Calculate streak (consecutive days with completed quizzes)
    const streakResult = await db.execute(sql`
      SELECT DATE(completed_at) as date, COUNT(*) as count
      FROM quiz_attempts 
      WHERE user_id = ${userId} AND is_completed = true
      GROUP BY DATE(completed_at)
      ORDER BY DATE(completed_at) DESC
    `);

    let learningStreak = 0;
    const today = new Date();
    let currentDate = new Date(today);
    
    for (let i = 0; i < 30; i++) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const hasAttempt = (streakResult as any[]).find((q: any) => q.date === dateStr);
      
      if (hasAttempt) {
        learningStreak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Update or insert leaderboard entry using raw SQL
    await db.execute(sql`
      INSERT INTO leaderboard (
        user_id, total_score, total_quizzes, average_score, streak, points, last_updated
      ) VALUES (
        ${userId}, ${userStats.total_score}, ${userStats.total_quizzes}, 
        ${Math.round(userStats.average_score)}, ${learningStreak}, 
        ${userStats.total_score + (learningStreak * 10)}, NOW()
      )
      ON CONFLICT (user_id) DO UPDATE SET
        total_score = EXCLUDED.total_score,
        total_quizzes = EXCLUDED.total_quizzes,
        average_score = EXCLUDED.average_score,
        streak = EXCLUDED.streak,
        points = EXCLUDED.points,
        last_updated = NOW()
    `);

  } catch (error) {
    console.error("Update leaderboard error:", error);
  }
}
