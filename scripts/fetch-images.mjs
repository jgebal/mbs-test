// Downloads original photos from the live mbscyprus.com site and stores small WebP copies
// in src/assets/img/live/. Run on a computer with internet access:
//     npm run fetch-images            (skips images that are already there)
//     npm run fetch-images -- --force (download everything again)
// The list of images is src/_data/liveImages.json. Pages show a placeholder for any image
// that has not been downloaded, so the site works with or without them.
// For testing, IMAGE_SOURCE=http://127.0.0.1:1234 replaces the https://mbscyprus.com host.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const manifest = JSON.parse(fs.readFileSync("src/_data/liveImages.json", "utf8"));
const force = process.argv.includes("--force");
const strict = process.argv.includes("--strict");
const folder = manifest.folder;
fs.mkdirSync(folder, { recursive: true });

let ok = 0, skipped = 0;
const failed = [];
for (const img of manifest.images) {
  const out = path.join(folder, img.name + ".webp");
  if (!force && fs.existsSync(out)) { skipped++; continue; }
  const url = process.env.IMAGE_SOURCE ? img.url.replace(manifest.source, process.env.IMAGE_SOURCE) : img.url;
  try {
    const res = await fetch(url, { headers: { "User-Agent": "mbs-prototype-image-fetch" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    await sharp(buf).rotate().resize({ width: img.width, withoutEnlargement: true }).webp({ quality: manifest.quality }).toFile(out);
    ok++;
  } catch (e) {
    failed.push(`${img.name}: ${e.message}`);
  }
}
console.log(`Images: ${ok} downloaded, ${skipped} already present, ${failed.length} failed.`);
for (const f of failed) console.log("  - " + f);
if (strict && failed.length) process.exit(1);
