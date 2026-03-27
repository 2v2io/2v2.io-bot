import {
  SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message,
  PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle
} from 'discord.js';
import { execute as dbExecute, queryOne } from '../database.js';
import { isAdmin, adminOnlyEmbed, errorEmbed, sendLog, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('queue')
  .setDescription('[Admin] Create a queue (scrim).')
  .addStringOption(o => o.setName('name').setDescription('Queue name').setRequired(true))
  .addIntegerOption(o => o.setName('players').setDescription('Total number of players').setRequired(true).setMinValue(2))
  .addIntegerOption(o => o.setName('perteam').setDescription('Players per team').setRequired(true).setMinValue(1))
  .addRoleOption(o => o.setName('role').setDescription('Required role to join (optional)').setRequired(false))
  .addStringOption(o => o.setName('image').setDescription('Image URL (optional)').setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  if (!isAdmin(member)) return void await interaction.reply({ embeds: [adminOnlyEmbed()], ephemeral: true });

  const name = interaction.options.getString('name', true);
  const players = interaction.options.getInteger('players', true);
  const perTeam = interaction.options.getInteger('perteam', true);
  const roleId = interaction.options.getRole('role')?.id ?? null;
  const image = interaction.options.getString('image') ?? null;

  const result = await queryOne<{ id: number }>(
    'INSERT INTO queues (guild_id, name, amount_of_players, players_per_team, role_id, image, started, members) VALUES ($1,$2,$3,$4,$5,$6,0,$7) RETURNING id',
    [interaction.guildId, name, players, perTeam, roleId, image, '[]']
  );
  const queueId = result!.id;

  const embed = buildQueueEmbed(name, players, perTeam, roleId, image, []);
  const row = buildJoinRow(queueId, 0, players);

  const reply = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });
  await dbExecute('UPDATE queues SET message_id=$1, channel_id=$2 WHERE id=$3', [reply.id, interaction.channelId, queueId]);

  await sendLog(interaction.client, interaction.guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Queue Created')
    .setDescription(`Queue **${name}** was created (${players} players, ${perTeam} per team)`));
}

export async function executePrefix(message: Message, args: string[]): Promise<void> {
  if (!message.guildId || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });
  if (args.length < 3) return void await message.reply({ embeds: [errorEmbed('Usage: `!queue <name> <players> <perTeam> [@role] [imageUrl]`')] });

  const [name, playersStr, perTeamStr] = args;
  const players = parseInt(playersStr), perTeam = parseInt(perTeamStr);
  if (isNaN(players) || isNaN(perTeam)) return void await message.reply({ embeds: [errorEmbed('Players and perTeam must be numbers.')] });

  const roleId = message.mentions.roles.first()?.id ?? null;
  const imageArg = args.find(a => a.startsWith('http')) ?? null;

  const result = await queryOne<{ id: number }>(
    'INSERT INTO queues (guild_id, name, amount_of_players, players_per_team, role_id, image, started, members) VALUES ($1,$2,$3,$4,$5,$6,0,$7) RETURNING id',
    [message.guildId, name, players, perTeam, roleId, imageArg, '[]']
  );
  const queueId = result!.id;

  const embed = buildQueueEmbed(name, players, perTeam, roleId, imageArg, []);
  const row = buildJoinRow(queueId, 0, players);

  const sent = await message.channel.send({ embeds: [embed], components: [row] });
  await dbExecute('UPDATE queues SET message_id=$1, channel_id=$2 WHERE id=$3', [sent.id, message.channelId, queueId]);
  await sendLog(message.client, message.guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Queue Created')
    .setDescription(`Queue **${name}** was created (${players} players, ${perTeam} per team)`));
}

export function buildQueueEmbed(
  name: string, players: number, perTeam: number,
  roleId: string | null, image: string | null, members: string[]
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle(`Queue: ${name}`)
    .setDescription('Click the button below to join this queue.')
    .addFields(
      { name: 'Max Players', value: `${players}`, inline: true },
      { name: 'Players Per Team', value: `${perTeam}`, inline: true },
      { name: 'Required Role', value: roleId ? `<@&${roleId}>` : 'None', inline: true },
      { name: 'Players Joined', value: `${members.length}/${players}`, inline: true },
      {
        name: 'Signed Up Players',
        value: members.length > 0 ? members.map(id => `<@${id}>`).join('\n') : 'No players yet.',
        inline: false
      }
    );
  if (image) embed.setImage(image);
  return embed;
}

export function buildJoinRow(queueId: number, joined: number, max: number): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`join_queue_${queueId}`)
      .setLabel(`Join Queue (${joined}/${max})`)
      .setStyle(ButtonStyle.Primary)
      .setDisabled(joined >= max)
  );
}
