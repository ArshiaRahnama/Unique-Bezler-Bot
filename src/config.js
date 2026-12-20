require('dotenv').config();

const need = (key) => {
  if (!process.env[key]) {
    console.error(`[config] Missing required environment variable: ${key}`);
    process.exit(1);
  }
  return process.env[key];
};

const siteUrl = (process.env.SITE_URL || 'https://arshiahub.ir').replace(/\/+$/, '');

module.exports = {
  token: need('DISCORD_TOKEN'),
  clientId: need('DISCORD_CLIENT_ID'),
  devGuildId: process.env.DEV_GUILD_ID || null,

  // Optional HTTP proxy for Discord (needed where discord.com is blocked), e.g. http://127.0.0.1:10809
  proxyUrl: process.env.PROXY_URL || null,

  githubToken: process.env.GITHUB_TOKEN || null,
  githubUser: process.env.GITHUB_USER || 'ArshiaRahnama',
  githubOrg: process.env.GITHUB_ORG || 'UniqueProject-X',

  siteUrl,
  siteHost: new URL(siteUrl).host,

  brand: process.env.BRAND_NAME || 'Unique Bezler',
  // 0 disables polling (webhook-only mode)
  pollMinutes: Number(process.env.POLL_MINUTES ?? 5) === 0 ? 0 : Math.max(2, Number(process.env.POLL_MINUTES ?? 5)),
  webhookSecret: process.env.GITHUB_WEBHOOK_SECRET || null,
  port: Number(process.env.PORT || 3000),
};
