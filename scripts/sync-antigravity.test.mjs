import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { sync, verify } from './sync-antigravity.mjs';

function makeFixture() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-antigravity-'));
  const root = path.join(base, 'repo');
  const outside = path.join(base, 'outside');
  const w = (rel, content) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content);
  };
  w('purchasely/skills/a/SKILL.md', 'skill a\n');
  w('purchasely/references/x/y.md', 'ref y\n');
  w('purchasely/.codex-plugin/logo.png', 'PNGDATA');
  w('antigravity/plugin.json', '{"name":"purchasely"}\n');
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'secret.txt'), 'outside\n');
  return { base, root, outside, w, p: (rel) => path.join(root, rel) };
}

function withFixture(fn) {
  return () => {
    const f = makeFixture();
    try {
      fn(f);
    } finally {
      fs.rmSync(f.base, { recursive: true, force: true });
    }
  };
}


test('sync replaces the three symlinks with real files', withFixture((f) => {
  fs.symlinkSync('../purchasely/skills', f.p('antigravity/skills'));
  fs.symlinkSync('../purchasely/references', f.p('antigravity/references'));
  fs.mkdirSync(f.p('antigravity/assets'));
  fs.symlinkSync('../../purchasely/.codex-plugin/logo.png', f.p('antigravity/assets/logo.png'));

  assert.deepEqual(sync(f.root), []);

  for (const rel of ['antigravity/skills', 'antigravity/references', 'antigravity/assets/logo.png']) {
    assert.equal(fs.lstatSync(f.p(rel)).isSymbolicLink(), false, rel);
  }
  assert.equal(fs.readFileSync(f.p('antigravity/skills/a/SKILL.md'), 'utf8'), 'skill a\n');
  assert.equal(fs.readFileSync(f.p('antigravity/references/x/y.md'), 'utf8'), 'ref y\n');
  assert.equal(fs.readFileSync(f.p('antigravity/assets/logo.png'), 'utf8'), 'PNGDATA');
  assert.equal(fs.readFileSync(f.p('purchasely/skills/a/SKILL.md'), 'utf8'), 'skill a\n');
  assert.equal(fs.readFileSync(f.p('purchasely/.codex-plugin/logo.png'), 'utf8'), 'PNGDATA');
  assert.deepEqual(verify(f.root), []);
  assert.equal(fs.readFileSync(f.p('antigravity/plugin.json'), 'utf8'), '{"name":"purchasely"}\n');
}));

test('verify reports a file whose bytes differ', withFixture((f) => {
  assert.deepEqual(sync(f.root), []);
  fs.appendFileSync(f.p('antigravity/skills/a/SKILL.md'), 'x');
  const problems = verify(f.root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /differs.*antigravity\/skills\/a\/SKILL\.md/);
}));

test('verify reports a missing file', withFixture((f) => {
  assert.deepEqual(sync(f.root), []);
  fs.rmSync(f.p('antigravity/references/x/y.md'));
  const problems = verify(f.root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /missing.*antigravity\/references\/x\/y\.md/);
}));

test('verify reports an extra file', withFixture((f) => {
  assert.deepEqual(sync(f.root), []);
  fs.writeFileSync(f.p('antigravity/skills/a/extra.md'), 'e');
  const problems = verify(f.root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /extra.*antigravity\/skills\/a\/extra\.md/);
}));

test('verify reports a symlink under antigravity', withFixture((f) => {
  assert.deepEqual(sync(f.root), []);
  fs.rmSync(f.p('antigravity/assets/logo.png'));
  fs.symlinkSync('../../purchasely/.codex-plugin/logo.png', f.p('antigravity/assets/logo.png'));
  const problems = verify(f.root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /symlink.*antigravity\/assets\/logo\.png/);
}));

test('verify reports a dangling symlink without throwing', withFixture((f) => {
  assert.deepEqual(sync(f.root), []);
  fs.symlinkSync('../nowhere/at-all', f.p('antigravity/skills/dangling'));
  const problems = verify(f.root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /symlink.*antigravity\/skills\/dangling/);
}));

test('verify reports a missing source', withFixture((f) => {
  assert.deepEqual(sync(f.root), []);
  fs.rmSync(f.p('purchasely/references'), { recursive: true });
  const problems = verify(f.root);
  assert.ok(problems.some((m) => /source missing.*purchasely\/references/.test(m)), problems.join('\n'));
}));

