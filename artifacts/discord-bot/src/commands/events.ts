import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message } from 'discord.js';
import { queryAll } from '../database.js';
import { getUser, notRegisteredEmbed, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('events')
  .setDescription('View all events in this server.');

interface EventRow { id: number; name: string; type: string; participants: number | null; players: number | null; team_size: number | null; date: string | null; rules: string | null }

async function run(guildId: string, userId: string, reply: (embed: EmbedBuilder) => Promise<void>): Promise<void> {
  if (!await getUser(guildId, userId)) return reply(notRegisteredEmbed());
  const rows = await queryAll<EventRow>('SELECT * FROM events WHERE guild_id = $1', [guildId]);
  if (rows.length === 0) {
    return reply(new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Events').setDescription('No events have been created yet.'));
  }
  const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Server Events');
  rows.forEach((e, i) => {
    const details = e.type === 'basic'
      ? `Max Participants: ${e.participants ?? 'N/A'}\nRules: ${e.rules ?? 'N/A'}`
      : `Players: ${e.players ?? 'N/A'} | Team Size: ${e.team_size ?? 'N/A'}\nDate: ${e.date ?? 'N/A'}`;
    embed.addFields({ name: `${i + 1}. ${e.name} [${e.type}]`, value: details });
  });
  await reply(embed);
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId) return;
  await run(interaction.guildId, interaction.user.id, embed => interaction.reply({ embeds: [embed] }));
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId) return;
  await run(message.guildId, message.author.id, embed => message.reply({ embeds: [embed] }).then(() => undefined));
}
