import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message } from 'discord.js';
import { execute as dbExecute, queryOne } from '../database.js';
import { getUser, isBlacklisted, errorEmbed, sendLog, updateNickname, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('register')
  .setDescription('Register your account with your game name, region, and country.')
  .addStringOption(o => o.setName('gamename').setDescription('Your in-game name').setRequired(true))
  .addStringOption(o => o.setName('region').setDescription('Your region (e.g. NA, EU, APAC)').setRequired(true))
  .addStringOption(o => o.setName('country').setDescription('Your country').setRequired(true));

async function run(
  guildId: string,
  userId: string,
  gameName: string,
  region: string,
  country: string,
  getMember: () => Promise<import('discord.js').GuildMember | null>,
  reply: (embed: EmbedBuilder) => Promise<void>,
  client: import('discord.js').Client
): Promise<void> {
  if (await isBlacklisted(guildId, userId)) {
    return reply(errorEmbed('You are blacklisted and cannot register.'));
  }
  if (await getUser(guildId, userId)) {
    return reply(errorEmbed('You are already registered. Use `/stats` to view your profile.'));
  }

  await dbExecute(
    'INSERT INTO users (guild_id, user_id, game_name, region, country, pr) VALUES ($1, $2, $3, $4, $5, 0)',
    [guildId, userId, gameName, region, country]
  );

  const member = await getMember();
  if (member) await updateNickname(member, gameName, 0);

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle('Registration Successful')
    .addFields(
      { name: 'Game Name', value: gameName, inline: true },
      { name: 'Region', value: region, inline: true },
      { name: 'Country', value: country, inline: true },
      { name: 'PR', value: '0', inline: true }
    );

  await reply(embed);
  await sendLog(client, guildId, new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle('User Registered')
    .setDescription(`<@${userId}> registered as **${gameName}** (${region}, ${country})`));
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId) return;
  await run(
    interaction.guildId, interaction.user.id,
    interaction.options.getString('gamename', true),
    interaction.options.getString('region', true),
    interaction.options.getString('country', true),
    () => interaction.guild?.members.fetch(interaction.user.id).catch(() => null) ?? Promise.resolve(null),
    embed => interaction.reply({ embeds: [embed] }),
    interaction.client
  );
}

export async function executePrefix(message: Message, args: string[]): Promise<void> {
  if (!message.guildId || !message.guild) return;
  const [gameName, region, country] = args;
  if (!gameName || !region || !country) {
    return void await message.reply({ embeds: [errorEmbed('Usage: `!register <gameName> <region> <country>`')] });
  }
  await run(
    message.guildId, message.author.id, gameName, region, country,
    () => message.guild!.members.fetch(message.author.id).catch(() => null),
    embed => message.reply({ embeds: [embed] }).then(() => undefined),
    message.client
  );
}
