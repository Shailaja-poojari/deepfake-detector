import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const analyses = pgTable("analyses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(), // 'video' | 'webcam'
  fileName: text("file_name"), // for video uploads
  result: text("result").notNull(), // 'Deepfake' | 'Authentic'
  confidence: integer("confidence").notNull(), // 0-100
  frameCount: integer("frame_count").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
  // Store some detail for the heatmap/detailed view
  details: jsonb("details").$type<{
    framesAnalyzed: number;
    anomaliesDetected: number;
    timeline: { time: number; score: number }[];
  }>(),
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertAnalysisSchema = createInsertSchema(analyses).omit({ 
  id: true, 
  timestamp: true,
  userId: true 
});

// === TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Analysis = typeof analyses.$inferSelect;
export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type CreateAnalysisRequest = InsertAnalysis;

export type AuthResponse = {
  user: { id: number; username: string };
};
