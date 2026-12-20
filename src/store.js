const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'store.json');
let state = { guilds: {}, seen: null };

try {
  state = { ...state, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
} catch { /* first run */ }

const save = () => {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(state, null, 2));
};

module.exports = {
  get: () => state,
  save,
  setFeed(guildId, channelId) {
    state.guilds[guildId] = { ...(state.guilds[guildId] || {}), feedChannel: channelId };
    save();
  },
  clearFeed(guildId) {
    if (state.guilds[guildId]) delete state.guilds[guildId].feedChannel;
    save();
  },
  feedChannel: (guildId) => state.guilds[guildId]?.feedChannel || null,
};
