#!/usr/bin/env node
// End-to-end before/after check for this delivery package.
//
// 1. Copies workspace/ to a fresh temp directory.
// 2. Runs the repro script (bugs should be visible).
// 3. Runs the verifier (must FAIL on the buggy workspace).
// 4. Applies solution/ over the temp copy (excluding SOLUTION.md).
// 5. Runs the repro again (bugs should be gone).
// 6. Runs the verifier again (must PASS).
//
// Prints the real output and exit code of every step. Exits 0 only if
// the verifier fails before the solution and passes after it.
// Node.js standard library only.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const workspaceDir = path.join(root, 'workspace');
const solutionDir = path.join(root, 'solution');
const verifierPath = path.join(root, 'verifier', 'verify.js');

function copyDir(source, destination, excludeNames) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (excludeNames && excludeNames.has(entry.name)) continue;
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      copyDir(from, to, excludeNames);
    } else if (entry.isFile()) {
      fs.copyFileSync(from, to);
    }
  }
}

function runStep(title, args) {
  console.log('');
  console.log('============================================================');
  console.log(title);
  console.log('$ node ' + args.join(' '));
  console.log('------------------------------------------------------------');
  const result = spawnSync(process.execPath, args, { encoding: 'utf8' });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  console.log('------------------------------------------------------------');
  console.log('[exit code: ' + result.status + ']');
  return result.status;
}

console.log('Delivery package end-to-end check');
console.log('Node: ' + process.version);
console.log('Started: ' + new Date().toISOString());

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'clawhunt-20028-'));
const tempWorkspace = path.join(tempRoot, 'workspace');
copyDir(workspaceDir, tempWorkspace);
console.log('Temp workspace copy: ' + tempWorkspace);

const reproBefore = runStep(
  'STEP 1: repro on initial (buggy) workspace',
  [path.join(tempWorkspace, 'scripts', 'repro.js')]);
const verifyBefore = runStep(
  'STEP 2: verifier on initial (buggy) workspace — expected to FAIL',
  [verifierPath, tempWorkspace]);

console.log('');
console.log('Applying solution/ over the temp workspace (excluding SOLUTION.md)...');
copyDir(solutionDir, tempWorkspace, new Set(['SOLUTION.md']));
console.log('Solution applied.');

const reproAfter = runStep(
  'STEP 3: repro after applying solution',
  [path.join(tempWorkspace, 'scripts', 'repro.js')]);
const verifyAfter = runStep(
  'STEP 4: verifier after applying solution — expected to PASS',
  [verifierPath, tempWorkspace]);

const startAfter = runStep(
  'STEP 5: one-click start after applying solution',
  [path.join(tempWorkspace, 'scripts', 'start.js')]);

console.log('');
console.log('============================================================');
console.log('SUMMARY');
console.log('  repro before solution:    exit ' + reproBefore);
console.log('  verifier before solution: exit ' + verifyBefore + ' (expected non-zero)');
console.log('  repro after solution:     exit ' + reproAfter);
console.log('  verifier after solution:  exit ' + verifyAfter + ' (expected 0)');
const ok = verifyBefore !== 0 && verifyAfter === 0 && startAfter === 0;
console.log(ok
  ? 'OVERALL: PASS — verifier fails on buggy workspace and passes after solution.'
  : 'OVERALL: FAIL — unexpected verifier behaviour.');
console.log('Finished: ' + new Date().toISOString());

fs.rmSync(tempRoot, { recursive: true, force: true });
process.exit(ok ? 0 : 1);
