import { db } from "./db";
import {
  botConfig, panelSettings, userStats, roleRewards, tickets,
  type BotConfig, type InsertBotConfig,
  type PanelSettings, type InsertPanelSettings,
  type UserStats, type InsertUserStats,
  type RoleReward, type InsertRoleReward,
  type Ticket, type InsertTicket
} from "@shared/schema";
import { eq, desc, asc } from "drizzle-orm";

export interface IStorage {
  // Bot Config
  getBotConfig(): Promise<BotConfig>;
  updateBotConfig(updates: Partial<InsertBotConfig>): Promise<BotConfig>;

  // Panel Settings
  getPanelSettings(type: string): Promise<PanelSettings | undefined>;
  updatePanelSettings(type: string, settings: Partial<InsertPanelSettings>): Promise<PanelSettings>;

  // Tickets
  createTicket(ticket: InsertTicket): Promise<Ticket>;
  getTicket(id: number): Promise<Ticket | undefined>;
  getTicketByChannelId(channelId: string): Promise<Ticket | undefined>;
  updateTicket(id: number, updates: Partial<InsertTicket>): Promise<Ticket>;
  getUserOpenTicket(userId: string): Promise<Ticket | undefined>; // To prevent duplicates if needed

  // User Stats / Leaderboard
  getUserStats(userId: string): Promise<UserStats | undefined>;
  getAllUserStats(sort?: string, limit?: number): Promise<UserStats[]>;
  updateUserStats(userId: string, updates: Partial<InsertUserStats>): Promise<UserStats>;
  deleteUserStats(userId: string): Promise<void>;

  // Role Rewards
  getRoleRewards(): Promise<RoleReward[]>;
  createRoleReward(reward: InsertRoleReward): Promise<RoleReward>;
  deleteRoleReward(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getBotConfig(): Promise<BotConfig> {
    const [config] = await db.select().from(botConfig).limit(1);
    if (config) return config;
    
    // Create default if not exists
    const [newConfig] = await db.insert(botConfig).values({}).returning();
    return newConfig;
  }

  async updateBotConfig(updates: Partial<InsertBotConfig>): Promise<BotConfig> {
    const current = await this.getBotConfig();
    const [updated] = await db
      .update(botConfig)
      .set(updates)
      .where(eq(botConfig.id, current.id))
      .returning();
    return updated;
  }

  async getPanelSettings(type: string): Promise<PanelSettings | undefined> {
    const [settings] = await db.select().from(panelSettings).where(eq(panelSettings.type, type));
    return settings;
  }

  async updatePanelSettings(type: string, settings: Partial<InsertPanelSettings>): Promise<PanelSettings> {
    const existing = await this.getPanelSettings(type);
    if (existing) {
      const [updated] = await db
        .update(panelSettings)
        .set(settings)
        .where(eq(panelSettings.type, type))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(panelSettings)
        .values({ ...settings, type })
        .returning();
      return created;
    }
  }

  async createTicket(ticket: InsertTicket): Promise<Ticket> {
    const [newTicket] = await db.insert(tickets).values(ticket).returning();
    return newTicket;
  }

  async getTicket(id: number): Promise<Ticket | undefined> {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));
    return ticket;
  }

  async getTicketByChannelId(channelId: string): Promise<Ticket | undefined> {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.channelId, channelId));
    return ticket;
  }

  async updateTicket(id: number, updates: Partial<InsertTicket>): Promise<Ticket> {
    const [updated] = await db.update(tickets).set(updates).where(eq(tickets.id, id)).returning();
    return updated;
  }

  async getUserOpenTicket(userId: string): Promise<Ticket | undefined> {
    // Find a ticket by this creator that is not closed
    // Note: status != 'closed'
    // Simplified query
    const userTickets = await db.select().from(tickets).where(eq(tickets.creatorId, userId));
    return userTickets.find(t => t.status !== 'closed');
  }

  async getUserStats(userId: string): Promise<UserStats | undefined> {
    const [stats] = await db.select().from(userStats).where(eq(userStats.userId, userId));
    return stats;
  }

  async getAllUserStats(sort?: string, limit: number = 50): Promise<UserStats[]> {
    const statsList = await db.select().from(userStats);
    
    if (sort === 'ticketsCreated') {
      statsList.sort((a, b) => (b.ticketsCreated || 0) - (a.ticketsCreated || 0));
    } else if (sort === 'ticketsHandled') {
      statsList.sort((a, b) => (b.ticketsHandled || 0) - (a.ticketsHandled || 0));
    } else {
      statsList.sort((a, b) => (b.points || 0) - (a.points || 0));
    }
    
    return statsList.slice(0, limit);
  }

  async updateUserStats(userId: string, updates: Partial<InsertUserStats>): Promise<UserStats> {
    const existing = await this.getUserStats(userId);
    if (existing) {
      const [updated] = await db
        .update(userStats)
        .set(updates)
        .where(eq(userStats.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userStats)
        .values({ ...updates, userId })
        .returning();
      return created;
    }
  }

  async deleteUserStats(userId: string): Promise<void> {
    await db.delete(userStats).where(eq(userStats.userId, userId));
  }

  async getRoleRewards(): Promise<RoleReward[]> {
    return await db.select().from(roleRewards).orderBy(asc(roleRewards.pointsRequired));
  }

  async createRoleReward(reward: InsertRoleReward): Promise<RoleReward> {
    const [created] = await db.insert(roleRewards).values(reward).returning();
    return created;
  }

  async deleteRoleReward(id: number): Promise<void> {
    await db.delete(roleRewards).where(eq(roleRewards.id, id));
  }
}

export const storage = new DatabaseStorage();
