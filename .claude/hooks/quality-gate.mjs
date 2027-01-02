// SubagentStop, TaskCompleted e Stop: tipos, lint e testes relacionados ao que mudou.
// A suíte completa (npm run check) fica para a integração, a cargo das skills.
//
// Sem ciclos: cada estado do código é avaliado uma vez, uma parada já continuada
// por hook não é barrada de novo e uma tarefa é barrada no máximo duas vezes.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { findRoot, git, loadTeam, readInput } from './lib.mjs';

const input = readInput();
const event = input.hook_event_name;
const agent = input.agent_type;

if (input.stop_hook_active) process.exit(0);
// Com agentes ainda trabalhando, o código está pela metade.
if (event === 'Stop' && input.background_tasks?.some((task) => /agent|teammate/.test(task.type))) process.exit(0);

const root = findRoot(input.cwd);
const team = root && loadTeam(root);
if (!team || team.isReadOnly(agent)) process.exit(0);

const notify = (systemMessage) => {
  console.log(JSON.stringify({ systemMessage }));
  process.exit(0);
};

const mine = (path) => !team.members.has(agent) || team.ownersOf(path).includes(agent);
const entries = (git(root, 'status', '--porcelain', '-uall', '--no-renames', '-z') ?? '').split('\0').filter(Boolean);
const changed = entries.map((entry) => entry.slice(3)).filter((path) => /^(app|src|tests)\/.*\.tsx?$/.test(path));
const files = changed.filter((path) => mine(path) && existsSync(join(root, path)));
if (!changed.some(mine)) process.exit(0);

const bin = { tsc: 'typescript/bin/tsc', eslint: 'eslint/bin/eslint.js', jest: 'jest/bin/jest.js' };
const binPath = (name) => join(root, 'node_modules', bin[name]);
if (!Object.keys(bin).every((name) => existsSync(binPath(name)))) {
  notify('Código alterado NÃO validado: dependências ausentes. Rode npm ci e npm run check.');
}

const hash = createHash('sha256').update(git(root, 'rev-parse', 'HEAD') ?? '').update(agent ?? 'main');
// A configuração entra no estado: corrigir o setup do Jest também pede nova avaliação.
const CONFIG = ['package.json', 'package-lock.json', 'tsconfig.json', 'jest.config.js', 'jest.setup.js', 'eslint.config.js'];
for (const path of [...changed.toSorted(), ...CONFIG]) {
  const full = join(root, path);
  hash.update(path).update(existsSync(full) ? readFileSync(full) : 'removido');
}
const state = hash.digest('hex');
const memoryFile = join(tmpdir(), `mobile-team-gate-${createHash('sha256').update(root).digest('hex').slice(0, 16)}.json`);
let memory = { states: {}, blocks: {} };
try {
  memory = JSON.parse(readFileSync(memoryFile, 'utf8'));
} catch { /* primeira execução */ }
const remember = () => writeFileSync(memoryFile, JSON.stringify({
  states: Object.fromEntries(Object.entries(memory.states).slice(-50)),
  blocks: Object.fromEntries(Object.entries(memory.blocks).slice(-50)),
}));

if (memory.states[state] === 'ok') process.exit(0);
const task = `${input.session_id}:${input.task_id}`;
const exhausted = event === 'TaskCompleted' ? (memory.blocks[task] ?? 0) >= 2 : memory.states[state] === 'falha';
if (exhausted) notify('Validação automática AINDA FALHA neste código. Não trate a entrega como aprovada.');

const run = (name, args) => new Promise((done) => {
  const child = spawn(process.execPath, [binPath(name), ...args], { cwd: root, env: { ...process.env, CI: '1' } });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  child.on('close', (code) => done({ name, ok: code === 0, output }));
});

const jobs = [run('tsc', ['--noEmit', '--pretty', 'false'])];
if (files.length) {
  jobs.push(run('eslint', ['--no-warn-ignored', '--max-warnings', '0', ...files]));
  jobs.push(run('jest', ['--passWithNoTests', '--findRelatedTests', ...files]));
}
const results = await Promise.all(jobs);

const types = results[0];
let foreign = false;
if (!types.ok && team.members.has(agent)) {
  // Erro em arquivo de outro dono é avisado, mas não prende quem não pode corrigi-lo.
  const lines = types.output.split('\n').filter((line) => /^\S.*\(\d+,\d+\): error/.test(line));
  const own = lines.filter((line) => mine(line.slice(0, line.indexOf('('))));
  if (lines.length && !own.length) {
    types.ok = true;
    foreign = true;
  }
}

const failures = results.filter((result) => !result.ok);
// Um teste que falha pode ser a entrega do QA: reproduz um bug que outro dono vai corrigir.
if (agent === 'qa-engineer' && failures.length && failures.every(({ name }) => name === 'jest')) {
  notify('O qa-engineer entregou com testes falhando. Confira se reproduzem um problema relatado e devolva ao dono do código.');
}
if (!failures.length) {
  if (foreign) notify('Há erros de tipo em arquivos de outros donos. Avise a sessão principal.');
  memory.states[state] = 'ok';
  remember();
  process.exit(0);
}

memory.states[state] = 'falha';
if (event === 'TaskCompleted') memory.blocks[task] = (memory.blocks[task] ?? 0) + 1;
remember();
console.error([
  'Validação falhou. Corrija o que é seu; se a causa está em arquivo de outro dono, registre em Pedidos e entregue como parcial.',
  ...failures.map(({ name, output }) => `\n## ${name}\n${output.trim().slice(-3000)}`),
].join('\n'));
process.exit(2);
