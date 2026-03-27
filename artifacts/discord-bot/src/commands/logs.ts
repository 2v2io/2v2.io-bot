import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, PermissionFlagsBits, ChannelType } from 'discord.js';
import { execute as dbExecute } from '../database.js';
import { isAdmin, errorEmbed, adminOnlyEmbed, successEmbed } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('logs')
  .setDescription('[Admin] Set the log channel for bot activity.')
  .addChannelOption(o => o.setName('channel').setDescription('The channel to send logs to').addChannelTypes(ChannelType.GuildText).setRequired(true))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

async function run(guildId: string, channelId: string, notAdmin: boolean, reply: (embed: EmbedBuilder) => Promise<void>): Promise<void> {
  if (notAdmin) return reply(adminOnlyEmbed());
  await dbExecute(
    'INSERT INTO settings (guild_id, log_channel_id) VALUES ($1, $2) ON CONFLICT (guild_id) DO UPDATE SET log_channel_id = $2',
    [guildId, channelId]
  );
  await reply(successEmbed('Log Channel Set', `Log channel has been set to <#${channelId}>. All important actions will be logged there.`));
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  await run(interaction.guildId, interaction.options.getChannel('channel', true).id, !isAdmin(member), embed => interaction.reply({ embeds: [embed] }));
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });
  const channelId = message.mentions.channels.first()?.id;
  if (!channelId) return void await message.reply({ embeds: [errorEmbed('Usage: `!logs #channel`')] });
  await run(message.guildId, channelId, false, embed => message.reply({ embeds: [embed] }).then(() => undefined));
}
