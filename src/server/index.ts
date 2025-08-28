import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { testConnection } from "../db/connection";
import authRoutes from "./routes/auth";
import quizRoutes from "./routes/quizzes";
import userRoutes from "./routes/users";
import attemptsRoutes from "./routes/attempts";
import leaderboardRoutes from "./routes/leaderboard";
import aiRoutes from "./routes/ai";
import Redis from "ioredis";
import dotenv from "dotenv";
import { authenticateToken } from "./middleware/auth";

// Load environment variables
dotenv.config();

// Redis client (singleton)
export const redis = (() => {
  try {
    const url = process.env.REDIS_URL;
    if (!url) return null as unknown as Redis; // optional
    const client = new Redis(url);
    client.on('error', (e) => console.warn('Redis error', e.message));
    client.on('connect', () => console.log('Redis connected'));
    return client;
  } catch (e) {
    console.warn('Redis init failed:', (e as Error).message);
    return null as unknown as Redis;
  }
})();

const app = express();
// Render assigns PORT. Fallback to API_PORT then 3001 for local/dev
const PORT = (process.env.PORT as unknown as number) || (process.env.API_PORT as unknown as number) || 3001;

// Middleware
// CORS: support single or comma-separated origins
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // allow non-browser clients
      const isAllowed = allowedOrigins.includes(origin);
      if (isAllowed) return callback(null, true);
      return callback(new Error(`CORS blocked: ${origin} not in ${allowedOrigins.join(", ")}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get("/health", async (req, res) => {
  try {
    const dbStatus = await testConnection();
    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      database: dbStatus ? "connected" : "disconnected",
      environment: process.env.NODE_ENV || "development",
    });
  } catch (error) {
    res.status(500).json({
      status: "unhealthy",
      timestamp: new Date().toISOString(),
      error: error.message,
    });
  }
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/users", userRoutes);
app.use("/api/attempts", attemptsRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/ai", aiRoutes);

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found",
    path: req.originalUrl,
  });
});

// Error handler
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Server error:", error);
  
  res.status(error.status || 500).json({
    success: false,
    message: error.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: error.stack }),
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 API base: http://localhost:${PORT}/api`);
});

export default app;
