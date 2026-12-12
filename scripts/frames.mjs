// Usage (run from the reel folder): node ~/.claude/skills/town-reels/scripts/frames.mjs [first=0] [last=frames-1] [outDir=out/frames] [scale=1]
//   FRAMES_CONC=8 sets parallel tabs (software GL: keep it <= 16). About 0.21 s per frame on this Mac at 8.
// Full-resolution JPEG frames for any range, named frame-0000.jpg ... by ABSOLUTE frame number (Remotion pads by range, so we rename).
// Every frame is a pure function of its number, so ranges rendered on different days join into one sequence for the final encode.
// Remotion's own `render --sequence` crashed on this Mac; this script calls the renderer API instead. The Remotion packages are loaded
// from the reel folder's node_modules (createRequire on the cwd), so this one file serves every reel.
import { createRequire } from "module";
import path from "path";
import fs from "fs";
const req = createRequire(path.resolve("package.json"));
const { bundle } = req("@remotion/bundler");
const { renderFrames, selectComposition } = req("@remotion/renderer");
const reel = JSON.parse(fs.readFileSync("reel.json", "utf8"));
const [a = "0", b = String(reel.frames - 1), outDir = "out/frames", scale = "1"] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
// REMOTION_CHROME: path to another headless shell. In December 2026 Remotion's own chrome 158 hung on one Mac even on a blank page;
// Playwright's ~/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell worked.
const browserExecutable = process.env.REMOTION_CHROME || null;
const opts = { serveUrl, id: reel.id, browserExecutable, chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 240000 };
const composition = await selectComposition(opts);
const t0 = Date.now();
await renderFrames({
  ...opts, composition, inputProps: {}, outputDir: path.resolve(outDir), imageFormat: "jpeg", jpegQuality: 90,
  frameRange: [Number(a), Number(b)], scale: Number(scale), concurrency: Number(process.env.FRAMES_CONC || 6),
  onStart: () => {}, onFrameUpdate: (n) => { if (n % 30 === 0) console.log(`${n} frames`); },
});
for (const f of fs.readdirSync(path.resolve(outDir))) { const m = f.match(/^element-(\d+)\.jpeg$/); if (m) fs.renameSync(path.join(outDir, f), path.join(outDir, `frame-${String(Number(m[1])).padStart(4, "0")}.jpg`)); }
console.log("done", a, "-", b, (Date.now() - t0) / 1000, "s");
