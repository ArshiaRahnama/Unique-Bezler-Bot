<p align="center">
  <img src="assets/banner.png" alt="Unique Bezler" width="100%">
</p>

<p align="center">
  <b>The open-source Discord bot that connects your server to your website and GitHub.</b><br>
  Every push, pull request, issue, star, fork and release lands in your channel as a clean gold-on-black embed.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-AGPL--3.0-E8B923?style=for-the-badge&labelColor=0B0B0F"></a>
  <img alt="Node" src="https://img.shields.io/badge/node-%E2%89%A518.17-E8B923?style=for-the-badge&labelColor=0B0B0F&logo=node.js&logoColor=E8B923">
  <img alt="discord.js" src="https://img.shields.io/badge/discord.js-v14-E8B923?style=for-the-badge&labelColor=0B0B0F&logo=discord&logoColor=E8B923">
  <img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-E8B923?style=for-the-badge&labelColor=0B0B0F">
</p>

<p align="center">
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-live-activity-log">Live activity log</a> ·
  <a href="#-commands">Commands</a> ·
  <a href="#-configuration">Configuration</a> ·
  <a href="README.fa.md">فارسی</a>
</p>

---

## ◆ Why Unique Bezler?

Most GitHub bots are either a wall of plain text or a service you have to trust with your data. **Unique Bezler** is a small, dependency-light bot you run yourself:

- **One bot, three worlds** — your Discord server, your GitHub (user *and* organisation) and your website.
- **Looks premium** — consistent gold `#E8B923` brand, language bars, link buttons, relative timestamps.
- **Zero setup mode** — works by polling GitHub, no public server or webhook needed.
- **Real-time mode** — optional signed webhook receiver, built in, no extra framework.
- **No database** — a tiny JSON file remembers your channel. That's it.

<p align="center">
  <img src="docs/screenshots/activity-feed.png" alt="Live activity feed" width="640">
</p>

## ◆ Features

| | |
|---|---|
| **Live activity log** | Pushes (with commit list), pull requests (opened / merged / closed, `+/−` lines), issues, comments, stars, forks, releases, new repos / branches / tags, deletions, failed workflow runs |
| **Repository cards** | Stats, license, language bars, topics and link buttons, with autocomplete |
| **Profile card** | Total stars and forks, followers, top languages, links to your website and organisation |
| **Website monitor** | Live status, response time, HTTPS check and the site's `og:image` preview |
| **Works for users and orgs** | Point it at your account, an organisation, or both |
| **Safe by default** | HMAC-verified webhooks, mentions disabled in every message, rate-limit friendly caching |

## ◆ Preview

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/repo-card.png" alt="/github repo"></td>
    <td width="50%"><img src="docs/screenshots/profile-card.png" alt="/github profile"></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/site-status.png" alt="/site" width="50%"></td>
  </tr>
</table>

> Images are rendered mockups with sample data. Replace the files in `docs/screenshots/` with real screenshots of your own server if you like.

## ◆ Quick start

**1. Create the bot**

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**.
2. **Bot** tab → **Reset Token** → copy it. *(This is the bot token. Not the OAuth2 client secret.)*
3. Copy the **Application ID** from *General Information*.
4. Upload `assets/logo-avatar.png` as the app icon / bot avatar.

No privileged intents are needed.

**2. Run it**

```bash
git clone https://github.com/ArshiaRahnama/Unique-Bezler-Bot.git
cd Unique-Bezler-Bot
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `.env` and set at least `DISCORD_TOKEN` and `DISCORD_CLIENT_ID`. Then:

```bash
npm run invite              # prints your bot's invite link, open it and pick your server
npm run deploy              # registers the slash commands
npm start
```

**3. Turn on the log** — in your server run:

```
/setup feed #github-log
/setup test               # preview every embed privately
```

That's it. Do something on GitHub and watch the channel.

### Docker

```bash
docker build -t unique-bezler-bot .
docker run -d --restart unless-stopped --env-file .env -v unique-data:/app/data unique-bezler-bot
```

## ◆ Live activity log

```mermaid
flowchart LR
    GH[(GitHub)] -- "webhook (real-time)" --> B{{Unique Bezler}}
    GH -- "Events API (polling)" --> B
    B -- "de-duplicate + format" --> D[Discord channel]
    S[Your website] -- "/site" --> B
