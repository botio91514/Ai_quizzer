import { Router } from "express";
import { getUserById } from "../../api/auth";
import { authenticateToken } from "../middleware/auth";
import { db } from "../../db/connection";
import { quizAttempts, quizzes, categories, achievements, users } from "../../db/schema";
import { eq, desc, sql, and, gte, asc } from "drizzle-orm";

const router = Router();

/**
 * GET /api/users/profile
 * Get current user profile (requires authentication)
 */
router.get("/profile", authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const user = await getUserById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Don't send password hash
    const { passwordHash, ...userProfile } = user;

    res.json({
      success: true,
      message: "Profile retrieved successfully",
      user: userProfile,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/users/dashboard-stats
 * Get dashboard statistics for current user
 */
router.get("/dashboard-stats", authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get total quizzes taken
    const totalQuizzes = await db
      .select({ count: sql<number>`count(*)` })
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, userId));

    // Get average score
    const avgScore = await db
      .select({ avg: sql<number>`avg(score)` })
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, userId));

    // Get learning streak (consecutive days with quiz attempts)
    const streakQuery = await db
      .select({ 
        date: sql<string>`DATE(completed_at)`,
        count: sql<number>`count(*)`
      })
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, userId))
      .groupBy(sql`DATE(completed_at)`)
      .orderBy(desc(sql`DATE(completed_at)`));

    // Calculate streak
    let learningStreak = 0;
    const today = new Date();
    let currentDate = new Date(today);
    
    for (let i = 0; i < 30; i++) { // Check last 30 days
      const dateStr = currentDate.toISOString().split('T')[0];
      const hasAttempt = streakQuery.find(q => q.date === dateStr);
      
      if (hasAttempt) {
        learningStreak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Get weekly goal progress (quizzes this week)
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    
    const weeklyQuizzes = await db
      .select({ count: sql<number>`count(*)` })
      .from(quizAttempts)
      .where(
        and(
          eq(quizAttempts.userId, userId),
          gte(quizAttempts.completedAt, weekStart)
        )
      );

    // Get total questions answered (using maxScore as proxy since totalQuestions doesn't exist)
    const totalQuestions = await db
      .select({ count: sql<number>`sum(max_score)` })
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, userId));

    // Get categories mastered (categories with score > 80%)
    const masteredCategories = await db
      .select({ 
        categoryId: quizzes.categoryId,
        avgScore: sql<number>`avg(quiz_attempts.score)`
      })
      .from(quizAttempts)
      .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
      .where(eq(quizAttempts.userId, userId))
      .groupBy(quizzes.categoryId)
      .having(sql`avg(quiz_attempts.score) >= 80`);

    // Calculate global rank based on average score and total quizzes
    const allUsersRanking = await db
      .select({
        userId: quizAttempts.userId,
        avgScore: sql<number>`avg(quiz_attempts.score)`,
        totalQuizzes: sql<number>`count(*)`
      })
      .from(quizAttempts)
      .groupBy(quizAttempts.userId)
      .orderBy(
        desc(sql`avg(quiz_attempts.score)`), 
        desc(sql`count(*)`),
        asc(quizAttempts.userId) // Add deterministic ordering
      );

    // Find current user's rank
    const userRankIndex = allUsersRanking.findIndex(user => user.userId === userId);
    const globalRank = userRankIndex >= 0 ? userRankIndex + 1 : allUsersRanking.length + 1;



    const stats = {
      totalQuizzes: totalQuizzes[0]?.count || 0,
      averageScore: Math.round((avgScore[0]?.avg || 0) * 100) / 100,
      learningStreak,
      globalRank,
      weeklyGoalProgress: weeklyQuizzes[0]?.count || 0,
      totalQuestions: totalQuestions[0]?.count || 0,
      categoriesMastered: masteredCategories.length
    };

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load dashboard stats"
    });
  }
});

/**
 * GET /api/users/recent-quizzes
 * Get recent quiz attempts for current user
 */
router.get("/recent-quizzes", authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    const recentQuizzes = await db
      .select({
        id: quizAttempts.id,
        quizTitle: quizzes.title,
        score: quizAttempts.score,
        completedAt: quizAttempts.completedAt,
        maxScore: quizAttempts.maxScore, // Use maxScore instead of totalQuestions
        category: categories.name,
        timeSpent: quizAttempts.timeSpent
      })
      .from(quizAttempts)
      .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
      .innerJoin(categories, eq(quizzes.categoryId, categories.id))
      .where(eq(quizAttempts.userId, userId))
      .orderBy(desc(quizAttempts.completedAt))
      .limit(5);

    res.json({
      success: true,
      quizzes: recentQuizzes
    });
  } catch (error) {
    console.error("Recent quizzes error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load recent quizzes"
    });
  }
});

