// Confere a configuração da equipe. Uso: node .claude/team/validate.mjs [--cli]
// --cli também pergunta ao Claude Code instalado quais agentes e skills ele reconhece.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadTeam } from '../hooks/lib.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const yaml = createRequire(join(root, 'package.json'))('js-yaml'); // Vem com o ESLint.
const read = (path) => readFileSync(join(root, path), 'utf8');
const errors = [];
const check = (ok, message) => { if (!ok) errors.push(message); };

const AGENTS = ['mobile-architect', 'react-native-specialist', 'ui-ux-designer', 'backend-integrator', 'database-specialist', 'security-auditor', 'qa-engineer', 'code-reviewer', 'performance-engineer', 'devops-release-engineer', 'accessibility-specialist', 'technical-writer'];
const SKILLS = ['mobile-feature', 'mobile-bugfix', 'mobile-audit', 'mobile-testing', 'mobile-release'];
const RULES = ['architecture', 'code-style', 'security', 'testing', 'collaboration', 'documentation'];
const DOCS = ['AGENT_WORKFLOW', 'ARCHITECTURE', 'DEVELOPMENT_GUIDE', 'DESIGN_SYSTEM', 'API_CONTRACTS', 'TESTING_STRATEGY', 'SECURITY_GUIDE'];
const SECTIONS = ['Responsabilidades', 'Conhecimentos', 'Arquivos', 'Limites', 'Qualidade', 'Comunicação', 'Entrega', 'Concluído quando'];
const TOOLS = ['Read', 'Grep', 'Glob', 'Bash', 'Edit', 'Write', 'SendMessage', 'WebFetch', 'WebSearch'];

function frontmatter(path) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(read(path));
  if (!match) {
    errors.push(`${path}: sem frontmatter`);
    return {};
  }
  try {
    return yaml.load(match[1]) ?? {};
  } catch (error) {
    errors.push(`${path}: YAML inválido, ${error.reason}`);
    return {};
  }
}

// Agentes
const team = loadTeam(root);
const agentFiles = readdirSync(join(root, '.claude/agents')).filter((file) => file.endsWith('.md'));
const names = agentFiles.map((file) => {
  const path = `.claude/agents/${file}`;
  const { name, description, tools } = frontmatter(path);
  const list = String(tools ?? '').split(/,\s*/);
  check(name === file.slice(0, -3), `${path}: name diferente do arquivo`);
  check(description?.length > 40, `${path}: descrição ausente ou curta`);
  check(tools && list.every((tool) => TOOLS.includes(tool)), `${path}: ferramentas ausentes ou fora da lista permitida`);
  check(team.members.has(name), `${path}: sem regra em ownership.json`);
  check(team.isReadOnly(name) !== list.includes('Edit'), `${path}: ferramentas de edição não combinam com ownership.json`);
  for (const section of SECTIONS) check(read(path).includes(`\n## ${section}\n`), `${path}: falta a seção ${section}`);
  return name;
});
check(new Set(names).size === names.length, 'Há agentes com nome repetido');
for (const name of AGENTS) check(names.includes(name), `Falta o agente ${name}`);
for (const name of team.members) check(names.includes(name), `ownership.json cita agente inexistente: ${name}`);

// Skills, regras e documentos
for (const name of SKILLS) {
  const path = `.claude/skills/${name}/SKILL.md`;
  if (!existsSync(join(root, path))) {
    errors.push(`Falta ${path}`);
    continue;
  }
  const data = frontmatter(path);
  check(data.name === name && data.description?.length > 40, `${path}: name ou description incorretos`);
}
const documents = ['CLAUDE.md', ...RULES.map((name) => `.claude/rules/${name}.md`), ...DOCS.map((name) => `docs/${name}.md`)];
for (const path of documents) check(existsSync(join(root, path)), `Falta ${path}`);

// Configuração
const settings = JSON.parse(read('.claude/settings.json'));
check(settings.env?.CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS === '1', 'Agent Teams não está ativado');
for (const [event, groups] of Object.entries(settings.hooks)) {
  for (const { matcher, hooks } of groups) {
    for (const { args } of hooks) {
      const script = args[0].replace('${CLAUDE_PROJECT_DIR}/', '');
      check(existsSync(join(root, script)), `${event}: hook inexistente, ${script}`);
    }
    if (event === 'SubagentStop') for (const name of matcher.split('|')) check(names.includes(name), `SubagentStop cita agente inexistente: ${name}`);
  }
}

// Referências: caminhos entre crases e links relativos. Estes ainda não existem, e o texto diz isso.
const PLANNED = ['eas.json', '.github/workflows', 'supabase/functions', '.claude/agent-memory'];
const TOP = /^(?:\.claude|\.github|app|assets|design|docs|scripts|src|supabase|tests|node_modules)\/|^[\w.-]+\.(?:json|md)$/;
const pages = [...documents, ...agentFiles.map((file) => `.claude/agents/${file}`), ...SKILLS.map((name) => `.claude/skills/${name}/SKILL.md`)]
  .filter((path) => existsSync(join(root, path)));
for (const page of pages) {
  const text = read(page);
  for (const [, raw] of text.matchAll(/`([^`\s]+)`/g)) {
    if (!TOP.test(raw) || /[*<>{}$]/.test(raw) || PLANNED.some((path) => raw.startsWith(path))) continue;
    const local = [raw, `.claude/team/${raw}`].some((path) => existsSync(join(root, path)));
    check(local, `${page}: caminho inexistente, ${raw}`);
  }
  for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)/g)) {
    check(existsSync(join(root, dirname(page), link)), `${page}: link quebrado, ${link}`);
  }
  for (const [, script] of text.matchAll(/npm run ([\w:]+)/g)) check(JSON.parse(read('package.json')).scripts[script], `${page}: script inexistente, ${script}`);
}

if (process.argv.includes('--cli')) {
  // A lista sai no início da sessão, antes de qualquer resposta do modelo.
  const run = spawnSync('claude', ['-p', 'ok', '--output-format', 'stream-json', '--verbose', '--max-turns', '1'], {
    cwd: root, encoding: 'utf8', timeout: 60_000, maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32',
  });
  const init = (run.stdout ?? '').split('\n').filter((line) => line.includes('"subtype":"init"')).map((line) => JSON.parse(line))[0];
  if (!init) errors.push('O Claude Code não informou a lista de agentes');
  else {
    for (const name of AGENTS) check(init.agents?.includes(name), `Claude Code não reconhece o agente ${name}`);
    for (const name of SKILLS) check(init.skills?.includes(name), `Claude Code não reconhece a skill ${name}`);
    console.log(`Claude Code ${init.claude_code_version}: ${AGENTS.filter((name) => init.agents?.includes(name)).length} agentes e ${SKILLS.filter((name) => init.skills?.includes(name)).length} skills reconhecidos`);
  }
}

if (errors.length) {
  console.log(errors.map((error) => `FALHA ${error}`).join('\n'));
  process.exit(1);
}
console.log(`Configuração válida: ${names.length} agentes, ${SKILLS.length} skills, ${RULES.length} regras, ${documents.length} documentos conferidos`);
