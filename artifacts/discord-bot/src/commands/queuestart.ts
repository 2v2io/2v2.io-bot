import {
  SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message,
  PermissionFlagsBits, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder
} from 'discord.js';
import { queryAll } from '../database.js';
import { isAdmin, adminOnlyEmbed, errorEmbed, EMBED_COLOR } from '../utils.js';
import type { QueueRow } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('queuestart')
  .setDescription('[Admin] Start a queue and assign teams.')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  if (!isAdmin(member)) return void await interaction.reply({ embeds: [adminOnlyEmbed()], ephemeral: true });

  const queues = await queryAll<QueueRow>('SELECT * FROM queues WHERE guild_id=$1 AND started=0', [interaction.guildId]);
  if (queues.length === 0) {
    return void await interaction.reply({ embeds: [errorEmbed('There are no active queues to start.')], ephemeral: true });
  }

  const options = queues.map(q => {
    const members: string[] = JSON.parse(q.members);
    return new StringSelectMenuOptionBuilder()
      .setLabel(q.name)
      .setDescription(`${members.length}/${q.amount_of_players} players joined`)
      .setValue(`${q.id}`);
  });

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder().setCustomId('select_queue_start').setPlaceholder('Select a queue to start...').addOptions(options)
  );

  const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Start a Queue')
    .setDescription('Select a queue from the menu below to start it and assign teams.');

  await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });

  const queues = await queryAll<QueueRow>('SELECT * FROM queues WHERE guild_id=$1 AND started=0', [message.guildId]);
  if (queues.length === 0) return void await message.reply({ embeds: [errorEmbed('There are no active queues to start.')] });

  const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Available Queues')
    .setDescription('Use the slash command `/queuestart` to start a queue with an interactive selector.');

  queues.forEach(q => {
    const members: string[] = JSON.parse(q.members);
    embed.addFields({ name: `${q.name}`, value: `${members.length}/${q.amount_of_players} players`, inline: true });
  });

  await message.reply({ embeds: [embed] });
}
