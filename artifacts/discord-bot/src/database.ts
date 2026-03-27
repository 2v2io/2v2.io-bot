import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function queryOne<T>(text: string, values?: unknown[]): Promise<T | null> {
  const result = await pool.query(text, values);
  return (result.rows[0] as T) ?? null;
}

export async function queryAll<T>(text: string, values?: unknown[]): Promise<T[]> {
  const result = await pool.query(text, values);
  return result.rows as T[];
}

export async function execute(text: string, values?: unknown[]): Promise<pg.QueryResult> {
  return pool.query(text, values);
}

export async function initDb(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      game_name TEXT NOT NULL,
      region TEXT NOT NULL,
      country TEXT NOT NULL,
      pr INTEGER DEFAULT 0,
      PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      guild_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      participants INTEGER,
      image TEXT,
      rules TEXT,
      players INTEGER,
      team_size INTEGER,
      date TEXT
    );

    CREATE TABLE IF NOT EXISTS blacklist (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role_id TEXT,
      PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS queues (
      id SERIAL PRIMARY KEY,
      guild_id TEXT NOT NULL,
      name TEXT NOT NULL,
      amount_of_players INTEGER NOT NULL,
      players_per_team INTEGER NOT NULL,
      role_id TEXT,
      image TEXT,
      started INTEGER DEFAULT 0,
      members TEXT DEFAULT '[]',
      message_id TEXT,
      channel_id TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      guild_id TEXT PRIMARY KEY,
      log_channel_id TEXT,
      registered_role_id TEXT
    );
    ALTER TABLE settings ADD COLUMN IF NOT EXISTS registered_role_id TEXT;
  `);
}
