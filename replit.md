# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── discord-bot/        # Discord bot (competitive server)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Discord Bot (`artifacts/discord-bot`)

A competitive server bot with PR tracking, events, queues, and leaderboards.

### Commands

| Command | Description | Admin Only |
|---|---|---|
| `/register <gamename> <region> <country>` | Register your account | No |
| `/pradd @user <amount>` | Add PR to a user | Yes |
| `/prremove @user <amount>` | Remove PR from a user | Yes |
| `/addeventbasic <name> <participants> <image> <rules>` | Create a basic event | Yes |
| `/addeventadvanced <name> <image> <players> <teamsize> <date>` | Create an advanced event | Yes |
| `/events` | View all events | No (must be registered) |
| `/removeevents` | Remove all events | Yes |
| `/blacklist @user [@role]` | Blacklist a user | Yes |
| `/logs #channel` | Set log channel | Yes |
| `/lb` | PR leaderboard | No (must be registered) |
| `/rank [@user]` | View rank and PR | No (must be registered) |
| `/stats [@user]` | View user stats | No (must be registered) |
| `/queue <name> <players> <perTeam> [@role] [image]` | Create a queue | Yes |
| `/queuestart` | Start a queue and assign teams | Yes |

All commands also work with `!` prefix.

### Setup Requirements

The bot requires these **Privileged Gateway Intents** enabled in the Discord Developer Portal:
- Server Members Intent
- Message Content Intent

### Database

Uses the shared PostgreSQL database. Tables:
- `users` — registered players (guild_id, user_id, game_name, region, country, pr)
- `events` — server events (basic and advanced types)
- `blacklist` — blacklisted users
- `queues` — scrims/queues with member tracking
- `settings` — per-guild settings (log channel)

### Running

Workflow: `Discord Bot` → `pnpm --filter @workspace/discord-bot run dev`

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/`.

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI 3.1 spec + Orval codegen config.

Run codegen: `pnpm --filter @workspace/api-spec run codegen`
