import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupBot } from "./bot";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Bot Config Routes
  app.get(api.config.get.path, async (req, res) => {
    const config = await storage.getBotConfig();
    res.json(config);
  });

  app.post(api.config.update.path, async (req, res) => {
    try {
      const input = api.config.update.input.parse(req.body);
      const config = await storage.updateBotConfig(input);
      // Optional: Trigger bot reload or cache update if needed
      res.json(config);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // Panel Routes
  app.get(api.panels.get.path, async (req, res) => {
    const type = req.params.type;
    const settings = await storage.getPanelSettings(type);
    if (!settings) {
      // Return defaults if not found, or 404. Let's return defaults to be helpful for frontend
      return res.status(404).json({ message: 'Panel settings not found' });
    }
    res.json(settings);
  });

  app.post(api.panels.update.path, async (req, res) => {
    const type = req.params.type;
    try {
      const input = api.panels.update.input.parse(req.body);
      const settings = await storage.updatePanelSettings(type, input);
      res.json(settings);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.post(api.panels.deploy.path, async (req, res) => {
    const type = req.params.type;
    // In a real implementation, this would trigger the bot to send the message
    // For now we just acknowledge. The bot.ts file will export a function we can call here.
    try {
      if (type === 'main') {
        const success = await import('./bot').then(m => m.deployMainPanel());
        if (success) {
            res.json({ success: true, message: 'Panel deployed successfully' });
        } else {
            res.status(500).json({ message: 'Failed to deploy panel. Check bot logs or configuration.' });
        }
      } else {
        res.json({ success: true, message: 'Settings saved (Inside panels update automatically on new tickets)' });
      }
    } catch (e: any) {
        res.status(500).json({ message: e.message || 'Error deploying panel' });
    }
  });

  // Stats / Leaderboard Routes
  app.get(api.stats.list.path, async (req, res) => {
    const sort = req.query.sort as string;
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const stats = await storage.getAllUserStats(sort, limit);
    res.json(stats);
  });

  app.post(api.stats.update.path, async (req, res) => {
    const userId = req.params.userId;
    try {
      const input = api.stats.update.input.parse(req.body);
      
      let updates: any = { username: input.username };
      if (input.operation) {
        const current = await storage.getUserStats(userId);
        const currentPoints = current?.points || 0;
        
        if (input.operation === 'add') updates.points = currentPoints + (input.points || 0);
        else if (input.operation === 'remove') updates.points = Math.max(0, currentPoints - (input.points || 0));
        else if (input.operation === 'set') updates.points = input.points || 0;
      } else {
          if (input.points !== undefined) updates.points = input.points;
      }
      
      if (input.ticketsCreated !== undefined) updates.ticketsCreated = input.ticketsCreated;
      if (input.ticketsHandled !== undefined) updates.ticketsHandled = input.ticketsHandled;

      const stats = await storage.updateUserStats(userId, updates);
      res.json(stats);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.stats.delete.path, async (req, res) => {
    await storage.deleteUserStats(req.params.userId);
    res.status(204).send();
  });

  // Role Rewards Routes
  app.get(api.rewards.list.path, async (req, res) => {
    const rewards = await storage.getRoleRewards();
    res.json(rewards);
  });

  app.post(api.rewards.create.path, async (req, res) => {
    try {
      const input = api.rewards.create.input.parse(req.body);
      const reward = await storage.createRoleReward(input);
      res.status(201).json(reward);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.rewards.delete.path, async (req, res) => {
    await storage.deleteRoleReward(Number(req.params.id));
    res.status(204).send();
  });

  // Initialize Bot
  setupBot();

  return httpServer;
}
