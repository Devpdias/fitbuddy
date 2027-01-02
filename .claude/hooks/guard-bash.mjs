// PreToolUse do terminal: git, ações externas, segredos e limites dos especialistas.
// É uma rede de proteção contra engano, não uma barreira contra quem quer burlar.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { decide, findRoot, findSecret, git, isSensitive, loadTeam, readInput, toRelative } from './lib.mjs';

const input = readInput();
const agent = input.agent_type;
const command = input.tool_input.command ?? '';

// O corpo de heredocs e os textos entre aspas saem, para uma mensagem que cita "git push"
// não parecer um push. Um valor simples entre aspas, como um caminho, continua.
const bare = command
  .replace(/(<<-?\s*(['"]?)(\w+)\2[^\n]*\n)(?:[\s\S]*?\n)?\s*\3(?=\s|$)/g, '$1')
  .replace(/'([^']*)'|"((?:\\.|[^"\\])*)"/g, (_, a, b) => (/^[\w@.,/:=+~*-]+$/.test(a ?? b) ? (a ?? b) : 'Q'));
const has = (pattern) => new RegExp(String.raw`(?:^|[\s;&|(])${pattern}`).test(bare);

const withoutRedirects = bare.replace(/\d?[<>]{1,2}\s*(?:&\d|[^\s;&|<>]+)/g, ' ');
const callsTo = (names) => [...withoutRedirects.matchAll(new RegExp(String.raw`(?:^|[\s;&|(])(${names})\s([^;&|)\n]*)`, 'g'))]
  .map(([, name, rest]) => ({ name, args: rest.split(/\s+/).filter(Boolean) }));

// Pastas em que o comando atua: a atual, as de "cd" e as de "git -C".
const dirs = [input.cwd];
for (const { args } of callsTo('cd')) if (args[0]) dirs.push(resolve(dirs.at(-1), args[0]));
const current = dirs.at(-1);

const gitCalls = [...` ${withoutRedirects}`.matchAll(/[\s;&|(]git((?:\s+(?:-[cC]\s+\S+|--[\w-]+(?:=\S+)?))*)\s+([a-z][\w-]*)([^;&|)\n]*)/g)]
  .map(([, options, sub, rest]) => {
    const dir = /-C\s+(\S+)/.exec(options)?.[1];
    if (dir) dirs.push(resolve(current, dir));
    return { sub, args: rest.split(/\s+/).filter(Boolean) };
  });
const flag = ({ args }, ...names) => args.some((arg) => names.includes(arg));

const MUTATING = new Set(['add', 'am', 'apply', 'branch', 'checkout', 'cherry-pick', 'clean', 'commit', 'merge', 'mv', 'pull', 'push', 'rebase', 'reset', 'restore', 'revert', 'rm', 'stash', 'switch', 'tag', 'worktree']);
const READING_FLAG = /^(?:-[alrnv]+\d*|--(?:all|list|remotes|verbose|show-current|merged|no-merged|contains|no-contains|points-at|sort|format)(?:=.*)?)$/;
function onlyReads({ sub, args }) {
  if (!MUTATING.has(sub)) return true;
  if (sub === 'stash' || sub === 'worktree') return ['list', 'show'].includes(args[0]);
  if (sub === 'branch' || sub === 'tag') return !args.length || READING_FLAG.test(args[0]);
  return false;
}

const roots = [...new Set(dirs.map(findRoot).filter(Boolean))];
const team = roots.map(loadTeam).find(Boolean);

// Especialistas
if (team?.members.has(agent)) {
  if (!gitCalls.every(onlyReads)) decide('deny', 'Só a sessão principal altera o git. Descreva em Pedidos o que precisa.');

  const writes = bare.replace(/\d?>{1,2}\s*(?:&\d|\/dev\/null|\/tmp\/\S+)/g, ' ');
  if (/(?:^|[^=\-<])>{1,2}\s*[^\s=&>]/.test(writes) || has(String.raw`(?:(?:sed|perl)\s+(?:-\S+\s+)*-\w*i|tee\s+(?:-a\s+)?(?!\/tmp\/|\/dev\/null|-))`)) {
    decide('deny', 'Altere arquivos do projeto com Edit ou Write, que conferem o dono. Para rascunho, use /tmp.');
  }
  for (const { name, args } of callsTo('rm|mv|cp|touch|mkdir')) {
    const paths = args.filter((arg) => !arg.startsWith('-')).map((arg) => resolve(current, arg));
    for (const path of name === 'cp' ? paths.slice(-1) : paths) {
      const root = findRoot(path);
      if (!root || !loadTeam(root)) continue; // Rascunho fora do projeto.
      const target = toRelative(root, path);
      // Uma pasta é do agente quando o que fica dentro dela também é.
      const owned = [target, `${target}/x`].every((item) => team.ownersOf(item).includes(agent));
      if (team.isReadOnly(agent) || !owned) decide('deny', `${target} não é seu. Registre o que precisa em Pedidos.`);
    }
  }
  if (agent !== 'devops-release-engineer' && has(String.raw`(?:npm\s+(?:i|install|add|uninstall|update)|npx\s+expo\s+install)\b`)) {
    decide('deny', 'Dependências passam pelo devops-release-engineer, com aceite do mobile-architect.');
  }
}

// Branches
const creates = (call) => (call.sub === 'branch' && !onlyReads(call) && !flag(call, '-d', '-D', '--delete'))
  || (['checkout', 'switch', 'worktree'].includes(call.sub) && flag(call, '-b', '-B', '-c', '-C', '--create', '--force-create', '--orphan'));
if (gitCalls.some((call) => creates(call) && call.args.some((arg) => /^(?:claude|ai|gpt|copilot|codex)[/-]/i.test(arg)))) {
  decide('deny', 'Nome de branch com referência a IA. Use feat/, fix/, style/, refactor/, docs/, test/ ou chore/.');
}

// Commits
const commits = gitCalls.filter(({ sub }) => sub === 'commit');
if (commits.length) {
  const messageFile = /(?:-F|--file)[\s=]+["']?([^"'\s]+)/.exec(command)?.[1];
  const filePath = messageFile && resolve(current, messageFile);
  const message = command + (filePath && existsSync(filePath) ? readFileSync(filePath, 'utf8') : '');
  if (/co-authored-by:[^\n]*(?:claude|anthropic)|generated with[^\n]*claude|claude-session:/i.test(message)) {
    decide('deny', 'Commits deste projeto não levam coautoria nem atribuição ao Claude.');
  }
  if (commits.some((call) => call.args.some((arg) => arg === '--no-verify' || /^-[aeqsv]*n/.test(arg)))) {
    decide('deny', 'Não pule as verificações do commit.');
  }
  for (const root of roots) {
    // Inclui o que ainda não está no índice: o mesmo comando pode ter um git add.
    const list = (...args) => (git(root, ...args, '-z') ?? '').split('\0').filter(Boolean);
    const fresh = gitCalls.some(({ sub }) => sub === 'add') ? list('ls-files', '--others', '--exclude-standard') : [];
    const bad = [...list('diff', 'HEAD', '--name-only', '--diff-filter=d'), ...fresh].find(isSensitive);
    if (bad) decide('deny', `${bad} é sensível e não pode ser versionado.`);
    const added = (git(root, 'diff', 'HEAD', '-U0', '--no-color') ?? '').split('\n').filter((line) => line.startsWith('+')).join('\n');
    const secret = findSecret(added) ?? fresh.map((name) => {
      const stats = statSync(join(root, name), { throwIfNoEntry: false });
      return stats?.isFile() && stats.size < 5_000_000 ? findSecret(readFileSync(join(root, name), 'utf8')) : null;
    }).find(Boolean);
    if (secret) decide('deny', `As alterações parecem conter ${secret}. Remova antes do commit.`);
  }
}

if (gitCalls.some((call) => call.sub === 'push' && call.args.some((arg) => arg === '--force' || /^-[a-z]*f/.test(arg) || arg.startsWith('+')))) {
  decide('deny', 'Push forçado apaga trabalho alheio.');
}

// Citar o nome nem sempre é abrir o arquivo, mas não dá para distinguir com certeza: pergunta.
// .key e .pem ficam de fora porque aparecem em código comum, como "item.key".
const words = command.replace(/['"]/g, ' ').split(/[\s;&|()<>=]+/);
if (words.some((word) => (isSensitive(word) && !/\.(key|pem)$/.test(word)) || /(?:^|\/)\.env[*?]/.test(word))) {
  decide('ask', 'O comando cita um arquivo sensível.');
}

const discards = (call) => {
  switch (call.sub) {
    case 'reset': return flag(call, '--hard');
    case 'clean': return !flag(call, '-n', '--dry-run');
    case 'branch': return flag(call, '-D');
    case 'stash': return ['drop', 'clear'].includes(call.args[0]);
    case 'checkout': return flag(call, '.', '--', '-f', '--force');
    case 'switch': return flag(call, '-f', '--force', '--discard-changes');
    case 'restore': return !flag(call, '--staged', '-S') || flag(call, '--worktree', '-W');
    default: return call.sub === 'push' || call.sub === 'merge';
  }
};
const NEEDS_PERSON = [
  [gitCalls.some(discards), 'Altera o repositório remoto ou pode descartar trabalho.'],
  [has(String.raw`eas(?:-cli)?(?:@\S+)?\s+(?:build|submit|update|credentials|secret|env|channel|branch|deploy|workflow)\b`), 'Ação no EAS, fora deste computador.'],
  [has(String.raw`supabase(?:@\S+)?\s[^;&|]*(?:\blink\b|\b(?:db|config)\s+push\b|--linked|--db-url|--project-ref|\bfunctions\s+(?:deploy|delete)\b|\bsecrets\b|\bprojects\b|\bbranches\b|\bmigration\s+repair\b)`), 'Ação num projeto Supabase remoto.'],
  [has(String.raw`(?:npm\s+publish|gh\s+(?:pr\s+(?:create|merge|close)|release|repo|workflow\s+run)|vercel(?:@\S+)?\s|fastlane\s)`), 'Publicação ou serviço externo.'],
];
const reason = NEEDS_PERSON.find(([match]) => match)?.[1];
if (reason) decide('ask', `${reason} Exige autorização do usuário.`);
