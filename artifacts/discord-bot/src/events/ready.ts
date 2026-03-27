import { REST, Routes, Events } from 'discord.js';
import type { BotClient } from '../index.js';

export const name = Events.ClientReady;
export const once = true;

export async function execute(client: BotClient): Promise<void> {
  console.log(`Logged in as ${client.user?.tag}`);

  const commands = client.commands.map(cmd => cmd.data.toJSON());
  const rest = new REST().setToken(process.env.DISCORD_BOT_TOKEN!);
  const clientId = client.user!.id;

  for (const guild of client.guilds.cache.values()) {
    try {
      await rest.put(Routes.applicationGuildCommands(clientId, guild.id), { body: commands });
      console.log(`Deployed slash commands to guild: ${guild.name}`);
    } catch (err) {
      console.error(`Failed to deploy to guild ${guild.name}:`, err);
    }
  }
}
