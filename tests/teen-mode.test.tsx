import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useSessionStore } from '@/features/auth/sessionStore';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { profileService } from '@/features/profile/services/profileService';

import Home from '../app/(tabs)/inicio';
import AboutYou from '../app/onboarding/index';
import BodyStep from '../app/onboarding/medidas';
import GoalsStep from '../app/onboarding/metas';
import GoalStep from '../app/onboarding/objetivo';
import PersonalGoals from '../app/perfil/metas';
import ChangeGoal from '../app/perfil/objetivo';
import { renderScreen } from './helpers';

jest.mock('@/features/auth/services/authService', () => ({ authService: {} }));
jest.mock('@/features/mascots/services/mascotService', () => ({ mascotService: { list: jest.fn().mockResolvedValue([]) } }));
jest.mock('@/features/profile/services/profileService', () => ({
  profileService: { getProfile: jest.fn(), getGoals: jest.fn(), saveHabitGoals: jest.fn() },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() }, Redirect: () => null }));

const service = jest.mocked(profileService);
const year = new Date().getFullYear();
const birthDate = `${year - 15}-01-01`;
const store = () => useOnboardingStore.getState();
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  store().reset();
  useSessionStore.setState({ ready: true, session: null });
});

function signIn(birth = birthDate) {
  useSessionStore.setState({ ready: true, session: { user: { id: 'u1' } } as never });
  service.getProfile.mockResolvedValue({
    id: 'u1', displayName: 'Caio', birthDate: birth, sex: null, heightCm: null, activity: 'moderate',
    goal: 'build_habits', onboarded: true, createdAt: '2026-01-01T00:00:00Z',
  });
  service.getGoals.mockResolvedValue({ kind: 'teen', goals: { waterMl: 1750, workoutsPerWeek: 4 } });
}

describe('onboarding', () => {
  it('não pergunta o sexo e segue adiante', async () => {
    store().set({ birthDate });
    await renderScreen(<AboutYou />);
    expect(screen.queryByText('Sexo biológico')).toBeNull();
    await press('Continuar');
    expect(router.push).toHaveBeenCalledWith('/onboarding/objetivo');
  });

  it('não oferece objetivos de peso', async () => {
    store().set({ birthDate });
    await renderScreen(<GoalStep />);
    expect(screen.getByText('Criar hábitos melhores')).toBeTruthy();
    expect(screen.queryByText('Perder peso com calma')).toBeNull();
  });

  it('não pede altura nem peso', async () => {
    store().set({ birthDate });
    await renderScreen(<BodyStep />);
    expect(screen.getByText('Quanto você se movimenta?')).toBeTruthy();
    expect(screen.queryByText('Peso')).toBeNull();
    expect(screen.queryByText('Altura')).toBeNull();
  });

  it('sugere metas sem calorias', async () => {
    store().set({ birthDate });
    store().set({ goal: 'build_habits', activity: 'moderate' });
    await renderScreen(<GoalsStep />);
    expect(screen.getByText('Água')).toBeTruthy();
    expect(screen.queryByText('Energia')).toBeNull();
    expect(screen.queryByText('Proteína')).toBeNull();
  });

  it('explica a volta ao onboarding para quem fez 18 anos', async () => {
    signIn('2000-03-14');
    await renderScreen(<AboutYou />);
    expect(await screen.findByText(/Você já tem 18 anos/)).toBeTruthy();
    await waitFor(() => expect(screen.getByLabelText('Data de nascimento').props.value).toBe('14/03/2000'));
    expect(screen.getByText('Sexo biológico')).toBeTruthy();
  });
});

describe('dentro do app', () => {
  it('o início mostra água e treinos, sem calorias', async () => {
    signIn();
    await renderScreen(<Home />);
    expect(await screen.findByText('1,75 L')).toBeTruthy();
    expect(screen.queryByText(/kcal/)).toBeNull();
  });

  it('ajusta e salva as metas de hábito', async () => {
    signIn();
    service.saveHabitGoals.mockResolvedValue();
    await renderScreen(<PersonalGoals />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Aumentar Água' }));
    expect(screen.queryByText('Energia')).toBeNull();
    await press('Salvar metas');
    await waitFor(() => expect(service.saveHabitGoals.mock.calls[0]?.[0]).toEqual({ waterMl: 2000, workoutsPerWeek: 4 }));
  });

  it('não deixa trocar para um objetivo de peso', async () => {
    signIn();
    await renderScreen(<ChangeGoal />);
    await waitFor(() => expect(screen.queryByText('Perder peso com calma')).toBeNull());
    expect(screen.getByText('Cuidar da saúde')).toBeTruthy();
  });
});
