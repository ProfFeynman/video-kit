// A video's subtitles as an .srt, from the same cues the film burns in (its
// timeline's CAPTIONS), timed to the finished film (its SPEED, if any).
// Run: node scripts/srt.ts <video> <out.srt>   (pnpm make runs it for you)

import { writeFileSync } from "node:fs";
import { srt } from "../src/kit/captions.ts";

const [video, file] = process.argv.slice(2);
if (!video || !file) throw new Error("Usage: node scripts/srt.ts <video> <out.srt>");
const timeline = await import(`../src/videos/${video}/timeline.ts`);
if (!timeline.CAPTIONS) throw new Error(`${video}/timeline.ts has no CAPTIONS`);
writeFileSync(file, srt(timeline.CAPTIONS, timeline.FPS, timeline.SPEED ?? 1));
console.log(`${file}: ${timeline.CAPTIONS.length} cues`);
