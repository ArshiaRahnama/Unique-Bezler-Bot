const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const store = require('../store');
const T = require('../theme');
const config = require('../config');
const { render, samples } = require('../events/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configure the live GitHub feed')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((s) =>
      s.setName('feed').setDescription('Log all GitHub activity (push, PR, issues, stars, releases...) in a channel')
        .addChannelOption((o) =>
          o.setName('channel').setDescription('Where to post').setRequired(true)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)))
    .addSubcommand((s) => s.setName('status').setDescription('Show the current feed channel'))
    .addSubcommand((s) => s.setName('test').setDescription('Preview what the activity log looks like (only you see it)'))
    .addSubcommand((s) => s.setName('off').setDescription('Stop the feed')),

  async execute(i) {
    const sub = i.options.getSubcommand();

    if (sub === 'feed') {
      const ch = i.options.getChannel('channel');
      const need = ['ViewChannel', 'SendMessages', 'EmbedLinks'];
      if (!ch.permissionsFor(i.guild.members.me)?.has(need)) {
        return i.reply({ ephemeral: true, embeds: [T.errorEmbed(`I need **View Channel**, **Send Messages** and **Embed Links** in ${ch}.`)] });
      }
      store.setFeed(i.guildId, ch.id);
      await ch.send({
        embeds: [T.base().setTitle(`${T.GLYPH.dot}  Feed connected`).setDescription(
          `Every push, pull request, issue, star, fork, release and new repo from **${config.githubUser}**${config.githubOrg ? ` and **${config.githubOrg}**` : ''} will be logged here.`)],
      });
      return i.reply({ ephemeral: true, embeds: [T.base(T.COLORS.success).setDescription(`Feed is live in ${ch}.`)] });
    }

    if (sub === 'status') {
      const id = store.feedChannel(i.guildId);
      return i.reply({ ephemeral: true, embeds: [T.base().setDescription(id ? `Feed is active in <#${id}>.` : 'Feed is not set up. Use `/setup feed`.')] });
    }

    if (sub === 'test') {
      return i.reply({ ephemeral: true, embeds: samples().map((n) => render(n).embeds[0]) });
    }

    store.clearFeed(i.guildId);
    return i.reply({ ephemeral: true, embeds: [T.base().setDescription('Feed stopped.')] });
  },
};
