// Usage (run from the reel folder): node ~/.claude/skills/town-reels/scripts/stills.mjs <outprefix> <f1,f2,...> [scale=0.5]
//   e.g. node .../stills.mjs out/stills/s- 0,45,120,300 0.5   (STILLS_CONC=6 sets parallel tabs)
// One bundle, many stills. Grade every still against references/shot-rules.md before showing anyone.
import { createRequire } from "module";
import path from "path";
import fs from "fs";
const req = createRequire(path.resolve("package.json"));
const { bundle } = req("@remotion/bundler");
const { renderStill, selectComposition } = req("@remotion/renderer");
const reel = JSON.parse(fs.readFileSync("reel.json", "utf8"));
const [pre, list, scale = "0.5"] = process.argv.slice(2);
if (!pre || !list) { console.error("usage: node stills.mjs <outprefix> <f1,f2,...> [scale]"); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(pre + "x")), { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
// REMOTION_CHROME: path to another headless shell. On 12/3/2026 Remotion's own chrome 158 hung on this Mac even on a blank page;
// Playwright's ~/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell worked.
const browserExecutable = process.env.REMOTION_CHROME || null;
const opts = { serveUrl, id: reel.id, browserExecutable, chromiumOptions: { gl: "swangle" } };
const composition = await selectComposition(opts);
const frames = list.split(",").map(Number);
const t0 = Date.now();
const one = (frame) => renderStill({ ...opts, composition, frame, output: `${pre}${String(frame).padStart(4, "0")}.jpg`, imageFormat: "jpeg", jpegQuality: 85, scale: Number(scale), timeoutInMilliseconds: 240000, chromiumOptions: { gl: "swangle" }, browserExecutable });
const N = Number(process.env.STILLS_CONC || 6);
for (let i = 0; i < frames.length; i += N) await Promise.all(frames.slice(i, i + N).map(one));
console.log("done", frames.length, "stills", (Date.now() - t0) / 1000, "s");
