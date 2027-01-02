// Testa os hooks num repositório temporário. Uso: node .claude/team/test-hooks.mjs
import { Buffer } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = mkdtempSync(join(tmpdir(), 'mobile-team-'));
const write = (path, text) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), text);
};
const sh = (...args) => {
  const run = spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
  if (run.status !== 0) throw new Error(run.stderr);
};

/** Devolve deny, ask, block ou allow, como o Claude Code interpretaria. */
function hook(name, input) {
  const run = spawnSync(process.execPath, [join(repo, '.claude/hooks', name)], {
    cwd: repo, encoding: 'utf8', input: JSON.stringify({ session_id: 's', cwd: repo, ...input }),
  });
  if (run.status === 2) return { result: 'block', text: run.stderr };
  if (run.status !== 0) return { result: `erro ${run.status}`, text: run.stderr };
  const out = run.stdout.trim() ? JSON.parse(run.stdout) : {};
  return { result: out.hookSpecificOutput?.permissionDecision ?? 'allow', text: out.systemMessage ?? '' };
}

let failed = 0;
let total = 0;
function expect(label, actual, wanted) {
  total += 1;
  if (actual.result === wanted) return;
  failed += 1;
  console.log(`FALHA ${label}: esperado ${wanted}, obtido ${actual.result} ${actual.text}`);
}

const edit = (path, agent, text = 'x') => hook('guard-files.mjs', { agent_type: agent, tool_input: { file_path: join(repo, path), new_string: text } });
const bash = (command, agent) => hook('guard-bash.mjs', { agent_type: agent, tool_input: { command } });
const gate = (event, extra = {}) => hook('quality-gate.mjs', { hook_event_name: event, ...extra });

