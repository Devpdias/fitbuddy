import { ageOn, maskBrDate, parseBrDate } from './dates';
import { formatNumber } from './format';

it('aplica a máscara de data', () => {
  expect(maskBrDate('14')).toBe('14');
  expect(maskBrDate('1403')).toBe('14/03');
  expect(maskBrDate('14031999123')).toBe('14/03/1999');
});

it('aceita só datas que existem', () => {
  expect(parseBrDate('14/03/1999')).toBe('1999-03-14');
  expect(parseBrDate('29/02/2000')).toBe('2000-02-29');
  expect(parseBrDate('29/02/2001')).toBeNull();
  expect(parseBrDate('31/04/1990')).toBeNull();
  expect(parseBrDate('1/1/1990')).toBeNull();
});

it('calcula a idade considerando o aniversário', () => {
  expect(ageOn('2008-12-28', '2026-12-28')).toBe(18);
  expect(ageOn('2008-12-29', '2026-12-28')).toBe(17);
});

it('formata números em português', () => {
  expect(formatNumber(2500)).toBe('2.500');
  expect(formatNumber(1234567.5, 1)).toBe('1.234.567,5');
  expect(formatNumber(-0.04, 1)).toBe('0,0');
  expect(formatNumber(-3.4, 1)).toBe('−3,4');
});
