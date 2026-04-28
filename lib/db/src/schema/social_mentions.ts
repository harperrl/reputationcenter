import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const socialMentionsTable = pgTable("social_mentions", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  platform: text("platform", { enum: ["twitter", "instagram", "facebook", "linkedin", "tiktok", "youtube", "reddit", "other"] }).notNull(),
  username: text("username").notNull(),
  content: text("content").notNull(),
  url: text("url"),
  sentiment: text("sentiment", { enum: ["positive", "neutral", "negative"] }).notNull(),
  engagement: integer("engagement"),
  publishedAt: timestamp("published_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSocialMentionSchema = createInsertSchema(socialMentionsTable).omit({ id: true, createdAt: true });
export type InsertSocialMention = z.infer<typeof insertSocialMentionSchema>;
export type SocialMention = typeof socialMentionsTable.$inferSelect;
