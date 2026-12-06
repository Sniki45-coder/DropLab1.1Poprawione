/** DROP LAB — deployment preflight: verify relative ESM dependencies before startup.
 * This test checks module files on disk and does not invoke AI providers.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const entries = fs.readdirSync(root, {withFileTypes: true});
const pending = entries.filter(e => e.isFile() && /\.(?:mjs|js)$/.test(e.name)).map(e => path.join(root,e.name));
const scan = new Set();
const missing = [];
const imports = [];
const staticRe = /\b(?:import|export)\s+(?:[^;'"`]+?\s+from\s*)?['"](\.[^'"]+)['"]/g;
const dynamicRe = /\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/g;
for (const filename of pending) {
  if (scan.has(filename)) continue;
  scan.add(filename);
  const source = fs.readFileSync(filename, 'utf8');
  for (const expression of [staticRe, dynamicRe]) {
    expression.lastIndex = 0;
    for (const match of source.matchAll(expression)) {
      const specifier = match[1];
      const relativePath = specifier.split(/[?#]/)[0];
      const target = path.resolve(path.dirname(filename), relativePath);
      imports.push({from:filename,to:target});
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        missing.push({from:path.relative(root,filename),target:path.relative(root,target)});
      }
    }
  }
}
if (missing.length) {
  console.error(`[DROP LAB PREFLIGHT] Missing ${missing.length} required ESM dependency file(s):`);
  for (const dep of missing) console.error(`  ${dep.from} -> ${dep.target}`);
  console.error('Upload all files from the COMPLETE GitHub ZIP to the repository root, not just the incremental patch.');
  process.exitCode = 1;
} else {
  console.log(`[DROP LAB PREFLIGHT] OK: ${scan.size} JS/MJS modules, ${imports.length} local imports, 0 missing dependencies.`);
}
