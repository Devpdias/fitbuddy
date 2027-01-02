// Funções compartilhadas pelos hooks. Só Node, para funcionar igual no Windows, macOS e Linux.
import { Buffer } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';

export function readInput() {
  return JSON.parse(readFileSync(0, 'utf8'));
}

/** Resposta de PreToolUse: "deny" recusa, "ask" pede a aprovação de uma pessoa. */
export function decide(permissionDecision, permissionDecisionReason) {
  console.log(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason },
  }));
  process.exit(0);
}

export function git(cwd, ...args) {
  const run = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return run.status === 0 ? run.stdout : null;
}

/** Raiz do repositório ou da worktree que contém o caminho, mesmo que o arquivo ainda não exista. */
export function findRoot(start) {
  let dir = resolve(start);
  while (!existsSync(join(dir, '.git'))) {
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
  return realpathSync(dir);
}

/** Caminho com links simbólicos resolvidos até a última pasta existente. */
function realPath(path) {
  let dir = resolve(path);
  const rest = [];
  while (!existsSync(dir)) {
    rest.unshift(basename(dir));
    dir = dirname(dir);
  }
  return join(realpathSync(dir), ...rest);
}

export const toRelative = (root, path) => relative(root, realPath(path)).replaceAll('\\', '/');

export function globToRegExp(glob) {
  const source = glob
    .replace(/[.+^$()|[\]\\]/g, '\\$&')
    .replace(/\{([^}]+)\}/g, (_, list) => `(?:${list.split(',').join('|')})`)
    .replace(/\*\*\/|\*\*|\*/g, (m) => ({ '**/': '(?:.*/)?', '**': '.*', '*': '[^/]*' })[m]);
  return new RegExp(`^${source}$`);
}

export function loadTeam(root) {
  const file = join(root, '.claude/team/ownership.json');
  if (!existsSync(file)) return null;
  const { readOnly, rules } = JSON.parse(readFileSync(file, 'utf8'));
  const compiled = rules.map((rule) => ({ ...rule, test: globToRegExp(rule.path) }));
  const members = new Set([...readOnly, ...rules.flatMap((rule) => rule.owners)]);
  return {
    members,
    isReadOnly: (agent) => readOnly.includes(agent),
    ownersOf: (path) => compiled.find((rule) => rule.test.test(path))?.owners ?? [],
  };
}

export const isSensitive = (path) => {
  const name = basename(path.replaceAll('\\', '/'));
  return (/^\.env(\..+)?$/.test(name) && name !== '.env.example') || /\.(jks|keystore|p8|p12|pem|key|mobileprovision)$/i.test(name);
};

const SECRETS = [
  ['chave secreta do Supabase', /\bsb_secret_[A-Za-z0-9_-]{16,}/],
  ['chave da Anthropic ou OpenAI', /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{24,}/],
  ['chave da AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['chave do Google', /\bAIza[0-9A-Za-z_-]{35}/],
  ['token do GitHub', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['token do Expo ou do Supabase CLI', /\b(?:expo_[A-Za-z0-9_-]{30,}|sbp_[a-f0-9]{40})/],
  ['chave privada', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
  ['segredo em variável pública', /\bEXPO_PUBLIC_\w*(?:SECRET|SERVICE_ROLE|PRIVATE)\w*\s*[=:]/],
];

/** Nome do tipo de segredo encontrado, nunca o valor. */
export function findSecret(text) {
  for (const [name, pattern] of SECRETS) if (pattern.test(text)) return name;
  for (const [, payload] of text.matchAll(/\beyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)) {
    if (/"role"\s*:\s*"service_role"/.test(Buffer.from(payload, 'base64url').toString())) return 'chave service_role';
  }
  return null;
}
