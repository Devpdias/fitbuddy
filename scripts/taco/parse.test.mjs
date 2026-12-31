import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { strToU8, zipSync } from 'fflate';
import { ALIASES, buildCatalog, checkFoods, COMMON, foodId, readTaco, SERVINGS, toServingsSql, toSql } from './import.mjs';
import { parseFoods, parseValue, round, splitPreparation } from './parse.mjs';
import { readRows } from './read-xlsx.mjs';

test('parseValue: traço, não aplicável e negativo muito pequeno são zero', () => {
  for (const cell of ['Tr', 'NA', '-0.0266', '-2.6666666666666172E-2', '0']) assert.equal(parseValue(cell), 0, cell);
});

test('parseValue: em branco é nulo, asterisco é reavaliação, número fica como está', () => {
  assert.equal(parseValue(undefined), null);
  assert.equal(parseValue(' '), null);
  assert.equal(parseValue('*'), 'review');
  assert.equal(parseValue('123.53489250000001'), 123.53489250000001);
});

test('parseValue: recusa negativo de verdade e texto desconhecido', () => {
  for (const cell of ['-1', '-0.11', 'abc', '1,5']) assert.throws(() => parseValue(cell), /inesperado/, cell);
});

test('round: meio sobe mesmo com erro de ponto flutuante', () => {
  assert.equal(round(0.065, 2), 0.07);
  assert.equal(round(98.249702, 1), 98.2);
});

test('splitPreparation', () => {
  const cases = [
    ['Frango, peito, sem pele, grelhado', 'Frango, peito, sem pele', 'grelhado'],
    ['Ovo, de galinha, inteiro, cozido/10minutos', 'Ovo, de galinha, inteiro', 'cozido'],
    ['Café, infusão 10%', 'Café, infusão 10%', null],
    ['Carne, bovina, almôndegas, cruas', 'Carne, bovina, almôndegas', 'cruas'],
    ['Cuscuz, de milho, cozido com sal', 'Cuscuz, de milho', 'cozido com sal'],
    ['Macarrão, trigo, cru, com ovos', 'Macarrão, trigo, cru, com ovos', null],
    ['Torrada, pão francês', 'Torrada, pão francês', null],
    ['Quindim', 'Quindim', null],
    [' Lingüiça,  frango, frita ', 'Linguiça, frango', 'frita'],
    ['Abadejo, filé, congelado,cozido', 'Abadejo, filé, congelado', 'cozido'],
  ];
  for (const [description, name, preparation] of cases) {
    assert.deepEqual(splitPreparation(description), { name, preparation });
  }
});

test('parseFoods: usa a categoria e ignora cabeçalhos e legenda', () => {
  const foods = parseFoods([
    { I: 'Carbo-' },
    { A: 'Número do', D: 'Energia' },
    { A: 'Alimento', B: 'Descrição dos alimentos', D: '(kcal)' },
    { A: 'Cereais e derivados' },
    { A: '1', B: 'Arroz, integral, cozido', D: '123.5349', F: '2.58825', G: '1.0003', I: '25.80975' },
    { A: 'Alimento', B: 'Descrição dos alimentos', D: '(kcal)' },
    { B: ' ' },
    { A: 'Alimentos preparados' },
    { A: '540', B: 'L', D: '*', F: 'Tr', G: 'NA' },
    { A: 'Legenda' },
    { A: '999', B: 'Depois da legenda', D: '1' },
  ]);
  assert.deepEqual(foods, [
    { code: '1', name: 'Arroz, integral', preparation: 'cozido', category: 'Cereais e derivados', kcal: 123.5, proteinG: 2.59, carbsG: 25.81, fatG: 1 },
    { code: '540', name: 'Feijoada', preparation: null, category: 'Alimentos preparados', kcal: 'review', proteinG: 0, carbsG: null, fatG: 0 },
  ]);
});

function withFile(bytes, run) {
  const dir = mkdtempSync(join(tmpdir(), 'taco-'));
  try {
    const path = join(dir, 'teste.xlsx');
    writeFileSync(path, bytes);
    run(path);
  } finally {
    rmSync(dir, { recursive: true });
  }
}

