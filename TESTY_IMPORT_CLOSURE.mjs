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


// v5.26.25a: build preflight for all files (including direct test entries, not only ESM imports).
const releaseManifestPath = path.join(root, 'deploy_manifest.json');
if (!fs.existsSync(releaseManifestPath)) {
  console.error('[DROP LAB PREFLIGHT] Missing release manifest deploy_manifest.json. Install the complete v5.26.25a build.');
  process.exitCode = 1;
} else {
  try {
    const manifest = JSON.parse(fs.readFileSync(releaseManifestPath, 'utf8'));
    if (!Array.isArray(manifest.requiredFiles) || !manifest.requiredFiles.length) throw new Error('Empty or invalid requiredFiles');
    const absent = manifest.requiredFiles.filter(file => {
      if (typeof file !== 'string' || path.isAbsolute(file) || file.split('/').includes('..')) return true;
      try { return !fs.statSync(path.join(root,file)).isFile(); } catch { return true; }
    });
    if (absent.length) {
      console.error(`[DROP LAB PREFLIGHT] Missing ${absent.length} files from release ${manifest.version}:`);
      absent.forEach(file=>console.error(`  ${file}`));
      console.error('[DROP LAB PREFLIGHT] Repository upload is incomplete. Upload ALL files from the complete ZIP.');
      process.exitCode = 1;
    } else console.log(`[DROP LAB PREFLIGHT] Manifest OK: ${manifest.requiredFiles.length} required files present`);
  } catch(error) {
    console.error(`[DROP LAB PREFLIGHT] Invalid release manifest: ${error.message}`);
    process.exitCode = 1;
  }
}

// Validate executable Node entrypoints referenced by Render and package.json scripts.
const yamlPath = path.join(root,'render.yaml');
const packagePath = path.join(root,'package.json');
const sourceScripts = [];
if (fs.existsSync(yamlPath)) {
  const yaml = fs.readFileSync(yamlPath,'utf8');
  for(const match of yaml.matchAll(/^\s*buildCommand:\s*(.+)$/gm)) sourceScripts.push(['render.yaml buildCommand',match[1]]);
}
if (fs.existsSync(packagePath)) {
  try {
    const pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
    for (const [name,command] of Object.entries(pkg.scripts||{})) sourceScripts.push([`package.json ${name}`, String(command)]);
  } catch(error) {console.error(`[DROP LAB PREFLIGHT] Invalid package.json: ${error.message}`);process.exitCode=1;}
}
const missingEntrypoints = new Map();
const entrypointRe=/\bnode\s+(?:(?:\.\/)?)((?:[\w.-]+\/)*[\w.-]+\.(?:mjs|js))(?![\w.])/g;
for(const [origin, command] of sourceScripts) {
  for(const match of command.matchAll(entrypointRe)) {
    const entry=match[1];
    if (!fs.existsSync(path.join(root,entry))) {
      if (!missingEntrypoints.has(entry)) missingEntrypoints.set(entry,[]);
      missingEntrypoints.get(entry).push(origin);
    }
  }
}
if(missingEntrypoints.size){
  console.error(`[DROP LAB PREFLIGHT] Missing ${missingEntrypoints.size} build/test entrypoints:`);
  for(const [file,origins] of missingEntrypoints) console.error(`  ${file} (used by ${origins.join(', ')})`);
  process.exitCode=1;
}else console.log(`[DROP LAB PREFLIGHT] Build entrypoints OK (${sourceScripts.length} checked commands)`);
