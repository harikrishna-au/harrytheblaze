// npm run campus:qr -- college-slug
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import QRCode from "qrcode";

const slug = process.argv[2]?.toLowerCase();
if (!slug || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug)) {
  console.error("Use a college slug of 2–40 letters, numbers or hyphens.");
  process.exit(2);
}

const url = new URL("https://www.harrytheblaze.site/everyday-india-coding/EIC-01");
url.searchParams.set("utm_source", "campus");
url.searchParams.set("utm_medium", "qr");
url.searchParams.set("utm_campaign", slug);
const output = resolve("docs", "campus-qr");
await mkdir(output, { recursive: true });
await writeFile(
  resolve(output, `${slug}.svg`),
  await QRCode.toString(url.href, {
    type: "svg",
    width: 512,
    margin: 2,
    errorCorrectionLevel: "M",
  }),
);
await writeFile(resolve(output, `${slug}.txt`), `${url.href}\n`);
console.log(`Campus link: ${url.href}\nQR image: ${resolve(output, `${slug}.svg`)}`);
