/** Shared paths, tools and helpers for the reel pipeline. */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import ffprobeStatic from "ffprobe-static";

export const MOTION = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const APP = resolve(MOTION, "..");
export const OUT = join(MOTION, "out");
export const CACHE = join(MOTION, ".cache");
export const ASSETS = join(MOTION, "assets");
export const PROJECT = join(MOTION, "project");
export const FFMPEG = ffmpegPath;
export const FFPROBE = ffprobeStatic.path;

export const VIDEO = { width: 1080, height: 1920, fps: 30, seconds: 90, frames: 2700 };
export const SAMPLE_RATE = 48000;

export const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);

export function chromePath() {
  const found = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!found) throw new Error("Chrome/Chromium tidak ditemukan. Set CHROME_PATH.");
  return found;
}

export const ensureDir = (dir) => (mkdirSync(dir, { recursive: true }), dir);
export const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
export const writeJson = (file, data) => (ensureDir(dirname(file)), writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`));

export function log(step, ...msg) {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${step}:`, ...msg);
}

/** Run a command, fail loudly on a non-zero exit. */
export function run(cmd, args, { quiet = false, input } = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28, input });
  if (r.status !== 0) {
    throw new Error(`${cmd} ${args.slice(0, 6).join(" ")} … gagal (exit ${r.status}):\n${(r.stderr || "").slice(-3000)}`);
  }
  if (!quiet && r.stdout) process.stdout.write(r.stdout);
  return r;
}

export function ffmpeg(args, opts) {
  return run(FFMPEG, ["-hide_banner", "-y", ...args], { quiet: true, ...opts });
}

/** Spawn ffmpeg with stdin open (for piping frames). */
export function ffmpegStream(args) {
  const child = spawn(FFMPEG, ["-hide_banner", "-y", ...args], { stdio: ["pipe", "ignore", "pipe"] });
  let stderr = "";
  child.stderr.on("data", (d) => {
    stderr = (stderr + d).slice(-6000);
  });
  const done = new Promise((resolvePromise, reject) => {
    child.on("close", (code) => (code === 0 ? resolvePromise() : reject(new Error(`ffmpeg exit ${code}:\n${stderr}`))));
  });
  return { child, done };
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".wav": "audio/wav",
  ".webmanifest": "application/manifest+json",
};

/** Minimal static server with SPA fallback (index.html for unknown routes). */
export function serveStatic(root, port = 0) {
  const server = createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(root, url);
    if (!file.startsWith(root) || !existsSync(file) || url.endsWith("/")) file = join(root, url.endsWith("/") && existsSync(join(root, url, "index.html")) ? join(url, "index.html") : "index.html");
    try {
      const body = readFileSync(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("not found");
    }
  });
  return new Promise((resolvePromise) => server.listen(port, "127.0.0.1", () => resolvePromise({ server, port: server.address().port })));
}

export function probe(file) {
  const r = run(FFPROBE, ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file], { quiet: true });
  return JSON.parse(r.stdout);
}

/** Merge one section into project/asset-manifest.json (sources & licences of every asset). */
export function updateManifest(section, data) {
  const file = join(PROJECT, "asset-manifest.json");
  const manifest = existsSync(file) ? readJson(file) : {};
  manifest[section] = data;
  writeJson(file, manifest);
}
