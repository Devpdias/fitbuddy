import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useSessionStore } from '@/features/auth/sessionStore';
import { goalSetOf, useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { profileService, type SavedGoals } from '@/features/profile/services/profileService';

import Home from '../app/(tabs)/inicio';
import AboutYou from '../app/onboarding/index';
import BodyStep from '../app/onboarding/medidas';
import GoalStep from '../app/onboarding/objetivo';
import ProfileScreen from '../app/perfil/index';
import PersonalGoals from '../app/perfil/metas';
import ChangeGoal from '../app/perfil/objetivo';
import { renderScreen } from './helpers';

jest.mock('@/features/auth/services/authService', () => ({ authService: {} }));
jest.mock('@/features/mascots/services/mascotService', () => ({ mascotService: { list: jest.fn().mockResolvedValue([]) } }));
jest.mock('@/features/profile/services/profileService', () => ({
  profileService: { getProfile: jest.fn(), getGoals: jest.fn(), saveGoals: jest.fn() },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() }, Redirect: () => null }));

const service = jest.mocked(profileService);
const birthDate = `${new Date().getFullYear() - 15}-01-01`;
const store = () => useOnboardingStore.getState();
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);

const habits = { waterMl: 1750, workoutsPerWeek: 4 };
const energy = { calories: 2000, proteinG: 150, carbsG: 200, fatG: 65 };
const noPlan: SavedGoals = { habits, energy: null, source: 'suggested', weightKg: null };
const withPlan: SavedGoals = { habits, energy, source: 'plan', weightKg: 52 };

beforeEach(() => {
  jest.clearAllMocks();
  store().reset();
  useSessionStore.setState({ ready: true, session: null });
});

function signIn(saved: SavedGoals, profile: { birthDate?: string; sex?: 'female'; heightCm?: number } = {}) {
  useSessionStore.setState({ ready: true, session: { user: { id: 'u1' } } as never });
  service.getProfile.mockResolvedValue({
    id: 'u1', displayName: 'Caio', birthDate, sex: null, heightCm: null, activity: 'moderate',
    goal: 'build_habits', onboarded: true, createdAt: '2026-01-01T00:00:00Z', ...profile,
  });
  service.getGoals.mockResolvedValue(saved);
  service.saveGoals.mockResolvedValue();
}
const saved = () => service.saveGoals.mock.calls[0]?.[0];

describe('onboarding dos 13 aos 17', () => {
  it('não pergunta o sexo e segue adiante', async () => {
    store().set({ birthDate, teenNotice: true });
    await renderScreen(<AboutYou />);
    expect(screen.queryByText('Sexo biológico')).toBeNull();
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

it('quem fez 18 anos completa os dados e reencontra o plano', async () => {
  signIn(withPlan, { birthDate: '2000-03-14', heightCm: 158 });
  await renderScreen(<AboutYou />);
  expect(await screen.findByText(/Você já tem 18 anos/)).toBeTruthy();
  await waitFor(() => expect(screen.getByLabelText('Data de nascimento').props.value).toBe('14/03/2000'));
  await fireEvent.press(screen.getByRole('radio', { name: 'Feminino' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
  await press('Continuar');
  expect(store()).toMatchObject({ heightCm: 158, weightKg: 52, goal: 'build_habits' });
  expect(goalSetOf(store())).toEqual({ habits, energy, source: 'plan' });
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

  it('sem plano, o início mostra só água e treinos', async () => {
    signIn(noPlan);
    await renderScreen(<Home />);
    expect(await screen.findByText('1,75 L')).toBeTruthy();
    expect(screen.queryByText(/kcal/)).toBeNull();
  });

  it('o perfil mostra o peso informado', async () => {
    signIn(withPlan);
    await renderScreen(<ProfileScreen />);
    expect(await screen.findByText('52,0 kg')).toBeTruthy();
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
    await waitFor(() => expect(saved()).toEqual({ habits: { waterMl: 2000, workoutsPerWeek: 4 }, energy: null, source: 'manual' }));
  });

  it('menor adiciona o próprio plano, sem estimativa', async () => {
    signIn(noPlan);
    await renderScreen(<PersonalGoals />);
    expect(await screen.findByText('Água')).toBeTruthy();
    expect(screen.queryByText('Recalcular com meus dados')).toBeNull();
    await press('Adicionar meu plano');
    expect(screen.getByRole('button', { name: 'Salvar metas' })).toBeDisabled();
    await type('Energia em kcal', '2000');
    await type('Proteína em g', '150');
    await type('Carboidratos em g', '200');
    await type('Gorduras em g', '65');
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({ habits, energy, source: 'plan' }));
  });

  it('menor pode voltar a acompanhar só água e treinos', async () => {
    signIn(withPlan);
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Acompanhar só água e treinos' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({ habits, energy: null, source: 'manual' }));
  });

  const adult = { birthDate: '1999-03-14', sex: 'female', heightCm: 165 } as const;

  it('adulto que edita o próprio plano mantém a origem', async () => {
    signIn(withPlan, adult);
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Aumentar Proteína' }));
    await press('Salvar metas');
    await waitFor(() => expect(saved()).toEqual({ habits, energy: { ...energy, proteinG: 152 }, source: 'plan' }));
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
    await waitFor(() => expect(saved()).toEqual({ habits, energy: { ...energy, calories: 1300 }, source: 'plan' }));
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
