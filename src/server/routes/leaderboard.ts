import { Router } from "express";
import { 
  getGlobalLeaderboard, 
  getUserRank, 
  getLeaderboardStats, 
  getWeeklyLeaderboard,
  getCategoryLeaderboard 
} from "../../api/leaderboard";
import { authenticateToken } from "../middleware/auth";
import { redis } from "../index";

const router = Router();

/**
 * GET /api/leaderboard
 * Get global leaderboard
 */
router.get("/", async (req, res) => {
  try {
    const { limit } = req.query;
    const parsedLimit = limit ? parseInt(limit as string) : 50;
    const cacheKey = `leaderboard:global:${parsedLimit}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const result = await getGlobalLeaderboard(parsedLimit);

    if (result.success) {
      if (redis) await redis.setex(cacheKey, 60, JSON.stringify(result));
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Get global leaderboard error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/leaderboard/weekly
 * Get weekly leaderboard
 */
router.get("/weekly", async (req, res) => {
  try {
    const { limit } = req.query;
    const parsedLimit = limit ? parseInt(limit as string) : 20;
    const cacheKey = `leaderboard:weekly:${parsedLimit}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }
    const result = await getWeeklyLeaderboard(parsedLimit);

    if (result.success) {
      if (redis) await redis.setex(cacheKey, 60, JSON.stringify(result));
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Get weekly leaderboard error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/leaderboard/category/:categoryId
 * Get category-specific leaderboard
 */
router.get("/category/:categoryId", async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { limit } = req.query;
    const parsedLimit = limit ? parseInt(limit as string) : 20;
    const cacheKey = `leaderboard:category:${categoryId}:${parsedLimit}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }
    const result = await getCategoryLeaderboard(categoryId, parsedLimit);

    if (result.success) {
      if (redis) await redis.setex(cacheKey, 120, JSON.stringify(result));
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Get category leaderboard error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/leaderboard/stats
 * Get leaderboard statistics
 */
router.get("/stats", async (req, res) => {
  try {
    const cacheKey = `leaderboard:stats`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }
    const result = await getLeaderboardStats();

    if (result.success) {
      if (redis) await redis.setex(cacheKey, 30, JSON.stringify(result));
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("Get leaderboard stats error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * GET /api/leaderboard/user/:userId
 * Get user's rank and stats
 */
router.get("/user/:userId", authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;

    // Users can only access their own rank
    if (userId !== req.user!.userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const result = await getUserRank(userId);

    if (result.success) {
      res.json(result);
    } else {
      // Graceful fallback: return default rank so UI can render before any attempts exist
      res.json({
        success: true,
        message: "User has no leaderboard entry yet",
        userRank: {
          user_id: userId,
          points: 0,
          total_score: 0,
          average_score: 0,
          total_quizzes: 0,
          streak: 0,
          rank: 1,
          totalUsers: 1,
          percentage: 100,
        },
      });
    }
  } catch (error) {
    console.error("Get user rank error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

export default router;
