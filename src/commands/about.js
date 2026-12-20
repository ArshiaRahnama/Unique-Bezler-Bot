const { SlashCommandBuilder } = require('discord.js');
const config = require('../config');
const T = require('../theme');

const uptime = (s) => {
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return [d && `${d}d`, h && `${h}h`, `${m}m`].filter(Boolean).join(' ');
};

module.exports = {
  data: new SlashCommandBuilder().setName('about').setDescription(`About ${config.brand}`),
  async execute(i) {
    const c = i.client;
    const embed = T.base()
      .setTitle(`${T.GLYPH.dot}  ${config.brand}`)
      .setThumbnail(c.user.displayAvatarURL({ size: 256 }))
      .setDescription(
        `Open-source bridge between this server, **[${config.siteHost}](${config.siteUrl})** and **[GitHub](https://github.com/${config.githubUser})**.\n` +
        `Live repo cards, release announcements and site status — free for everyone to run and fork.`,
      )
      .addFields(
        { name: 'Servers', value: `**${c.guilds.cache.size}**`, inline: true },
        { name: 'Latency', value: `**${Math.round(c.ws.ping)} ms**`, inline: true },
        { name: 'Uptime', value: `**${uptime(process.uptime())}**`, inline: true },
      );
    return i.reply({
      embeds: [embed],
      components: [T.row(
        T.link('Website', config.siteUrl),
        T.link('GitHub', `https://github.com/${config.githubUser}`),
        config.githubOrg ? T.link('Organisation', `https://github.com/${config.githubOrg}`) : null,
      )],
    });
  },
};
