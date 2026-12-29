#!/usr/bin/env node
// Runs Mythos Atlas locally with every service key blanked. The app has no database.
//   node app.mjs start   start the dev server
//   node app.mjs stop    stop only what `start` started, and undo what `next dev` rewrote
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createConnection } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../..",
);
export const WEB = join(ROOT, "apps/web");
export const PORT = process.env.VERIFY_PORT ?? "3122";
export const BASE = `http://localhost:${PORT}`;
export const EVIDENCE =
  process.env.VERIFY_EVIDENCE_DIR ??
  "/Volumes/LizsDisk/_wt/verify-evidence/mythos";
const PID_FILE = join(EVIDENCE, "server.pid");
const LOG_FILE = join(EVIDENCE, "server.log");
const KEEP_FILE = join(EVIDENCE, "rewritten-files.json");
const REWRITTEN = ["AGENTS.md", "CLAUDE.md", "next-env.d.ts", "tsconfig.json"];
mkdirSync(EVIDENCE, { recursive: true });

// Next.js never overwrites a variable that is already set, even to an empty string, so
// blanking every name in .env.example stops a developer's .env.local reaching a service.
const blanks = () => {
  const example = readFileSync(join(WEB, ".env.example"), "utf8");
  const names = [...example.matchAll(/^#?\s*([A-Z][A-Z0-9_]+)=/gm)].map(
    (match) => match[1],
  );
  const extra = [
    "GROQ_API_KEY",
    "OPENAI_API_KEY",
    "POSTHOG_KEY",
    "SENTRY_AUTH_TOKEN",
  ];
  return Object.fromEntries([...names, ...extra].map((name) => [name, ""]));
};

const childEnv = () => ({
  ...blanks(),
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  TMPDIR: process.env.TMPDIR,
  NEXT_TELEMETRY_DISABLED: "1",
});

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
const portBusy = () =>
  new Promise((done) => {
    const socket = createConnection({ port: Number(PORT), host: "localhost" });
    socket.once("connect", () => (socket.destroy(), done(true)));
    socket.once("error", () => done(false));
  });
const logTail = () =>
  readFileSync(LOG_FILE, "utf8").split("\n").slice(-20).join("\n");

async function start() {
  if (await portBusy())
    throw new Error(`Port ${PORT} is busy. Run stop, or set VERIFY_PORT.`);
  const keep = REWRITTEN.map((name) => join(WEB, name))
    .filter((file) => existsSync(file))
    .map((file) => [file, readFileSync(file, "utf8")]);
  writeFileSync(KEEP_FILE, JSON.stringify(keep));
  const log = openSync(LOG_FILE, "w");
  const server = spawn(
    join(WEB, "node_modules/.bin/next"),
    ["dev", "--port", PORT],
    { cwd: WEB, env: childEnv(), detached: true, stdio: ["ignore", log, log] },
  );
  server.unref();
  writeFileSync(PID_FILE, String(server.pid));
  for (let i = 0; i < 90; i++) {
    if (!alive(server.pid))
      throw new Error(`The server stopped.\n${logTail()}`);
    const page = await fetch(`${BASE}/quiz`).then(
      (r) => (r.ok ? r.text() : ""),
      () => "",
    );
    if (page.includes("<h1")) {
      console.log(`READY ${BASE} (pid ${server.pid}, evidence ${EVIDENCE})`);
      return;
    }
    await wait(2000);
  }
  throw new Error(`Timed out waiting for ${BASE}/quiz\n${logTail()}`);
}

async function stop() {
  if (existsSync(PID_FILE)) {
    const pid = Number(readFileSync(PID_FILE, "utf8"));
    // The server leads its own process group, so this reaches its children and nothing else.
    if (alive(pid)) process.kill(-pid, "SIGTERM");
    for (let i = 0; i < 20 && alive(pid); i++) await wait(500);
    rmSync(PID_FILE);
  }
  if (existsSync(KEEP_FILE)) {
    for (const [file, text] of JSON.parse(readFileSync(KEEP_FILE, "utf8")))
      if (readFileSync(file, "utf8") !== text) writeFileSync(file, text);
    rmSync(KEEP_FILE);
  }
  if (await portBusy()) throw new Error(`Port ${PORT} is still in use.`);
  console.log("CLEANUP OK");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "start") await start();
  else if (process.argv[2] === "stop") await stop();
  else {
    console.error("Usage: app.mjs start | stop");
    process.exit(2);
  }
}
