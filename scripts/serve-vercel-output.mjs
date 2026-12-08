// `npm run preview`: serves the production build in .vercel/output the way
// Vercel routes it (static files first, then the server function).
// `vite preview` can't, because the Nitro build doesn't write dist/.
// Usage: node scripts/serve-vercel-output.mjs [projectDir] [port]
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.argv[2] || process.cwd();
const port = Number(process.argv[3] || process.env.PORT || 4173);
const staticDir = join(root, ".vercel/output/static");
const { default: handler } = await import(
  pathToFileURL(join(root, ".vercel/output/functions/__server.func/index.mjs")).href
);
const types = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".mp3": "audio/mpeg",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".json": "application/json",
};

http
  .createServer(async (req, res) => {
    const path = decodeURIComponent(req.url.split("?")[0]);
    if (!path.includes("..") && path !== "/") {
      try {
        const file = join(staticDir, path);
        if ((await stat(file)).isFile()) {
          res.setHeader("Content-Type", types[extname(file)] || "application/octet-stream");
          if (path.startsWith("/assets/"))
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          return res.end(await readFile(file));
        }
      } catch {}
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const request = new Request(`http://localhost:${port}${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
    });
    const response = await handler.fetch(request, {});
    res.statusCode = response.status;
    response.headers.forEach((v, k) => res.setHeader(k, v));
    res.end(Buffer.from(await response.arrayBuffer()));
  })
  .listen(port, () => console.log(`ready on http://localhost:${port}`));
