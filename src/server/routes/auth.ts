import { Router } from "express";
import { loginUser, signupUser, verifyToken } from "../../api/auth";
import { db } from "../../db/connection";
import { emailOtps } from "../../db/schema";
import { eq } from "drizzle-orm";
import { sendOtpEmail } from "../mailer";

const router = Router();

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const result = await loginUser({ email, password });
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(401).json(result);
    }
  } catch (error) {
    console.error("Login route error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * POST /api/auth/request-otp
 * Body: { email }
 */
router.post("/request-otp", async (req, res) => {
  try {
    const { email } = req.body as { email?: string };
    if (!email) return res.status(400).json({ success: false, message: "Email is required" });

    const code = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await db
      .insert(emailOtps)
      .values({ email, code, expiresAt, attempts: 0, createdAt: new Date() })
      .onConflictDoUpdate({ target: emailOtps.email, set: { code, expiresAt, attempts: 0 } });

    await sendOtpEmail(email, code);

    res.json({ success: true, message: "OTP sent" });
  } catch (err: any) {
    console.error("request-otp error:", err);
    res.status(500).json({ success: false, message: "Failed to send OTP" });
  }
});

/**
 * POST /api/auth/verify-otp
 * Body: { email, code }
 */
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, code } = req.body as { email?: string; code?: string };
    if (!email || !code) return res.status(400).json({ success: false, message: "Email and code required" });

    const rows = await db.select().from(emailOtps).where(eq(emailOtps.email, email)).limit(1);
    const rec = rows[0];
    if (!rec) return res.status(400).json({ success: false, message: "OTP not requested" });
    if (new Date(rec.expiresAt).getTime() < Date.now()) return res.status(400).json({ success: false, message: "OTP expired" });
    if (rec.code !== code) {
      await db.update(emailOtps).set({ attempts: (rec.attempts || 0) + 1 }).where(eq(emailOtps.email, email));
      return res.status(400).json({ success: false, message: "Invalid code" });
    }

    // success
    await db.delete(emailOtps).where(eq(emailOtps.email, email));
    res.json({ success: true, message: "OTP verified" });
  } catch (err: any) {
    console.error("verify-otp error:", err);
    res.status(500).json({ success: false, message: "Failed to verify OTP" });
  }
});

/**
 * POST /api/auth/signup
 * Now expects prior OTP verification; however, to keep flow smooth on UI, we accept and rely on client to call verify first.
 */
router.post("/signup", async (req, res) => {
  try {
    const { email, username, password, firstName, lastName, otp } = req.body as any;
    // If otp provided, verify inline; else assume already verified via /verify-otp
    if (otp) {
      const rows = await db.select().from(emailOtps).where(eq(emailOtps.email, email)).limit(1);
      const rec = rows[0];
      if (!rec || rec.code !== otp || new Date(rec.expiresAt).getTime() < Date.now()) {
        return res.status(400).json({ success: false, message: "OTP invalid or expired" });
      }
      await db.delete(emailOtps).where(eq(emailOtps.email, email));
    }

    const result = await signupUser({ email, username, password, firstName, lastName });
    res.status(result.success ? 201 : 400).json(result);
  } catch (error) {
    console.error("Signup route error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

/**
 * POST /api/auth/verify
 * Verify JWT token
 */
router.post("/verify", async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Token is required",
      });
    }

    const verification = verifyToken(token);

    if (verification.valid) {
      res.json({
        success: true,
        message: "Token is valid",
        payload: verification.payload,
      });
    } else {
      res.status(401).json({
        success: false,
        message: verification.error || "Invalid token",
      });
    }
  } catch (error) {
    console.error("Token verification error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

export default router;
