import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
  ['/pool-data.mjs', ['pool-data.mjs', 'text/javascript']],
  ['/chain-observations.json', ['chain-observations.json', 'application/json']],
]);

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const file = files.get(url.pathname);
  if (!file) { response.writeHead(404).end(); return; }
  response.setHeader('content-type', `${file[1]}; charset=utf-8`);
  response.end(await readFile(new URL(file[0], import.meta.url)));
});

const port = Number(process.env.PORT ?? 8080);
server.listen(port, '127.0.0.1', () => console.log(`Pool Context at http://127.0.0.1:${port}`));
