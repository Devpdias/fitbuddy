import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { authService } from '@/features/auth/services/authService';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { AppError } from '@/lib/errors';

import AboutYou from '../app/onboarding/index';
import { renderScreen } from './helpers';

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
