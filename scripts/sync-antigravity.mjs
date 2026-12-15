import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// purchasely/ is the source of truth. antigravity/ holds real copies, because
// `agy plugin install` refuses symlinks that point outside the plugin folder.
// Default mode rewrites the copies; --check only reports. The repo root is
// taken from this file's location, so the cwd does not matter.

const ignoredNames = new Set(['.DS_Store']);

const mappings = [
  ['purchasely/skills', 'antigravity/skills'],
  ['purchasely/references', 'antigravity/references'],
  ['purchasely/.codex-plugin/logo.png', 'antigravity/assets/logo.png'],
];

// Destination ancestors: if one is a symlink, deleting or writing below it
// would touch files outside the repo.
const destAncestors = ['antigravity', 'antigravity/assets'];

// Same for the sources: a linked parent would copy outside files into the package.
const srcAncestors = ['purchasely', 'purchasely/.codex-plugin'];

const join = (base, rel) => (rel ? `${base}/${rel}` : base);

function lstatOrNull(p) {
  try {
    return fs.lstatSync(p);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return null;
    throw err;
  }
}

// Lists the files under `target` (a file maps to ''), without following links.
// Symlinks are returned in `links` and never read.
function listTree(target) {
  const files = new Map();
  const links = [];
  const top = lstatOrNull(target);
  if (!top) return { files, links };
  if (top.isSymbolicLink()) {
    links.push('');
  } else if (!top.isDirectory()) {
    files.set('', target);
  } else {
    (function walk(dir, prefix) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ignoredNames.has(entry.name)) continue;
        const full = path.join(dir, entry.name);
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isSymbolicLink()) links.push(rel);
        else if (entry.isDirectory()) walk(full, rel);
        else files.set(rel, full);
      }
    })(target, '');
  }
  return { files, links };
}

function sourceProblems(root) {
  const problems = [];
  for (const rel of srcAncestors) {
    if (lstatOrNull(path.join(root, rel))?.isSymbolicLink()) {
      problems.push(`symlink not allowed in source: ${rel}`);
    }
  }
  if (problems.length > 0) return problems;
  for (const [src] of mappings) {
    if (!lstatOrNull(path.join(root, src))) {
      problems.push(`source missing: ${src}`);
      continue;
    }
    for (const rel of listTree(path.join(root, src)).links) {
      problems.push(`symlink not allowed in source: ${join(src, rel)}`);
    }
  }
  return problems;
}

function ancestorProblems(root) {
  const problems = [];
  for (const rel of destAncestors) {
    if (lstatOrNull(path.join(root, rel))?.isSymbolicLink()) {
      problems.push(`symlink not allowed: ${rel}`);
    }
  }
  return problems;
}

// Copies the sources into antigravity/. Writes nothing unless every
// precondition holds. Returns a list of problems, empty on success.
export function sync(root, log = () => {}) {
  const problems = [...sourceProblems(root), ...ancestorProblems(root)];
  if (problems.length > 0) return problems;
  for (const [src, dest] of mappings) {
    const destPath = path.join(root, dest);
    fs.rmSync(destPath, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    const { files } = listTree(path.join(root, src));
    for (const [rel, from] of files) {
      const to = rel ? path.join(destPath, rel) : destPath;
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
    }
    log(`synced ${src} -> ${dest} (${files.size} files)`);
  }
  return [];
}

// Writes nothing. Returns a list of problems, empty when antigravity/ matches.
export function verify(root) {
  const problems = [...sourceProblems(root)];
  const agy = lstatOrNull(path.join(root, 'antigravity'));
  if (agy?.isSymbolicLink()) {
    problems.push('symlink not allowed: antigravity');
  } else if (agy) {
    (function walk(dir) {
      for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isSymbolicLink()) problems.push(`symlink not allowed: ${rel}`);
        else if (entry.isDirectory()) walk(rel);
      }
    })('antigravity');
  }
  if (problems.length > 0) return problems;

  for (const [src, dest] of mappings) {
    if (!lstatOrNull(path.join(root, dest))) {
      problems.push(`missing: ${dest}`);
      continue;
    }
    const expected = listTree(path.join(root, src)).files;
    const actual = listTree(path.join(root, dest)).files;
    for (const [rel, from] of expected) {
      if (!actual.has(rel)) {
        problems.push(`missing: ${join(dest, rel)}`);
      } else if (!fs.readFileSync(from).equals(fs.readFileSync(actual.get(rel)))) {
        problems.push(`differs from ${join(src, rel)}: ${join(dest, rel)}`);
      }
    }
    for (const rel of actual.keys()) {
      if (!expected.has(rel)) problems.push(`extra: ${join(dest, rel)}`);
    }
  }
  return problems;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  if (process.argv.includes('--check')) {
    const problems = verify(root);
    if (problems.length > 0) {
      for (const p of problems) console.error(`antigravity: ${p}`);
      console.error('antigravity/ is out of sync. Run `npm run sync:antigravity` and commit the result.');
      process.exit(1);
    }
    console.log('antigravity/ is in sync with purchasely/.');
  } else {
    const problems = sync(root, console.log);
    if (problems.length > 0) {
      for (const p of problems) console.error(`antigravity: ${p}`);
      console.error('antigravity: sync refused, nothing was changed.');
      process.exit(1);
    }
  }
}
