import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '@/features/auth/sessionStore';
import { GoalsCard } from '@/features/profile/components/GoalsCard';
import { preferencesService, type Preferences } from '@/features/profile/services/preferencesService';
import { AppError } from '@/lib/errors';

import PreferencesScreen from '../app/perfil/preferencias';
import { renderScreen } from './helpers';

jest.mock('@/features/profile/services/preferencesService', () => ({ preferencesService: { get: jest.fn(), update: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true } }));

const service = jest.mocked(preferencesService);
const saved: Preferences = { showCalories: true, reduceMotion: false, buddyTips: true, dietary: ['vegan'] };

beforeEach(() => {
  jest.resetAllMocks();
  service.get.mockResolvedValue(saved);
  service.update.mockResolvedValue();
  useSessionStore.setState({ ready: true, session: { user: { id: 'u1', email: 'ana@example.com' } } as never });
});

const calories = () => screen.findByRole('switch', { name: /Mostrar calorias/ });

it('grava a mudança e mostra o novo estado antes da resposta', async () => {
  let finish = () => {};
  service.update.mockReturnValue(new Promise<void>((resolve) => { finish = resolve; }));
  await renderScreen(<PreferencesScreen />);
  expect(await calories()).toBeChecked();
  await fireEvent.press(await calories());
  await waitFor(async () => expect(await calories()).not.toBeChecked());
  expect(service.update).toHaveBeenCalledWith('u1', { showCalories: false });
  await act(async () => finish());
  expect(await calories()).not.toBeChecked();
});

it('quando falha, volta ao valor salvo e mostra o erro', async () => {
  service.update.mockRejectedValue(new AppError('network'));
  await renderScreen(<PreferencesScreen />);
  await fireEvent.press(await calories());
  expect(await screen.findByText(/Não deu para salvar/)).toBeTruthy();
  expect(await calories()).toBeChecked();
});

it('a falha de uma mudança não desfaz a outra', async () => {
  service.update.mockRejectedValueOnce(new AppError('unknown')).mockResolvedValueOnce();
  await renderScreen(<PreferencesScreen />);
  await fireEvent.press(await calories());
  await fireEvent.press(screen.getByRole('switch', { name: /Menos animações/ }));
  await waitFor(() => expect(service.update).toHaveBeenCalledTimes(2));
  await waitFor(async () => expect(await calories()).toBeChecked());
  expect(screen.getByRole('switch', { name: /Menos animações/ })).toBeChecked();
});

it('soma e tira preferências alimentares', async () => {
  await renderScreen(<PreferencesScreen />);
  expect(await screen.findByRole('checkbox', { name: 'Vegana' })).toBeChecked();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Sem glúten' }));
  await waitFor(() => expect(service.update).toHaveBeenLastCalledWith('u1', { dietary: ['vegan', 'gluten_free'] }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Vegana' }));
  await waitFor(() => expect(service.update).toHaveBeenLastCalledWith('u1', { dietary: ['gluten_free'] }));
});

it('carrega, falha e tenta de novo sem mostrar o padrão como escolha', async () => {
  service.get.mockRejectedValueOnce(new AppError('network'));
  await renderScreen(<PreferencesScreen />);
  await screen.findByRole('button', { name: 'Tentar de novo' });
  expect(screen.queryByRole('switch')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(await calories()).toBeChecked();
});

describe('cartão de metas', () => {
  const card = <GoalsCard habits={{ waterMl: 2000, workoutsPerWeek: 3 }} energy={{ calories: 2100, proteinG: 120, carbsG: 250, fatG: 65 }} estimated />;

  it('mostra as calorias por padrão', async () => {
    await renderScreen(card);
    expect(await screen.findByText('2.100 kcal')).toBeTruthy();
  });

  it('avisa que as metas são estimadas', async () => {
    await renderScreen(card);
    expect(await screen.findByText('Metas estimadas. O correto é confirmar com um nutricionista.')).toBeTruthy();
  });

  it('não mostra calorias se a preferência não puder ser lida', async () => {
    service.get.mockRejectedValue(new Error('sem rede'));
    await renderScreen(card);
    await act(async () => {});
    expect(screen.queryByText(/kcal/)).toBeNull();
    expect(screen.getByText('120 g')).toBeTruthy();
  });

  it('esconde só as calorias, inclusive enquanto a preferência carrega', async () => {
    let finish = (_: Preferences) => {};
    service.get.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await renderScreen(card);
    expect(screen.queryByText(/kcal/)).toBeNull();
    await act(async () => finish({ ...saved, showCalories: false }));
    expect(screen.queryByText(/kcal/)).toBeNull();
    expect(screen.getByText('120 g')).toBeTruthy();
    expect(screen.getByText(/2 L de água por dia/)).toBeTruthy();
  });
});
