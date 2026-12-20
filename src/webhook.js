const http = require('http');
const crypto = require('crypto');
const config = require('./config');

/** Tiny dependency-free receiver for GitHub webhooks (real-time mode). */
function start(onEvent) {
  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') return res.writeHead(200).end('ok');
    if (req.method !== 'POST' || !req.url.startsWith('/github')) return res.writeHead(404).end();

    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 2_000_000) return req.destroy();
      chunks.push(c);
    });
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      const sig = String(req.headers['x-hub-signature-256'] || '');
      const mac = `sha256=${crypto.createHmac('sha256', config.webhookSecret).update(body).digest('hex')}`;
      const ok = sig.length === mac.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(mac));
      if (!ok) return res.writeHead(401).end('invalid signature');
      res.writeHead(202).end('accepted');
      try {
        onEvent(String(req.headers['x-github-event']), JSON.parse(body.toString('utf8')));
      } catch (e) {
        console.warn('[webhook] bad payload:', e.message, '(set content type to application/json)');
      }
    });
  });
  server.listen(config.port, () => console.log(`[webhook] listening on :${config.port}  →  POST /github`));
  return server;
}

module.exports = { start };
