import { goalsOf, habitGoalsOf, isComplete, isTeenComplete, useOnboardingStore } from './onboardingStore';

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

describe('adolescente', () => {
  const birthDate = `${new Date().getFullYear() - 15}-01-01`;
  const teen = () => {
    const draft = store();
    if (!isTeenComplete(draft)) throw new Error('incompleto');
    return draft;
  };

  it('descarta sexo e objetivo de peso ao informar a idade', () => {
    store().set({ goal: 'lose_weight' });
    store().set({ birthDate });
    expect(store()).toMatchObject({ sex: null, goal: null });
  });

  it('fica completo sem sexo e nunca passa pelo caminho adulto', () => {
    store().set({ birthDate });
    store().set({ goal: 'build_habits' });
    expect(isTeenComplete(store())).toBe(true);
    store().set({ sex: 'male' });
    expect(isComplete(store())).toBe(false);
  });

  it('sugere só água e treinos, e respeita o ajuste', () => {
    store().set({ birthDate });
    store().set({ goal: 'care_health' });
    expect(habitGoalsOf(teen())).toEqual({ waterMl: 1750, workoutsPerWeek: 4 });
    store().setHabits({ waterMl: 2000, workoutsPerWeek: 3 });
    expect(habitGoalsOf(teen())).toEqual({ waterMl: 2000, workoutsPerWeek: 3 });
  });
});
