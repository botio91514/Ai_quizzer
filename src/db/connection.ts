import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import dotenv from "dotenv";

// Ensure environment variables are loaded even if this module is imported
dotenv.config();

// Debug: Log environment variables
console.log("🔍 Environment variables:");
console.log("DB_USER:", process.env.DB_USER);
console.log("DB_PASSWORD:", process.env.DB_PASSWORD ? "***SET***" : "NOT SET");
console.log("DB_HOST:", process.env.DB_HOST);
console.log("DB_PORT:", process.env.DB_PORT);
console.log("DB_NAME:", process.env.DB_NAME);

// Database connection configuration
let connectionString = process.env.DATABASE_URL || 
  `postgresql://${process.env.DB_USER || "postgres"}:${process.env.DB_PASSWORD || "password"}@${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || "5432"}/${process.env.DB_NAME || "ai_quizzer"}`;

// In production (e.g., Render), Postgres often requires SSL/TLS. Ensure sslmode=require.
const shouldRequireSSL = (process.env.DB_SSL?.toLowerCase() === "true") || process.env.NODE_ENV === "production" || !!process.env.RENDER;
if (shouldRequireSSL) {
  const hasQuery = connectionString.includes("?");
  const hasSslMode = /sslmode=/i.test(connectionString);
  if (!hasSslMode) {
    connectionString += hasQuery ? "&sslmode=require" : "?sslmode=require";
  }
}

console.log("🔗 Connection string:", connectionString.replace(/:[^:@]*@/, ":***@"));

// Create postgres client
const client = postgres(connectionString, {
  max: 10, // Maximum number of connections
  idle_timeout: 20, // Close idle connections after 20 seconds
  connect_timeout: 10, // Connection timeout
  // Enforce TLS when required by the environment/provider
  ssl: shouldRequireSSL ? "require" : undefined,
});

// Create drizzle instance
export const db = drizzle(client, { schema });

// Export the client for manual queries if needed
export { client };

// Database connection test function
export async function testConnection() {
  try {
    const result = await client`SELECT NOW()`;
    console.log("✅ Database connected successfully:", result[0]);
    return true;
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    return false;
  }
}

// Graceful shutdown function
export async function closeConnection() {
  try {
    await client.end();
    console.log("✅ Database connection closed successfully");
  } catch (error) {
    console.error("❌ Error closing database connection:", error);
  }
}
