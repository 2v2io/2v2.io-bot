import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, Guild } from 'discord.js';
import { queryAll } from '../database.js';
import { getUser, notRegisteredEmbed, EMBED_COLOR, getRankTier, formatTier } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('lb')
  .setDescription('View the PR leaderboard for this server.');

interface LbRow { user_id: string; game_name: string; pr: number }

async function run(
  guildId: string,
  guild: Guild | null,
  userId: string,
  reply: (embed: EmbedBuilder) => Promise<void>
): Promise<void> {
  if (!await getUser(guildId, userId)) return reply(notRegisteredEmbed());
  const rows = await queryAll<LbRow>(
    'SELECT user_id, game_name, pr FROM users WHERE guild_id = $1 ORDER BY pr DESC LIMIT 20', [guildId]
  );
  if (rows.length === 0) {
    return reply(new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Leaderboard').setDescription('No registered users yet.'));
  }

  const description = rows.map((r, i) => {
    const tier = getRankTier(r.pr, i + 1);
    const tierStr = formatTier(guild, tier);
    return `**${i + 1}.** ${r.game_name} — **${r.pr} PR** ${tierStr} (<@${r.user_id}>)`;
  }).join('\n');

  await reply(new EmbedBuilder().setColor(EMBED_COLOR).setTitle('PR Leaderboard').setDescription(description));
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId) return;
  await run(interaction.guildId, interaction.guild, interaction.user.id, embed => interaction.reply({ embeds: [embed] }));
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId) return;
  await run(message.guildId, message.guild, message.author.id, embed => message.reply({ embeds: [embed] }).then(() => undefined));
}
