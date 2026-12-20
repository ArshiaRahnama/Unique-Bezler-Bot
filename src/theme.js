const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('./config');

/** Brand palette — matches the gold "U" mark on near-black. */
const COLORS = {
  gold: 0xe8b923,
  success: 0x22c55e,
  warning: 0xf59e0b,
  danger: 0xef4444,
  neutral: 0x1a1a22,
};

const GLYPH = { dot: '◆', arrow: '▸', bar: '━' };

const base = (color = COLORS.gold) =>
  new EmbedBuilder().setColor(color).setFooter({ text: `${config.brand}  •  ${config.siteHost}` }).setTimestamp();

const compact = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n ?? 0);
const rel = (date) => `<t:${Math.floor(new Date(date).getTime() / 1000)}:R>`;
const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s || '');

/** Text language bar: "Lua ▰▰▰▰▰▰▱▱▱▱ 62%" for the top languages. */
function languageBar(langs, top = 4) {
  const total = Object.values(langs).reduce((a, b) => a + b, 0);
  if (!total) return null;
  return Object.entries(langs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([name, bytes]) => {
      const pct = (bytes / total) * 100;
      const filled = Math.max(1, Math.round(pct / 10));
      return `\`${name.padEnd(10).slice(0, 10)}\` ${'▰'.repeat(filled)}${'▱'.repeat(10 - filled)} **${pct.toFixed(0)}%**`;
    })
    .join('\n');
}

const link = (label, url) => new ButtonBuilder().setLabel(label).setStyle(ButtonStyle.Link).setURL(url);
const row = (...buttons) => new ActionRowBuilder().addComponents(buttons.filter(Boolean));

function repoEmbed(r, langs) {
  const e = base()
    .setTitle(`${GLYPH.dot}  ${r.full_name}`)
    .setURL(r.html_url)
    .setDescription(clip(r.description, 300) || '*No description yet.*')
    .addFields(
      { name: 'Stars', value: `**${compact(r.stargazers_count)}**`, inline: true },
      { name: 'Forks', value: `**${compact(r.forks_count)}**`, inline: true },
      { name: 'Issues', value: `**${compact(r.open_issues_count)}**`, inline: true },
      { name: 'License', value: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? `\`${r.license.spdx_id}\`` : '—', inline: true },
      { name: 'Updated', value: rel(r.pushed_at), inline: true },
      { name: 'Created', value: rel(r.created_at), inline: true },
    );
  const bar = langs && languageBar(langs);
  if (bar) e.addFields({ name: 'Languages', value: bar });
  if (r.topics?.length) e.addFields({ name: 'Topics', value: r.topics.slice(0, 10).map((t) => `\`${t}\``).join('  ') });
  return e;
}

const repoButtons = (r) =>
  row(
    link('Open repository', r.html_url),
    r.has_issues ? link('Issues', `${r.html_url}/issues`) : null,
    link('Releases', `${r.html_url}/releases`),
    r.homepage && /^https?:\/\//.test(r.homepage) ? link('Homepage', r.homepage) : null,
  );

const errorEmbed = (msg) =>
  base(COLORS.danger).setTitle('Something went wrong').setDescription(msg);

module.exports = { COLORS, GLYPH, base, compact, rel, clip, languageBar, link, row, repoEmbed, repoButtons, errorEmbed };