test('verify reports antigravity itself being a symlink', withFixture((f) => {
  fs.rmSync(f.p('antigravity'), { recursive: true });
  fs.symlinkSync(f.outside, f.p('antigravity'));
  const problems = verify(f.root);
  assert.ok(problems.some((m) => /symlink.*antigravity/.test(m)), problems.join('\n'));
}));

test('sync refuses when a later source is missing and writes nothing', withFixture((f) => {
  assert.deepEqual(sync(f.root), []);
  fs.writeFileSync(f.p('purchasely/skills/a/SKILL.md'), 'NEW bytes\n');
  fs.rmSync(f.p('purchasely/.codex-plugin/logo.png'));
  const problems = sync(f.root);
  assert.ok(problems.some((m) => /source missing.*logo\.png/.test(m)), problems.join('\n'));
  assert.equal(fs.readFileSync(f.p('antigravity/skills/a/SKILL.md'), 'utf8'), 'skill a\n');
  assert.equal(fs.readFileSync(f.p('antigravity/references/x/y.md'), 'utf8'), 'ref y\n');
  assert.equal(fs.readFileSync(f.p('antigravity/assets/logo.png'), 'utf8'), 'PNGDATA');
}));

for (const [ancestor, marker] of [
  ['purchasely', 'skills/marker.md'],
  ['purchasely/.codex-plugin', 'marker.md'],
]) {
  test(`sync and verify refuse when ${ancestor} is a symlink to an outside folder`, withFixture((f) => {
    const moved = path.join(f.outside, 'moved');
    fs.mkdirSync(path.dirname(moved), { recursive: true });
    fs.renameSync(f.p(ancestor), moved);
    fs.writeFileSync(path.join(moved, marker), 'outside marker');
    fs.symlinkSync(moved, f.p(ancestor));
    const re = new RegExp(`symlink not allowed in source: ${ancestor.replace('.', '\\.')}`);
    const problems = sync(f.root);
    assert.ok(problems.some((m) => re.test(m)), problems.join('\n'));
    assert.equal(fs.existsSync(f.p('antigravity/skills')), false);
    assert.equal(fs.existsSync(f.p('antigravity/assets')), false);
    const verifyProblems = verify(f.root);
    assert.ok(verifyProblems.some((m) => re.test(m)), verifyProblems.join('\n'));
  }));
}

test('the CLI runs when invoked through a symlink', withFixture((f) => {
  const link = path.join(f.base, 'link.mjs');
  fs.symlinkSync(path.resolve('scripts/sync-antigravity.mjs'), link);
  const r = spawnSync(process.execPath, [link, '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /in sync/);
}));

test('sync refuses a source that holds a symlink to a file outside', withFixture((f) => {
  assert.deepEqual(sync(f.root), []);
  fs.symlinkSync(path.join(f.outside, 'secret.txt'), f.p('purchasely/skills/a/leak.md'));
  const problems = sync(f.root);
  assert.ok(problems.some((m) => /symlink.*purchasely\/skills\/a\/leak\.md/.test(m)), problems.join('\n'));
  assert.equal(fs.existsSync(f.p('antigravity/skills/a/leak.md')), false);
  assert.equal(fs.readFileSync(f.p('antigravity/skills/a/SKILL.md'), 'utf8'), 'skill a\n');
}));

test('sync refuses when antigravity/assets is a symlink to an outside folder', withFixture((f) => {
  fs.symlinkSync(f.outside, f.p('antigravity/assets'));
  const problems = sync(f.root);
  assert.ok(problems.some((m) => /symlink.*antigravity\/assets/.test(m)), problems.join('\n'));
  assert.deepEqual(fs.readdirSync(f.outside), ['secret.txt']);
  assert.equal(fs.existsSync(f.p('antigravity/skills')), false);
}));

test('sync refuses when antigravity is a symlink to an outside folder', withFixture((f) => {
  fs.mkdirSync(path.join(f.outside, 'skills'));
  fs.writeFileSync(path.join(f.outside, 'skills', 'keep.txt'), 'keep');
  fs.rmSync(f.p('antigravity'), { recursive: true });
  fs.symlinkSync(f.outside, f.p('antigravity'));
  const problems = sync(f.root);
  assert.ok(problems.some((m) => /symlink.*antigravity/.test(m)), problems.join('\n'));
  assert.equal(fs.readFileSync(path.join(f.outside, 'skills', 'keep.txt'), 'utf8'), 'keep');
  assert.deepEqual(fs.readdirSync(path.join(f.outside, 'skills')), ['keep.txt']);
}));
