import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { authService } from '@/features/auth/services/authService';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { AppError } from '@/lib/errors';

import AboutYou from '../app/onboarding/index';
import { renderScreen } from './helpers';

jest.mock('@/features/profile/services/preferencesService', () => ({ preferencesService: { get: jest.fn() } }));
jest.mock('@/features/auth/services/authService', () => ({ authService: { signOut: jest.fn() } }));
jest.mock('@/features/profile/services/profileService', () => ({ profileService: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const service = jest.mocked(authService);
beforeEach(() => {
  jest.clearAllMocks();
  useOnboardingStore.getState().reset();
});

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

it('traz preenchida a data informada no cadastro', async () => {
  useOnboardingStore.getState().set({ birthDate: '1999-03-14' });
  await renderScreen(<AboutYou />);
  expect(screen.getByLabelText('Data de nascimento').props.value).toBe('14/03/1999');
});

it('permite sair da conta depois de confirmar', async () => {
  service.signOut.mockResolvedValue();
  await renderScreen(<AboutYou />);
  await press('Sair da conta');
  expect(service.signOut).not.toHaveBeenCalled();
  await press('Sair');
  await waitFor(() => expect(service.signOut).toHaveBeenCalledTimes(1));
});

it('mostra o erro quando a saída falha', async () => {
  service.signOut.mockRejectedValue(new AppError('unknown'));
  await renderScreen(<AboutYou />);
  await press('Sair da conta');
  await press('Sair');
  expect(await screen.findByText('Algo não saiu como esperado. Tente de novo daqui a pouco.')).toBeTruthy();
});

it('adulto precisa responder o sexo, e pode preferir não informar', async () => {
  useOnboardingStore.getState().set({ birthDate: '1999-03-14' });
  await renderScreen(<AboutYou />);
  await press('Continuar');
  expect(screen.getByText('Escolha uma opção para continuar.')).toBeTruthy();
  expect(router.push).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('radio', { name: 'Prefiro não informar' }));
  await press('Continuar');
  expect(router.push).toHaveBeenCalledWith('/onboarding/objetivo');
  expect(useOnboardingStore.getState()).toMatchObject({ sex: null, sexUndisclosed: true });
});

describe('aviso para menores de 18 anos', () => {
  const birthDate = `${new Date().getFullYear() - 15}-01-01`;
  const notice = () => screen.queryByRole('checkbox', { name: /meu responsável está de acordo/ });

  it('sem o aceite, mostra o aviso e não avança', async () => {
    useOnboardingStore.getState().set({ birthDate });
    await renderScreen(<AboutYou />);
    await press('Continuar');
    expect(screen.getByText('Para continuar, leia o aviso e confirme com seu responsável.')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
    await fireEvent.press(notice()!);
    await fireEvent.press(screen.getByRole('radio', { name: 'Prefiro não informar' }));
    await press('Continuar');
    expect(router.push).toHaveBeenCalledWith('/onboarding/objetivo');
    expect(useOnboardingStore.getState().teenNotice).toBe(true);
  });

  it('não repete o aviso de quem aceitou no cadastro', async () => {
    useOnboardingStore.getState().set({ birthDate, teenNotice: true });
    await renderScreen(<AboutYou />);
    expect(notice()).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Feminino' }));
    await press('Continuar');
    expect(router.push).toHaveBeenCalledWith('/onboarding/objetivo');
  });

  it('aparece ao corrigir a data de adulto para menor', async () => {
    useOnboardingStore.getState().set({ birthDate: '1999-03-14' });
    await renderScreen(<AboutYou />);
    expect(notice()).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Data de nascimento'), birthDate.split('-').reverse().join(''));
    expect(notice()).toBeTruthy();
  });
});
