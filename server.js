const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB || 100);

app.use(cors());
app.use(express.static(path.join(__dirname, 'public'), {
  etag: false,
  maxAge: 0,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}));

app.use('/api/upload', express.raw({ type: '*/*', limit: `${MAX_UPLOAD_MB}mb` }));

app.get('/api/ping', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, serverTime: Date.now() });
});

app.get('/api/download', (req, res) => {
  const bytes = Math.min(Number(req.query.bytes || 25_000_000), 100_000_000);
  const chunkSize = 64 * 1024;
  let sent = 0;

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', bytes);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  function write() {
    while (sent < bytes) {
      const remaining = bytes - sent;
      const size = Math.min(chunkSize, remaining);
      const chunk = crypto.randomBytes(size);
      sent += size;
      if (!res.write(chunk)) {
        res.once('drain', write);
        return;
      }
    }
    res.end();
  }

  write();
});

app.post('/api/upload', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, receivedBytes: req.body ? req.body.length : 0, serverTime: Date.now() });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Speed Test Internet running at http://localhost:${PORT}`);
});
