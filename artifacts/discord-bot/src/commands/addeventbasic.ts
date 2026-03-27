import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Message, PermissionFlagsBits } from 'discord.js';
import { execute as dbExecute } from '../database.js';
import { isAdmin, adminOnlyEmbed, errorEmbed, sendLog, EMBED_COLOR } from '../utils.js';

export const data = new SlashCommandBuilder()
  .setName('addeventbasic')
  .setDescription('[Admin] Create a basic event.')
  .addStringOption(o => o.setName('name').setDescription('Event name').setRequired(true))
  .addIntegerOption(o => o.setName('participants').setDescription('Max number of participants').setRequired(true).setMinValue(2))
  .addStringOption(o => o.setName('image').setDescription('Image URL for the event').setRequired(true))
  .addStringOption(o => o.setName('rules').setDescription('Event rules').setRequired(true))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

async function run(
  guildId: string, name: string, participants: number, image: string, rules: string, notAdmin: boolean,
  reply: (embed: EmbedBuilder) => Promise<void>, client: import('discord.js').Client
): Promise<void> {
  if (notAdmin) return reply(adminOnlyEmbed());
  await dbExecute('INSERT INTO events (guild_id, name, type, participants, image, rules) VALUES ($1, $2, $3, $4, $5, $6)',
    [guildId, name, 'basic', participants, image, rules]);
  const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle(`Event: ${name}`).setDescription(rules)
    .addFields(
      { name: 'Max Participants', value: `${participants}`, inline: true },
      { name: 'Type', value: 'Basic', inline: true }
    ).setImage(image);
  await reply(embed);
  await sendLog(client, guildId, new EmbedBuilder().setColor(EMBED_COLOR).setTitle('Event Created')
    .setDescription(`Basic event **${name}** was created (${participants} participants)`));
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guildId || !interaction.member) return;
  const member = interaction.member as import('discord.js').GuildMember;
  await run(interaction.guildId, interaction.options.getString('name', true),
    interaction.options.getInteger('participants', true), interaction.options.getString('image', true),
    interaction.options.getString('rules', true), !isAdmin(member),
    embed => interaction.reply({ embeds: [embed] }), interaction.client);
}

export async function executePrefix(message: Message, args: string[]): Promise<void> {
  if (!message.guildId || !message.member) return;
  if (!isAdmin(message.member)) return void await message.reply({ embeds: [adminOnlyEmbed()] });
  if (args.length < 4) return void await message.reply({ embeds: [errorEmbed('Usage: `!addeventbasic <name> <participants> <imageUrl> <rules>`')] });
  const [name, participantsStr, image, ...rulesArr] = args;
  const participants = parseInt(participantsStr);
  if (isNaN(participants)) return void await message.reply({ embeds: [errorEmbed('Participants must be a number.')] });
  await run(message.guildId, name, participants, image, rulesArr.join(' '), false,
    embed => message.reply({ embeds: [embed] }).then(() => undefined), message.client);
}
