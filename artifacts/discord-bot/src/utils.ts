import { EmbedBuilder, PermissionFlagsBits, Client, GuildMember, TextChannel } from 'discord.js';
import { queryOne, queryAll } from './database.js';

export const EMBED_COLOR = 0x2B5EA7;
export const ERROR_COLOR = 0xED4245;
export const SUCCESS_COLOR = 0x57F287;

export interface UserRow {
  guild_id: string;
  user_id: string;
  game_name: string;
  region: string;
  country: string;
  pr: number;
}

export interface QueueRow {
  id: number;
  guild_id: string;
  name: string;
  amount_of_players: number;
  players_per_team: number;
  role_id: string | null;
  image: string | null;
  started: number;
  members: string;
  message_id: string | null;
  channel_id: string | null;
}

export async function getUser(guildId: string, userId: string): Promise<UserRow | null> {
  return queryOne<UserRow>('SELECT * FROM users WHERE guild_id = $1 AND user_id = $2', [guildId, userId]);
}

export function isAdmin(member: GuildMember): boolean {
  return member.permissions.has(PermissionFlagsBits.Administrator);
}

export async function isBlacklisted(guildId: string, userId: string): Promise<boolean> {
  const row = await queryOne('SELECT user_id FROM blacklist WHERE guild_id = $1 AND user_id = $2', [guildId, userId]);
  return !!row;
}

export function notRegisteredEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(ERROR_COLOR)
    .setTitle('Not Registered')
    .setDescription('You must register before using this command.\nUse `/register` to get started.');
}

export function errorEmbed(message: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(ERROR_COLOR)
    .setTitle('Error')
    .setDescription(message);
}

export function successEmbed(title: string, description: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(SUCCESS_COLOR)
    .setTitle(title)
    .setDescription(description);
}

export function adminOnlyEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(ERROR_COLOR)
    .setTitle('Access Denied')
    .setDescription('This command requires Administrator permissions.');
}

export async function sendLog(client: Client, guildId: string, embed: EmbedBuilder): Promise<void> {
  const row = await queryOne<{ log_channel_id: string }>('SELECT log_channel_id FROM settings WHERE guild_id = $1', [guildId]);
  if (!row?.log_channel_id) return;
  try {
    const channel = await client.channels.fetch(row.log_channel_id) as TextChannel;
    if (channel?.isTextBased()) {
      await channel.send({ embeds: [embed] });
    }
  } catch {
    // Log channel may be unavailable
  }
}

export async function updateNickname(member: GuildMember, gameName: string, pr: number): Promise<void> {
  try {
    await member.setNickname(`${gameName} [${pr}]`);
  } catch {
    // Bot may lack permission to change this member's nickname
  }
}
