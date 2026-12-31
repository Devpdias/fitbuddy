// Gera a migration de alimentos a partir da planilha oficial da TACO e dos itens do USDA.
// Uso: npm run taco:import -- <planilha> [--check]
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseFoods } from './parse.mjs';
import { readRows } from './read-xlsx.mjs';

const TACO_SHA256 = 'a66b8ec528daeabc63bc2b015fc9bd8c6d76b941c2fc0ed93a4311d449302d14';
const MIGRATION = fileURLToPath(new URL('../../supabase/migrations/20261231130000_food_catalog_data.sql', import.meta.url));
const USDA = JSON.parse(readFileSync(new URL('./usda.json', import.meta.url), 'utf8'));
const NUTRIENTS = ['kcal', 'proteinG', 'carbsG', 'fatG'];

const sha256 = (data) => createHash('sha256').update(data);
const isUnderReview = (food) => NUTRIENTS.some((n) => food[n] === 'review');

function expectCodes(foods, expected, what) {
  const codes = foods.map((f) => f.code).join(', ');
  if (codes !== expected) throw new Error(`Alimentos ${what}: esperado ${expected}, veio ${codes || 'nenhum'}`);
}

export function checkFoods(foods) {
  if (foods.length !== 597) throw new Error(`Esperado 597 alimentos, vieram ${foods.length}`);
  expectCodes(foods.filter(isUnderReview), '450, 457, 458, 591', 'em reavaliação');
  expectCodes(foods.filter((f) => f.kcal === null), '', 'sem informação de calorias');
  for (const macro of ['proteinG', 'carbsG', 'fatG']) {
    expectCodes(foods.filter((f) => f[macro] === null), '472', `sem informação de ${macro}`);
  }
}

export function readTaco(path) {
  const hash = sha256(readFileSync(path)).digest('hex');
  if (hash !== TACO_SHA256) throw new Error(`SHA-256 da planilha diferente do registrado: ${hash}`);
  const foods = parseFoods(readRows(path));
  checkFoods(foods);
  return foods;
}

/** TACO sem os itens em reavaliação, mais os do USDA, na categoria do item que substituem. */
export function buildCatalog(tacoFoods) {
  const taco = tacoFoods.filter((f) => !isUnderReview(f)).map((f) => ({ source: 'taco', ...f }));
  const usda = USDA.map(({ fdcId, replaces, name, kcal, proteinG, carbsG, fatG }) => ({
    source: 'usda',
    code: String(fdcId),
    name,
    preparation: null,
    category: tacoFoods.find((f) => f.code === replaces).category,
    kcal,
    proteinG,
    carbsG,
    fatG,
  }));
  return [...taco, ...usda];
}

/** UUID (versão 8) derivado da fonte e do código: o mesmo em todo ambiente e a cada geração. */
export function foodId(source, code) {
  const bytes = sha256(`fitbuddy:food:${source}:${code}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytes.toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

function literal(value) {
  if (value === null) return 'null';
  return typeof value === 'number' ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

export function toSql(catalog) {
  const rows = catalog.map((f) =>
    [foodId(f.source, f.code), f.name, f.preparation, f.category, 'g', f.kcal, f.proteinG, f.carbsG, f.fatG, f.source, f.code]
      .map(literal)
      .join(', '));
  return `-- Gerado por scripts/taco/import.mjs. Não editar à mão. Fontes e regras em docs/fontes-alimentos.md.
insert into public.foods
  (id, name, preparation, category, base_unit, kcal, protein_g, carbs_g, fat_g, source, source_code)
values
${rows.map((row) => `  (${row})`).join(',\n')};
`;
}

function main(args) {
  const path = args.find((arg) => !arg.startsWith('--'));
  if (!path) throw new Error('Informe a planilha: npm run taco:import -- <planilha> [--check]');
  const catalog = buildCatalog(readTaco(path));
  const sql = toSql(catalog);
  if (!args.includes('--check')) writeFileSync(MIGRATION, sql);
  else if (readFileSync(MIGRATION, 'utf8') !== sql) throw new Error('A migration está diferente do que a planilha gera.');
  console.log(`${catalog.length} alimentos ${args.includes('--check') ? 'conferidos' : 'gravados'}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
