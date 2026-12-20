const { SlashCommandBuilder } = require('discord.js');
const config = require('../config');
const T = require('../theme');

const meta = (html, re) => html.match(re)?.[1]?.replace(/\s+/g, ' ').trim();

async function probe(url) {
  const t0 = Date.now();
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': 'unique-bezler-bot (+https://github.com/ArshiaRahnama)' },
  });
  const ms = Date.now() - t0;
  const html = (await res.text()).slice(0, 200_000);
  const og = (p) =>
    meta(html, new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']+)["']`, 'i')) ||
    meta(html, new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${p}["']`, 'i'));
  const image = og('og:image');
  return {
    ok: res.ok, status: res.status, ms, https: res.url.startsWith('https://'),
    title: og('og:title') || meta(html, /<title[^>]*>([^<]+)<\/title>/i),
    description: og('og:description') || og('description'),
    image: image ? new URL(image, res.url).href : null,
  };
}

module.exports = {
  data: new SlashCommandBuilder().setName('site').setDescription('Live status and preview of the website'),

  async execute(i) {
    await i.deferReply();
    try {
      const p = await probe(config.siteUrl);
      const speed = p.ms < 600 ? 'Fast' : p.ms < 1800 ? 'Okay' : 'Slow';
      const embed = T.base(p.ok ? T.COLORS.success : T.COLORS.warning)
        .setTitle(`${T.GLYPH.dot}  ${p.title || config.siteHost}`)
        .setURL(config.siteUrl)
        .setDescription(T.clip(p.description, 300) || '*No description found.*')
        .addFields(
          { name: 'Status', value: p.ok ? '**Online**' : `**Degraded** (HTTP ${p.status})`, inline: true },
          { name: 'Response', value: `**${p.ms} ms**  •  ${speed}`, inline: true },
          { name: 'Secure', value: p.https ? '**HTTPS**' : '**No HTTPS**', inline: true },
        );
      if (p.image) embed.setImage(p.image);
      return i.editReply({ embeds: [embed], components: [T.row(T.link('Visit website', config.siteUrl))] });
    } catch {
      const embed = T.base(T.COLORS.danger)
        .setTitle(`${T.GLYPH.dot}  ${config.siteHost}`)
        .setDescription('**Offline** — the website did not respond within 8 seconds.');
      return i.editReply({ embeds: [embed], components: [T.row(T.link('Try it yourself', config.siteUrl))] });
    }
  },
};
