const {
  SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle,
} = require('discord.js');
const config = require('../config');
const github = require('../github');
const T = require('../theme');

const PER_PAGE = 6;

const sorters = {
  updated: (a, b) => new Date(b.pushed_at) - new Date(a.pushed_at),
  stars: (a, b) => b.stargazers_count - a.stargazers_count,
  newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
};

function listView(list, page, sort) {
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const slice = list.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
  const embed = T.base()
    .setTitle(`${T.GLYPH.dot}  Repositories`)
    .setDescription(
      slice
        .map(
          (r) =>
            `**[${r.name}](${r.html_url})**  \`${r.language || 'n/a'}\`\n` +
            `${T.GLYPH.arrow} ${T.clip(r.description, 110) || '*No description*'}\n` +
            `Stars **${T.compact(r.stargazers_count)}**  •  Forks **${T.compact(r.forks_count)}**  •  ${T.rel(r.pushed_at)}`,
        )
        .join('\n\n') || 'Nothing here yet.',
    )
    .setFooter({ text: `Page ${page + 1}/${pages}  •  ${list.length} repos  •  sorted by ${sort}` });

  const nav = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('prev').setLabel('Previous').setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
    new ButtonBuilder().setCustomId('next').setLabel('Next').setStyle(ButtonStyle.Secondary).setDisabled(page >= pages - 1),
  );
  return { embeds: [embed], components: [nav] };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('github')
    .setDescription('Explore the GitHub profile, repositories and releases')
    .addSubcommand((s) => s.setName('profile').setDescription('Profile card with live stats'))
    .addSubcommand((s) =>
      s.setName('repos').setDescription('Browse every public repository')
        .addStringOption((o) =>
          o.setName('sort').setDescription('Sort order').addChoices(
            { name: 'Recently updated', value: 'updated' },
            { name: 'Most starred', value: 'stars' },
            { name: 'Newest', value: 'newest' },
          )))
    .addSubcommand((s) =>
      s.setName('repo').setDescription('Detailed card for one repository')
        .addStringOption((o) => o.setName('name').setDescription('Repository').setAutocomplete(true).setRequired(true)))
    .addSubcommand((s) => s.setName('latest').setDescription('Latest releases across all projects')),

  async autocomplete(i) {
    const q = i.options.getFocused().toLowerCase();
    const repos = await github.allRepos().catch(() => []);
    await i.respond(
      repos.filter((r) => r.full_name.toLowerCase().includes(q)).slice(0, 25)
        .map((r) => ({ name: r.full_name.slice(0, 100), value: r.full_name })),
    );
  },

  async execute(i) {
    await i.deferReply();
    const sub = i.options.getSubcommand();

    if (sub === 'profile') {
      const [u, repos, org] = await Promise.all([
        github.user(),
        github.allRepos(),
        config.githubOrg ? github.org().catch(() => null) : null,
      ]);
      const stars = repos.reduce((n, r) => n + r.stargazers_count, 0);
      const forks = repos.reduce((n, r) => n + r.forks_count, 0);
      const embed = T.base()
        .setTitle(`${T.GLYPH.dot}  ${u.name || u.login}`)
        .setURL(u.html_url)
        .setThumbnail(u.avatar_url)
        .setDescription(
          [u.bio, org ? `Founder of **[${org.login}](${org.html_url})**` : null].filter(Boolean).join('\n') || '*No bio*',
        )
        .addFields(
          { name: 'Repositories', value: `**${repos.length}**`, inline: true },
          { name: 'Total stars', value: `**${T.compact(stars)}**`, inline: true },
          { name: 'Total forks', value: `**${T.compact(forks)}**`, inline: true },
          { name: 'Followers', value: `**${T.compact(u.followers)}**`, inline: true },
          { name: 'Following', value: `**${T.compact(u.following)}**`, inline: true },
          { name: 'Joined', value: T.rel(u.created_at), inline: true },
        );
      const langs = {};
      repos.forEach((r) => r.language && (langs[r.language] = (langs[r.language] || 0) + 1));
      const bar = T.languageBar(langs);
      if (bar) embed.addFields({ name: 'Top languages (by repos)', value: bar });
      return i.editReply({
        embeds: [embed],
        components: [T.row(T.link('GitHub', u.html_url), T.link('Website', config.siteUrl), org ? T.link('Organisation', org.html_url) : null)],
      });
    }

    if (sub === 'repos') {
      const sort = i.options.getString('sort') || 'updated';
      const list = (await github.allRepos()).sort(sorters[sort]);
      let page = 0;
      const msg = await i.editReply(listView(list, page, sort));
      const col = msg.createMessageComponentCollector({ time: 120_000, filter: (b) => b.user.id === i.user.id });
      col.on('collect', async (b) => {
        page += b.customId === 'next' ? 1 : -1;
        await b.update(listView(list, page, sort));
      });
      col.on('end', () => i.editReply({ components: [] }).catch(() => {}));
      return;
    }

    if (sub === 'repo') {
      let name = i.options.getString('name');
      if (!name.includes('/')) {
        const all = await github.allRepos();
        name = all.find((r) => r.name.toLowerCase() === name.toLowerCase())?.full_name || `${config.githubUser}/${name}`;
      }
      const [r, langs] = await Promise.all([github.repo(name), github.languages(name).catch(() => null)]);
      return i.editReply({ embeds: [T.repoEmbed(r, langs)], components: [T.repoButtons(r)] });
    }

    if (sub === 'latest') {
      const repos = (await github.allRepos()).slice(0, 10);
      const found = (await Promise.all(
        repos.map((r) => github.releases(r.full_name).then((x) => (x[0] ? { r, rel: x[0] } : null)).catch(() => null)),
      )).filter(Boolean).sort((a, b) => new Date(b.rel.published_at) - new Date(a.rel.published_at)).slice(0, 5);

      const embed = T.base().setTitle(`${T.GLYPH.dot}  Latest releases`);
      embed.setDescription(
        found.length
          ? found.map(({ r, rel }) =>
              `**[${r.name} ${rel.tag_name}](${rel.html_url})**\n${T.GLYPH.arrow} ${T.clip(rel.name && rel.name !== rel.tag_name ? rel.name : r.description, 100)}  •  ${T.rel(rel.published_at)}`).join('\n\n')
          : 'No releases published yet — tag your first one on GitHub and it will show up here.',
      );
      return i.editReply({ embeds: [embed] });
    }
  },
};
