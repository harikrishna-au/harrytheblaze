import { Request, Response, NextFunction } from "express";
import { createClerkClient } from "@clerk/clerk-sdk-node";
import { logger } from "@/utils/logger.js";
import { AuthenticationError, sendErrorResponse } from "@/utils/errors.js";
import type { AuthenticatedRequest } from "@/types/index.js";
import { allowedOrigins, env } from "@/config/env.js";
import { AuthService } from "@/services/AuthService.js";
import { createHash } from "crypto";
import rateLimit from "express-rate-limit";

const clerkClient = createClerkClient({ secretKey: env.CLERK_SECRET_KEY });
const authorizedParties = allowedOrigins;
const verifySessionToken = async (token: string) => {
  const payload = await clerkClient.verifyToken(token, {
    authorizedParties,
    issuer: env.CLERK_ISSUER,
  });
  if (
    typeof payload.sub !== "string" ||
    !payload.sub.startsWith("user_") ||
    typeof payload.sid !== "string" ||
    !payload.sid.startsWith("sess_")
  ) {
    throw new AuthenticationError("Invalid session token");
  }
  return payload;
};

// API sessions are bearer tokens only. The browser must never write a readable JWT cookie.
const extractToken = (req: Request): string | null => {
  // Check Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  return null;
};

// Authentication middleware
export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const token = extractToken(req);

    if (!token) {
      throw new AuthenticationError("No authentication token provided");
    }

    try {
      // Verify token with Clerk
      const tokenPayload = await verifySessionToken(token);

      // Get user details from our DB (sync if needed)
      // We pass the Clerk User ID (sub)
      // AuthService needs to be updated to handle this
      const { user, dbUser } = await AuthService.validateSession(tokenPayload.sub);

      // Attach user info to request
      req.user = user;
      req.dbUser = dbUser;

      // Also attach Clerk Auth info if useful
      // req.auth = tokenPayload;

      logger.debug("User authenticated successfully", {
        userId: user.userId,
        email: user.email,
      });

      next();
    } catch (err) {
      // If verifyToken fails
      throw new AuthenticationError("Invalid authentication token");
    }
  } catch (error) {
    logger.warn("Authentication failed", {
      error: error instanceof Error ? error.message : "Unknown error",
      ip: req.ip,
      userAgent: req.get("User-Agent"),
    });

    const message = error instanceof Error ? error.message : "Authentication failed";
    sendErrorResponse(res, 401, message);
  }
};

// Optional authentication middleware
export const optionalAuth = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const token = extractToken(req);

    if (token) {
      try {
        const tokenPayload = await verifySessionToken(token);
        const { user, dbUser } = await AuthService.validateSession(tokenPayload.sub);
        req.user = user;
        req.dbUser = dbUser;
      } catch (e) {
        // Ignore invalid token for optional auth
      }
    }

    next();
  } catch (error) {
    logger.debug("Optional authentication failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });

    next();
  }
};

const splitList = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

/** True only for people listed in ADMIN_EMAILS or ADMIN_USER_IDS. With neither set, nobody is an admin. */
export const isAdminUser = (user?: { userId?: string; email?: string } | null): boolean => {
  if (!user) return false;
  const emails = splitList(env.ADMIN_EMAILS);
  const ids = splitList(env.ADMIN_USER_IDS);
  return (
    (!!user.email && emails.includes(user.email.toLowerCase())) ||
    (!!user.userId && ids.includes(user.userId.toLowerCase()))
  );
};

/**
 * The site's own admin login. The admin panel on youreselected.in keeps an admin key after you sign in there;
 * the arena server checks that same key with the same Supabase function the panel uses, so there is one admin
 * login for everything and no second password to keep. Results are remembered briefly so each request does not
 * wait on a network call.
 */
const adminKeyCache = new Map<string, { ok: boolean; until: number }>();

