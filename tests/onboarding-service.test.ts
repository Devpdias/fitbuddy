import * as onboardingStore from '@/features/onboarding/onboardingStore';
import { onboardingService } from '@/features/onboarding/services/onboardingService';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('expo-localization', () => ({ getCalendars: () => [{ timeZone: 'America/Sao_Paulo' }] }));

const rpc = jest.mocked(supabase.rpc);
const store = () => onboardingStore.useOnboardingStore.getState();
const birthDate = `${new Date().getFullYear() - 15}-01-01`;
const sent = async () => {
  await onboardingService.complete(store() as never, 'miau');
  expect(rpc.mock.calls[0]?.[0]).toBe('complete_onboarding');
  return rpc.mock.calls[0]?.[1];
};

beforeEach(() => {
  jest.clearAllMocks();
  rpc.mockResolvedValue({ error: null } as never);
  store().reset();
});

describe('dos 13 aos 17', () => {
  beforeEach(() => {
    store().set({ birthDate, teenNotice: true });
    store().set({ goal: 'maintain', activity: 'moderate', goalMode: 'none' });
  });

  it('sem informar o corpo nem o plano, nada é inventado', async () => {
    expect(await sent()).toMatchObject({
      p_sex: null, p_height_cm: null, p_weight_kg: null,
      p_calories_kcal: null, p_protein_g: null, p_carbs_g: null, p_fat_g: null,
      p_water_ml: 1750, p_workouts_per_week: 4, p_goals_source: 'suggested', p_teen_notice_version: 'rascunho-2026-12',
    });
  });

  it('envia altura, peso e plano quando a pessoa informa', async () => {
    store().set({ shareBody: true, heightCm: 160, weightKg: 52 });
    // Hoje o rascunho recusa o plano, porque o piso de calorias ainda não existe.
    jest.spyOn(onboardingStore, 'goalSetOf').mockReturnValueOnce({
      habits: { waterMl: 2000, workoutsPerWeek: 3 },
      energy: { calories: 2000, proteinG: 150, carbsG: 200, fatG: 65 },
      source: 'plan', professionalConfirmed: true,
    });
    expect(await sent()).toMatchObject({
      p_sex: null, p_height_cm: 160, p_weight_kg: 52,
      p_calories_kcal: 2000, p_protein_g: 150, p_carbs_g: 200, p_fat_g: 65,
      p_water_ml: 2000, p_workouts_per_week: 3, p_goals_source: 'plan',
    });
  });
});

it('adulto envia os dados do corpo e a estimativa, sem o aviso de menores', async () => {
  store().set({ birthDate: '1999-03-14', sex: 'male', goal: 'maintain', heightCm: 176, weightKg: 70, shareBody: true, activity: 'moderate', goalMode: 'estimate' });
  const params = await sent();
  expect(params).toMatchObject({ p_sex: 'male', p_height_cm: 176, p_weight_kg: 70, p_protein_g: 112, p_goals_source: 'suggested' });
  expect(params).not.toHaveProperty('p_teen_notice_version', expect.anything());
});

describe('com as metas já prontas', () => {
  const plan = {
    habits: { waterMl: 2000, workoutsPerWeek: 3 },
    energy: { calories: 2000, proteinG: 150, carbsG: 200, fatG: 65 },
    source: 'plan' as const,
  };
  beforeEach(() => store().set({ goal: 'maintain', activity: 'moderate', shareBody: false }));
  afterEach(() => jest.restoreAllMocks());

  it.each([true, false])('repassa a confirmação do profissional: %s', async (professionalConfirmed) => {
    jest.spyOn(onboardingStore, 'goalSetOf').mockReturnValue({ ...plan, professionalConfirmed });
    store().set({ birthDate, teenNotice: true });
    expect(await sent()).toMatchObject({ p_professional_confirmed: professionalConfirmed });
  });

  it('adulto com plano próprio pode não informar sexo, altura nem peso', async () => {
    jest.spyOn(onboardingStore, 'goalSetOf').mockReturnValue({ ...plan, professionalConfirmed: false });
    store().set({ birthDate: '1999-03-14', sex: null, shareBody: false });
    expect(await sent()).toMatchObject({ p_sex: null, p_height_cm: null, p_weight_kg: null, p_goals_source: 'plan' });
  });

  it.each([
    [{ code: '22023', message: 'birth_date_locked' }, 'birth_date_locked'],
    [{ code: '22023', message: 'professional_plan_required' }, 'professional_plan_required'],
    [{ code: '', message: 'TypeError: Network request failed' }, 'network'],
  ])('traduz a falha %j', async (error, code) => {
    jest.spyOn(onboardingStore, 'goalSetOf').mockReturnValue({ ...plan, professionalConfirmed: false });
    store().set({ birthDate: '1999-03-14' });
    rpc.mockResolvedValue({ error } as never);
    await expect(onboardingService.complete(store() as never, 'miau')).rejects.toMatchObject({ code });
  });
});

it('não envia um plano pela metade', async () => {
  store().set({ birthDate, teenNotice: true });
  store().set({ goal: 'maintain', activity: 'moderate', goalMode: 'plan' });
  await expect(onboardingService.complete(store() as never, 'miau')).rejects.toMatchObject({ code: 'invalid_data' });
  expect(rpc).not.toHaveBeenCalled();
});
