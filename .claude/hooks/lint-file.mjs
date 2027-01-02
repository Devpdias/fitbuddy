// PostToolUse de Edit e Write: formata e confere com o ESLint só o arquivo alterado.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { findRoot, readInput } from './lib.mjs';

const input = readInput();
const file = resolve(input.cwd, input.tool_input.file_path);
if (!/\.(ts|tsx|js|mjs|cjs)$/.test(file) || !existsSync(file)) process.exit(0);

const root = findRoot(dirname(file));
const eslint = root && join(root, 'node_modules/eslint/bin/eslint.js');
if (!eslint || !existsSync(eslint)) process.exit(0); // Sem dependências instaladas; o quality-gate avisa.

const run = spawnSync(process.execPath, [eslint, '--fix', '--no-warn-ignored', '--max-warnings', '0', file], { cwd: root, encoding: 'utf8' });
if (run.status !== 0) {
  console.error(`ESLint encontrou problemas:\n${(run.stdout + run.stderr).slice(0, 4000)}`);
  process.exit(2);
}
