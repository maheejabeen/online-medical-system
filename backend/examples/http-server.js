// LEARNING EXAMPLE (not used by the app):
// A tiny server written with Node's core "http" module, to compare with Express.
// Run: npm run example:http  then open http://localhost:4000/api/hello
import http from 'node:http';

const server = http.createServer((req, res) => {
  // Without Express we must parse the URL and set headers ourselves.
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'GET' && url.pathname === '/api/hello') {
    const name = url.searchParams.get('name') || 'student';
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: `Hello, ${name}! This came from the core http module.` }));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/echo') {
    // The body arrives in chunks (a stream) — this is non-blocking I/O.
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ youSent: data }));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(4000, () => console.log('Core http example on http://localhost:4000/api/hello'));

// Event loop demo: this timer runs while the server keeps waiting for requests.
setTimeout(() => console.log('Timer fired — the event loop is still free to handle requests.'), 1000);
