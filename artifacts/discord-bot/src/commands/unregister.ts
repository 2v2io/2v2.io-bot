import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, PermissionFlagsBits } from 'discord.js';
import { execute as dbExecute } from '../database.js';
import { isAdmin, adminOnlyEmbed, errorEmbed, successEmbed, sendLog, getUser, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('unregister')
  .setDescription('Unregister yourself or another user (Admin only for others).')
  .addUserOption(o => o.setName('user').setDescription('The user to unregister (Admin only — leave blank to unregister yourself)').setRequired(false))
  .setDefaultMemberPermissions(null);

async function run(
  guildId: string,
  requesterId: string,
  targetId: string,
  isRequesterAdmin: boolean,
  reply: (embed: EmbedBuilder) => Promise<void>,
  client: import('discord.js').Client
): Promise<void> {
  // Only admins can unregister other users
  if (targetId !== requesterId && !isRequesterAdmin) {
    return reply(adminOnlyEmbed());
  }

  const target = await getUser(guildId, targetId);
  if (!target) return reply(errorEmbed('That user is not registered.'));

  await dbExecute('DELETE FROM users WHERE guild_id=$1 AND user_id=$2', [guildId, targetId]);

  await reply(successEmbed('Unregistered', `<@${targetId}> has been unregistered.`));
  await sendLog(client, guildId, new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle('User Unregistered')
    .setDescription(`<@${targetId}> (**${target.game_name}**) was unregistered by <@${requesterId}>.`)
  );
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  const targetUser = interaction.options.getUser('user');
  const targetId = targetUser?.id ?? interaction.user.id;

  await run(
    interaction.guildId,
    interaction.user.id,
    targetId,
    isAdmin(member),
    embed => interaction.reply({ embeds: [embed] }),
    interaction.client
  );
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId || !message.member) return;
  const targetId = message.mentions.users.first()?.id ?? message.author.id;

  await run(
    message.guildId,
    message.author.id,
    targetId,
    isAdmin(message.member),
    embed => message.reply({ embeds: [embed] }).then(() => undefined),
    message.client
  );
}
