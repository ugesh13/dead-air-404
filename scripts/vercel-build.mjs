// Vercel only: turns src/broadcast.html into a JS module the Edge function can import.
// Cloudflare does not use this file (wrangler imports the .html directly).
import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync(new URL("../src/broadcast.html", import.meta.url), "utf8");
writeFileSync(new URL("../api/_template.js", import.meta.url), `export default ${JSON.stringify(html)};\n`);
console.log("wrote api/_template.js");
