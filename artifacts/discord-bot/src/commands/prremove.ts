import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, PermissionFlagsBits } from 'discord.js';
import { execute as dbExecute } from '../database.js';
import { getUser, isAdmin, errorEmbed, adminOnlyEmbed, sendLog, updateNickname, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('prremove')
  .setDescription('[Admin] Remove PR from a user.')
  .addUserOption(o => o.setName('user').setDescription('The user to remove PR from').setRequired(true))
  .addIntegerOption(o => o.setName('amount').setDescription('Amount of PR to remove').setRequired(true).setMinValue(1))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

async function run(
  guildId: string, targetId: string, amount: number, notAdmin: boolean,
  getMember: (id: string) => Promise<import('discord.js').GuildMember | null>,
  reply: (embed: EmbedBuilder) => Promise<void>,
  client: import('discord.js').Client
): Promise<void> {
  if (notAdmin) return reply(adminOnlyEmbed());
  const user = await getUser(guildId, targetId);
  if (!user) return reply(errorEmbed('That user is not registered.'));
  const newPr = Math.max(0, user.pr - amount);
  await dbExecute('UPDATE users SET pr = $1 WHERE guild_id = $2 AND user_id = $3', [newPr, guildId, targetId]);
  const member = await getMember(targetId);
  if (member) await updateNickname(member, user.game_name, newPr);
  const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle('PR Removed')
    .addFields(
      { name: 'User', value: `<@${targetId}>`, inline: true },
      { name: 'Amount Removed', value: `-${amount}`, inline: true },
      { name: 'New PR', value: `${newPr}`, inline: true }
    );
  await reply(embed);
  await sendLog(client, guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('PR Removed')
    .setDescription(`<@${targetId}> lost ${amount} PR. New total: **${newPr}**`));
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  await run(interaction.guildId, interaction.options.getUser('user', true).id,
    interaction.options.getInteger('amount', true), !isAdmin(member),
    (id) => interaction.guild?.members.fetch(id).catch(() => null) ?? Promise.resolve(null),
    embed => interaction.reply({ embeds: [embed] }), interaction.client);
}

export async function executePrefix(message: Message, args: string[]): Promise<void> {
  if (!message.guildId || !message.guild || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });
  const targetId = message.mentions.users.first()?.id;
  const amount = parseInt(args[1]);
  if (!targetId || isNaN(amount) || amount < 1) {
    return void await message.reply({ embeds: [errorEmbed('Usage: `!prremove @user <amount>`')] });
  }
  await run(message.guildId, targetId, amount, false,
    (id) => message.guild!.members.fetch(id).catch(() => null),
    embed => message.reply({ embeds: [embed] }).then(() => undefined), message.client);
}
