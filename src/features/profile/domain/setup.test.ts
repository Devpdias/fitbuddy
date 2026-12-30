import { isSetUp } from './setup';

const today = '2026-12-30';
const teen = { onboardedAt: '2026-01-01', birthDate: '2010-05-10', sex: null, heightCm: null };

it('adolescente não precisa de sexo nem altura', () => {
  expect(isSetUp(teen, today)).toBe(true);
});

it('volta ao onboarding ao fazer 18 anos sem os dados de adulto', () => {
  expect(isSetUp(teen, '2028-05-09')).toBe(true);
  expect(isSetUp(teen, '2028-05-10')).toBe(false);
  expect(isSetUp({ ...teen, sex: 'female', heightCm: 165 }, '2028-05-10')).toBe(true);
});

it('quem não terminou o onboarding continua nele', () => {
  expect(isSetUp({ ...teen, onboardedAt: null }, today)).toBe(false);
});
