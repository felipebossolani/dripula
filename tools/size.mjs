import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const LIMIT = 50 * 1024;
const bytes = readFileSync(process.argv[2]);
const imports = WebAssembly.Module.imports(new WebAssembly.Module(bytes));
const gzipped = gzipSync(bytes, { level: 9 }).length;

console.log(`wasm: ${bytes.length} bytes, ${gzipped} gzipped, ${imports.length} imports`);
if (imports.length > 0 || gzipped > LIMIT) process.exit(1);
