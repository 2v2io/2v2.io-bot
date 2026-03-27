import { Events, Message } from 'discord.js';
import type { BotClient } from '../index.js';
import { errorEmbed } from '../utils.js';

export const name = Events.MessageCreate;
export const once = false;

const PREFIX = '!';

export async function execute(client: BotClient, message: Message): Promise<void> {
  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const commandName = args.shift()?.toLowerCase();
  if (!commandName) return;

  const command = client.commands.get(commandName);
  if (!command || !command.executePrefix) return;

  try {
    await command.executePrefix(message, args);
  } catch (err) {
    console.error(err);
    await message.reply({ embeds: [errorEmbed('An error occurred while running this command.')] });
  }
}
