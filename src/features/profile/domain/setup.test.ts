import { isSetUp } from './setup';

// Meio-dia UTC cai no mesmo dia nos fusos do Brasil.
const teen = { onboardedAt: '2026-01-01T12:00:00+00:00', birthDate: '2010-05-10' };

it('adolescente que concluiu o onboarding está pronto até a véspera dos 18', () => {
  expect(isSetUp(teen, '2026-12-30')).toBe(true);
  expect(isSetUp(teen, '2028-05-09')).toBe(true);
});

it('volta ao onboarding ao fazer 18 anos e sai dele ao concluir de novo', () => {
  expect(isSetUp(teen, '2028-05-10')).toBe(false);
  expect(isSetUp({ ...teen, onboardedAt: '2028-05-10T12:00:00+00:00' }, '2028-05-10')).toBe(true);
});

it('adulto fica pronto sem depender de sexo nem altura', () => {
  expect(isSetUp({ ...teen, birthDate: '1999-03-14' }, '2026-12-30')).toBe(true);
});

it('quem não terminou o onboarding continua nele', () => {
  expect(isSetUp({ ...teen, onboardedAt: null }, '2026-12-30')).toBe(false);
  expect(isSetUp({ ...teen, birthDate: null }, '2026-12-30')).toBe(false);
});
