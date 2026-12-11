import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import os from "node:os";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONTENT_FILE = path.join(ROOT, "data", "content.json");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

const COMPRESSIBLE = new Set([".html", ".css", ".js", ".json", ".svg"]);

function sha256(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function getLanUrls(port) {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

function handleSaveContent(req, res) {
  const pass = req.headers["x-admin-password"];
  if (typeof pass !== "string" || !pass) {
    res.writeHead(401, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Unauthorized" }));
    return;
  }

  let currentHash = "";
  try {
    const existing = JSON.parse(fs.readFileSync(CONTENT_FILE, "utf8"));
    currentHash = existing?.admin?.passwordHash || "";
  } catch {
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Content file missing" }));
    return;
  }

  if (sha256(pass) !== currentHash) {
    res.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Invalid password" }));
    return;
  }

  let body = "";
  let tooLarge = false;
  req.on("data", (chunk) => {
    body += chunk;
    if (body.length > 512 * 1024) {
      tooLarge = true;
      req.destroy();
    }
  });

  req.on("end", () => {
    if (tooLarge) {
      res.writeHead(413, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Payload too large" }));
      return;
    }
    try {
      const parsed = JSON.parse(body);
      if (!parsed || typeof parsed !== "object" || !parsed.meta || !parsed.packages) {
        throw new Error("Invalid schema");
      }
      const tmpFile = `${CONTENT_FILE}.tmp`;
      fs.writeFileSync(tmpFile, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
      fs.renameSync(tmpFile, CONTENT_FILE);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Invalid JSON payload" }));
    }
  });
}

function resolveFilePath(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  const normalized = path.posix.normalize(cleanPath);
  if (normalized.includes("..")) return null;

  const candidate = path.join(ROOT, normalized === "/" ? "index.html" : normalized);
  if (!candidate.startsWith(ROOT)) return null;

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    const indexInDir = path.join(candidate, "index.html");
    return fs.existsSync(indexInDir) ? indexInDir : null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  const folderIndex = path.join(candidate, "index.html");
  if (fs.existsSync(folderIndex)) return folderIndex;

  return null;
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url?.startsWith("/api/content")) {
    handleSaveContent(req, res);
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    res.end("Method Not Allowed");
    return;
  }

  // Block direct access to server internals
  const rawUrl = (req.url || "/").split("?")[0];
  if (rawUrl === "/server.mjs" || rawUrl === "/package.json" || rawUrl.startsWith("/scripts/")) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  const filePath = resolveFilePath(rawUrl);
  if (!filePath) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 — الصفحة غير موجودة");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  const cacheHeader = "no-cache";
  const headers = {
    "Content-Type": mime,
    "Cache-Control": cacheHeader,
    "X-Content-Type-Options": "nosniff"
  };

  const data = fs.readFileSync(filePath);
  const acceptsGzip = (req.headers["accept-encoding"] || "").includes("gzip");

  if (acceptsGzip && COMPRESSIBLE.has(ext) && data.length > 512) {
    const gz = zlib.gzipSync(data);
    headers["Content-Encoding"] = "gzip";
    headers["Vary"] = "Accept-Encoding";
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : gz);
    return;
  }

  res.writeHead(200, headers);
  res.end(req.method === "HEAD" ? undefined : data);
});

server.listen(PORT, HOST, () => {
  console.log(`\n  ذوق (Zawq) Preview Server Running:`);
  console.log(`  • Local:   http://localhost:${PORT}`);
  for (const lan of getLanUrls(PORT)) {
    console.log(`  • Phone:   ${lan}`);
  }
  console.log(`  • Admin:   http://localhost:${PORT}/admin/\n`);
});
