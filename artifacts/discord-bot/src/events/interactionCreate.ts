import {
  Events, ChatInputCommandInteraction, ButtonInteraction,
  StringSelectMenuInteraction, EmbedBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, TextChannel
} from 'discord.js';
import type { BotClient } from '../index.js';
import { queryOne, execute as dbExecute, queryAll } from '../database.js';
import { getUser, isBlacklisted, errorEmbed, notRegisteredEmbed, sendLog, EMBED_COLOR, QueueRow } from '../utils.js';

export const name = Events.InteractionCreate;
export const once = false;

export async function execute(client: BotClient, interaction: ChatInputCommandInteraction | ButtonInteraction | StringSelectMenuInteraction): Promise<void> {
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;
    try {
      await command.execute(interaction);
    } catch (err) {
      console.error(err);
      const embed = errorEmbed('An error occurred while running this command.');
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [embed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [embed], ephemeral: true });
      }
    }
    return;
  }

  if (interaction.isButton()) {
    const { customId, guildId, user } = interaction;
    if (!guildId) return;

    if (customId.startsWith('join_queue_')) {
      const queueId = parseInt(customId.replace('join_queue_', ''));
      const queue = await queryOne<QueueRow>('SELECT * FROM queues WHERE id=$1 AND guild_id=$2', [queueId, guildId]);

      if (!queue) return void await interaction.reply({ embeds: [errorEmbed('Queue not found.')], ephemeral: true });
      if (queue.started) return void await interaction.reply({ embeds: [errorEmbed('This queue has already started.')], ephemeral: true });

      const userRow = await getUser(guildId, user.id);
      if (!userRow) return void await interaction.reply({ embeds: [notRegisteredEmbed()], ephemeral: true });
      if (await isBlacklisted(guildId, user.id)) return void await interaction.reply({ embeds: [errorEmbed('You are blacklisted and cannot join queues.')], ephemeral: true });

      const members: string[] = JSON.parse(queue.members);
      if (members.includes(user.id)) return void await interaction.reply({ embeds: [errorEmbed('You have already joined this queue.')], ephemeral: true });
      if (members.length >= queue.amount_of_players) return void await interaction.reply({ embeds: [errorEmbed('This queue is already full.')], ephemeral: true });

      members.push(user.id);
      await dbExecute('UPDATE queues SET members=$1 WHERE id=$2', [JSON.stringify(members), queueId]);

      await interaction.reply({
        embeds: [new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Joined Queue')
          .setDescription(`You have joined **${queue.name}**.\n**Players:** ${members.length}/${queue.amount_of_players}`)],
        ephemeral: true
      });

      await sendLog(client, guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Queue Join')
        .setDescription(`<@${user.id}> joined queue **${queue.name}** (${members.length}/${queue.amount_of_players})`));

      // Update the queue embed
      if (queue.channel_id && queue.message_id) {
        try {
          const channel = await client.channels.fetch(queue.channel_id) as TextChannel;
          if (channel?.isTextBased()) {
            const msg = await channel.messages.fetch(queue.message_id);
            const updatedEmbed = EmbedBuilder.from(msg.embeds[0])
              .setFields(
                ...msg.embeds[0].fields.filter(f => f.name !== 'Players Joined'),
                { name: 'Players Joined', value: `${members.length}/${queue.amount_of_players}`, inline: true }
              );
            const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
              new ButtonBuilder()
                .setCustomId(`join_queue_${queueId}`)
                .setLabel(`Join Queue (${members.length}/${queue.amount_of_players})`)
                .setStyle(ButtonStyle.Primary)
                .setDisabled(members.length >= queue.amount_of_players)
            );
            await msg.edit({ embeds: [updatedEmbed], components: [row] });
          }
        } catch { /* Could not update embed */ }
      }
    }
    return;
  }

  if (interaction.isStringSelectMenu()) {
    const { customId, guildId, values } = interaction;
    if (!guildId) return;

    if (customId === 'select_queue_start') {
      const queueId = parseInt(values[0]);
      const queue = await queryOne<QueueRow>('SELECT * FROM queues WHERE id=$1 AND guild_id=$2', [queueId, guildId]);
      if (!queue) return void await interaction.reply({ embeds: [errorEmbed('Queue not found.')], ephemeral: true });

      const members: string[] = JSON.parse(queue.members);
      if (members.length === 0) return void await interaction.reply({ embeds: [errorEmbed('No players have joined this queue.')], ephemeral: true });

      await dbExecute('UPDATE queues SET started=1 WHERE id=$1', [queueId]);

      const shuffled = [...members].sort(() => Math.random() - 0.5);
      const teams: string[][] = [];
      for (let i = 0; i < shuffled.length; i += queue.players_per_team) {
        teams.push(shuffled.slice(i, i + queue.players_per_team));
      }

      const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle(`Queue Started: ${queue.name}`)
        .setDescription(`**${members.length}** players split into **${teams.length}** team(s).`);

      teams.forEach((team, i) => embed.addFields({ name: `Team ${i + 1}`, value: team.map(id => `<@${id}>`).join('\n'), inline: true }));

      await interaction.reply({ embeds: [embed] });
      await sendLog(client, guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Queue Started')
        .setDescription(`Queue **${queue.name}** was started with ${members.length} players.`));
    }
  }
}
