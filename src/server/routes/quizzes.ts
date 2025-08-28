import { Router } from "express";
import { createQuiz, getQuizzes, getQuizById, updateQuiz, deleteQuiz, getCategories, getQuizQuestions } from "../../api/quizzes";
import { authenticateToken } from "../middleware/auth";

const router = Router();

/**
 * GET /api/quizzes
 * Get quizzes with filters and pagination
 */
router.get("/", async (req, res) => {
  try {
    const { categoryId, difficulty, search, page, limit } = req.query;
    
    const result = await getQuizzes({
      categoryId: categoryId as string,
      difficulty: difficulty as string,
      search: search as string,
      page: page ? parseInt(page as string) : 1,
      limit: limit ? parseInt(limit as string) : 20,
    });

    res.json(result);
  } catch (error) {
    console.error("Get quizzes error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/quizzes/categories
 * Get all categories
 */
router.get("/categories", async (req, res) => {
  try {
    const categories = await getCategories();
    res.json({
      success: true,
      message: "Categories retrieved successfully",
      categories,
    });
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/quizzes/:id
 * Get quiz by ID
 */
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const quiz = await getQuizById(id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    res.json({
      success: true,
      message: "Quiz retrieved successfully",
      quiz,
    });
  } catch (error) {
    console.error("Get quiz error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * POST /api/quizzes
 * Create new quiz (requires authentication)
 */
router.post("/", authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const result = await createQuiz(userId, req.body);

    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Create quiz error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * PUT /api/quizzes/:id
 * Update quiz (requires authentication and ownership)
 */
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const result = await updateQuiz(id, userId, req.body);

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Update quiz error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * DELETE /api/quizzes/:id
 * Delete quiz (requires authentication and ownership)
 */
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const result = await deleteQuiz(id, userId);

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Delete quiz error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/quizzes/:id/questions
 * Get quiz questions with answers
 */
router.get("/:id/questions", async (req, res) => {
  try {
    const { id } = req.params;
    const questions = await getQuizQuestions(id);

    res.json({
      success: true,
      message: "Quiz questions retrieved successfully",
      questions,
    });
  } catch (error) {
    console.error("Get quiz questions error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

export default router;
