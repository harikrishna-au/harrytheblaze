// Turns the drawn icons (large, on white) into the small files in public/icons3d.
//   node scripts/make-icons3d.mjs <folder with ic_<name>*.jpg or .png>   (ic_co_tcs becomes co-tcs.webp)
// The white margin is trimmed so every icon fills its tile the same way. White stays: the tile's colour
// shows through it (see src/study/icon3d.css).
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const [from] = process.argv.slice(2);
if (!from) throw new Error("Give the folder that holds the drawings.");
const OUT = "public/icons3d";
const SIZE = 240;
await mkdir(OUT, { recursive: true });
for (const file of await readdir(from)) {
  const name = /^ic_([a-z]+(?:_[a-z]+)*)[_\d]*\.(jpe?g|png)$/.exec(file)?.[1].replace("_", "-");
  if (!name) continue;
  const inner = Math.round(SIZE * 0.94);
  const cut = await sharp(join(from, file))
    .flatten({ background: "#fff" })
    .trim({ background: "#fff", threshold: 18 })
    .resize(inner, inner, { fit: "contain", background: "#fff" })
    // Nearly white becomes white, or a faint square would show on the tile.
    .linear(1.03, 0)
    .toBuffer();
  const pad = (SIZE - inner) / 2;
  const out = await sharp(cut)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: "#fff" })
    .webp({ quality: 84 })
    .toFile(join(OUT, `${name}.webp`));
  console.log(name, `${(out.size / 1024).toFixed(1)} KB`);
}
