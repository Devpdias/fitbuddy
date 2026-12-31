// Regras de conversão da planilha da TACO. Explicadas em docs/fontes-alimentos.md.

const PREPARATION = /^(cru|crua|(cozid|grelhad|frit|assad|refogad|torrad)[oa])s?(?![\p{L}])/u;

// Na primeira aba, a descrição do código 540 é só "L"; a segunda aba da mesma planilha traz "Feijoada".
const FIXED_DESCRIPTIONS = { L: 'Feijoada' };

const isBlank = (cell) => cell === undefined || cell.trim() === '';

// O 1e-9 compensa o erro de ponto flutuante, para 0,065 virar 0,07.
export const round = (x, digits) => Math.round(x * 10 ** digits + 1e-9) / 10 ** digits;

/** Número, nulo quando está em branco ou 'review' quando a TACO está reavaliando o valor. */
export function parseValue(cell) {
  if (isBlank(cell)) return null;
  const text = cell.trim();
  if (text === '*') return 'review';
  if (text === 'Tr' || text === 'NA') return 0;
  const value = Number(text);
  // Carboidrato é calculado por diferença e pode dar um negativo muito pequeno.
  if (Number.isNaN(value) || value < -0.1) throw new Error(`Valor inesperado na planilha: "${text}"`);
  return Math.max(value, 0);
}

export function splitPreparation(description) {
  const parts = description.replace(/ü/g, 'u').replace(/Ü/g, 'U').replace(/\s+/g, ' ').split(',').map((part) => part.trim());
  const last = parts.at(-1);
  if (parts.length === 1 || !PREPARATION.test(last)) return { name: parts.join(', '), preparation: null };
  return { name: parts.slice(0, -1).join(', '), preparation: last.replace(/\/.*$/, '') };
}

function roundedValue(cell, digits) {
  const value = parseValue(cell);
  return typeof value === 'number' ? round(value, digits) : value;
}

export function parseFoods(rows) {
  const foods = [];
  let category = null;
  for (const row of rows) {
    const code = row.A?.trim();
    if (code === 'Legenda') break;
    if (/^\d+$/.test(code)) {
      const description = row.B.trim();
      foods.push({
        code,
        ...splitPreparation(FIXED_DESCRIPTIONS[description] ?? description),
        category,
        kcal: roundedValue(row.D, 1),
        proteinG: roundedValue(row.F, 2),
        carbsG: roundedValue(row.I, 2),
        fatG: roundedValue(row.G, 2),
      });
    } else if (code && Object.entries(row).every(([column, cell]) => column === 'A' || isBlank(cell))) {
      category = code;
    }
  }
  return foods;
}
