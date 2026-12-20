const config = require('./config');

const cache = new Map();

async function gh(path, ttl = 120_000) {
  const hit = cache.get(path);
  if (ttl && hit && Date.now() - hit.t < ttl) return hit.d;

  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'unique-bezler-bot',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(config.githubToken && { Authorization: `Bearer ${config.githubToken}` }),
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const err = new Error(`GitHub API ${res.status} for ${path}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  cache.set(path, { t: Date.now(), d: data });
  return data;
}

const owners = () => [config.githubUser, config.githubOrg].filter(Boolean);

module.exports = {
  raw: gh,
  owners,
  user: (u = config.githubUser) => gh(`/users/${u}`),
  org: (o = config.githubOrg) => gh(`/orgs/${o}`),
  repos: (owner, ttl) => gh(`/users/${owner}/repos?per_page=100&sort=updated`, ttl),
  repo: (full) => gh(`/repos/${full}`),
  languages: (full) => gh(`/repos/${full}/languages`, 600_000),
  releases: (full, ttl) => gh(`/repos/${full}/releases?per_page=1`, ttl),

  /** Public repos of the user + organisation, newest activity first. */
  async allRepos(ttl) {
    const lists = await Promise.all(owners().map((o) => module.exports.repos(o, ttl).catch(() => [])));
    const seen = new Set();
    return lists
      .flat()
      .filter((r) => !seen.has(r.full_name) && seen.add(r.full_name))
      .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
  },
};
