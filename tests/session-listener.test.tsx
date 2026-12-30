import { renderHook } from '@testing-library/react-native';

import { useSessionListener } from '@/features/auth/hooks/useSessionListener';
import { authService } from '@/features/auth/services/authService';
import { useSessionStore } from '@/features/auth/sessionStore';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';

jest.mock('@/features/auth/services/authService', () => ({ authService: { onChange: jest.fn(() => jest.fn()) } }));

const store = () => useOnboardingStore.getState();
const enter = async (email: string) => {
  await renderHook(() => useSessionListener());
  jest.mocked(authService.onChange).mock.calls.at(-1)![0]({ user: { id: 'u1', email } } as never);
};

beforeEach(() => {
  useSessionStore.setState({ ready: true, session: null });
  store().reset();
  store().set({ email: 'caio@example.com', birthDate: '2011-01-01', teenNotice: true });
});

it('mantém o rascunho do cadastro para a mesma conta', async () => {
  await enter('caio@example.com');
  expect(store()).toMatchObject({ birthDate: '2011-01-01', teenNotice: true });
});

it('não leva o aceite do aviso para outra conta', async () => {
  await enter('davi@example.com');
  expect(store()).toMatchObject({ birthDate: null, teenNotice: false });
});
