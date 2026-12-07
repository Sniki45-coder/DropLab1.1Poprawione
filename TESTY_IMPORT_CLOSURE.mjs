/** DROP LAB — deployment preflight: verify relative ESM dependencies before startup.
 * This test checks module files on disk and does not invoke AI providers.
 */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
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
    // These files must be uploaded as one matched pair; an old dictionary
    // with a new test leads to an unexplained UI assertion failure on Render.
    const mismatched = [];
    const entries = Object.entries(manifest.pairedSha256 || {});
    for (const [file,expected] of entries) {
      const target=path.resolve(root,file);
      if (!target.startsWith(root+path.sep) || !fs.existsSync(target)) {
        mismatched.push({file,actual:'MISSING'});
        continue;
      }
      const actual=createHash('sha256').update(fs.readFileSync(target)).digest('hex');
      if (actual!==expected) mismatched.push({file,actual:actual.slice(0,12)});
    }
    if(mismatched.length) {
      console.error('[DROP LAB PREFLIGHT] VERSION MISMATCH: UI dictionary/test files are from different releases.');
      for(const {file,actual} of mismatched) console.error(`  ${file}: actual sha256 ${actual}, expected ${manifest.pairedSha256[file]?.slice(0,12)}`);
      console.error('Re-upload the matched studio_i18n.js and TESTY_MADISON_EN_UI.mjs from the same complete ZIP.');
      process.exitCode=1;
    } else if(entries.length) console.log(`[DROP LAB PREFLIGHT] Localization code/test pair OK (${entries.length} SHA256 checks)`);

    // Detect mixed uploads across the WHOLE release, including index.html.
    // The old two-file manifest missed precisely the kind of drift seen on Render.
    const expectedHashes=manifest.releaseSha256 || {};
    const requiredHashed=manifest.requiredFiles.filter(file=>file!=='deploy_manifest.json');
    const unspecified=requiredHashed.filter(file=>!expectedHashes[file]);
    if(unspecified.length) {
      console.error(`[DROP LAB PREFLIGHT] Manifest missing hashes for ${unspecified.length} release files: ${unspecified.join(', ')}`);
      process.exitCode=1;
    }
    const wrong=[];
    for (const [file,expected] of Object.entries(expectedHashes)) {
      const target=path.resolve(root,file);
      if(!target.startsWith(root+path.sep) || !fs.existsSync(target)) {
        wrong.push({file,actual:'MISSING'});continue;
      }
      const actual=createHash('sha256').update(fs.readFileSync(target)).digest('hex');
      if(actual!==expected) wrong.push({file,actual:actual.slice(0,12)});
    }
    if(wrong.length) {
      console.error(`[DROP LAB PREFLIGHT] MIXED RELEASE: ${wrong.length} files differ from v${manifest.version}:`);
      for(const {file,actual} of wrong) console.error(`  ${file}: actual ${actual}, expected ${expectedHashes[file]?.slice(0,12)}`);
      console.error('Install EVERY file from the complete ZIP at repository ROOT; partial overwrites can leave stale HTML and tests.');
      process.exitCode=1;
    } else if(Object.keys(expectedHashes).length) console.log(`[DROP LAB PREFLIGHT] Release SHA256 OK (${Object.keys(expectedHashes).length} files, including index.html)`);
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
