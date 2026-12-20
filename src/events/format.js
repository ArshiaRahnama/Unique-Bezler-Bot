const T = require('../theme');

const ZERO = /^0+$/;
const refName = (r) => (r || '').replace(/^refs\/(heads|tags)\//, '');
const firstLine = (s) => T.clip((s || '').split('\n')[0], 72);
const PURPLE = 0xa371f7;

const issueN = (base, action, i) => ({
  ...base, kind: 'issue', action, number: i.number, title: i.title, url: i.html_url, body: i.body,
  labels: (i.labels || []).map((l) => l.name).slice(0, 5),
});
const prN = (base, action, pr) => ({
  ...base, kind: 'pr', action: action === 'closed' && pr.merged ? 'merged' : action,
  number: pr.number, title: pr.title, url: pr.html_url, body: pr.body,
  head: pr.head?.ref, base: pr.base?.ref, additions: pr.additions, deletions: pr.deletions, files: pr.changed_files,
});

/** Normalise a GitHub *webhook* delivery. Returns null for events we ignore. */
function fromWebhook(name, p) {
  const base = {
    repo: p.repository?.full_name, repoUrl: p.repository?.html_url,
    actor: { login: p.sender?.login, avatar: p.sender?.avatar_url, url: p.sender?.html_url },
  };
  switch (name) {
    case 'push': {
      const ref = p.ref || '';
      if (p.deleted || ref.startsWith('refs/tags/')) return null; // delete / create events cover these
      return {
        ...base, kind: 'push', branch: refName(ref), head: p.after, before: p.before, compare: p.compare,
        commits: (p.commits || []).map((c) => ({ sha: c.id, msg: c.message, author: c.author?.username || c.author?.name, url: c.url })),
        total: p.commits?.length || 0,
      };
    }
    case 'star': return p.action === 'created' ? { ...base, kind: 'star', stars: p.repository?.stargazers_count } : null;
    case 'fork': return { ...base, kind: 'fork', forkName: p.forkee?.full_name, forkUrl: p.forkee?.html_url };
    case 'issues': return ['opened', 'closed', 'reopened'].includes(p.action) ? issueN(base, p.action, p.issue) : null;
    case 'pull_request': return ['opened', 'closed', 'reopened', 'ready_for_review'].includes(p.action) ? prN(base, p.action, p.pull_request) : null;
    case 'issue_comment':
      return p.action === 'created'
        ? { ...base, kind: 'comment', number: p.issue.number, title: p.issue.title, url: p.comment.html_url, body: p.comment.body, isPR: !!p.issue.pull_request }
        : null;
    case 'release':
      return p.action === 'published'
        ? { ...base, kind: 'release', tag: p.release.tag_name, name: p.release.name, url: p.release.html_url, body: p.release.body, prerelease: p.release.prerelease }
        : null;
    case 'create': return { ...base, kind: 'create', refType: p.ref_type, ref: p.ref };
    case 'delete': return { ...base, kind: 'delete', refType: p.ref_type, ref: p.ref };
    case 'public': return { ...base, kind: 'public' };
    case 'repository':
      if (p.action === 'created') return { ...base, kind: 'create', refType: 'repository' };
      return ['deleted', 'archived', 'unarchived', 'publicized', 'privatized', 'renamed'].includes(p.action) ? { ...base, kind: 'repo', action: p.action } : null;
    case 'workflow_run':
      return p.action === 'completed' && p.workflow_run?.conclusion === 'failure'
        ? { ...base, kind: 'workflow', name: p.workflow_run.name, url: p.workflow_run.html_url, branch: p.workflow_run.head_branch }
        : null;
    default: return null;
  }
}

/** Normalise an item from the public *Events API* (used for zero-setup polling). */
function fromEvent(e) {
  const pl = e.payload || {};
  const repo = e.repo.name;
  const base = {
    repo, repoUrl: `https://github.com/${repo}`, at: e.created_at,
    actor: { login: e.actor.login, avatar: e.actor.avatar_url, url: `https://github.com/${e.actor.login}` },
  };
  switch (e.type) {
    case 'PushEvent': {
      if ((pl.ref || '').startsWith('refs/tags/')) return null;
      const has = pl.before && !ZERO.test(pl.before);
      return {
        ...base, kind: 'push', branch: refName(pl.ref), head: pl.head, before: pl.before,
        commits: (pl.commits || []).map((c) => ({ sha: c.sha, msg: c.message, author: c.author?.name, url: `https://github.com/${repo}/commit/${c.sha}` })),
        total: pl.size ?? pl.commits?.length ?? 0,
        compare: has ? `https://github.com/${repo}/compare/${pl.before.slice(0, 12)}...${pl.head.slice(0, 12)}` : null,
      };
    }
    case 'WatchEvent': return { ...base, kind: 'star' };
    case 'ForkEvent': return { ...base, kind: 'fork', forkName: pl.forkee?.full_name, forkUrl: pl.forkee?.html_url };
    case 'IssuesEvent': return ['opened', 'closed', 'reopened'].includes(pl.action) ? issueN(base, pl.action, pl.issue) : null;
    case 'PullRequestEvent': return ['opened', 'closed', 'reopened', 'ready_for_review'].includes(pl.action) ? prN(base, pl.action, pl.pull_request) : null;
    case 'IssueCommentEvent':
      return pl.action === 'created'
        ? { ...base, kind: 'comment', number: pl.issue.number, title: pl.issue.title, url: pl.comment.html_url, body: pl.comment.body, isPR: !!pl.issue.pull_request }
        : null;
    case 'ReleaseEvent':
      return pl.action === 'published'
        ? { ...base, kind: 'release', tag: pl.release.tag_name, name: pl.release.name, url: pl.release.html_url, body: pl.release.body, prerelease: pl.release.prerelease }
        : null;
    case 'CreateEvent': return { ...base, kind: 'create', refType: pl.ref_type, ref: pl.ref };
    case 'DeleteEvent': return { ...base, kind: 'delete', refType: pl.ref_type, ref: pl.ref };
    case 'PublicEvent': return { ...base, kind: 'public' };
    default: return null;
  }
}

/** Stable identity so webhook + polling never announce the same thing twice. */
function key(n) {
  const r = n.repo, a = n.actor?.login;
  switch (n.kind) {
    case 'push': return `push:${r}:${n.head}`;
    case 'star': case 'fork': return `${n.kind}:${r}:${a}`;
    case 'issue': case 'pr': return `${n.kind}:${r}:${n.number}:${n.action}`;
    case 'comment': return `comment:${n.url}`;
    case 'release': return `release:${r}:${n.tag}`;
    case 'create': case 'delete': return `${n.kind}:${r}:${n.refType}:${n.ref || ''}`;
    case 'workflow': return `wf:${n.url}`;
    default: return `${n.kind}:${r}:${n.action || ''}`;
  }
}

const noun = (t) => ({ branch: 'Branch', tag: 'Tag', repository: 'Repository' }[t] || 'Ref');

/** Turn a normalised event into a Discord message. */
function render(n) {
  const e = T.base().setTimestamp(n.at ? new Date(n.at) : new Date());
  if (n.actor?.login) e.setAuthor({ name: n.actor.login, iconURL: n.actor.avatar, url: n.actor.url });
  const repoField = { name: 'Repository', value: `[${n.repo}](${n.repoUrl})`, inline: true };
  const G = T.GLYPH.dot;
  let primary = null;

  switch (n.kind) {
    case 'push': {
      const count = n.total || n.commits.length;
      e.setTitle(`${G}  ${count} commit${count === 1 ? '' : 's'} pushed to ${n.branch}`);
      if (n.compare) e.setURL(n.compare);
      const shown = n.commits.slice(-5).reverse();
      e.setDescription(
        shown.map((c) => `[\`${c.sha.slice(0, 7)}\`](${c.url})  ${firstLine(c.msg)}${c.author ? `  —  ${c.author}` : ''}`).join('\n') +
        (count > shown.length ? `\n*+ ${count - shown.length} more*` : ''),
      );
      e.addFields(repoField, { name: 'Branch', value: `\`${n.branch}\``, inline: true });
      primary = n.compare ? ['View changes', n.compare] : null;
      break;
    }
    case 'star':
      e.setTitle(`${G}  New star`).setDescription(`**${n.actor.login}** starred **[${n.repo}](${n.repoUrl})**`);
      if (n.stars != null) e.addFields({ name: 'Total stars', value: `**${T.compact(n.stars)}**`, inline: true });
      break;
    case 'fork':
      e.setTitle(`${G}  Repository forked`).setDescription(`**${n.actor.login}** forked **[${n.repo}](${n.repoUrl})**${n.forkUrl ? `\n${T.GLYPH.arrow} [${n.forkName}](${n.forkUrl})` : ''}`);
      primary = n.forkUrl ? ['Open fork', n.forkUrl] : null;
      break;
    case 'issue': {
      const color = n.action === 'closed' ? PURPLE : T.COLORS.success;
      e.setColor(color).setTitle(T.clip(`${G}  Issue ${n.action}  #${n.number}  ${n.title}`, 256)).setURL(n.url).setDescription(T.clip(n.body, 350) || null);
      e.addFields(repoField);
      if (n.labels?.length) e.addFields({ name: 'Labels', value: n.labels.map((l) => `\`${l}\``).join(' '), inline: true });
      primary = ['Open issue', n.url];
      break;
    }
    case 'pr': {
      const color = n.action === 'merged' ? PURPLE : n.action === 'closed' ? T.COLORS.danger : T.COLORS.success;
      const verb = n.action === 'ready_for_review' ? 'ready for review' : n.action;
      e.setColor(color).setTitle(T.clip(`${G}  Pull request ${verb}  #${n.number}  ${n.title}`, 256)).setURL(n.url).setDescription(T.clip(n.body, 350) || null);
      e.addFields(repoField, { name: 'Branches', value: `\`${n.head}\` ${T.GLYPH.arrow} \`${n.base}\``, inline: true });
      if (n.additions != null) e.addFields({ name: 'Changes', value: `**+${n.additions}**  **−${n.deletions}**  •  ${n.files} files`, inline: true });
      primary = ['Open pull request', n.url];
      break;
    }
    case 'comment':
      e.setTitle(T.clip(`${G}  New comment on ${n.isPR ? 'PR' : 'issue'} #${n.number}  ${n.title}`, 256)).setURL(n.url)
        .setDescription(T.clip(n.body, 400).split('\n').map((l) => `> ${l}`).join('\n')).addFields(repoField);
      primary = ['View comment', n.url];
      break;
    case 'release':
      e.setTitle(`${G}  New release  ${n.tag}${n.prerelease ? '  (pre-release)' : ''}`).setURL(n.url)
        .setDescription(T.clip(n.body, 700) || n.name || '*No release notes.*').addFields(repoField);
      primary = ['View release', n.url];
      break;
    case 'create':
      e.setTitle(`${G}  New ${noun(n.refType).toLowerCase()}${n.ref ? `  ${n.ref}` : ''}`)
        .setDescription(n.refType === 'repository' ? `**[${n.repo}](${n.repoUrl})** was created` : `In **[${n.repo}](${n.repoUrl})**`);
      break;
    case 'delete':
      e.setColor(T.COLORS.danger).setTitle(`${G}  ${noun(n.refType)} deleted  ${n.ref || ''}`).setDescription(`In **[${n.repo}](${n.repoUrl})**`);
      break;
    case 'public':
      e.setTitle(`${G}  Repository is now public`).setDescription(`**[${n.repo}](${n.repoUrl})** is open source`);
      break;
    case 'repo':
      e.setTitle(`${G}  Repository ${n.action}`).setDescription(`**[${n.repo}](${n.repoUrl})**`);
      break;
    case 'workflow':
      e.setColor(T.COLORS.danger).setTitle(T.clip(`${G}  Workflow failed  ${n.name}`, 256)).setURL(n.url)
        .setDescription(`On branch \`${n.branch}\` in **[${n.repo}](${n.repoUrl})**`);
      primary = ['View run', n.url];
      break;
    default: return null;
  }

  return { embeds: [e], components: [T.row(primary && T.link(...primary), T.link('Repository', n.repoUrl))], allowedMentions: { parse: [] } };
}

/** Demo events for /setup test. */
function samples() {
  const actor = { login: 'ArshiaRahnama', avatar: 'https://github.com/ArshiaRahnama.png', url: 'https://github.com/ArshiaRahnama' };
  const base = { repo: 'ArshiaRahnama/Unique_Inventory', repoUrl: 'https://github.com/ArshiaRahnama/Unique_Inventory', actor };
  const c = (sha, msg) => ({ sha, msg, author: 'ArshiaRahnama', url: `${base.repoUrl}/commit/${sha}` });
  return [
    { ...base, kind: 'push', branch: 'main', total: 3, compare: base.repoUrl, commits: [c('a1b2c3d4e5', 'feat: drag & drop between stashes'), c('f6e5d4c3b2', 'fix: duplicate item on trunk close'), c('0a9b8c7d6e', 'style: gold Aurora theme')] },
    { ...base, kind: 'pr', action: 'merged', number: 12, title: 'Add QBCore bridge', url: base.repoUrl, body: 'Adds a QBCore adapter so the inventory works out of the box.', head: 'qbcore', base: 'main', additions: 248, deletions: 31, files: 9 },
    { ...base, kind: 'issue', action: 'opened', number: 14, title: 'Clothing preview flickers', url: base.repoUrl, body: 'Steps to reproduce: open the clothing tab and switch categories quickly.', labels: ['bug'] },
    { ...base, kind: 'star', stars: 4 },
    { ...base, kind: 'release', tag: 'v1.2.0', url: base.repoUrl, body: 'Aurora UI refresh, activity log filters and Persian RTL fixes.' },
  ];
}

module.exports = { fromWebhook, fromEvent, render, key, samples };
