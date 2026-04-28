import { pgTable, serial, integer, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mentionsTable = pgTable("mentions", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  trackerId: integer("tracker_id"),
  title: text("title").notNull(),
  url: text("url").notNull(),
  source: text("source").notNull(),
  excerpt: text("excerpt"),
  sentiment: text("sentiment", { enum: ["positive", "neutral", "negative"] }).notNull(),
  sentimentScore: real("sentiment_score"),
  publishedAt: timestamp("published_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMentionSchema = createInsertSchema(mentionsTable).omit({ id: true, createdAt: true });
export type InsertMention = z.infer<typeof insertMentionSchema>;
export type Mention = typeof mentionsTable.$inferSelect;
