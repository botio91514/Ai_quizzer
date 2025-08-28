import { db } from "../db/connection";
import { leaderboard, users, quizAttempts } from "../db/schema";
import { eq, desc, asc, sql } from "drizzle-orm";

export interface LeaderboardResponse {
  success: boolean;
  message: string;
  leaderboard?: any[];
  userRank?: any;
  stats?: any;
}

/**
 * Get global leaderboard with rankings
 */
export async function getGlobalLeaderboard(limit = 50): Promise<LeaderboardResponse> {
  try {
    // Get leaderboard entries with user info
    const result = await db.execute(sql`
      SELECT 
        l.*,
        u.first_name,
        u.last_name,
        u.username,
        u.avatar,
        ROW_NUMBER() OVER (ORDER BY l.points DESC, l.total_score DESC) as rank
      FROM leaderboard l
      JOIN users u ON l.user_id = u.id
      WHERE u.is_active = true
      ORDER BY l.points DESC, l.total_score DESC
      LIMIT ${limit}
    `);

    return {
      success: true,
      message: "Leaderboard retrieved successfully",
      leaderboard: result,
    };

  } catch (error) {
    console.error("Get global leaderboard error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Get user's rank and stats
 */
export async function getUserRank(userId: string): Promise<LeaderboardResponse> {
  try {
    // Get user's rank
    const rankResult = await db.execute(sql`
      SELECT 
        l.*,
        u.first_name,
        u.last_name,
        u.username,
        u.avatar,
        ROW_NUMBER() OVER (ORDER BY l.points DESC, l.total_score DESC) as rank
      FROM leaderboard l
      JOIN users u ON l.user_id = u.id
      WHERE l.user_id = ${userId}
    `);

    // Get total users count for percentage calculation (those who are in leaderboard)
    const totalUsersResult = await db.execute(sql`
      SELECT COUNT(*) as total_users
      FROM leaderboard l
      JOIN users u ON l.user_id = u.id
      WHERE u.is_active = true
    `);

    const totalUsers = Number((totalUsersResult[0] as any)?.total_users ?? 0);

    if (!rankResult[0]) {
      // Graceful fallback: user has no leaderboard row yet
      // Return a default rank object instead of 400 so UI can render
      const percentage = totalUsers > 0 ? Math.round(((totalUsers + 1) / (totalUsers + 1)) * 100) : 100;
      return {
        success: true,
        message: "User has no leaderboard entry yet",
        userRank: {
          user_id: userId,
          points: 0,
          total_score: 0,
          average_score: 0,
          total_quizzes: 0,
          streak: 0,
          rank: totalUsers + 1,
          totalUsers: totalUsers + 1,
          percentage,
        },
      };
    }

    const userRank = rankResult[0] as any;
    const percentage = Math.round((userRank.rank / totalUsers) * 100);

    return {
      success: true,
      message: "User rank retrieved successfully",
      userRank: {
        ...userRank,
        totalUsers,
        percentage,
      },
    };

  } catch (error) {
    console.error("Get user rank error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Get leaderboard statistics
 */
export async function getLeaderboardStats(): Promise<LeaderboardResponse> {
  try {
    // Compute from core tables so values aren't zero when leaderboard is empty
    const [totals] = await db.execute(sql`
      SELECT
        (SELECT COUNT(*) FROM users u WHERE u.is_active = true)                              AS total_users,
        (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.is_completed = true)               AS total_quizzes,
        (SELECT COALESCE(AVG(qa.score), 0) FROM quiz_attempts qa WHERE qa.is_completed)    AS average_score,
        (SELECT COALESCE(MAX(qa.score), 0) FROM quiz_attempts qa WHERE qa.is_completed)    AS top_score
    `);

    const stats = totals as any;
    return {
      success: true,
      message: "Leaderboard stats retrieved successfully",
      stats: {
        total_users: Number(stats.total_users ?? 0),
        total_quizzes: Number(stats.total_quizzes ?? 0),
        average_score: Number(stats.average_score ?? 0),
        top_score: Number(stats.top_score ?? 0),
        // Provide camelCase mirrors for frontend convenience
        totalUsers: Number(stats.total_users ?? 0),
        totalQuizzes: Number(stats.total_quizzes ?? 0),
        averageScore: Number(stats.average_score ?? 0),
        topScore: Number(stats.top_score ?? 0),
      },
    };

  } catch (error) {
    console.error("Get leaderboard stats error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Get weekly leaderboard (last 7 days)
 */
export async function getWeeklyLeaderboard(limit = 20): Promise<LeaderboardResponse> {
  try {
    const result = await db.execute(sql`
      SELECT 
        u.first_name,
        u.last_name,
        u.username,
        u.avatar,
        COUNT(qa.id) as quizzes_this_week,
        SUM(qa.score) as total_score_week,
        AVG(qa.score) as average_score_week,
        ROW_NUMBER() OVER (ORDER BY COUNT(qa.id) DESC, SUM(qa.score) DESC) as rank
      FROM users u
      LEFT JOIN quiz_attempts qa ON u.id = qa.user_id 
        AND qa.completed_at >= NOW() - INTERVAL '7 days'
        AND qa.is_completed = true
      WHERE u.is_active = true
      GROUP BY u.id, u.first_name, u.last_name, u.username, u.avatar
      HAVING COUNT(qa.id) > 0
      ORDER BY quizzes_this_week DESC, total_score_week DESC
      LIMIT ${limit}
    `);

    return {
      success: true,
      message: "Weekly leaderboard retrieved successfully",
      leaderboard: result,
    };

  } catch (error) {
    console.error("Get weekly leaderboard error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Get category-specific leaderboard
 */
export async function getCategoryLeaderboard(categoryId: string, limit = 20): Promise<LeaderboardResponse> {
  try {
    const result = await db.execute(sql`
      SELECT 
        u.first_name,
        u.last_name,
        u.username,
        u.avatar,
        COUNT(qa.id) as quizzes_in_category,
        SUM(qa.score) as total_score_category,
        AVG(qa.score) as average_score_category,
        ROW_NUMBER() OVER (ORDER BY SUM(qa.score) DESC, COUNT(qa.id) DESC) as rank
      FROM users u
      LEFT JOIN quiz_attempts qa ON u.id = qa.user_id
      LEFT JOIN quizzes q ON qa.quiz_id = q.id
      WHERE u.is_active = true 
        AND q.category_id = ${categoryId}
        AND qa.is_completed = true
      GROUP BY u.id, u.first_name, u.last_name, u.username, u.avatar
      HAVING COUNT(qa.id) > 0
      ORDER BY total_score_category DESC, quizzes_in_category DESC
      LIMIT ${limit}
    `);

    return {
      success: true,
      message: "Category leaderboard retrieved successfully",
      leaderboard: result,
    };

  } catch (error) {
    console.error("Get category leaderboard error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}
