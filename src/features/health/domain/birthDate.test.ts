import { birthDateError, isTeen } from './birthDate';

const today = '2026-12-30';

it('aceita quem faz 13 anos hoje', () => {
  expect(birthDateError('30/12/2013', today)).toBeUndefined();
});

it('recusa quem faz 13 anos amanhã', () => {
  expect(birthDateError('31/12/2013', today)).toBe('O FitBuddy é para quem tem 13 anos ou mais.');
});

it('trata como adolescente até a véspera dos 18', () => {
  expect(isTeen('2008-12-31', today)).toBe(true);
  expect(isTeen('2008-12-30', today)).toBe(false);
});

it.each(['', '14/03', '31/04/1990'])('pede uma data válida para "%s"', (text) => {
  expect(birthDateError(text, today)).toBe('Digite uma data válida, como 14/03/1999.');
});

it.each(['01/01/1900', '01/01/2030'])('pede para conferir o ano em %s', (text) => {
  expect(birthDateError(text, today)).toBe('Confira o ano de nascimento.');
});
