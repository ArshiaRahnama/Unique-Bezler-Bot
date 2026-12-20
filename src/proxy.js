/**
 * Optional proxy support for Discord (REST + gateway WebSocket).
 * Enabled only when PROXY_URL is set. GitHub / website requests stay direct.
 */
const config = require('./config');

let restAgent = null;

if (config.proxyUrl) {
  const { ProxyAgent } = require('undici');
  const { bootstrap } = require('global-agent');

  restAgent = new ProxyAgent(config.proxyUrl); // Discord REST (HTTP API)
  bootstrap();                                  // patches http/https used by the gateway WebSocket
  global.GLOBAL_AGENT.HTTP_PROXY = config.proxyUrl;
  global.GLOBAL_AGENT.NO_PROXY = 'api.github.com,*.github.com,localhost,127.0.0.1';

  console.log(`[proxy] Discord traffic via ${config.proxyUrl.replace(/\/\/.*@/, '//***@')}`);
}

module.exports = { restAgent };
