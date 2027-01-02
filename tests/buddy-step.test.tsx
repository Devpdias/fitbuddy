import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '@/features/auth/sessionStore';
import type { MascotId } from '@/features/mascots/registry';
import { mascotService, type MascotInfo } from '@/features/mascots/services/mascotService';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { onboardingService } from '@/features/onboarding/services/onboardingService';

import BuddyStep from '../app/onboarding/buddy';
import { renderScreen } from './helpers';

jest.mock('@/features/profile/services/profileService', () => ({ profileService: {} }));
jest.mock('@/features/profile/services/preferencesService', () => ({ preferencesService: { get: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, Redirect: () => null }));
jest.mock('@/features/mascots/services/mascotService', () => ({ mascotService: { list: jest.fn() } }));
jest.mock('@/features/onboarding/services/onboardingService', () => ({ onboardingService: { complete: jest.fn() } }));

const complete = jest.mocked(onboardingService.complete);
const mascot = (id: MascotId, name: string, primary: boolean): MascotInfo => ({
  id, name, primary, role: 'Parceiro', description: 'Vai com você.', unlockLevel: null, unlocked: true,
});
const list = (primary: MascotId | null) =>
  jest.mocked(mascotService.list).mockResolvedValue([mascot('miau', 'Miau', primary === 'miau'), mascot('pipo', 'Pipo', primary === 'pipo')]);

beforeEach(() => {
  complete.mockReset().mockResolvedValue();
  useSessionStore.setState({ ready: true, session: { user: { id: 'u1' } } as never });
  useOnboardingStore.getState().reset();
  useOnboardingStore.getState().set({
    birthDate: '1999-03-14', sex: 'male', goal: 'maintain', heightCm: 176, weightKg: 70, activity: 'moderate', goalMode: 'estimate',
  });
});

const finish = async () => {
  const button = await screen.findByRole('button', { name: 'Vamos juntos!' });
  await waitFor(() => expect(button).toBeEnabled());
  await fireEvent.press(button);
  await waitFor(() => expect(complete).toHaveBeenCalledTimes(1));
  return complete.mock.calls[0]?.[1];
};

it('quem refaz o onboarding mantém o buddy que já tinha', async () => {
  list('pipo');
  await renderScreen(<BuddyStep />);
  expect(await finish()).toBe('pipo');
});

it('quem está começando vai com o Miau', async () => {
  list(null);
  await renderScreen(<BuddyStep />);
  expect(await finish()).toBe('miau');
});
