import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useSessionStore } from '@/features/auth/sessionStore';
import { goalSetOf, useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { preferencesService } from '@/features/profile/services/preferencesService';
import { profileService, type SavedGoals } from '@/features/profile/services/profileService';

import Home from '../app/(tabs)/inicio';
import AboutYou from '../app/onboarding/index';
import BodyStep from '../app/onboarding/medidas';
import GoalStep from '../app/onboarding/objetivo';
import PersonalData from '../app/perfil/dados';
import PersonalGoals from '../app/perfil/metas';
import ChangeGoal from '../app/perfil/objetivo';
import { renderScreen } from './helpers';

jest.mock('@/features/auth/services/authService', () => ({ authService: {} }));
jest.mock('@/features/mascots/services/mascotService', () => ({ mascotService: { list: jest.fn().mockResolvedValue([]) } }));
jest.mock('@/features/profile/services/profileService', () => ({
  profileService: { getProfile: jest.fn(), getGoals: jest.fn(), saveGoals: jest.fn() },
}));
jest.mock('@/features/profile/services/preferencesService', () => ({ preferencesService: { get: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() }, Redirect: () => null }));

const service = jest.mocked(profileService);
const preferences = { showCalories: true, reduceMotion: false, buddyTips: true, dietary: [] };
const birthDate = `${new Date().getFullYear() - 15}-01-01`;
const store = () => useOnboardingStore.getState();
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);

const habits = { waterMl: 1750, workoutsPerWeek: 4 };
const energy = { calories: 2000, proteinG: 150, carbsG: 200, fatG: 65 };
const noPlan: SavedGoals = { habits, energy: null, source: 'suggested', professionalConfirmed: false, weightKg: null };
const withPlan: SavedGoals = { habits, energy, source: 'plan', professionalConfirmed: true, weightKg: 52 };
/** Gravadas antes de a confirmação do profissional existir. */
const oldPlan: SavedGoals = { ...withPlan, professionalConfirmed: false };

beforeEach(() => {
  jest.clearAllMocks();
  store().reset();
  useSessionStore.setState({ ready: true, session: null });
});

function signIn(saved: SavedGoals, profile: { birthDate?: string; sex?: 'female' | 'male'; heightCm?: number; genderIdentity?: string } = {}) {
  useSessionStore.setState({ ready: true, session: { user: { id: 'u1' } } as never });
  service.getProfile.mockResolvedValue({
    id: 'u1', displayName: 'Caio', genderIdentity: null, birthDate, sex: null, heightCm: null, activity: 'moderate',
    goal: 'build_habits', onboarded: true, createdAt: '2026-01-01T00:00:00Z', ...profile,
  });
  service.getGoals.mockResolvedValue(saved);
  service.saveGoals.mockResolvedValue();
  jest.mocked(preferencesService).get.mockResolvedValue(preferences);
}
const saved = () => service.saveGoals.mock.calls[0]?.[0];

describe('onboarding dos 13 aos 17', () => {
  it('pergunta o sexo, que é opcional, e segue adiante', async () => {
    store().set({ birthDate, teenNotice: true });
    await renderScreen(<AboutYou />);
    await press('Continuar');
    expect(screen.getByText('Escolha uma opção para continuar.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Prefiro não informar' }));
    await press('Continuar');
    expect(router.push).toHaveBeenCalledWith('/onboarding/objetivo');
  });

  it('oferece todos os objetivos, menos emagrecer', async () => {
    store().set({ birthDate });
    await renderScreen(<GoalStep />);
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.queryByText('Perder peso com calma')).toBeNull();
  });

  it('altura e peso são opcionais', async () => {
    store().set({ birthDate });
    await renderScreen(<BodyStep />);
    expect(screen.queryByText('Peso')).toBeNull();
    expect(store().shareBody).toBe(false);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Quero informar minha altura e meu peso (opcional)' }));
    expect(screen.getByText('Peso')).toBeTruthy();
    expect(screen.getByText('Altura')).toBeTruthy();
    expect(store().shareBody).toBe(true);
  });
});

it('adulto começa informando altura e peso e pode desmarcar', async () => {
  store().set({ birthDate: '1999-03-14' });
  await renderScreen(<BodyStep />);
  expect(screen.getByText('Peso')).toBeTruthy();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Quero informar minha altura e meu peso (opcional)' }));
  expect(screen.queryByText('Peso')).toBeNull();
  expect(store().shareBody).toBe(false);
});