const verifyAdminKey = async (key: string): Promise<boolean> => {
  const id = createHash("sha256").update(key).digest("hex");
  const hit = adminKeyCache.get(id);
  if (hit && hit.until > Date.now()) return hit.ok;

  let ok = false;
  try {
    const res = await fetch(`${env.SUPABASE_URL}/functions/v1/connect-admin`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.SUPABASE_KEY}`,
        "x-admin-key": key,
      },
      body: JSON.stringify({ action: "authenticate" }),
      signal: AbortSignal.timeout(5000),
    });
    ok = res.ok;
  } catch (err) {
    logger.warn("Admin key check failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
  }
  if (adminKeyCache.size > 200) adminKeyCache.clear();
  adminKeyCache.set(id, { ok, until: Date.now() + (ok ? 60_000 : 30_000) });
  return ok;
};

// Guessing the admin key is slowed down per visitor address (the server trusts Render's one proxy hop).
const adminKeyLimiter = rateLimit({
  windowMs: 60_000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Too many admin attempts. Try again in a minute." },
});

const adminKeyFrom = (req: Request): string | null => {
  const v = req.headers["x-admin-key"];
  return typeof v === "string" && v.trim() ? v.trim() : null;
};

// Admin middleware. Two ways in, both server-checked: the site's admin login (x-admin-key), or a signed-in user
// listed in ADMIN_EMAILS / ADMIN_USER_IDS. Answers exactly once.
export const requireAdmin = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void => {
  const key = adminKeyFrom(req);
  if (key) {
    adminKeyLimiter(req, res, async (limitErr?: unknown) => {
      if (limitErr) return next(limitErr as any);
      if (await verifyAdminKey(key)) {
        logger.info("Admin access granted (admin login)");
        return next();
      }
      sendErrorResponse(res, 403, "Admin access required");
    });
    return;
  }
  authenticateToken(req, res, () => {
    if (!isAdminUser(req.user)) {
      logger.warn("Admin access denied", { userId: req.user?.userId });
      sendErrorResponse(res, 403, "Admin access required");
      return;
    }
    logger.info("Admin access granted", { userId: req.user?.userId });
    next();
  });
};

// Rate limiting by user
export const rateLimitByUser = (maxRequests: number, windowMs: number) => {
  const userRequests = new Map<string, { count: number; resetTime: number }>();

  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const userId = req.user?.userId;

    if (!userId) {
      return next();
    }

    const now = Date.now();
    const userLimit = userRequests.get(userId);

    if (!userLimit || now > userLimit.resetTime) {
      // Reset or create new limit
      userRequests.set(userId, {
        count: 1,
        resetTime: now + windowMs,
      });
      return next();
    }

    if (userLimit.count >= maxRequests) {
      logger.warn("Rate limit exceeded for user", {
        userId,
        count: userLimit.count,
        maxRequests,
      });

      res.status(429).json({
        success: false,
        error: "Too many requests",
        code: "RATE_LIMIT_EXCEEDED",
        retryAfter: Math.ceil((userLimit.resetTime - now) / 1000),
      });
      return;
    }

    userLimit.count++;
    next();
  };
};

// Socket authentication middleware
export const authenticateSocket = async (token: string): Promise<any> => {
  try {
    if (!token) {
      throw new AuthenticationError("No authentication token provided");
    }

    const tokenPayload = await verifySessionToken(token);
    const expiresAt = Number(tokenPayload.exp) * 1000;
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      throw new AuthenticationError("Expired authentication token");
    }
    const { user, dbUser } = await AuthService.validateSession(tokenPayload.sub);

    logger.debug("Socket authenticated successfully", {
      userId: user.userId,
      email: user.email,
    });

    return { user, dbUser, expiresAt };
  } catch (error) {
    logger.warn("Socket authentication failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });

    throw error;
  }
};

/** Recheck a fresh Clerk token before extending an existing socket session. */
export const verifySocketRefresh = async (token: string, userId: string): Promise<number> => {
  const payload = await verifySessionToken(token);
  const expiresAt = Number(payload.exp) * 1000;
  if (payload.sub !== userId || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    throw new AuthenticationError("Invalid socket session");
  }
  return expiresAt;
};
