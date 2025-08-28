import { db } from "../db/connection";
import { users } from "../db/schema";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: {
    id: string;
    email: string;
    username: string;
    firstName?: string;
    lastName?: string;
    role: string;
  };
}

/**
 * User login endpoint
 */
export async function loginUser(credentials: LoginRequest): Promise<AuthResponse> {
  try {
    const { email, password } = credentials;

    // Find user by email
    const user = await db.select().from(users).where(eq(users.email, email)).limit(1);
    
    if (!user[0]) {
      return {
        success: false,
        message: "Invalid email or password",
      };
    }

    const foundUser = user[0];

    // Check if user is active
    if (!foundUser.isActive) {
      return {
        success: false,
        message: "Account is deactivated",
      };
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, foundUser.passwordHash);
    
    if (!isValidPassword) {
      return {
        success: false,
        message: "Invalid email or password",
      };
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: foundUser.id,
        email: foundUser.email,
        role: foundUser.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    // Update last login
    await db
      .update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, foundUser.id));

    return {
      success: true,
      message: "Login successful",
      token,
      user: {
        id: foundUser.id,
        email: foundUser.email,
        username: foundUser.username,
        firstName: foundUser.firstName || undefined,
        lastName: foundUser.lastName || undefined,
        role: foundUser.role,
      },
    };

  } catch (error) {
    console.error("Login error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * User signup endpoint
 */
export async function signupUser(userData: SignupRequest): Promise<AuthResponse> {
  try {
    const { email, username, password, firstName, lastName } = userData;

    // Check if email already exists
    const existingEmail = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existingEmail[0]) {
      return {
        success: false,
        message: "Email already registered",
      };
    }

    // Check if username already exists
    const existingUsername = await db.select().from(users).where(eq(users.username, username)).limit(1);
    if (existingUsername[0]) {
      return {
        success: false,
        message: "Username already taken",
      };
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const newUser = await db
      .insert(users)
      .values({
        email,
        username,
        passwordHash: hashedPassword,
        firstName,
        lastName,
        role: "user",
        isActive: true,
        isVerified: false, // Email verification can be added later
      })
      .returning();

    if (!newUser[0]) {
      return {
        success: false,
        message: "Failed to create user",
      };
    }

    const createdUser = newUser[0];

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: createdUser.id,
        email: createdUser.email,
        role: createdUser.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return {
      success: true,
      message: "User created successfully",
      token,
      user: {
        id: createdUser.id,
        email: createdUser.email,
        username: createdUser.username,
        firstName: createdUser.firstName || undefined,
        lastName: createdUser.lastName || undefined,
        role: createdUser.role,
      },
    };

  } catch (error) {
    console.error("Signup error:", error);
    return {
      success: false,
      message: "Internal server error",
    };
  }
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string): { valid: boolean; payload?: any; error?: string } {
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return { valid: true, payload };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return { valid: false, error: "Token expired" };
    } else if (error instanceof jwt.JsonWebTokenError) {
      return { valid: false, error: "Invalid token" };
    } else {
      return { valid: false, error: "Token verification failed" };
    }
  }
}

/**
 * Get user from token
 */
export async function getUserFromToken(token: string) {
  const verification = verifyToken(token);
  
  if (!verification.valid || !verification.payload) {
    return null;
  }

  const { userId } = verification.payload as { userId: string };
  
  const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return user[0] || null;
}

/**
 * Get user by ID
 */
export async function getUserById(id: string) {
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0] || null;
}
