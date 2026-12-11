// Checks that everything the kit needs is in place, and says how to fix what
// isn't. It never prints your key.
// Run: pnpm doctor   (--offline skips the ElevenLabs checks)

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { VOICES } from "../src/kit/voices.ts";

let failed = 0;
const ok = (msg: string) => console.log(`  ✓ ${msg}`);
const bad = (msg: string, fix: string) => {
  failed++;
  console.log(`  ✗ ${msg}\n      → ${fix}`);
};
const note = (msg: string, fix?: string) => console.log(`  ! ${msg}${fix ? `\n      → ${fix}` : ""}`);
const has = (cmd: string, args: string[]) => {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  return r.error ? null : `${r.stdout}${r.stderr}`;
};

console.log("\nTools");
const [major, minor] = process.versions.node.split(".").map(Number);
if (major > 22 || (major === 22 && minor >= 18)) ok(`Node ${process.versions.node}`);
else bad(`Node ${process.versions.node} is too old`, "install Node 22.18 or newer: brew install node (or nodejs.org)");

const pnpm = has("pnpm", ["-v"]);
pnpm ? ok(`pnpm ${pnpm.trim()}`) : bad("pnpm isn't installed", "npm install -g pnpm");

existsSync("node_modules/remotion/package.json") ? ok("packages installed") : bad("packages aren't installed", "pnpm install");

const filters = has("ffmpeg", ["-hide_banner", "-filters"]);
if (!filters) bad("ffmpeg isn't installed (the sound mix and the finish use it)", "brew install ffmpeg");
else {
  const lacking = ["sidechaincompress", "loudnorm", "ebur128", "tile"].filter((f) => !filters.includes(` ${f} `));
  lacking.length ? bad(`ffmpeg lacks ${lacking.join(", ")}`, "brew reinstall ffmpeg") : ok("ffmpeg, with the filters the mix needs");
}
has("ffprobe", ["-version"]) ? ok("ffprobe") : bad("ffprobe isn't installed", "brew install ffmpeg");

const fonts = ["Geist-Variable.woff2", "GeistMono-Variable.woff2", "source-serif-4-latin-400-normal.woff2"];
fonts.every((f) => existsSync(`public/fonts/${f}`)) ? ok("fonts") : bad("fonts are missing from public/fonts", "restore public/fonts from the kit");

console.log("\nElevenLabs");
const env = existsSync(".env") ? readFileSync(".env", "utf8") : null;
const key = env?.match(/^ELEVENLABS_API_KEY=(.+)$/m)?.[1].trim();
if (env === null) bad("no .env file", "cp .env.example .env, then paste your key after ELEVENLABS_API_KEY=");
else if (!key) bad("the key in .env is empty", "open .env and paste your key after ELEVENLABS_API_KEY=");
else if (process.argv.includes("--offline")) note("key found; not checked (--offline)");
else {
  const get = (url: string) => fetch(`https://api.elevenlabs.io${url}`, { headers: { "xi-api-key": key } });
  // The plan and its credits, if the key may read them.
  const sub = await get("/v1/user/subscription");
  if (sub.ok) {
    const s = (await sub.json()) as { tier: string; character_count: number; character_limit: number };
    ok(`key works · plan: ${s.tier} · credits used ${s.character_count.toLocaleString()} of ${s.character_limit.toLocaleString()}`);
    if (s.tier === "free") note("on the free plan, music generation may not be available", "a paid plan (Creator or up) covers voice, effects and music");
  } else if (sub.status === 401 && (await sub.text()).includes("missing_permissions")) {
    note("the key can't read your plan (fine; that permission is optional)");
  } else if (sub.status === 401) {
    bad("ElevenLabs rejected the key", "copy it again from elevenlabs.io → Developers → API Keys, the whole thing");
  }
  // Every voice the scripts may use (skipped if the key was rejected outright).
  if (!failed) {
    for (const [name, id] of Object.entries(VOICES)) {
      const r = await get(`/v1/voices/${id}`);
      const body = r.ok ? "" : await r.text();
      if (r.ok) ok(`voice "${name}"`);
      else if (r.status === 401 && body.includes("missing_permissions")) {
        bad("the key can't read voices", "edit the key on elevenlabs.io and allow Voices (read), Text to Speech, Sound Effects and Music");
        break;
      } else if (r.status === 401) {
        bad("ElevenLabs rejected the key", "copy it again from elevenlabs.io → Developers → API Keys");
        break;
      } else note(`voice "${name}" isn't available to your account (${r.status})`, "add it from the Voice Library, or swap its ID in src/kit/voices.ts");
    }
  }
}

console.log(failed ? `\n${failed} thing${failed > 1 ? "s" : ""} to fix.\n` : "\nAll set.\n");
process.exit(failed ? 1 : 0);
