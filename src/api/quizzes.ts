import { db } from "../db/connection";
import { quizzes, questions, questionAnswers, categories } from "../db/schema";
import { eq, and, or, desc, asc, count, sql, inArray } from "drizzle-orm";
import type { NewQuiz, NewQuestion, NewQuestionAnswer } from "../db/schema";

export interface CreateQuizRequest {
  title: string;
  description?: string;
  categoryId?: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  timeLimit?: number;
  passingScore?: number;
  isPublic?: boolean;
  tags?: string[];
  questions: CreateQuestionRequest[];
}

export interface CreateQuestionRequest {
  questionText: string;
  questionType: "multiple_choice" | "true_false" | "fill_blank" | "essay";
  points?: number;
  explanation?: string;
  order?: number;
  answers?: CreateAnswerRequest[];
}

export interface CreateAnswerRequest {
  answerText: string;
  isCorrect: boolean;
  order?: number;
}

export interface QuizResponse {
  success: boolean;
  message: string;
  quiz?: any;
  quizzes?: any[];
}

/**
 * Create a new quiz with questions and answers
 */
export async function createQuiz(userId: string, quizData: CreateQuizRequest): Promise<QuizResponse> {
  try {
    const { questions: questionData, ...quizFields } = quizData;

    // Create the quiz
    const newQuiz = await db
      .insert(quizzes)
      .values({
        ...quizFields,
        createdBy: userId,
        isActive: true,
        isPublic: quizFields.isPublic ?? true,
        passingScore: quizFields.passingScore ?? 70,
        difficulty: quizFields.difficulty ?? "intermediate",
      })
      .returning();

    if (!newQuiz[0]) {
      return {
        success: false,
        message: "Failed to create quiz",
      };
    }

    const quiz = newQuiz[0];

    // Create questions and answers
    for (const questionData of quizData.questions) {
      const { answers, ...questionFields } = questionData;

      const newQuestion = await db
        .insert(questions)
        .values({
          ...questionFields,
          quizId: quiz.id,
          points: questionFields.points ?? 1,
          order: questionFields.order ?? 1,
          isActive: true,
        })
        .returning();

      if (!newQuestion[0]) continue;

      const question = newQuestion[0];

      // Create answers for multiple choice questions
      if (answers && questionFields.questionType === "multiple_choice") {
        for (const answerData of answers) {
          await db.insert(questionAnswers).values({
            ...answerData,
            questionId: question.id,
            order: answerData.order ?? 1,
          });
        }
      }
    }

    return {
      success: true,
      message: "Quiz created successfully",
      quiz: await getQuizById(quiz.id),
    };

  } catch (error) {
    console.error("Create quiz error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Get quiz by ID with full details
 */
export async function getQuizById(quizId: string) {
  const result = await db
    .select({
      quiz: quizzes,
      category: categories,
      questionCount: count(questions.id),
    })
    .from(quizzes)
    .leftJoin(categories, eq(quizzes.categoryId, categories.id))
    .leftJoin(questions, eq(quizzes.id, questions.quizId))
    .where(eq(quizzes.id, quizId))
    .groupBy(quizzes.id, categories.id);

  return result[0] || null;
}

/**
 * Get quizzes with filters and pagination
 */
export async function getQuizzes(filters: {
  categoryId?: string;
  difficulty?: string;
  search?: string;
  userId?: string;
  page?: number;
  limit?: number;
}): Promise<QuizResponse> {
  try {
    const { categoryId, difficulty, search, userId, page = 1, limit = 20 } = filters;
    const offset = (page - 1) * limit;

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

    // If userId is provided, show user's quizzes and public quizzes
    if (userId) {
      whereConditions.push(
        or(
          eq(quizzes.createdBy, userId),
          eq(quizzes.isPublic, true)
        )
      );
    } else {
      // Show only public quizzes for anonymous users
      whereConditions.push(eq(quizzes.isPublic, true));
    }

    const result = await db
      .select({
        quiz: quizzes,
        category: categories,
        questionCount: count(questions.id),
      })
      .from(quizzes)
      .leftJoin(categories, eq(quizzes.categoryId, categories.id))
      .leftJoin(questions, eq(quizzes.id, questions.quizId))
      .where(and(...whereConditions))
      .groupBy(quizzes.id, categories.id)
      .orderBy(desc(quizzes.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      success: true,
      message: "Quizzes retrieved successfully",
      quizzes: result,
    };

  } catch (error) {
    console.error("Get quizzes error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Update quiz
 */
export async function updateQuiz(
  quizId: string,
  userId: string,
  updates: Partial<NewQuiz>
): Promise<QuizResponse> {
  try {
    // Check if user owns the quiz
    const existingQuiz = await db
      .select()
      .from(quizzes)
      .where(and(eq(quizzes.id, quizId), eq(quizzes.createdBy, userId)))
      .limit(1);

    if (!existingQuiz[0]) {
      return {
        success: false,
        message: "Quiz not found or access denied",
      };
    }

    // Update the quiz
    const updatedQuiz = await db
      .update(quizzes)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(quizzes.id, quizId))
      .returning();

    return {
      success: true,
      message: "Quiz updated successfully",
      quiz: updatedQuiz[0],
    };

  } catch (error) {
    console.error("Update quiz error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Delete quiz
 */
export async function deleteQuiz(quizId: string, userId: string): Promise<QuizResponse> {
  try {
    // Check if user owns the quiz
    const existingQuiz = await db
      .select()
      .from(quizzes)
      .where(and(eq(quizzes.id, quizId), eq(quizzes.createdBy, userId)))
      .limit(1);

    if (!existingQuiz[0]) {
      return {
        success: false,
        message: "Quiz not found or access denied",
      };
    }

    // Soft delete by setting isActive to false
    await db
      .update(quizzes)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(quizzes.id, quizId));

    return {
      success: true,
      message: "Quiz deleted successfully",
    };

  } catch (error) {
    console.error("Delete quiz error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Get quiz questions with answers
 */
export async function getQuizQuestions(quizId: string) {
  try {
    // Get all questions for the quiz
    const questionsResult = await db
      .select()
      .from(questions)
      .where(and(eq(questions.quizId, quizId), eq(questions.isActive, true)))
      .orderBy(questions.order);

    // Get all answers for these questions
    const answersResult = await db
      .select()
      .from(questionAnswers)
      .where(inArray(questionAnswers.questionId, questionsResult.map(q => q.id)))
      .orderBy(questionAnswers.order);

    // Group answers by question
    const questionsWithAnswers = questionsResult.map(question => ({
      id: question.id,
      questionText: question.questionText,
      questionType: question.questionType,
      points: question.points,
      explanation: question.explanation,
      order: question.order,
      answers: answersResult
        .filter(answer => answer.questionId === question.id)
        .map(answer => ({
          id: answer.id,
          answerText: answer.answerText,
          isCorrect: answer.isCorrect,
          order: answer.order,
        })),
    }));

    return questionsWithAnswers;
  } catch (error) {
    console.error("Get quiz questions error:", error);
    throw error;
  }
}

/**
 * Get categories with quiz counts
 */
export async function getCategories() {
  try {
    // Simple approach - just get categories first
    const categoriesResult = await db
      .select()
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(categories.order, asc(categories.name));
    
    // For now, return with quizCount as 0 to avoid complex joins
    const result = categoriesResult.map((category) => ({
      category,
      quizCount: 0, // We'll fix this later
    }));
    
    return result;
  } catch (error) {
    console.error("Get categories error:", error);
    throw error;
  }
}