test('readRows: lê a primeira aba da pasta, sem números de nota sobrescritos', () => {
  const files = {
    'xl/workbook.xml': '<workbook><sheets><sheet name="Um" sheetId="9" r:id="rId7"/><sheet name="Dois" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId7" Target="worksheets/sheet2.xml"/></Relationships>',
    'xl/sharedStrings.xml':
      '<sst><si><t>Sal &amp; alho</t></si><si><r><t xml:space="preserve">Cana </t></r><r><rPr><vertAlign val="superscript"/></rPr><t>1</t></r></si><si><r><t>Coco</t></r><r><t> verde</t></r></si></sst>',
    'xl/worksheets/sheet1.xml': '<sheetData><row r="1"><c r="A1"><v>0</v></c></row></sheetData>',
    'xl/worksheets/sheet2.xml':
      '<sheetData><row r="1"><c r="A1" s="3"/><c r="B1" s="1" t="s"><v>0</v></c><c r="AA1"><f>1+1</f><v>2.5E-2</v></c></row>' +
      '<row r="2"/><row r="3"><c r="B3" t="s"><v>1</v></c><c r="C3" t="s"><v>2</v></c></row></sheetData>',
  };
  const zip = zipSync(Object.fromEntries(Object.entries(files).map(([name, xml]) => [name, strToU8(xml)])));
  withFile(zip, (path) => {
    assert.deepEqual(readRows(path), [{ B: 'Sal & alho', AA: '2.5E-2' }, {}, { B: 'Cana ', C: 'Coco verde' }]);
  });
});

test('readTaco: outra planilha interrompe a importação', () => {
  withFile('outra planilha', (path) => assert.throws(() => readTaco(path), /SHA-256/));
});

// 597 alimentos como os da planilha, só com o que a conferência olha.
const REVIEW = ['450', '457', '458', '591'];
function sampleFoods() {
  return Array.from({ length: 597 }, (_, i) => {
    const code = String(i + 1);
    const value = REVIEW.includes(code) ? 'review' : 1;
    const macro = code === '472' ? null : value;
    return { code, name: `Item d'água ${code}`, preparation: null, category: 'Grupo', kcal: value, proteinG: macro, carbsG: macro, fatG: macro };
  });
}

test('checkFoods: aceita só a contagem, as reavaliações e os nulos esperados', () => {
  assert.doesNotThrow(() => checkFoods(sampleFoods()));
  assert.throws(() => checkFoods(sampleFoods().slice(1)), /597/);

  const change = (code, values) => sampleFoods().map((f) => (f.code === code ? { ...f, ...values } : f));
  assert.throws(() => checkFoods(change('450', { kcal: 1, proteinG: 1, carbsG: 1, fatG: 1 })), /reavaliação/);
  assert.throws(() => checkFoods(change('10', { fatG: 'review' })), /reavaliação/);
  assert.throws(() => checkFoods(change('10', { fatG: null })), /sem informação/);
  assert.throws(() => checkFoods(change('10', { kcal: null })), /sem informação/);
  assert.throws(() => checkFoods(change('472', { fatG: 0 })), /sem informação/);
  assert.throws(() => checkFoods(change('472', { kcal: null })), /sem informação/);
});

test('buildCatalog: troca os itens em reavaliação pelos do USDA e deixa o coco verde de fora', () => {
  const catalog = buildCatalog(sampleFoods());
  assert.equal(catalog.filter((f) => f.source === 'taco').length, 593);
  assert.deepEqual(
    catalog.filter((f) => f.source === 'usda').map((f) => [f.code, f.name, f.category, f.kcal, f.proteinG, f.carbsG, f.fatG]),
    [
      ['172217', 'Leite, de vaca, integral', 'Grupo', 61, 3.15, 4.78, 3.27],
      ['173432', 'Leite, de vaca, desnatado', 'Grupo', 35, 3.37, 4.86, 0.18],
      ['171285', 'Iogurte, de frutas, com baixo teor de gordura', 'Grupo', 102, 4.37, 19, 1.08],
    ],
  );
  assert.equal(catalog.some((f) => f.source === 'taco' && REVIEW.includes(f.code)), false);
});

