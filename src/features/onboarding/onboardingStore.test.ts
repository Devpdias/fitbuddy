import { goalsOf, isComplete, useOnboardingStore } from './onboardingStore';

const store = () => useOnboardingStore.getState();

beforeEach(() => {
  store().reset();
  store().set({ birthDate: '1999-03-14', sex: 'male', goal: 'maintain', heightCm: 176, weightKg: 70, activity: 'moderate' });
});

function goals() {
  const draft = store();
  if (!isComplete(draft)) throw new Error('incompleto');
  return goalsOf(draft, '2026-12-28');
}

it('sugere metas com os dados informados', () => {
  expect(goals()).toMatchObject({ calories: 2600, proteinG: 112, waterMl: 2000 });
});

it('respeita o ajuste manual e recalcula quando o corpo muda', () => {
  store().setGoals({ ...goals(), waterMl: 3000 });
  store().set({ genderIdentity: 'ele', weightKg: 70 });
  expect(goals().waterMl).toBe(3000);
  store().set({ weightKg: 90 });
  expect(goals().waterMl).toBe(2750);
});

it('só fica completo com todos os dados obrigatórios', () => {
  store().set({ sex: null });
  expect(isComplete(store())).toBe(false);
});
