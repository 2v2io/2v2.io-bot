import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import { loadCommands } from './handlers/commandHandler.js';
import { loadEvents } from './handlers/eventHandler.js';
import { initDb } from './database.js';

export interface BotCommand {
  data: { name: string; toJSON: () => unknown };
  execute: (interaction: unknown) => Promise<void>;
  executePrefix?: (message: unknown, args: string[]) => Promise<void>;
}

export interface BotClient extends Client {
  commands: Collection<string, BotCommand>;
}

await initDb();
console.log('Database initialized.');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Message, Partials.Channel],
}) as BotClient;

client.commands = new Collection();

await loadCommands(client);
await loadEvents(client);

client.login(process.env.DISCORD_BOT_TOKEN);
