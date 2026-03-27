import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, PermissionFlagsBits } from 'discord.js';
import { execute as dbExecute } from '../database.js';
import { isAdmin, adminOnlyEmbed, successEmbed, sendLog, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('removeevents')
  .setDescription('[Admin] Remove all events from this server.')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

async function run(guildId: string, notAdmin: boolean, reply: (embed: EmbedBuilder) => Promise<void>, client: import('discord.js').Client): Promise<void> {
  if (notAdmin) return reply(adminOnlyEmbed());
  await dbExecute('DELETE FROM events WHERE guild_id = $1', [guildId]);
  await reply(successEmbed('Events Cleared', 'All events have been removed from this server.'));
  await sendLog(client, guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Events Cleared').setDescription('All server events have been deleted.'));
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  await run(interaction.guildId, !isAdmin(member), embed => interaction.reply({ embeds: [embed] }), interaction.client);
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });
  await run(message.guildId, false, embed => message.reply({ embeds: [embed] }).then(() => undefined), message.client);
}
