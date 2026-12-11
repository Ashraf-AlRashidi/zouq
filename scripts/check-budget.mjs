import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const JS_DIR = path.join(ROOT, "assets", "js");
const CSS_DIR = path.join(ROOT, "assets", "css");

function measureDir(dir, ext) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(ext));
  let rawTotal = 0;
  let gzTotal = 0;
  const rows = [];
  for (const file of files) {
    const buf = fs.readFileSync(path.join(dir, file));
    const gz = zlib.gzipSync(buf);
    rawTotal += buf.length;
    gzTotal += gz.length;
    rows.push({ file, raw: buf.length, gz: gz.length });
  }
  return { rows, rawTotal, gzTotal };
}

const js = measureDir(JS_DIR, ".js");
const css = measureDir(CSS_DIR, ".css");
const BUDGET_BYTES = 150 * 1024;

console.log("\n=== Asset Performance Budget Report ===");
console.log("\nJavaScript:");
for (const r of js.rows) {
  console.log(`  - ${r.file.padEnd(16)} ${(r.raw / 1024).toFixed(2)} KB raw | ${(r.gz / 1024).toFixed(2)} KB gzip`);
}
console.log(`  TOTAL JS: ${(js.rawTotal / 1024).toFixed(2)} KB raw | ${(js.gzTotal / 1024).toFixed(2)} KB gzip (Budget: < 150 KB)`);

console.log("\nCSS:");
for (const r of css.rows) {
  console.log(`  - ${r.file.padEnd(20)} ${(r.raw / 1024).toFixed(2)} KB raw | ${(r.gz / 1024).toFixed(2)} KB gzip`);
}
console.log(`  TOTAL CSS: ${(css.rawTotal / 1024).toFixed(2)} KB raw | ${(css.gzTotal / 1024).toFixed(2)} KB gzip\n`);

if (js.rawTotal >= BUDGET_BYTES) {
  console.error("FAIL: Total JS exceeded 150KB budget!");
  process.exit(1);
}
console.log("PASS: All JS assets are well under the 150KB budget.\n");
