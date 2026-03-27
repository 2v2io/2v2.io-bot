import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, PermissionFlagsBits } from 'discord.js';
import { queryOne, execute as dbExecute } from '../database.js';
import { isAdmin, errorEmbed, adminOnlyEmbed, sendLog, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('blacklist')
  .setDescription('[Admin] Add a user to the blacklist.')
  .addUserOption(o => o.setName('user').setDescription('The user to blacklist').setRequired(true))
  .addRoleOption(o => o.setName('role').setDescription('Optional role to assign').setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

async function run(
  guildId: string, targetId: string, roleId: string | null, notAdmin: boolean,
  assignRole: (uid: string, rid: string) => Promise<void>,
  reply: (embed: EmbedBuilder) => Promise<void>,
  client: import('discord.js').Client
): Promise<void> {
  if (notAdmin) return reply(adminOnlyEmbed());
  const existing = await queryOne('SELECT user_id FROM blacklist WHERE guild_id = $1 AND user_id = $2', [guildId, targetId]);
  if (existing) return reply(errorEmbed('That user is already blacklisted.'));
  await dbExecute('INSERT INTO blacklist (guild_id, user_id, role_id) VALUES ($1, $2, $3)', [guildId, targetId, roleId]);
  if (roleId) await assignRole(targetId, roleId).catch(() => null);
  const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle('User Blacklisted')
    .addFields(
      { name: 'User', value: `<@${targetId}>`, inline: true },
      { name: 'Role Assigned', value: roleId ? `<@&${roleId}>` : 'None', inline: true }
    );
  await reply(embed);
  await sendLog(client, guildId, new EmbedBuilder().setColor(0xFF0000).setTitle('User Blacklisted')
    .setDescription(`<@${targetId}> has been added to the blacklist.`));
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  await run(interaction.guildId, interaction.options.getUser('user', true).id,
    interaction.options.getRole('role')?.id ?? null, !isAdmin(member),
    async (uid, rid) => { const m = await interaction.guild?.members.fetch(uid).catch(() => null); if (m) await m.roles.add(rid); },
    embed => interaction.reply({ embeds: [embed] }), interaction.client);
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId || !message.guild || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });
  const targetId = message.mentions.users.first()?.id;
  const roleId = message.mentions.roles.first()?.id ?? null;
  if (!targetId) return void await message.reply({ embeds: [errorEmbed('Usage: `!blacklist @user [@role]`')] });
  await run(message.guildId, targetId, roleId, false,
    async (uid, rid) => { const m = await message.guild!.members.fetch(uid).catch(() => null); if (m) await m.roles.add(rid); },
    embed => message.reply({ embeds: [embed] }).then(() => undefined), message.client);
}
