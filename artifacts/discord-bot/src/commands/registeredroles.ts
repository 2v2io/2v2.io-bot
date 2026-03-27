import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, PermissionFlagsBits } from 'discord.js';
import { execute as dbExecute, queryOne } from '../database.js';
import { isAdmin, adminOnlyEmbed, errorEmbed, successEmbed, sendLog, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('registeredroles')
  .setDescription('[Admin] Set the role required to join any scrim/queue.')
  .addRoleOption(o => o.setName('role').setDescription('The role required to join queues. Leave empty to remove the requirement.').setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

async function run(
  guildId: string,
  roleId: string | null,
  notAdmin: boolean,
  reply: (embed: EmbedBuilder) => Promise<void>,
  client: import('discord.js').Client
): Promise<void> {
  if (notAdmin) return reply(adminOnlyEmbed());

  await dbExecute(
    'INSERT INTO settings (guild_id, registered_role_id) VALUES ($1, $2) ON CONFLICT (guild_id) DO UPDATE SET registered_role_id = $2',
    [guildId, roleId]
  );

  if (roleId) {
    await reply(successEmbed('Scrim Role Set', `Players must have <@&${roleId}> to join any queue.`));
    await sendLog(client, guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Scrim Role Updated')
      .setDescription(`Required scrim role set to <@&${roleId}>`));
  } else {
    await reply(successEmbed('Scrim Role Removed', 'There is no longer a required role to join queues.'));
    await sendLog(client, guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Scrim Role Removed')
      .setDescription('The required scrim role has been removed.'));
  }
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  const roleId = interaction.options.getRole('role')?.id ?? null;
  await run(interaction.guildId, roleId, !isAdmin(member), embed => interaction.reply({ embeds: [embed] }), interaction.client);
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });
  const roleId = message.mentions.roles.first()?.id ?? null;
  if (_args.length > 0 && !roleId) {
    return void await message.reply({ embeds: [errorEmbed('Usage: `!registeredroles [@role]` — leave role blank to remove the requirement.')] });
  }
  await run(message.guildId, roleId, false, embed => message.reply({ embeds: [embed] }).then(() => undefined), message.client);
}
