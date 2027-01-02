// PreToolUse de Edit e Write: arquivos sensíveis, segredos, arquivos protegidos e propriedade.
import { dirname, resolve } from 'node:path';

import { decide, findRoot, findSecret, git, isSensitive, loadTeam, readInput, toRelative } from './lib.mjs';

const input = readInput();
const { file_path: file, notebook_path: notebook, ...fields } = input.tool_input;
const path = resolve(input.cwd, file ?? notebook);

if (isSensitive(path)) decide('deny', 'Arquivo sensível. Peça ao usuário que o edite; o modelo versionado é .env.example.');

const secret = findSecret([fields.content, fields.new_string, fields.new_source].filter(Boolean).join('\n'));
if (secret) decide('deny', `O texto parece conter ${secret}. Use variável de ambiente e não grave o valor.`);

const root = findRoot(dirname(path));
const team = root && loadTeam(root);
if (!team) process.exit(0); // Fora deste projeto.

const target = toRelative(root, path);
const agent = input.agent_type;
const specialist = team.members.has(agent);

if (target === 'src/types/database.ts') decide('deny', 'Arquivo gerado. Use npm run db:types.');
if (target === 'package-lock.json') decide('deny', 'Arquivo gerado. Ele muda pelo npm.');

if (specialist && team.isReadOnly(agent)) decide('deny', `${agent} só relata. Descreva a correção e o dono na entrega.`);
if (specialist && !team.ownersOf(target).includes(agent)) {
  const owner = team.ownersOf(target)[0] ?? 'sessão principal';
  decide('deny', `${target} pertence a: ${owner}. Registre o que precisa em Pedidos.`);
}

if (/^supabase\/migrations\//.test(target)) {
  const base = git(root, 'rev-parse', '--verify', '-q', 'origin/main') ? 'origin/main' : 'HEAD';
  if (git(root, 'cat-file', '-e', `${base}:${target}`) !== null) {
    decide('deny', `Esta migration já está em ${base} e pode ter sido aplicada. Crie outra.`);
  }
}
if (target.startsWith('design/')) decide('ask', 'design/ é a referência visual oficial. Confirme a alteração.');
