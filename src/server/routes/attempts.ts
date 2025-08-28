import { Router } from "express";
import { submitQuizAttempt, getUserQuizAttempts, getQuizAttemptById } from "../../api/attempts";
import { authenticateToken } from "../middleware/auth";
import { sendOtpEmail, createTransport } from "../mailer";
import nodemailer from "nodemailer";

const router = Router();

/**
 * POST /api/attempts/submit
 * Submit quiz attempt with answers
 */
router.post("/submit", authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const result = await submitQuizAttempt(userId, req.body);

    if (result.success) {
      // Optional: email notification if SMTP config present
      try {
        if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS && req.user?.email) {
          const transporter = createTransport();
          const from = process.env.EMAIL_FROM || 'AI Quizzer <no-reply@aiquizzer.local>';
          const score = (result as any)?.attempt?.percentage ?? (result as any)?.attempt?.score ?? 0;
          await transporter.sendMail({
            from,
            to: req.user!.email,
            subject: 'Your quiz results',
            html: `<p>Great job! Your latest quiz score: <b>${score}%</b>.</p>`
          });
        }
      } catch (e) {
        console.warn('Email notification failed:', e);
      }
      res.status(201).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Submit quiz attempt error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/attempts/user/:userId
 * Get user's quiz attempts with filters
 */
router.get("/user/:userId", authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { quizId, isCompleted, page, limit } = req.query;

    // Users can only access their own attempts
    if (userId !== req.user!.userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const result = await getUserQuizAttempts({
      userId,
      quizId: quizId as string,
      isCompleted: isCompleted === "true",
      page: page ? parseInt(page as string) : 1,
      limit: limit ? parseInt(limit as string) : 20,
    });

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Get user attempts error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/attempts/:id
 * Get specific quiz attempt by ID
 */
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const attempt = await getQuizAttemptById(id);

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Quiz attempt not found",
      });
    }

    // Users can only access their own attempts
    if (attempt.attempt.userId !== req.user!.userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    res.json({
      success: true,
      message: "Quiz attempt retrieved successfully",
      attempt,
    });
  } catch (error) {
    console.error("Get quiz attempt error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

export default router;
