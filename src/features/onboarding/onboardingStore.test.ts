import { goalSetOf, isComplete, isTeenComplete, useOnboardingStore } from './onboardingStore';

const store = () => useOnboardingStore.getState();
const goals = () => goalSetOf(store(), '2026-12-28');
const birthDate = `${new Date().getFullYear() - 15}-01-01`;

beforeEach(() => {
  store().reset();
  store().set({ birthDate: '1999-03-14', sex: 'male', goal: 'maintain', heightCm: 176, weightKg: 70, activity: 'moderate', goalMode: 'estimate' });
});

it('sugere metas com os dados informados', () => {
  expect(goals()).toMatchObject({ energy: { calories: 2600, proteinG: 112 }, habits: { waterMl: 2000 } });
});

it('respeita o ajuste manual e recalcula quando o corpo muda', () => {
  store().setGoals({ ...goals()!.energy!, ...goals()!.habits, waterMl: 3000 });
  store().set({ genderIdentity: 'ele', weightKg: 70 });
  expect(goals()?.habits.waterMl).toBe(3000);
  store().set({ weightKg: 90 });
  expect(goals()?.habits.waterMl).toBe(2750);
});

it('o plano da pessoa não muda quando o corpo muda', () => {
  const plan = { calories: 2000, proteinG: 150, carbsG: 200, fatG: 65 };
  store().set({ goalMode: 'plan' });
  store().setGoals({ ...plan, waterMl: 2000, workoutsPerWeek: 3 });
  store().set({ weightKg: 90, goal: 'gain_muscle' });
  expect(goals()).toEqual({ energy: plan, habits: { waterMl: 2000, workoutsPerWeek: 3 }, source: 'plan' });
});

it('só fica completo com todos os dados obrigatórios', () => {
  store().set({ sex: null });
  expect(isComplete(store())).toBe(false);
});

describe('dos 13 aos 17', () => {
  it('descarta sexo, objetivo de emagrecer e a estimativa ao informar a idade', () => {
    store().set({ goal: 'lose_weight' });
    store().set({ birthDate });
    expect(store()).toMatchObject({ sex: null, goal: null, goalMode: null });
  });

  it('mantém os outros objetivos', () => {
    store().set({ goal: 'gain_muscle' });
    store().set({ birthDate });
    expect(store().goal).toBe('gain_muscle');
  });

  it('só fica completo com o aviso aceito e nunca passa pelo caminho adulto', () => {
    store().set({ birthDate });
    expect(isTeenComplete(store())).toBe(false);
    store().set({ teenNotice: true });
    expect(isTeenComplete(store())).toBe(true);
    store().set({ sex: 'male' });
    expect(isComplete(store())).toBe(false);
  });
});

it('quem fez 18 anos reencontra os próprios dados e o plano', () => {
  const energy = { calories: 2000, proteinG: 150, carbsG: 200, fatG: 65 };
  const habits = { waterMl: 2250, workoutsPerWeek: 2 };
  store().reset();
  store().set({ birthDate: '2000-01-01', sex: 'female' });
  store().resume({ goal: 'care_health', activity: 'active', heightCm: 158, weightKg: 51, saved: { energy, habits } });
  expect(store()).toMatchObject({ goal: 'care_health', activity: 'active', heightCm: 158, weightKg: 51, goalMode: 'plan' });
  store().set({ heightCm: 160, weightKg: 53 });
  expect(goals()).toEqual({ energy, habits, source: 'plan' });
});