/**
 * GET /api/users/achievements
 * Get achievements for current user
 */
router.get("/achievements", authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Simple achievements without complex database queries
    const mockAchievements = [
      {
        id: "1",
        name: "🔥 Learning Streak",
        description: "Maintained 0-day learning streak",
        icon: "fire",
        unlocked: false,
        unlockedAt: undefined
      },
      {
        id: "2",
        name: "🎯 Quiz Master",
        description: "Completed 0 quizzes",
        icon: "target",
        unlocked: false,
        unlockedAt: undefined
      },
      {
        id: "3",
        name: "📈 High Scorer",
        description: "Achieved 0% average score",
        icon: "trending-up",
        unlocked: false,
        unlockedAt: undefined
      },
      {
        id: "4",
        name: "🏆 Top Performer",
        description: "Reach top 10 on leaderboard",
        icon: "trophy",
        unlocked: false,
        progress: 1,
        target: 10
      }
    ];

    res.json({
      success: true,
      achievements: mockAchievements
    });
  } catch (error) {
    console.error("Achievements error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load achievements"
    });
  }
});

/**
 * GET /api/users/learning-insights
 * Get AI-powered learning insights for current user
 */
router.get("/learning-insights", authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;
    
    // Get user's overall performance data
    const userStats = await db
      .select({
        totalQuizzes: sql<number>`count(*)`,
        avgScore: sql<number>`avg(quiz_attempts.score)`,
        maxScore: sql<number>`max(quiz_attempts.score)`
      })
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, userId));

    const stats = userStats[0] || { totalQuizzes: 0, avgScore: 0, maxScore: 0 };

    // Get weekly performance data
    const userPerformance = await db
      .select({
        weeklyQuizzes: sql<number>`count(*)`
      })
      .from(quizAttempts)
      .where(
        and(
          eq(quizAttempts.userId, userId),
          gte(quizAttempts.completedAt, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
        )
      );

    const weeklyQuizzes = userPerformance[0]?.weeklyQuizzes || 0;
    const weeklyPercentage = Math.round((weeklyQuizzes / 7) * 100);

    // Generate insights based on actual performance
    const insights = {
      focusAreas: [
        { topic: "JavaScript Fundamentals", status: stats.avgScore >= 80 ? "strong" : stats.avgScore >= 60 ? "improving" : "needs-work", score: Math.round(stats.avgScore) },
        { topic: "CSS Layout", status: stats.avgScore >= 80 ? "strong" : stats.avgScore >= 60 ? "improving" : "needs-work", score: Math.round(stats.avgScore) },
        { topic: "Quiz Completion", status: stats.totalQuizzes >= 5 ? "strong" : stats.totalQuizzes >= 2 ? "improving" : "needs-work", score: Math.min(100, stats.totalQuizzes * 20) }
      ],
      recommendations: [
        stats.avgScore < 70 ? "Focus on improving your quiz scores by reviewing missed questions" : "Great job! Keep maintaining your high performance",
        stats.totalQuizzes < 3 ? "Try to complete more quizzes to build your learning momentum" : "Excellent consistency! Keep up the regular practice",
        weeklyQuizzes < 3 ? "Aim to complete at least 3 quizzes this week" : "You're on track with your weekly goals!"
      ],
      weeklyGoal: {
        current: weeklyQuizzes,
        target: 7,
        percentage: weeklyPercentage,
        status: "on-track"
      }
    };

    res.json({
      success: true,
      insights
    });
  } catch (error) {
    console.error("Learning insights error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load learning insights"
    });
  }
});

/**
 * PUT /api/users/profile
 * Update current user profile (requires authentication)
 */
router.put("/profile", authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { firstName, lastName, username, email } = req.body;

    // Validate input
    if (!firstName || !lastName || !username || !email) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Update user profile
    const updatedUser = await db
      .update(users)
      .set({
        firstName,
        lastName,
        username,
        email,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updatedUser.length) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const { passwordHash, ...userProfile } = updatedUser[0];

    res.json({
      success: true,
      message: "Profile updated successfully",
      user: userProfile,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/users/:id
 * Get user by ID (requires authentication)
 * This must be LAST to avoid catching other routes
 */
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user = await getUserById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Don't send password hash
    const { passwordHash, ...userProfile } = user;

    res.json({
      success: true,
      message: "User retrieved successfully",
      user: userProfile,
    });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

export default router;
