import { cp, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

const out = resolve("public/ocr");
await rm(out, { recursive: true, force: true });
await mkdir(join(out,"core"), { recursive:true });
await mkdir(join(out,"lang"), { recursive:true });
await cp("node_modules/tesseract.js/dist/worker.min.js", join(out,"worker.min.js"));
const core = "node_modules/tesseract.js-core";
const files = (await readdir(core)).filter(f => /^tesseract-core.*\.wasm(\.js)?$/.test(f));
for (const file of files) await cp(join(core,file),join(out,"core",file));
for (const required of ["tesseract-core-lstm.wasm.js","tesseract-core-simd-lstm.wasm.js"]) await stat(join(out,"core",required));
await cp("node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", join(out,"lang/eng.traineddata.gz"));
await writeFile(join(out,"manifest.json"),JSON.stringify({version:"spl-pan-ocr-2",engine:"6.0.1",language:"eng"}));
console.log("Prepared same-origin OCR worker, core and English model.");
