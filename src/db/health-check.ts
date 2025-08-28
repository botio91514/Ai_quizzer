import { db, testConnection } from "./connection";
import { sql } from "drizzle-orm";

export interface DatabaseHealth {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  connection: boolean;
  tables: TableHealth[];
  performance: PerformanceMetrics;
  errors: string[];
}

export interface TableHealth {
  name: string;
  recordCount: number;
  lastUpdated: string | null;
  status: "healthy" | "warning" | "error";
}

export interface PerformanceMetrics {
  queryTime: number;
  connectionPool: {
    active: number;
    idle: number;
    total: number;
  };
  slowQueries: number;
}

/**
 * Comprehensive database health check
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealth> {
  const startTime = Date.now();
  const errors: string[] = [];
  const tables: TableHealth[] = [];
  
  try {
    // Test basic connection
    const connectionStatus = await testConnection();
    
    if (!connectionStatus) {
      return {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        connection: false,
        tables: [],
        performance: {
          queryTime: Date.now() - startTime,
          connectionPool: { active: 0, idle: 0, total: 0 },
          slowQueries: 0,
        },
        errors: ["Database connection failed"],
      };
    }

    // Check table health
    const tableNames = [
      "users", "categories", "quizzes", "questions", 
      "question_answers", "quiz_attempts", "attempt_answers",
      "achievements", "leaderboard"
    ];

    for (const tableName of tableNames) {
      try {
        const result = await db.execute(sql`SELECT COUNT(*) as count, MAX(updated_at) as last_updated FROM ${sql.identifier(tableName)}`);
        const count = result[0]?.count || 0;
        const lastUpdated = result[0]?.last_updated;
        
        let status: "healthy" | "warning" | "error" = "healthy";
        if (count === 0) status = "warning";
        if (count > 1000000) status = "warning"; // Large tables
        
        tables.push({
          name: tableName,
          recordCount: Number(count),
          lastUpdated: lastUpdated ? new Date(lastUpdated).toISOString() : null,
          status,
        });
      } catch (error) {
        errors.push(`Failed to check table ${tableName}: ${error}`);
        tables.push({
          name: tableName,
          recordCount: -1,
          lastUpdated: null,
          status: "error",
        });
      }
    }

    // Check performance metrics
    const performanceQuery = await db.execute(sql`
      SELECT 
        COUNT(*) as active_connections,
        (SELECT setting::int FROM pg_settings WHERE name = 'max_connections') as max_connections
      FROM pg_stat_activity 
      WHERE state = 'active'
    `);
    
    const activeConnections = performanceQuery[0]?.active_connections || 0;
    const maxConnections = performanceQuery[0]?.max_connections || 100;
    const idleConnections = maxConnections - activeConnections;

    // Check for slow queries
    const slowQueries = await db.execute(sql`
      SELECT COUNT(*) as count 
      FROM pg_stat_activity 
      WHERE state = 'active' 
      AND query_start < NOW() - INTERVAL '5 minutes'
    `);

    const performance: PerformanceMetrics = {
      queryTime: Date.now() - startTime,
      connectionPool: {
        active: Number(activeConnections),
        idle: Number(idleConnections),
        total: Number(maxConnections),
      },
      slowQueries: Number(slowQueries[0]?.count || 0),
    };

    // Determine overall status
    let status: "healthy" | "degraded" | "unhealthy" = "healthy";
    
    if (errors.length > 0) {
      status = "unhealthy";
    } else if (
      tables.some(t => t.status === "error") ||
      performance.connectionPool.active > performance.connectionPool.total * 0.8 ||
      performance.slowQueries > 5
    ) {
      status = "degraded";
    }

    return {
      status,
      timestamp: new Date().toISOString(),
      connection: true,
      tables,
      performance,
      errors,
    };

  } catch (error) {
    return {
      status: "unhealthy",
      timestamp: new Date().toISOString(),
      connection: false,
      tables: [],
      performance: {
        queryTime: Date.now() - startTime,
        connectionPool: { active: 0, idle: 0, total: 0 },
        slowQueries: 0,
      },
      errors: [`Health check failed: ${error}`],
    };
  }
}

/**
 * Quick database status check
 */
export async function isDatabaseHealthy(): Promise<boolean> {
  try {
    const health = await checkDatabaseHealth();
    return health.status === "healthy";
  } catch {
    return false;
  }
}

/**
 * Get database statistics
 */
export async function getDatabaseStats() {
  try {
    const stats = await db.execute(sql`
      SELECT 
        schemaname,
        tablename,
        attname,
        n_distinct,
        correlation
      FROM pg_stats 
      WHERE schemaname = 'public'
      ORDER BY tablename, attname
    `);

    return stats;
  } catch (error) {
    console.error("Failed to get database stats:", error);
    return [];
  }
}

/**
 * Monitor database performance
 */
export async function monitorDatabasePerformance() {
  const startTime = Date.now();
  
  try {
    // Test query performance
    const testQuery = await db.execute(sql`SELECT NOW() as timestamp`);
    const queryTime = Date.now() - startTime;

    // Check connection pool status
    const poolStatus = await db.execute(sql`
      SELECT 
        COUNT(*) as total_connections,
        COUNT(CASE WHEN state = 'active' THEN 1 END) as active_connections,
        COUNT(CASE WHEN state = 'idle' THEN 1 END) as idle_connections
      FROM pg_stat_activity
    `);

    return {
      queryTime,
      poolStatus: poolStatus[0],
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    return {
      queryTime: -1,
      poolStatus: null,
      timestamp: new Date().toISOString(),
      error: error.message,
    };
  }
}

/**
 * Database maintenance recommendations
 */
export async function getMaintenanceRecommendations(): Promise<string[]> {
  const recommendations: string[] = [];
  
  try {
    // Check for tables that might need VACUUM
    const vacuumCheck = await db.execute(sql`
      SELECT 
        schemaname,
        tablename,
        n_dead_tup,
        n_live_tup,
        last_vacuum,
        last_autovacuum
      FROM pg_stat_user_tables 
      WHERE n_dead_tup > n_live_tup * 0.1
    `);

    if (vacuumCheck.length > 0) {
      recommendations.push("Some tables may benefit from VACUUM operations");
    }

    // Check for missing indexes
    const indexCheck = await db.execute(sql`
      SELECT 
        t.tablename,
        c.reltuples,
        c.relpages
      FROM pg_tables t
      JOIN pg_class c ON c.relname = t.tablename
      WHERE c.reltuples > 1000 AND c.relpages > 100
    `);

    if (indexCheck.length > 0) {
      recommendations.push("Consider adding indexes to large tables for better performance");
    }

    // Check for long-running queries
    const longQueries = await db.execute(sql`
      SELECT COUNT(*) as count
      FROM pg_stat_activity 
      WHERE state = 'active' 
      AND query_start < NOW() - INTERVAL '1 minute'
    `);

    if (Number(longQueries[0]?.count || 0) > 0) {
      recommendations.push("Monitor long-running queries that may impact performance");
    }

  } catch (error) {
    recommendations.push("Unable to generate maintenance recommendations");
  }

  return recommendations;
}