test('foodId: fixo por fonte e código', () => {
  const id = foodId('taco', '1');
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(id, '33c397a4-2cc2-8240-a24f-e741e8da2665');
  assert.notEqual(id, foodId('usda', '1'));
});

test('toSql: aspas escapadas e ausente vira null', () => {
  const sql = toSql(buildCatalog(sampleFoods()));
  assert.match(sql, new RegExp(`\\('${foodId('taco', '472')}', 'Item d''água 472', null, 'Grupo', 'g', 1, null, null, null, 'taco', '472', false\\),`));
  assert.match(sql, /'taco', '3', true\),/);
  assert.match(sql, /'usda', '171285', false\);\n$/);
});

const catalogKeys = new Set(buildCatalog(sampleFoods()).map((f) => `${f.source}:${f.code}`));

test('servings.json: alimento do catálogo, quantidade válida, referência e rótulo sem repetição', () => {
  const labels = new Set();
  for (const serving of SERVINGS) {
    const { source, code, label, amount, reference } = serving;
    const text = JSON.stringify(serving);
    assert.ok(catalogKeys.has(`${source}:${code}`), text);
    assert.match(label, /^(1|1\/2) \p{L}/u, text);
    assert.ok(amount >= 1 && amount <= 1000, text);
    assert.equal(amount, round(amount, 1), `o banco guarda uma casa: ${text}`);
    const page = reference.match(/^IBGE, POF 2008-2009, p\. (\d+)$/)?.[1];
    assert.ok(page >= 1 && page <= 545, text);
    const key = `${source}:${code}:${label}`;
    assert.ok(!labels.has(key), `repetido: ${text}`);
    labels.add(key);
  }
});

test('servings.json: pelo menos 80 alimentos, com até quatro medidas cada', () => {
  const counts = new Map();
  for (const { source, code } of SERVINGS) counts.set(`${source}:${code}`, (counts.get(`${source}:${code}`) ?? 0) + 1);
  assert.ok(counts.size >= 80, String(counts.size));
  assert.deepEqual([...counts].filter(([, count]) => count > 4), []);
});

test('aliases.json: alimento do catálogo, uma entrada por alimento e nomes sem repetição', () => {
  const foods = new Set();
  for (const { source, code, aliases } of ALIASES) {
    const key = `${source}:${code}`;
    assert.ok(catalogKeys.has(key), key);
    assert.ok(!foods.has(key), `repetido: ${key}`);
    foods.add(key);
    assert.ok(aliases.length > 0 && aliases.every((alias) => alias.trim() === alias && alias !== ''), key);
    assert.equal(new Set(aliases).size, aliases.length, key);
  }
});

test('common.json: de 40 a 80 alimentos do catálogo, sem repetição', () => {
  const keys = COMMON.map(({ source, code }) => `${source}:${code}`);
  assert.ok(keys.length >= 40 && keys.length <= 80, String(keys.length));
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(keys.filter((key) => !catalogKeys.has(key)), []);
  assert.deepEqual(buildCatalog(sampleFoods()).filter((f) => f.isCommon).map((f) => `${f.source}:${f.code}`).sort(), keys.sort());
});

test('toServingsSql: medidas na ordem do arquivo, contada por alimento, e outros nomes ligados ao id', () => {
  const reference = 'IBGE, POF 2008-2009, p. 36';
  const sql = toServingsSql(
    [
      { source: 'taco', code: '1', label: '1 concha', amount: 140, reference },
      { source: 'taco', code: '1', label: '1 copo d\'água', amount: 22.5, reference },
      { source: 'usda', code: '1', label: '1 fatia', amount: 30, reference },
    ],
    [{ source: 'usda', code: '2', aliases: ['um', 'dois'] }],
  );
  assert.ok(sql.includes([
    `  ('${foodId('taco', '1')}', 0, '1 concha', 140, '${reference}')`,
    `  ('${foodId('taco', '1')}', 1, '1 copo d''água', 22.5, '${reference}')`,
    `  ('${foodId('usda', '1')}', 0, '1 fatia', 30, '${reference}');\n`,
  ].join(',\n')));
  assert.ok(sql.includes(`  ('${foodId('usda', '2')}', 'um'),\n  ('${foodId('usda', '2')}', 'dois');\n`));
});
