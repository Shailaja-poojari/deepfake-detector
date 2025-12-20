import { db } from "./db";
import {
  users,
  analyses,
  type User,
  type InsertUser,
  type Analysis,
  type InsertAnalysis,
  type CreateAnalysisRequest
} from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Analysis
  createAnalysis(userId: number, analysis: CreateAnalysisRequest): Promise<Analysis>;
  getAnalyses(userId: number): Promise<Analysis[]>;
  getAnalysis(id: number): Promise<Analysis | undefined>;
  getStats(userId: number): Promise<{ total: number; deepfakes: number; authentic: number }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async createAnalysis(userId: number, analysis: CreateAnalysisRequest): Promise<Analysis> {
    const [newAnalysis] = await db
      .insert(analyses)
      .values({ ...analysis, userId })
      .returning();
    return newAnalysis;
  }

  async getAnalyses(userId: number): Promise<Analysis[]> {
    return await db
      .select()
      .from(analyses)
      .where(eq(analyses.userId, userId))
      .orderBy(desc(analyses.timestamp));
  }

  async getAnalysis(id: number): Promise<Analysis | undefined> {
    const [analysis] = await db.select().from(analyses).where(eq(analyses.id, id));
    return analysis;
  }

  async getStats(userId: number): Promise<{ total: number; deepfakes: number; authentic: number }> {
    const userAnalyses = await db
      .select()
      .from(analyses)
      .where(eq(analyses.userId, userId));
    
    return {
      total: userAnalyses.length,
      deepfakes: userAnalyses.filter(a => a.result === 'Deepfake').length,
      authentic: userAnalyses.filter(a => a.result === 'Authentic').length,
    };
  }
}

export const storage = new DatabaseStorage();
