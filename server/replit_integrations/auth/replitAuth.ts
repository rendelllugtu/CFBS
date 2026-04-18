import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { authStorage } from "./storage";

const getOidcConfig = memoize(
  async () => {
    if (!process.env.REPL_ID) {
      console.warn("[Auth] No REPL_ID found. Using mock OIDC configuration for local development.");
      return {} as any; // Stub for local dev
    }
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  
  let sessionStore: any;
  if (process.env.REPL_ID) {
    const pgStore = connectPg(session);
    sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      ttl: sessionTtl,
      tableName: "sessions",
    });
  } else {
    console.log("[Auth] Using MEMORY session store for local development stability.");
  }

  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: true,
    saveUninitialized: true,
    rolling: true,
    name: "cavite.sid", // Custom name to avoid conflicts
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
      sameSite: "lax",
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(claims: any) {
  await authStorage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  if (!process.env.REPL_ID) {
    console.log("[Auth] NO REPL_ID detected. Running in local development mode.");
    console.warn("[Auth] Skipping OIDC setup on localhost.");
    
    passport.serializeUser((user: Express.User, cb) => cb(null, user));
    passport.deserializeUser((user: Express.User, cb) => cb(null, user));
    
    // Stub login for local dev
    app.get("/api/login", async (req, res) => {
      const username = (req.query.username as string) || "local-user";
      const password = (req.query.password as string) || "";
      const isAdminUser = username.toLowerCase() === "admin" || username === "Admin";
      
      // If they explicitly try to login as Admin, check for password '123'
      if (isAdminUser && password !== "123") {
        return res.status(401).send("Invalid credentials for Admin account. Password must be '123'.");
      }

      const mockUser = { 
        id: isAdminUser ? "admin-id" : "1", 
        username: username,
        email: isAdminUser ? "admin@example.com" : "local@example.com",
        firstName: isAdminUser ? "Admin" : "Local",
        lastName: "User",
        role: isAdminUser ? "admin" : "customer",
        // Add fields that the middleware/routes expect
        expires_at: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 1 week
        claims: {
          sub: isAdminUser ? "admin-id" : "1",
          email: isAdminUser ? "admin@example.com" : "local@example.com",
          first_name: isAdminUser ? "Admin" : "Local",
          last_name: "User"
        }
      };
      
      // Ensure user exists in our DB so foreign keys work
      await authStorage.upsertUser({
        id: mockUser.id,
        email: mockUser.email,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        role: mockUser.role,
        profileImageUrl: null
      });

      const returnTo = (req.query.returnTo as string) || req.get("referer") || "/";
      req.login(mockUser, (err) => {
        if (err) {
          console.error("[Auth Login Error]", err);
          return res.status(500).send("Login failed internally");
        }
        
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("[Auth Session Save Error]", saveErr);
            return res.status(500).send("Failed to save session");
          }
          console.log(`[Auth] User ${username} logged in successfully, session saved. Redirecting to ${returnTo}`);
          res.redirect(returnTo);
        });
      });
    });

    app.get("/api/logout", (req, res) => {
      req.logout(() => {
        res.redirect("/");
      });
    });
    
    return;
  }

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };

  // Keep track of registered strategies
  const registeredStrategies = new Set<string>();

  // Helper function to ensure strategy exists for a domain
  const ensureStrategy = (domain: string) => {
    const strategyName = `replitauth:${domain}`;
    if (!registeredStrategies.has(strategyName)) {
      const strategy = new Strategy(
        {
          name: strategyName,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify
      );
      passport.use(strategy);
      registeredStrategies.add(strategyName);
    }
  };

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    ensureStrategy(req.hostname);
    passport.authenticate(`replitauth:${req.hostname}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    ensureStrategy(req.hostname);
    passport.authenticate(`replitauth:${req.hostname}`, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login",
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // In local development or for mock users, we might not have expires_at
  // If REPL_ID is missing, we are in local dev mode.
  if (!user.expires_at && !process.env.REPL_ID) {
    return next();
  }

  if (!user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};
