const { SlashCommandBuilder } = require('discord.js');
const config = require('../config');
const T = require('../theme');

module.exports = {
  data: new SlashCommandBuilder().setName('help').setDescription('All commands at a glance'),
  async execute(i) {
    const embed = T.base()
      .setTitle(`${T.GLYPH.dot}  ${config.brand} — Commands`)
      .addFields(
        {
          name: 'GitHub',
          value:
            '`/github profile`  Profile card with live stats\n' +
            '`/github repos`  Browse all repositories (paged, sortable)\n' +
            '`/github repo`  Detailed card with languages & topics\n' +
            '`/github latest`  Latest releases across all projects',
        },
        { name: 'Website', value: '`/site`  Live status, speed and preview of the website' },
        {
          name: 'Server admins',
          value:
            '`/setup feed`  Live GitHub activity log in a channel\n' +
            '`/setup test`  Preview the log style\n' +
            '`/setup status`  Show the current feed channel\n' +
            '`/setup off`  Stop the feed',
        },
        { name: 'Other', value: '`/about`  Bot info  •  `/help`  This menu' },
      );
    return i.reply({ embeds: [embed], components: [T.row(T.link('Website', config.siteUrl), T.link('Source code', `https://github.com/${config.githubUser}`))] });
  },
};
