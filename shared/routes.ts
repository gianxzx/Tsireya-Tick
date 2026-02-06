import { z } from 'zod';
import { 
  insertBotConfigSchema, 
  insertPanelSettingsSchema, 
  insertUserStatsSchema,
  insertRoleRewardSchema,
  botConfig,
  panelSettings,
  userStats,
  roleRewards,
  tickets
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export type BotConfig = typeof botConfig.$inferSelect;
export type InsertBotConfig = z.infer<typeof insertBotConfigSchema>;
export type PanelSettings = typeof panelSettings.$inferSelect;
export type InsertPanelSettings = z.infer<typeof insertPanelSettingsSchema>;
export type RoleReward = typeof roleRewards.$inferSelect;
export type InsertRoleReward = z.infer<typeof insertRoleRewardSchema>;

export const api = {
  // Bot Configuration
  config: {
    get: {
      method: 'GET' as const,
      path: '/api/config',
      responses: {
        200: z.custom<typeof botConfig.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'POST' as const,
      path: '/api/config',
      input: insertBotConfigSchema.partial(),
      responses: {
        200: z.custom<typeof botConfig.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  
  // Panel Settings
  panels: {
    get: {
      method: 'GET' as const,
      path: '/api/panels/:type', // type: 'main' | 'inside'
      responses: {
        200: z.custom<typeof panelSettings.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'POST' as const,
      path: '/api/panels/:type',
      input: insertPanelSettingsSchema.partial(),
      responses: {
        200: z.custom<typeof panelSettings.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    deploy: { // Helper endpoint to trigger deployment logic
      method: 'POST' as const,
      path: '/api/panels/:type/deploy',
      responses: {
        200: z.object({ success: z.boolean(), message: z.string() }),
        500: errorSchemas.internal,
      }
    }
  },

  // Leaderboard / User Stats
  stats: {
    list: {
      method: 'GET' as const,
      path: '/api/stats',
      input: z.object({
        sort: z.enum(['points', 'ticketsCreated', 'ticketsHandled']).optional(),
        limit: z.coerce.number().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof userStats.$inferSelect>()),
      },
    },
    update: {
      method: 'POST' as const,
      path: '/api/stats/:userId',
      input: z.object({
        points: z.number().optional(),
        ticketsCreated: z.number().optional(),
        ticketsHandled: z.number().optional(),
        username: z.string().optional(),
        operation: z.enum(['add', 'set', 'remove']).optional(), // For points adjustment
      }),
      responses: {
        200: z.custom<typeof userStats.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/stats/:userId',
      responses: {
        204: z.void(),
      },
    }
  },

  // Role Rewards
  rewards: {
    list: {
      method: 'GET' as const,
      path: '/api/rewards',
      responses: {
        200: z.array(z.custom<typeof roleRewards.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/rewards',
      input: insertRoleRewardSchema.omit({ id: true }),
      responses: {
        201: z.custom<typeof roleRewards.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/rewards/:id',
      responses: {
        204: z.void(),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
