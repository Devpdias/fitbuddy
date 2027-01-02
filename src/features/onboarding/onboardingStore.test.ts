import { canEstimate, goalSetOf, isComplete, isTeenComplete, useOnboardingStore } from './onboardingStore';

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
  expect(goals()).toEqual({ energy: plan, habits: { waterMl: 2000, workoutsPerWeek: 3 }, source: 'plan', professionalConfirmed: false });
});

it('só fica completo com todos os dados obrigatórios', () => {
  store().set({ sex: null });
  expect(isComplete(store())).toBe(false);
});

describe('adulto que prefere não informar', () => {
  it('recusar o sexo é uma resposta, mas tira a estimativa já escolhida', () => {
    store().set({ sexUndisclosed: true });
    expect(store()).toMatchObject({ sex: null, goalMode: null });
    expect(isComplete(store())).toBe(true);
    expect(canEstimate(store())).toBe(false);
  });

  it('desmarcar altura e peso tira a estimativa, e marcar de novo a libera', () => {
    store().set({ shareBody: false });
    expect(store().goalMode).toBeNull();
    store().set({ goalMode: 'estimate' });
    expect(store().goalMode).toBeNull();
    store().set({ shareBody: true });
    store().set({ goalMode: 'estimate' });
    expect(goals()?.energy?.calories).toBe(2600);
  });

  it('quem volta e informa o sexo recupera a estimativa', () => {
    store().set({ sexUndisclosed: true });
    store().set({ sex: 'male' });
    expect(store().sexUndisclosed).toBe(false);
    expect(canEstimate(store())).toBe(true);
  });

  it('o plano próprio não se perde', () => {
    store().set({ goalMode: 'plan' });
    store().set({ sexUndisclosed: true, shareBody: false });
    expect(store().goalMode).toBe('plan');
  });
});

it('altura e peso vêm marcados só para adultos', () => {
  expect(store().shareBody).toBe(true);
  store().set({ birthDate });
  expect(store().shareBody).toBe(false);
  store().set({ birthDate: '1999-03-14' });
  expect(store().shareBody).toBe(true);
});

describe('dos 13 aos 17', () => {
  const body = { birthDate: '2011-06-15', teenNotice: true, sex: 'male', shareBody: true, heightCm: 170, weightKg: 55 } as const;
  const today = '2027-01-02';
  // O store compara a idade com o dia de hoje; a data fixa deixa a conta igual em qualquer ano.
  beforeEach(() => { jest.useFakeTimers({ now: new Date(`${today}T15:00:00Z`) }); });
  afterEach(() => { jest.useRealTimers(); });

  it('o plano só vale confirmado e a partir do mínimo da pessoa', () => {
    store().set({ ...body, goalMode: 'plan' });
    store().setGoals({ calories: 2550, proteinG: 150, carbsG: 300, fatG: 80, waterMl: 2000, workoutsPerWeek: 3 });
    expect(goals()).toBeNull();
    store().set({ professionalConfirmed: true });
    expect(goals()).toMatchObject({ source: 'plan', professionalConfirmed: true });
    store().setGoals({ calories: 2500, proteinG: 150, carbsG: 300, fatG: 80, waterMl: 2000, workoutsPerWeek: 3 });
    expect(goals()).toBeNull();
    store().set({ professionalConfirmed: true });
    expect(goals()).toBeNull();
    // Sem as medidas não há conta: fica o mínimo geral.
    store().set({ shareBody: false });
    expect(goals()?.energy?.calories).toBe(2500);
  });

  it('a estimativa dispensa a confirmação até alguém mudar as calorias', () => {
    store().set({ ...body, goalMode: 'estimate' });
    const estimate = goals();
    expect(estimate).toMatchObject({ source: 'suggested', professionalConfirmed: false, energy: { calories: 2700 } });
    const draft = { ...estimate!.energy!, ...estimate!.habits };
    store().setGoals({ ...draft, waterMl: 2000 });
    expect(goals()).toMatchObject({ source: 'suggested', habits: { waterMl: 2000 } });
    store().setGoals({ ...draft, calories: 2600 });
    expect(goals()).toBeNull();
    store().set({ professionalConfirmed: true });
    expect(goals()).toMatchObject({ source: 'manual', professionalConfirmed: true });
  });

  it('a confirmação cai quando os números mudam ou a opção passa pela estimativa', () => {
    const plan = { calories: 2700, proteinG: 150, carbsG: 300, fatG: 80, waterMl: 2000, workoutsPerWeek: 3 };
    store().set({ ...body, goalMode: 'plan' });
    store().setGoals(plan);
    store().set({ professionalConfirmed: true });
    store().setGoals({ ...plan, waterMl: 2250 });
    expect(store().professionalConfirmed).toBe(true);
    store().setGoals({ ...plan, calories: 2600 });
    expect(store().professionalConfirmed).toBe(false);
    store().set({ professionalConfirmed: true });
    store().set({ goalMode: 'estimate' });
    expect(store().professionalConfirmed).toBe(false);
    // Desmarcar as medidas derruba a estimativa, e a confirmação dada a ela cai junto.
    store().set({ professionalConfirmed: true });
    store().set({ shareBody: false });
    expect(store()).toMatchObject({ goalMode: null, professionalConfirmed: false });
  });

  it('sem sexo, altura ou peso, não há estimativa', () => {
    store().set({ ...body, shareBody: false });
    expect(canEstimate(store())).toBe(false);
    store().set({ shareBody: true, sexUndisclosed: true });
    expect(canEstimate(store())).toBe(false);
  });

  it('descarta o objetivo de emagrecer e a opção de metas ao informar a idade', () => {
    store().set({ goal: 'lose_weight' });
    store().set({ birthDate });
    expect(store()).toMatchObject({ goal: null, goalMode: null });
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
  store().set({ birthDate: '2000-01-01', sex: 'female', genderIdentity: 'Mulher' });
  store().resume({
    goal: 'care_health', activity: 'active', heightCm: 158, weightKg: 51, genderIdentity: 'Não binário', dietary: ['vegan'], saved: { energy, habits, source: 'plan' },
  });
  // O texto escrito agora vale mais que o salvo.
  expect(store()).toMatchObject({ genderIdentity: 'Mulher', dietary: ['vegan'], shareBody: true });
  expect(store()).toMatchObject({ goal: 'care_health', activity: 'active', heightCm: 158, weightKg: 51, goalMode: 'plan' });
  store().set({ heightCm: 160, weightKg: 53 });
  expect(goals()).toEqual({ energy, habits, source: 'plan', professionalConfirmed: false });
});

it('a estimativa de antes dos 18 não volta como plano próprio', () => {
  store().reset();
  store().set({ birthDate: '2000-01-01', sex: 'female' });
  store().resume({
    goal: 'care_health', activity: 'active', heightCm: 158, weightKg: 51, genderIdentity: null, dietary: [],
    saved: { energy: { calories: 2400, proteinG: 120, carbsG: 300, fatG: 80 }, habits: { waterMl: 2250, workoutsPerWeek: 2 }, source: 'suggested' },
  });
  expect(store().goalMode).toBeNull();
});
