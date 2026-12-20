const config = require('./config');
const github = require('./github');
const store = require('./store');
const webhook = require('./webhook');
const { fromWebhook, fromEvent, render, key } = require('./events/format');

const recent = new Map(); // dedupe between webhook + polling
const MAX_AGE_MS = 2 * 60 * 60 * 1000;
const owners = () => github.owners().map((o) => o.toLowerCase());

async function broadcast(client, message) {
  for (const [guildId, g] of Object.entries(store.get().guilds)) {
    if (!g.feedChannel) continue;
    const ch = await client.channels.fetch(g.feedChannel).catch(() => null);
    if (ch) await ch.send(message).catch((e) => console.warn(`[feed] ${guildId}: ${e.message}`));
  }
}

/** Fill in commit details when the Events API doesn't include them. */
async function enrich(n) {
  if (n.kind !== 'push' || n.commits.length || !n.head) return n;
  try {
    if (n.before && !/^0+$/.test(n.before)) {
      const c = await github.raw(`/repos/${n.repo}/compare/${n.before}...${n.head}`, 0);
      n.commits = c.commits.slice(-10).map((x) => ({ sha: x.sha, msg: x.commit.message, author: x.author?.login || x.commit.author?.name, url: x.html_url }));
      n.total = c.total_commits;
    } else {
      const x = await github.raw(`/repos/${n.repo}/commits/${n.head}`, 0);
      n.commits = [{ sha: x.sha, msg: x.commit.message, author: x.author?.login, url: x.html_url }];
      n.total = 1;
    }
  } catch { /* leave empty */ }
  return n;
}

async function announce(client, n) {
  if (!n) return;
  const k = key(n);
  const now = Date.now();
  for (const [kk, t] of recent) if (now - t > 3_600_000) recent.delete(kk);
  if (recent.has(k)) return;
  recent.set(k, now);

  await enrich(n);
  if (n.kind === 'push' && !n.commits.length) return; // branch creation / delete is covered by its own event
  const msg = render(n);
  if (msg) await broadcast(client, msg);
}

async function pollOnce(client) {
  const state = store.get();
  const urls = [
    `/users/${config.githubUser}/events/public?per_page=50`,
    `/users/${config.githubUser}/received_events/public?per_page=50`,
    config.githubOrg && `/orgs/${config.githubOrg}/events?per_page=50`,
  ].filter(Boolean);

  const lists = await Promise.all(urls.map((u) => github.raw(u, 0).catch((e) => { console.warn('[feed]', e.message); return []; })));
  const mine = owners();
  const events = [...new Map(lists.flat().map((e) => [e.id, e])).values()]
    .filter((e) => mine.includes(e.repo.name.split('/')[0].toLowerCase()))
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || (BigInt(a.id) < BigInt(b.id) ? -1 : 1));

  const first = !state.seenEvents;
  const seen = new Set(state.seenEvents || []);
  for (const e of events) {
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    if (first || Date.now() - new Date(e.created_at) > MAX_AGE_MS) continue; // seed silently
    await announce(client, fromEvent(e));
  }
  state.seenEvents = [...seen].slice(-400);
  store.save();
}

function start(client) {
  if (config.webhookSecret) {
    webhook.start((name, payload) => announce(client, fromWebhook(name, payload)).catch((e) => console.warn('[webhook]', e.message)));
  }
  if (config.pollMinutes > 0) {
    const run = () => pollOnce(client).catch((e) => console.warn('[feed]', e.message));
    setTimeout(run, 10_000);
    setInterval(run, config.pollMinutes * 60_000);
    console.log(`[feed] polling GitHub every ${config.pollMinutes} min`);
  }
}

module.exports = { start };
