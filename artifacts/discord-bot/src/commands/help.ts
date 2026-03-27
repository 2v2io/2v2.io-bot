import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message } from 'discord.js';
import { EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('View all available commands.');

function buildEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle('All Commands')
    .setDescription('All commands work as both `/slash` and `!prefix`.')
    .addFields(
      {
        name: 'Registration',
        value: [
          '`/register <gameName> <region> <country>` — Register your account',
          '`/unregister [@user]` — Unregister yourself (or another user if Admin)',
        ].join('\n'),
      },
      {
        name: 'Stats & Rankings',
        value: [
          '`/rank [@user]` — View rank and PR',
          '`/stats [@user]` — View region, country, PR and event info',
          '`/lb` — PR leaderboard (top 20)',
        ].join('\n'),
      },
      {
        name: 'Events',
        value: [
          '`/events` — View all server events',
          '`/addeventbasic <name> <participants> <image> <rules>` — Create a basic event (Admin)',
          '`/addeventadvanced <name> <image> <players> <teamSize> <date>` — Create an advanced event (Admin)',
          '`/removeevents` — Remove all events (Admin)',
        ].join('\n'),
      },
      {
        name: 'Queue / Scrims',
        value: [
          '`/queue <name> <players> <perTeam> [@role] [image]` — Create a queue (Admin)',
          '`/queuestart` — Start a queue and assign teams (Admin)',
        ].join('\n'),
      },
      {
        name: 'PR Management (Admin)',
        value: [
          '`/pradd @user <amount>` — Add PR to a user',
          '`/prremove @user <amount>` — Remove PR from a user',
        ].join('\n'),
      },
      {
        name: 'Moderation (Admin)',
        value: [
          '`/blacklist @user [@role]` — Blacklist a user (optionally assign them a role)',
          '`/logs #channel` — Set the log channel',
          '`/registeredroles [@role]` — Set the role required to join any scrim (leave blank to remove)',
        ].join('\n'),
      }
    );
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.reply({ embeds: [buildEmbed()] });
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  await message.reply({ embeds: [buildEmbed()] });
}
