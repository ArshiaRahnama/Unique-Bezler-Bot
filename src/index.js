const proxy = require('./proxy');
const { Client, GatewayIntentBits, Collection, ActivityType, Events } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config');
const github = require('./github');
const feed = require('./feed');
const T = require('./theme');

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  ...(proxy.restAgent && { rest: { agent: proxy.restAgent } }),
});
client.commands = new Collection();

for (const f of fs.readdirSync(path.join(__dirname, 'commands')).filter((f) => f.endsWith('.js'))) {
  const cmd = require(`./commands/${f}`);
  client.commands.set(cmd.data.name, cmd);
}

client.once(Events.ClientReady, (c) => {
  console.log(`${config.brand} online as ${c.user.tag} — ${c.guilds.cache.size} servers`);

  let n = 0, repoCount = 0, last = 0;
  const rotate = async () => {
    if (Date.now() - last > 600_000) {
      last = Date.now();
      repoCount = (await github.allRepos().catch(() => [])).length;
    }
    const repos = { length: repoCount };
    const lines = [
      config.siteHost,
      `github.com/${config.githubUser}`,
      repos.length ? `${repos.length} open-source repos` : 'open source',
      `${c.guilds.cache.size} servers`,
    ];
    c.user.setPresence({ activities: [{ name: lines[n++ % lines.length], type: ActivityType.Watching }], status: 'online' });
  };
  rotate();
  setInterval(rotate, 60_000);

  feed.start(c);
});

client.on(Events.InteractionCreate, async (i) => {
  const cmd = client.commands.get(i.commandName);
  if (!cmd) return;

  try {
    if (i.isAutocomplete()) return await cmd.autocomplete?.(i);
    if (!i.isChatInputCommand()) return;
    await cmd.execute(i);
  } catch (err) {
    console.error(`[${i.commandName}]`, err.message);
    if (i.isAutocomplete()) return;
    const msg = err.status === 403
      ? 'GitHub rate limit reached. Try again in a few minutes.'
      : err.status === 404
        ? 'Not found on GitHub.'
        : 'Unexpected error. Please try again.';
    const payload = { embeds: [T.errorEmbed(msg)], ephemeral: true };
    if (i.deferred || i.replied) await i.editReply({ embeds: payload.embeds, components: [] }).catch(() => {});
    else await i.reply(payload).catch(() => {});
  }
});

process.on('unhandledRejection', (e) => console.error('[unhandled]', e?.message || e));

client.login(config.token);
