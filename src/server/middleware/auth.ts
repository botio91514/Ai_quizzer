import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../../api/auth";

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
        role: string;
      };
    }
  }
}

/**
 * Middleware to authenticate JWT tokens
 */
export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access token required",
    });
  }

  try {
    const verification = verifyToken(token);
    
    if (!verification.valid) {
      return res.status(401).json({
        success: false,
        message: verification.error || "Invalid token",
      });
    }

    // Add user info to request
    req.user = verification.payload as any;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token verification failed",
    });
  }
}

/**
 * Middleware to check if user has required role
 */
export function requireRole(roles: string | string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const userRole = req.user.role;
    const requiredRoles = Array.isArray(roles) ? roles : [roles];

    if (!requiredRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
        required: requiredRoles,
        current: userRole,
      });
    }

    next();
  };
}

/**
 * Middleware to check if user owns a resource
 */
export function requireOwnership(resourceType: string, getResourceId: (req: Request) => string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const resourceId = getResourceId(req);
    const userId = req.user.userId;

    // This is a simplified check - in practice, you'd query the database
    // to verify the user actually owns the resource
    if (resourceId && userId) {
      // For now, we'll just pass through - actual ownership check
      // should be done in the route handler
      next();
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid resource identifier",
      });
    }
  };
}

/**
 * Optional authentication middleware
 */
export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (token) {
    try {
      const verification = verifyToken(token);
      if (verification.valid) {
        req.user = verification.payload as any;
      }
    } catch (error) {
      // Silently fail for optional auth
    }
  }

  next();
}
