import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, Guild } from 'discord.js';
import { queryOne, queryAll } from '../database.js';
import { getUser, notRegisteredEmbed, errorEmbed, EMBED_COLOR, getRankTier, formatTier } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('stats')
  .setDescription('View detailed stats for a user.')
  .addUserOption(o => o.setName('user').setDescription('The user to look up (defaults to you)').setRequired(false));

interface RankRow { user_id: string }

async function run(
  guildId: string,
  guild: Guild | null,
  requesterId: string,
  targetId: string,
  reply: (embed: EmbedBuilder) => Promise<void>
): Promise<void> {
  if (!await getUser(guildId, requesterId)) return reply(notRegisteredEmbed());
  const target = await getUser(guildId, targetId);
  if (!target) return reply(errorEmbed('That user is not registered.'));

  const rows = await queryAll<RankRow>('SELECT user_id FROM users WHERE guild_id = $1 ORDER BY pr DESC', [guildId]);
  const serverRank = rows.findIndex(r => r.user_id === targetId) + 1;
  const tier = getRankTier(target.pr, serverRank);

  const count = await queryOne<{ count: string }>('SELECT COUNT(*)::int as count FROM events WHERE guild_id = $1', [guildId]);

  const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle(`Stats: ${target.game_name}`)
    .addFields(
      { name: 'User', value: `<@${targetId}>`, inline: true },
      { name: 'Game Name', value: target.game_name, inline: true },
      { name: 'PR', value: `${target.pr}`, inline: true },
      { name: 'Tier', value: formatTier(guild, tier), inline: true },
      { name: 'Server Rank', value: `#${serverRank}`, inline: true },
      { name: 'Region', value: target.region, inline: true },
      { name: 'Country', value: target.country, inline: true },
      { name: 'Events in Server', value: `${count?.count ?? 0}`, inline: true }
    );
  await reply(embed);
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId) return;
  await run(
    interaction.guildId,
    interaction.guild,
    interaction.user.id,
    interaction.options.getUser('user')?.id ?? interaction.user.id,
    embed => interaction.reply({ embeds: [embed] })
  );
}

export async function executePrefix(message: Message, _args: string[]): Promise<void> {
  if (!message.guildId) return;
  await run(
    message.guildId,
    message.guild,
    message.author.id,
    message.mentions.users.first()?.id ?? message.author.id,
    embed => message.reply({ embeds: [embed] }).then(() => undefined)
  );
}
