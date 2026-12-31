// Leitor mínimo de XLSX: só a primeira aba, só valores.
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (text) =>
  text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
    name ? (ENTITIES[name] ?? all) : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec)));

// Trechos sobrescritos são números de nota de rodapé ("Cana, aguardente ¹"), não texto.
function sharedString(xml) {
  const text = xml.replace(/<r>.*?<\/r>/gs, (run) => (run.includes('<vertAlign val="superscript"/>') ? '' : run));
  return decode([...text.matchAll(/<t(?: [^>]*)?>(.*?)<\/t>/gs)].map((m) => m[1]).join(''));
}

function firstSheetPath(file) {
  const id = file('xl/workbook.xml').match(/<sheet [^>]*r:id="([^"]+)"/)[1];
  const relation = file('xl/_rels/workbook.xml.rels').match(/<Relationship [^>]*>/g).find((r) => r.includes(`Id="${id}"`));
  return `xl/${relation.match(/Target="([^"]+)"/)[1]}`;
}

/** Uma linha por item, com uma chave por letra de coluna. Célula vazia não tem chave. */
export function readRows(path) {
  const zip = unzipSync(readFileSync(path));
  const file = (name) => strFromU8(zip[name]);
  const strings = [...file('xl/sharedStrings.xml').matchAll(/<si>(.*?)<\/si>/gs)].map((m) => sharedString(m[1]));

  return [...file(firstSheetPath(file)).matchAll(/<row [^>]*?(?:\/>|>(.*?)<\/row>)/gs)].map(([, cells = '']) => {
    const row = {};
    for (const [, column, attributes, content] of cells.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const value = content?.match(/<v>(.*?)<\/v>/s)?.[1];
      if (value !== undefined) row[column] = attributes.includes('t="s"') ? strings[value] : decode(value);
    }
    return row;
  });
}
