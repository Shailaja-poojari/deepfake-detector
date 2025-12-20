import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { insertUserSchema, insertAnalysisSchema } from "@shared/schema";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth Setup
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "dev_secret",
      resave: false,
      saveUninitialized: false,
      cookie: { secure: app.get("env") === "production" },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) return done(null, false, { message: "Incorrect username." });
        
        // In a real app, use comparePasswords. For this lite build with simple storage/seeding:
        // We will assume plain text for seeded users or implement proper hash for new users
        // For simplicity in this demo, we'll try to compare directly first (if seeded plain) 
        // OR compare hash. 
        // Let's strictly use hashing for consistency.
        
        const isValid = await comparePasswords(password, user.password);
        if (!isValid) return done(null, false, { message: "Incorrect password." });
        
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // Auth Routes
  app.post(api.auth.register.path, async (req, res, next) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      
      const existing = await storage.getUserByUsername(input.username);
      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const hashedPassword = await hashPassword(input.password);
      const user = await storage.createUser({ ...input, password: hashedPassword });
      
      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json({ user });
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      next(err);
    }
  });

  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json({ user: req.user });
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.json({ message: "Logged out" });
    });
  });

  // Middleware to check auth
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) return next();
    res.status(401).json({ message: "Unauthorized" });
  };

  // Analysis Routes
  app.get(api.analyses.list.path, requireAuth, async (req, res) => {
    const analyses = await storage.getAnalyses(req.user.id);
    res.json(analyses);
  });

  app.post(api.analyses.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.analyses.create.input.parse(req.body);
      const analysis = await storage.createAnalysis(req.user.id, input);
      res.status(201).json(analysis);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.analyses.stats.path, requireAuth, async (req, res) => {
    const stats = await storage.getStats(req.user.id);
    const recent = await storage.getAnalyses(req.user.id);
    res.json({
      ...stats,
      recent: recent.slice(0, 5) // Last 5
    });
  });

  // Seed Data (if empty)
  const existingUser = await storage.getUserByUsername("admin");
  if (!existingUser) {
    const hashedPassword = await hashPassword("admin123");
    const user = await storage.createUser({ username: "admin", password: hashedPassword });
    
    // Seed some analyses
    await storage.createAnalysis(user.id, {
      type: "video",
      fileName: "interview_clip.mp4",
      result: "Authentic",
      confidence: 98,
      frameCount: 450,
      details: {
        framesAnalyzed: 450,
        anomaliesDetected: 2,
        timeline: [{ time: 0, score: 99 }, { time: 5, score: 97 }]
      }
    });
    
    await storage.createAnalysis(user.id, {
      type: "video",
      fileName: "suspicious_message.mp4",
      result: "Deepfake",
      confidence: 85,
      frameCount: 120,
      details: {
        framesAnalyzed: 120,
        anomaliesDetected: 45,
        timeline: [{ time: 0, score: 20 }, { time: 2, score: 15 }]
      }
    });
  }

  return httpServer;
}
