# Overview

This is a **Discord Ticket Bot Dashboard** — a full-stack web application that provides a configuration dashboard for managing a Discord ticket bot. The dashboard allows administrators to configure bot settings, customize ticket panel embeds, view a user leaderboard, and set up role rewards based on point milestones. The Discord bot handles ticket creation, claiming, closing, and tracks user statistics.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend

- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack React Query for server state (API data fetching, caching, mutations)
- **Forms**: React Hook Form with Zod validation via `@hookform/resolvers`
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives
- **Styling**: Tailwind CSS with a Discord-inspired dark theme using CSS custom properties
- **Animations**: Framer Motion for layout transitions
- **Build Tool**: Vite with React plugin
- **Path Aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

The frontend has 4 main pages:
1. **General Settings** (`/`) — Bot configuration (prefix, role IDs, transcript settings)
2. **Panel Editor** (`/panels`) — Customize ticket panel embeds (main panel and inside-ticket panel) with live Discord embed preview
3. **Leaderboard** (`/leaderboard`) — View and manage user points/statistics
4. **Role Rewards** (`/rewards`) — Configure automatic role assignments at point thresholds

Custom hooks in `client/src/hooks/` wrap React Query for each API resource (config, panels, stats, rewards).

## Backend

- **Framework**: Express.js on Node.js with TypeScript
- **Runtime**: tsx for development, esbuild for production bundling
- **API Pattern**: RESTful JSON API under `/api/` prefix
- **Route Definitions**: Shared route contracts in `shared/routes.ts` using Zod schemas for input validation and response types — used by both frontend and backend
- **Discord Bot**: discord.js v14 with slash commands, button interactions for ticket management (create, claim, close tickets)
- **Dev Server**: Vite dev server middleware integrated into Express for HMR during development
- **Production**: Static file serving from `dist/public/`

## Shared Code (`shared/`)

- **`schema.ts`**: Drizzle ORM table definitions and Zod schemas (via `drizzle-zod`) for: `botConfig`, `panelSettings`, `tickets`, `userStats`, `roleRewards`
- **`routes.ts`**: API route contract definitions with paths, methods, input schemas, and response schemas — acts as a type-safe API contract between frontend and backend

## Database

- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Database**: PostgreSQL (required via `DATABASE_URL` environment variable)
- **Session Store**: connect-pg-simple for session storage
- **Migration**: `drizzle-kit push` for schema synchronization (no migration files approach)
- **Schema Location**: `shared/schema.ts`

### Key Tables:
- `bot_config` — Singleton row for bot settings (prefix, category IDs, role IDs)
- `panel_settings` — Keyed by type (`main` or `inside`) for ticket embed customization
- `tickets` — Tracks ticket channels, creators, claim status
- `user_stats` — Points, tickets created/handled per user
- `role_rewards` — Point threshold to role ID mappings

## Storage Layer

The `server/storage.ts` implements a `DatabaseStorage` class conforming to an `IStorage` interface, providing a clean abstraction over database operations.

## Build Process

The `script/build.ts` handles production builds:
1. Vite builds the frontend to `dist/public/`
2. esbuild bundles the server to `dist/index.cjs`
3. Common dependencies are bundled (allowlisted), others are externalized

# External Dependencies

- **PostgreSQL** — Primary database, must be provisioned with `DATABASE_URL` env var
- **Discord API** — Bot integration via discord.js; requires `DISCORD_TOKEN` env var
- **Google Fonts** — Inter, DM Sans, Fira Code, Geist Mono fonts loaded via CDN
- **Replit Plugins** — `@replit/vite-plugin-runtime-error-modal`, `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner` for Replit development environment integration

### Environment Variables Required:
- `DATABASE_URL` — PostgreSQL connection string (required)
- `DISCORD_TOKEN` — Discord bot token (optional; bot won't start without it)