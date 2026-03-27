import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, PermissionFlagsBits } from 'discord.js';
import { execute as dbExecute } from '../database.js';
import { isAdmin, adminOnlyEmbed, errorEmbed, sendLog, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('addeventadvanced')
  .setDescription('[Admin] Create an advanced event with teams.')
  .addStringOption(o => o.setName('name').setDescription('Event name').setRequired(true))
  .addStringOption(o => o.setName('image').setDescription('Image URL').setRequired(true))
  .addIntegerOption(o => o.setName('players').setDescription('Total number of players').setRequired(true).setMinValue(2))
  .addIntegerOption(o => o.setName('teamsize').setDescription('Players per team').setRequired(true).setMinValue(1))
  .addStringOption(o => o.setName('date').setDescription('Event date (e.g. 2025-01-01)').setRequired(true))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

async function run(
  guildId: string, name: string, image: string, players: number, teamSize: number, date: string, notAdmin: boolean,
  reply: (embed: EmbedBuilder) => Promise<void>, client: import('discord.js').Client
): Promise<void> {
  if (notAdmin) return reply(adminOnlyEmbed());
  await dbExecute('INSERT INTO events (guild_id, name, type, image, players, team_size, date) VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [guildId, name, 'advanced', image, players, teamSize, date]);
  const teams = Math.floor(players / teamSize);
  const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle(`Event: ${name}`)
    .addFields(
      { name: 'Total Players', value: `${players}`, inline: true },
      { name: 'Team Size', value: `${teamSize}`, inline: true },
      { name: 'Total Teams', value: `${teams}`, inline: true },
      { name: 'Date', value: date, inline: true },
      { name: 'Type', value: 'Advanced', inline: true }
    ).setImage(image);
  await reply(embed);
  await sendLog(client, guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Advanced Event Created')
    .setDescription(`Event **${name}** was created. ${players} players, ${teamSize} per team, on ${date}`));
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  await run(interaction.guildId, interaction.options.getString('name', true), interaction.options.getString('image', true),
    interaction.options.getInteger('players', true), interaction.options.getInteger('teamsize', true),
    interaction.options.getString('date', true), !isAdmin(member),
    embed => interaction.reply({ embeds: [embed] }), interaction.client);
}

export async function executePrefix(message: Message, args: string[]): Promise<void> {
  if (!message.guildId || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });
  if (args.length < 5) return void await message.reply({ embeds: [errorEmbed('Usage: `!addeventadvanced <name> <imageUrl> <players> <teamSize> <date>`')] });
  const [name, image, playersStr, teamSizeStr, date] = args;
  const players = parseInt(playersStr), teamSize = parseInt(teamSizeStr);
  if (isNaN(players) || isNaN(teamSize)) return void await message.reply({ embeds: [errorEmbed('Players and teamSize must be numbers.')] });
  await run(message.guildId, name, image, players, teamSize, date, false,
    embed => message.reply({ embeds: [embed] }).then(() => undefined), message.client);
}