```

Two modes, which can run **together** (events are de-duplicated):

**1. Polling — zero setup (default).** The bot checks GitHub every `POLL_MINUTES` (default 5) for your user and organisation. Public activity only. Add a `GITHUB_TOKEN` (no scopes needed) to raise the API limit from 60 to 5000 requests per hour.

**2. Webhook — real-time.** Set `GITHUB_WEBHOOK_SECRET`, make `PORT` reachable from the internet (a VPS, or a tunnel such as Cloudflare Tunnel / ngrok), then in GitHub open **Organisation (or repository) → Settings → Webhooks → Add webhook**:

| Field | Value |
|---|---|
| Payload URL | `https://YOUR-HOST/github` |
| Content type | `application/json` |
| Secret | same as `GITHUB_WEBHOOK_SECRET` |
| Events | Pushes, Pull requests, Issues, Issue comments, Stars, Forks, Releases, Branch or tag creation/deletion, Repositories, Workflow runs |

Organisation webhooks cover every repo, including future ones. GitHub has no account-wide webhook for personal repositories, so for those keep polling on or add a webhook per repository. Webhooks also deliver private-repository activity.

## ◆ Commands

| Command | What it does |
|---|---|
| `/github profile` | Profile card with live stats |
| `/github repos [sort]` | Paged list of every public repo (updated / stars / newest) |
| `/github repo <name>` | Detailed repository card (autocomplete) |
| `/github latest` | Latest releases across all projects |
| `/site` | Website status, speed, HTTPS and preview |
| `/setup feed <channel>` | Start the live activity log *(Manage Server)* |
| `/setup test` | Preview all log embeds, only you see it *(Manage Server)* |
| `/setup status` · `/setup off` | Show or stop the feed *(Manage Server)* |
| `/about` · `/help` | Bot info and command list |

## ◆ Configuration

All settings are environment variables (`.env`):

| Variable | Default | Description |
|---|---|---|
| `DISCORD_TOKEN` | — | Bot token **(required)** |
| `DISCORD_CLIENT_ID` | — | Application ID **(required)** |
| `DEV_GUILD_ID` | — | Register commands instantly in one server while developing |
| `GITHUB_USER` | `ArshiaRahnama` | GitHub user to show and watch |
| `GITHUB_ORG` | `UniqueProject-X` | Optional organisation, merged into lists and the log |
| `SITE_URL` | `https://arshiahub.ir` | Website to monitor and preview |
| `BRAND_NAME` | `Unique Bezler` | Name shown in embed footers |
| `GITHUB_TOKEN` | — | Optional, raises the GitHub API rate limit |
| `POLL_MINUTES` | `5` | Polling interval (`0` = webhook only) |
| `GITHUB_WEBHOOK_SECRET` | — | Enables the real-time webhook receiver |
| `PORT` | `3000` | Port of the webhook receiver |
| `PROXY_URL` | — | HTTP proxy for Discord only, for networks where `discord.com` is blocked |

> Fork it? Change `GITHUB_USER`, `GITHUB_ORG`, `SITE_URL` and `BRAND_NAME` and the whole bot becomes yours.

### Discord blocked on your network?

Use a VPN in **system-wide / TUN mode**, or point the bot at your VPN app's local **HTTP** proxy:

```
PROXY_URL=http://127.0.0.1:10809
```

Only Discord traffic uses it. GitHub and website checks stay direct. Leave it empty if you don't need it.

## ◆ Project structure

```
src/
  index.js            client, presence rotation, error handling
  config.js           environment configuration
  theme.js            brand colours + shared embed builders
  github.js           cached GitHub API client
  feed.js             activity log: polling + de-duplication
  webhook.js          signed GitHub webhook receiver
  proxy.js            optional proxy for Discord
  events/format.js    GitHub event → rich embed (all event types)
  commands/           github · site · setup · about · help
assets/               logo + banner (SVG and PNG)
docs/screenshots/     README previews
```

## ◆ Roadmap

- [ ] Per-server event filters (`/setup filter`)
- [ ] Multiple feed channels (e.g. releases in one, commits in another)
- [ ] Persian (RTL) embed language
- [ ] Docker image on GHCR

Ideas welcome, open an issue.

## ◆ Contributing

PRs are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md), keep it small and readable, and run `npm run check` before you push. Please report security issues privately, see [SECURITY.md](SECURITY.md).

## ◆ License

[GNU AGPL-3.0](LICENSE). Use it, fork it, learn from it. If you run a modified version as a service, share your changes.

<p align="center">
  <img src="assets/logo.png" width="72" alt="Unique"><br>
  Built by <a href="https://arshiahub.ir">Arshia Rahnama</a> · <a href="https://github.com/UniqueProject-X">UniqueProject-X</a><br>
  <sub>If this helps you, a ⭐ on the repo means a lot.</sub>
</p>