it('quem fez 18 anos completa os dados e reencontra o plano', async () => {
  signIn(withPlan, { birthDate: '2000-03-14', heightCm: 158, genderIdentity: 'Não binário' });
  jest.mocked(preferencesService).get.mockResolvedValue({ ...preferences, dietary: ['gluten_free'] });
  await renderScreen(<AboutYou />);
  expect(await screen.findByText(/Você já tem 18 anos/)).toBeTruthy();
  await waitFor(() => expect(screen.getByLabelText('Data de nascimento').props.value).toBe('14/03/2000'));
  expect(screen.getByLabelText('Data de nascimento').props.editable).toBe(false);
  await fireEvent.press(screen.getByRole('radio', { name: 'Feminino' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
  await press('Continuar');
  expect(store()).toMatchObject({ heightCm: 158, weightKg: 52, goal: 'build_habits', shareBody: true });
  // O onboarding regrava estes campos: vazios, apagariam o que a pessoa já tinha salvo.
  expect(store()).toMatchObject({ genderIdentity: 'Não binário', dietary: ['gluten_free'] });
  expect(goalSetOf(store())).toEqual({ habits, energy, source: 'plan', professionalConfirmed: false });
});

it('quem não informou o corpo antes dos 18 não recebe medidas inventadas', async () => {
  signIn({ ...withPlan, weightKg: null }, { birthDate: '2000-03-14' });
  await renderScreen(<AboutYou />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
  await fireEvent.press(screen.getByRole('radio', { name: 'Feminino' }));
  await press('Continuar');
  expect(store().shareBody).toBe(false);
});

it('quem fez 18 anos não avança sem os dados que já tinha', async () => {
  signIn(withPlan, { birthDate: '2000-03-14' });
  service.getGoals.mockRejectedValueOnce(new Error('falhou'));
  await renderScreen(<AboutYou />);
  const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
  await fireEvent.press(screen.getByRole('radio', { name: 'Feminino' }));
  await press('Continuar');
  expect(router.push).not.toHaveBeenCalled();
  await fireEvent.press(retry);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
  await press('Continuar');
  expect(goalSetOf(store())?.energy ?? store().plan).toEqual(energy);
});

describe('dentro do app', () => {
  it('com plano, o início mostra calorias e macros', async () => {
    signIn(withPlan);
    await renderScreen(<Home />);
    expect(await screen.findByText('2.000 kcal')).toBeTruthy();
    expect(screen.getByLabelText('Proteína: 150 gramas')).toBeTruthy();
  });

  it('calorias antigas sem confirmação não aparecem no início do menor', async () => {
    signIn(oldPlan);
    await renderScreen(<Home />);
    expect(await screen.findByText('1,75 L')).toBeTruthy();
    expect(screen.queryByText(/kcal/)).toBeNull();
  });

  it('sem plano, o início mostra só água e treinos', async () => {
    signIn(noPlan);
    await renderScreen(<Home />);
    expect(await screen.findByText('1,75 L')).toBeTruthy();
    expect(screen.queryByText(/kcal/)).toBeNull();
  });

  it('os dados físicos mostram o peso informado', async () => {
    signIn(withPlan);
    await renderScreen(<PersonalData />);
    expect(await screen.findByDisplayValue('52,0')).toBeTruthy();
  });

  it('não deixa trocar para emagrecer', async () => {
    signIn(noPlan);
    await renderScreen(<ChangeGoal />);
    await waitFor(() => expect(screen.queryByText('Perder peso com calma')).toBeNull());
    expect(screen.getByText('Cuidar da saúde')).toBeTruthy();
  });
});

describe('metas pessoais', () => {
  it('menor ajusta só a água', async () => {
    signIn(noPlan);
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Aumentar Água' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({ habits: { waterMl: 2000, workoutsPerWeek: 4 }, energy: null, source: 'manual', professionalConfirmed: false }));
  });

  it('menor vê a recomendação do nutricionista ao informar calorias', async () => {
    signIn(noPlan);
    await renderScreen(<PersonalGoals />);
    const advice = /Recomendamos verificar com um nutricionista quantas calorias/;
    expect(await screen.findByText('Água')).toBeTruthy();
    expect(screen.queryByText(advice)).toBeNull();
    await press('Adicionar meu plano');
    expect(screen.getByText(advice)).toBeTruthy();
    expect(screen.getByLabelText('Energia em kcal')).toBeTruthy();
  });

  it('menor com calorias antigas sem confirmação vê e salva só água e treinos', async () => {
    signIn(oldPlan);
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Aumentar Água' }));
    expect(screen.queryByText('Energia')).toBeNull();
    expect(screen.queryByText(/Metas do seu plano/)).toBeNull();
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({
      habits: { waterMl: 2000, workoutsPerWeek: 4 }, energy: null, source: 'manual', professionalConfirmed: false,
    }));
  });

  it.each([[true, 1], [false, 0]])('falas dos buddies: %s', async (buddyTips, count) => {
    signIn(noPlan);
    jest.mocked(preferencesService).get.mockResolvedValue({ ...preferences, buddyTips });
    await renderScreen(<PersonalGoals />);
    expect(await screen.findByText('Água')).toBeTruthy();
    await waitFor(() => expect(screen.queryAllByText(/Meta boa é a que cabe na sua vida/)).toHaveLength(count));
  });

  it('menor adiciona o próprio plano confirmado', async () => {
    signIn(noPlan);
    await renderScreen(<PersonalGoals />);
    expect(await screen.findByText('Água')).toBeTruthy();
    expect(screen.queryByText('Recalcular com meus dados')).toBeNull();
    expect(screen.getByText(/Para uma estimativa, informe sexo biológico/)).toBeTruthy();
    await press('Adicionar meu plano');
    await type('Energia em kcal', '2000');
    await type('Proteína em g', '150');
    await type('Carboidratos em g', '200');
    await type('Gorduras em g', '65');
    expect(screen.getByRole('button', { name: 'Salvar metas' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Um nutricionista ou médico definiu este plano comigo' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({ habits, energy, source: 'plan', professionalConfirmed: true }));
  });

  it('com as medidas, menor calcula a estimativa e salva sem confirmação', async () => {
    signIn({ ...noPlan, weightKg: 45 }, { sex: 'female', heightCm: 155 });
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Recalcular com meus dados' }));
    expect(screen.getByText('Este valor é uma estimativa')).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: /nutricionista ou médico/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar Água' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toMatchObject({ source: 'suggested', professionalConfirmed: false, habits: { waterMl: 2000 } }));
  });

  it('se o mínimo subiu com o crescimento, explica e deixa recalcular', async () => {
    signIn({ ...noPlan, energy, source: 'suggested', weightKg: 60 }, { sex: 'male', heightCm: 170 });
    await renderScreen(<PersonalGoals />);
    expect(await screen.findByText(/Com seus dados atuais, o mínimo é/)).toBeTruthy();
    await press('Recalcular com meus dados');
    expect(screen.queryByText(/Com seus dados atuais, o mínimo é/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Salvar metas' })).toBeEnabled();
  });

  it('mudar as calorias de um plano já confirmado pede nova confirmação; mudar a água, não', async () => {
    signIn(withPlan);
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Aumentar Água' }));
    expect(screen.getByRole('button', { name: 'Salvar metas' })).toBeEnabled();
    await type('Energia em kcal', '1300');
    expect(screen.getByRole('button', { name: 'Salvar metas' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Um nutricionista ou médico definiu este plano comigo' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toMatchObject({ energy: { calories: 1300 }, professionalConfirmed: true }));
  });

  it('menor pode voltar a acompanhar só água e treinos', async () => {
    signIn(withPlan);
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Acompanhar só água e treinos' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({ habits, energy: null, source: 'manual', professionalConfirmed: false }));
  });

  const adult = { birthDate: '1999-03-14', sex: 'female', heightCm: 165 } as const;

  it('adulto que edita o próprio plano mantém a origem', async () => {
    signIn(withPlan, adult);
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Aumentar Proteína' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({ habits, energy: { ...energy, proteinG: 152 }, source: 'plan', professionalConfirmed: false }));
  });

  it('adulto recalcula com os próprios dados', async () => {
    signIn(withPlan, adult);
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Recalcular com meus dados' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()?.source).toBe('suggested'));
    expect(screen.queryByText('Acompanhar só água e treinos')).toBeNull();
  });

  it('adulto com estimativa pode trocar pelo plano de um profissional, abaixo do piso da estimativa', async () => {
    signIn({ ...withPlan, source: 'suggested', weightKg: 80 }, adult);
    await renderScreen(<PersonalGoals />);
    expect(await screen.findByRole('button', { name: 'Adicionar meu plano' })).toBeTruthy();
    await press('Adicionar meu plano');
    expect(screen.getByRole('button', { name: 'Salvar metas' })).toBeDisabled();
    await type('Energia em kcal', '1300');
    await type('Proteína em g', '150');
    await type('Carboidratos em g', '200');
    await type('Gorduras em g', '65');
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({ habits, energy: { ...energy, calories: 1300 }, source: 'plan', professionalConfirmed: false }));
  });

  it('recalcular troca o que estava sendo digitado', async () => {
    signIn(withPlan, adult);
    await renderScreen(<PersonalGoals />);
    const field = await screen.findByLabelText('Energia em kcal');
    await fireEvent.changeText(field, '');
    await press('Recalcular com meus dados');
    const shown = screen.getByLabelText('Energia em kcal').props.value;
    expect(shown).not.toBe('');
    await fireEvent(screen.getByLabelText('Energia em kcal'), 'blur');
    await press('Salvar metas');
    await waitFor(() => expect(saved()?.energy?.calories).toBe(Number(shown.replace('.', ''))));
  });
});
