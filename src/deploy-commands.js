const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config');
const proxy = require('./proxy');

const commands = fs
  .readdirSync(path.join(__dirname, 'commands'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => require(`./commands/${f}`).data.toJSON());

const rest = new REST({ version: '10', ...(proxy.restAgent && { agent: proxy.restAgent }) }).setToken(config.token);
const route = config.devGuildId
  ? Routes.applicationGuildCommands(config.clientId, config.devGuildId)
  : Routes.applicationCommands(config.clientId);

rest.put(route, { body: commands })
  .then(() => console.log(`Registered ${commands.length} commands ${config.devGuildId ? `(guild ${config.devGuildId})` : '(global — may take up to an hour)'}`))
  .catch(console.error);
