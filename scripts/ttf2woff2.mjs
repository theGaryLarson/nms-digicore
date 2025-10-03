import fs from "node:fs";
import ttf2woff2 from "ttf2woff2";

const inPath = process.argv[2];
const outPath = process.argv[3] ?? inPath.replace(/\.ttf$/i, ".woff2");
if (!inPath) {
    console.error("Usage: node scripts/ttf2woff2.mjs <in.ttf> [out.woff2]");
    process.exit(1);
}
const buf = fs.readFileSync(inPath);
const w2 = ttf2woff2(buf);          // returns a Buffer/Uint8Array
fs.writeFileSync(outPath, Buffer.from(w2));
console.log(`Wrote ${outPath} (${w2.length} bytes)`);
