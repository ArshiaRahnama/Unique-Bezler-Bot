# Contributing

Thanks for helping! Pull requests of any size are welcome.

1. Fork the repo and create a branch: `git checkout -b feat/my-idea`
2. `npm install`, copy `.env.example` to `.env`, fill in a **test** bot token
3. `npm run dev` (auto-restarts on changes) and `npm run deploy` after changing commands
4. Run `npm run check` before opening the PR

## Adding a command

Create `src/commands/<name>.js` exporting `data` (a `SlashCommandBuilder`) and `execute(interaction)`; add `autocomplete(interaction)` if needed. Reuse the helpers in `src/theme.js` so embeds keep the Unique look (gold `#E8B923`, `◆` title glyph, link buttons).

## Adding a GitHub event type

Map it in `src/events/format.js` (`fromWebhook` and `fromEvent`), add its identity to `key()` and its look to `render()`.

## Style

Plain CommonJS, no build step, no heavy dependencies. Keep it readable.
