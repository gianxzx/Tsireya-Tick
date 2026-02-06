import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === Bot Configuration ===
export const botConfig = pgTable("bot_config", {
  id: serial("id").primaryKey(), // Singleton row
  prefix: text("prefix").notNull().default(","),
  ticketCategoryId: text("ticket_category_id"),
  transcriptChannelId: text("transcript_channel_id"),
  transcriptsEnabled: boolean("transcripts_enabled").default(true),
  deleteAfterMinutes: integer("delete_after_minutes").default(0), // 0 = no auto delete
  chefRoleIds: text("chef_role_ids").array().default([]),
  helperRoleIds: text("helper_role_ids").array().default([]),
  adminRoleIds: text("admin_role_ids").array().default([]),
});

export const insertBotConfigSchema = createInsertSchema(botConfig);
export type BotConfig = typeof botConfig.$inferSelect;
export type InsertBotConfig = z.infer<typeof insertBotConfigSchema>;

// === Panel Settings ===
export const panelSettings = pgTable("panel_settings", {
  type: text("type").primaryKey(), // 'main' or 'inside'
  title: text("title"),
  description: text("description"),
  color: text("color").default("#5865F2"),
  imageUrl: text("image_url"),
  thumbnailUrl: text("thumbnail_url"),
  footerText: text("footer_text"),
  footerIconUrl: text("footer_icon_url"),
  // Main panel specific
  buttonLabel: text("button_label"),
  buttonEmoji: text("button_emoji"),
  buttonStyle: text("button_style").default("Primary"), // Primary, Secondary, Success, Danger
  channelId: text("channel_id"), // Where the main panel is deployed
  mentionRoleIds: text("mention_role_ids").array().default([]), // Roles to ping
});

export const insertPanelSettingsSchema = createInsertSchema(panelSettings);
export type PanelSettings = typeof panelSettings.$inferSelect;
export type InsertPanelSettings = z.infer<typeof insertPanelSettingsSchema>;

// === Tickets ===
export const tickets = pgTable("tickets", {
  id: serial("id").primaryKey(),
  channelId: text("channel_id").notNull(),
  creatorId: text("creator_id").notNull(),
  claimedById: text("claimed_by_id"),
  status: text("status").notNull().default("open"), // open, claimed, closed
  createdAt: timestamp("created_at").defaultNow(),
  closedAt: timestamp("closed_at"),
});

export const insertTicketSchema = createInsertSchema(tickets);
export type Ticket = typeof tickets.$inferSelect;
export type InsertTicket = z.infer<typeof insertTicketSchema>;

// === User Stats (Leaderboard) ===
export const userStats = pgTable("user_stats", {
  userId: text("user_id").primaryKey(),
  points: integer("points").default(0),
  ticketsCreated: integer("tickets_created").default(0),
  ticketsHandled: integer("tickets_handled").default(0),
  username: text("username"), // Cache for display
});

export const insertUserStatsSchema = createInsertSchema(userStats);
export type UserStats = typeof userStats.$inferSelect;
export type InsertUserStats = z.infer<typeof insertUserStatsSchema>;

// === Role Rewards ===
export const roleRewards = pgTable("role_rewards", {
  id: serial("id").primaryKey(),
  roleId: text("role_id").notNull(),
  pointsRequired: integer("points_required").notNull(),
  targetType: text("target_type").notNull().default("both"), // customer, chef, both
});

export const insertRoleRewardSchema = createInsertSchema(roleRewards);
export type RoleReward = typeof roleRewards.$inferSelect;
export type InsertRoleReward = z.infer<typeof insertRoleRewardSchema>;
