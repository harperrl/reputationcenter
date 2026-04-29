import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const trackersTable = pgTable("trackers", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  term: text("term").notNull(),
  type: text("type", { enum: ["keyword", "phrase", "brand", "product", "person", "competitor", "industry_news"] }).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTrackerSchema = createInsertSchema(trackersTable).omit({ id: true, createdAt: true });
export type InsertTracker = z.infer<typeof insertTrackerSchema>;
export type Tracker = typeof trackersTable.$inferSelect;
