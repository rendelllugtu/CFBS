import type { Express } from "express";
import { authStorage } from "./storage";
import { isAuthenticated } from "./replitAuth";

// Register auth-specific routes
export function registerAuthRoutes(app: Express): void {
  // Get current authenticated user
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      // Use claims.sub if available (Replit Auth), otherwise fallback to id (Mock)
      const userId = req.user.claims?.sub || req.user.id;
      const user = await authStorage.getUser(userId);
      
      // Fallback to session user if DB record is not found (prevents frontend logout)
      res.json(user || req.user);
    } catch (error) {
      console.error("Error fetching user:", error);
      // Even on error, if req.user exists, prefer returning it over a 500
      res.json(req.user);
    }
  });

  app.get("/api/auth/debug", (req: any, res) => {
    res.json({
      isAuthenticated: req.isAuthenticated(),
      sessionID: req.sessionID,
      user: req.user || null,
      session: req.session,
      nodeEnv: process.env.NODE_ENV,
      replId: process.env.REPL_ID || "Local"
    });
  });
}