try {
  cpSync(join(project, '.claude'), join(repo, '.claude'), { recursive: true });
  for (const file of ['tsconfig.json', 'eslint.config.js', 'jest.config.js', 'jest.setup.js', 'package.json']) cpSync(join(project, file), join(repo, file));
  symlinkSync(join(project, 'node_modules'), join(repo, 'node_modules'), 'junction');
  write('.gitignore', 'node_modules\n');
  write('supabase/migrations/1_base.sql', 'select 1;');
  write('src/lib/sum.ts', 'export const sum = (a: number, b: number) => a + b;\n');
  write('src/lib/sum.test.ts', "import { sum } from './sum';\n\ntest('soma', () => expect(sum(1, 2)).toBe(3));\n");
  sh('init', '-q', '-b', 'main');
  sh('config', 'user.name', 'Teste');
  sh('config', 'user.email', 'teste@example.com');
  sh('add', '-A');
  sh('commit', '-qm', 'chore: base');

  const fakeKey = ['sb', 'secret', 'a1b2c3d4e5f6g7h8i9j0'].join('_');
  const fakeJwt = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from('{"role":"service_role"}').toString('base64url'), 'assinatura'].join('.');

  // Arquivos
  expect('especialista no próprio arquivo', edit('src/features/a/Tela.tsx', 'react-native-specialist'), 'allow');
  expect('especialista em service alheio', edit('src/features/a/services/s.ts', 'react-native-specialist'), 'deny');
  expect('dono do service', edit('src/features/a/services/s.ts', 'backend-integrator'), 'allow');
  expect('teste pelo QA', edit('src/features/a/domain/x.test.ts', 'qa-engineer'), 'allow');
  expect('QA no código do app', edit('src/features/a/domain/x.ts', 'qa-engineer'), 'deny');
  expect('auditor não edita', edit('docs/SECURITY_GUIDE.md', 'security-auditor'), 'deny');
  expect('especialista na configuração da equipe', edit('.claude/settings.json', 'technical-writer'), 'deny');
  expect('sessão principal em qualquer feature', edit('src/features/a/services/s.ts'), 'allow');
  expect('agente de fora da equipe', edit('src/features/a/services/s.ts', 'general-purpose'), 'allow');
  expect('.env.local', edit('.env.local'), 'deny');
  expect('.env.example', edit('.env.example'), 'allow');
  expect('tipos gerados', edit('src/types/database.ts'), 'deny');
  expect('migration existente', edit('supabase/migrations/1_base.sql', 'database-specialist'), 'deny');
  expect('migration nova', edit('supabase/migrations/2_nova.sql', 'database-specialist'), 'allow');
  expect('mockup pela sessão principal', edit('design/telas/Inicio.dc.html'), 'ask');
  expect('chave secreta no texto', edit('src/lib/env.ts', undefined, `const k = '${fakeKey}'`), 'deny');
  expect('JWT service_role no texto', edit('src/lib/env.ts', undefined, fakeJwt), 'deny');
  expect('citar sb_secret_ sem valor', edit('src/lib/env.ts', undefined, "key.startsWith('sb_secret_')"), 'allow');
  expect('fora do projeto', hook('guard-files.mjs', { agent_type: 'qa-engineer', tool_input: { file_path: join(tmpdir(), 'rascunho.txt'), content: 'x' } }), 'allow');

  // Terminal: sessão principal
  write('mensagem.txt', 'feat: x\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n');
  for (const [command, wanted] of [
    ['npm run check', 'allow'],
    ['git status -sb', 'allow'],
    ['git push -u origin feat/x', 'ask'],
    ['git -C . push', 'ask'],
    ['npm test && git push', 'ask'],
    ['git push --force origin feat/x', 'deny'],
    ['git push -f', 'deny'],
    ['git push --force-with-lease', 'ask'],
    ['git commit -m "docs: explain git push"', 'allow'],
    ['git commit -m "feat: x\n\nCo-Authored-By: Claude <noreply@anthropic.com>"', 'deny'],
    ['git commit --no-verify -m "feat: x"', 'deny'],
    ['git checkout -b claude/x', 'deny'],
    ['git switch -c claude-x', 'deny'],
    ['git checkout -b feat/claudia-profile', 'allow'],
    ['git reset --hard HEAD~1', 'ask'],
    ['git merge feat/x', 'ask'],
    ['npx eas-cli build -p android', 'ask'],
    ['npx supabase db push', 'ask'],
    ['npx supabase db reset', 'allow'],
    ['npx supabase db reset --linked', 'ask'],
    ['npx supabase status -o json', 'allow'],
    ['cat .env.local', 'ask'],
    ['cat .env.example', 'allow'],
    ['node -e "console.log(process.env.HOME)"', 'allow'],
    ['git commit -F - <<EOF && git push origin main\nfeat: x\nEOF', 'ask'],
    ['git commit -F - <<EOF\ndocs: explain git push\nEOF', 'allow'],
    ['git commit -F "mensagem.txt"', 'deny'],
    ['git commit -nm "feat: x"', 'deny'],
    ['git switch --create claude/x', 'deny'],
    ['git branch -d claude/antiga', 'allow'],
    ['git diff $(git merge-base main HEAD)', 'allow'],
    ['git restore .', 'ask'],
    ['git restore --staged src', 'allow'],
    ['git checkout .', 'ask'],
    ['git checkout main', 'allow'],
    ['git clean -n', 'allow'],
    ['cat .env*', 'ask'],
    ['npx supabase@latest db push', 'ask'],
    ['npx supabase config push', 'ask'],
    ['npx supabase functions delete x', 'ask'],
    ['npx -y eas-cli@latest submit', 'ask'],
  ]) expect(command, bash(command), wanted);

  // Terminal: especialistas
  for (const [command, agent, wanted] of [
    ['git commit -m "feat: x"', 'react-native-specialist', 'deny'],
    ['git stash', 'qa-engineer', 'deny'],
    ['git stash list', 'qa-engineer', 'allow'],
    ['git branch -a', 'code-reviewer', 'allow'],
    ['git diff HEAD~1 | head -50', 'code-reviewer', 'allow'],
    ['git log -p -- src/lib/sum.ts', 'code-reviewer', 'allow'],
    ['echo x > src/lib/sum.ts', 'code-reviewer', 'deny'],
    ["sed -i 's/a/b/' src/lib/sum.ts", 'react-native-specialist', 'deny'],
    ["sed -n '1,20p' src/lib/sum.ts", 'code-reviewer', 'allow'],
    ['npx jest src/lib 2>&1 | tail -20', 'qa-engineer', 'allow'],
    ['npm run check > /tmp/check.log 2>&1', 'qa-engineer', 'allow'],
    ['grep -rn "=> a" src', 'code-reviewer', 'allow'],
    ['rm src/lib/sum.ts', 'security-auditor', 'deny'],
    ['npm install lodash', 'react-native-specialist', 'deny'],
    ['npm ci', 'qa-engineer', 'allow'],
    ['npm run db:types', 'database-specialist', 'allow'],
    ["cat <<'EOF' > src/lib/sum.ts\nx\nEOF", 'code-reviewer', 'deny'],
    ["cat > /tmp/r.txt <<'EOF'\na > b\nEOF", 'code-reviewer', 'allow'],
    ['npm test > "/tmp/a.log"', 'qa-engineer', 'allow'],
    ['rm src/lib/errors.ts', 'ui-ux-designer', 'deny'],
    ['rm src/ui/Velho.tsx', 'ui-ux-designer', 'allow'],
    ['rm src/a /tmp/b', 'code-reviewer', 'deny'],
    ['rm /tmp/b', 'code-reviewer', 'allow'],
    ['rm -r src/features/a', 'react-native-specialist', 'allow'],
    ['rm -r src/features/a/services', 'react-native-specialist', 'deny'],
    ['git diff $(git merge-base main HEAD)', 'code-reviewer', 'allow'],
    ['git branch --merged', 'code-reviewer', 'allow'],
    ['git branch -a 2>&1', 'code-reviewer', 'allow'],
    ['git branch nova', 'code-reviewer', 'deny'],
    ['git tag -l', 'code-reviewer', 'allow'],
  ]) expect(`${agent}: ${command}`, bash(command, agent), wanted);

  // Segredo nas alterações no momento do commit
  write('src/lib/novo.ts', `export const k = '${fakeKey}';\n`);
  expect('commit com segredo em arquivo novo', bash('git add -A && git commit -m "feat: x"'), 'deny');
  expect('commit com segredo por git -C', hook('guard-bash.mjs', { cwd: tmpdir(), tool_input: { command: `git -C ${repo} add -A && git -C ${repo} commit -m "feat: x"` } }), 'deny');
  expect('commit com segredo por cd', hook('guard-bash.mjs', { cwd: tmpdir(), tool_input: { command: `cd ${repo} && git add -A && git commit -m "feat: x"` } }), 'deny');
  rmSync(join(repo, 'src/lib/novo.ts'));
  symlinkSync(join(repo, 'src'), join(repo, 'atalho'), 'junction');
  expect('commit com atalho para pasta', bash('git add src && git commit -m "feat: x"'), 'allow');
  rmSync(join(repo, 'atalho'));

  // Conectores
  expect('conector: consulta', hook('guard-external.mjs', { tool_name: 'mcp__Supabase__list_tables', tool_input: {} }), 'allow');
  expect('conector: migration', hook('guard-external.mjs', { tool_name: 'mcp__Supabase__apply_migration', tool_input: {} }), 'ask');
  expect('conector: SQL', hook('guard-external.mjs', { tool_name: 'mcp__claude_ai_Supabase__execute_sql', tool_input: {} }), 'ask');

  expect('conector: obter ou criar', hook('guard-external.mjs', { tool_name: 'mcp__Vercel__get_or_create_drive', tool_input: {} }), 'ask');
  const settings = JSON.parse(readFileSync(join(repo, '.claude/settings.json'), 'utf8'));
  const connector = new RegExp(settings.hooks.PreToolUse.at(-1).matcher);
  for (const [tool, wanted] of [['mcp__claude_ai_Supabase__execute_sql', true], ['mcp__Claude_Docs__export', false]]) {
    expect(`matcher de conector: ${tool}`, { result: String(connector.test(tool)), text: '' }, String(wanted));
  }

  // Lint por arquivo
  const lint = (path) => hook('lint-file.mjs', { tool_input: { file_path: join(repo, path) } });
  expect('lint de arquivo correto', lint('src/lib/sum.ts'), 'allow');
  write('src/lib/ruim.ts', "import { supabase } from '@/lib/supabase';\n\nexport const a = supabase;\n");
  expect('lint de import proibido', lint('src/lib/ruim.ts'), 'block');
  rmSync(join(repo, 'src/lib/ruim.ts'));

  // Quality gate
  expect('gate sem alterações', gate('Stop'), 'allow');
  write('src/lib/sum.ts', 'export const sum = (a: number, b: number) => a - b;\n');
  expect('gate com teste quebrado', gate('Stop'), 'block');
  expect('mesmo estado não barra de novo', gate('Stop'), 'allow');
  expect('parada já continuada por hook', gate('SubagentStop', { agent_type: 'backend-integrator', stop_hook_active: true }), 'allow');
  expect('dono recebe a falha', gate('SubagentStop', { agent_type: 'backend-integrator' }), 'block');
  const qa = gate('SubagentStop', { agent_type: 'qa-engineer' });
  expect('QA não é barrado por código alheio', qa, 'allow');
  write('src/lib/sum.test.ts', "import { sum } from './sum';\n\ntest('soma', () => expect(sum(2, 2)).toBe(4));\n");
  const reproduction = gate('SubagentStop', { agent_type: 'qa-engineer' });
  expect('QA pode entregar teste que reproduz bug', reproduction, 'allow');
  expect('e a sessão principal é avisada', { result: String(/testes falhando/.test(reproduction.text)), text: reproduction.text }, 'true');
  expect('quem não é dono segue', gate('SubagentStop', { agent_type: 'ui-ux-designer' }), 'allow');
  expect('revisor segue', gate('TaskCompleted', { agent_type: 'code-reviewer', task_id: '9' }), 'allow');
  expect('tarefa barrada 1', gate('TaskCompleted', { task_id: '1' }), 'block');
  expect('tarefa barrada 2', gate('TaskCompleted', { task_id: '1' }), 'block');
  const third = gate('TaskCompleted', { task_id: '1' });
  expect('terceira vez avisa e libera', third, 'allow');
  expect('e o aviso diz que falha', { result: String(/AINDA FALHA/.test(third.text)), text: third.text }, 'true');
  write('src/lib/sum.ts', 'export const sum = (a: number, b: number): number => a + b;\n');
  expect('gate depois da correção', gate('Stop'), 'allow');
  write('jest.setup.js', "throw new Error('setup quebrado');\n");
  expect('mudança na configuração reavalia', gate('Stop'), 'block');
  write('jest.setup.js', '');
  const repaired = gate('Stop');
  expect('configuração corrigida é aprovada', { result: repaired.text || repaired.result, text: '' }, 'allow');
  write('src/lib/sum.ts', "export const sum = (a: number, b: number): string => a + b;\n");
  expect('gate com erro de tipo', gate('Stop'), 'block');
  expect('espera agentes em segundo plano', gate('Stop', { background_tasks: [{ type: 'subagent' }] }), 'allow');
} finally {
  rmSync(repo, { recursive: true, force: true });
}

console.log(`${total - failed} de ${total} verificações passaram`);
process.exit(failed ? 1 : 0);
