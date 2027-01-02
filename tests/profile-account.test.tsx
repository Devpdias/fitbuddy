import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { authService } from '@/features/auth/services/authService';
import { useSessionStore } from '@/features/auth/sessionStore';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { consentService } from '@/features/profile/services/consentService';
import { AppError } from '@/lib/errors';

import Account from '../app/perfil/conta';
import DeleteAccount from '../app/perfil/excluir';
import Privacy from '../app/perfil/privacidade';
import ChangePassword from '../app/perfil/senha';
import { newClient, renderScreen } from './helpers';

jest.mock('@/features/auth/services/authService', () => ({
  authService: { changePassword: jest.fn(), deleteAccount: jest.fn(), signOut: jest.fn() },
}));
jest.mock('@/features/profile/services/consentService', () => ({ consentService: { list: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true } }));

const auth = jest.mocked(authService);
const consents = jest.mocked(consentService);
const email = 'ana@example.com';

beforeEach(() => {
  jest.clearAllMocks();
  auth.changePassword.mockReset().mockResolvedValue();
  auth.deleteAccount.mockReset().mockResolvedValue();
  consents.list.mockReset().mockResolvedValue([]);
  useSessionStore.setState({ ready: true, session: { user: { id: 'u1', email } } as never });
});

const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

it('conta mostra o e-mail e leva à senha e à exclusão', async () => {
  await renderScreen(<Account />);
  expect(screen.getByText(email)).toBeTruthy();
  await press('Senha: Mudar');
  expect(router.push).toHaveBeenCalledWith('/perfil/senha');
  await press('Quero excluir minha conta');
  expect(router.push).toHaveBeenCalledWith('/perfil/excluir');
});

describe('trocar a senha', () => {
  const fill = async (next = 'miaufeliz27', again = next) => {
    await type('Senha atual', 'miaufeliz26');
    await type('Nova senha', next);
    await type('Repita a nova senha', again);
  };

  it('troca e confirma na tela', async () => {
    await renderScreen(<ChangePassword />);
    await fill();
    await press('Trocar senha');
    expect(await screen.findByText('Senha trocada!')).toBeTruthy();
    expect(screen.getByText(/Os outros vão sair da conta em até 1 hora/)).toBeTruthy();
    expect(auth.changePassword).toHaveBeenCalledWith({ email, current: 'miaufeliz26', next: 'miaufeliz27' });
  });

  it.each([
    ['curta1', 'curta1', 'Use 8 caracteres ou mais.'],
    ['miaufeliz27', 'miaufeliz28', 'As duas senhas precisam ser iguais.'],
    ['miaufeliz26', 'miaufeliz26', 'Essa já é a sua senha atual. Escolha uma diferente.'],
  ])('"%s" e "%s" não são enviadas', async (next, again, message) => {
    await renderScreen(<ChangePassword />);
    await fill(next, again);
    await press('Trocar senha');
    expect(await screen.findByText(message)).toBeTruthy();
    expect(auth.changePassword).not.toHaveBeenCalled();
  });

  it('senha atual errada aparece uma vez, no campo', async () => {
    auth.changePassword.mockRejectedValue(new AppError('wrong_password'));
    await renderScreen(<ChangePassword />);
    await fill();
    await press('Trocar senha');
    expect(await screen.findAllByText('A senha atual não confere. Tente de novo.')).toHaveLength(1);
    expect(screen.queryByText('Senha trocada!')).toBeNull();
  });

  it('outra falha aparece junto do botão', async () => {
    auth.changePassword.mockRejectedValue(new AppError('network'));
    await renderScreen(<ChangePassword />);
    await fill();
    await press('Trocar senha');
    expect(await screen.findByText(/A internet deu uma fugidinha/)).toBeTruthy();
  });
});

describe('excluir a conta', () => {
  const mark = () => fireEvent.press(screen.getByRole('checkbox'));

  it('sem marcar a confirmação, não exclui', async () => {
    await renderScreen(<DeleteAccount />);
    await type('Sua senha', 'miaufeliz26');
    await press('Excluir minha conta');
    expect(await screen.findByText('Marque para confirmar que você quer excluir a conta.')).toBeTruthy();
    expect(auth.deleteAccount).not.toHaveBeenCalled();
  });

  it('com a senha errada, a conta e a sessão continuam', async () => {
    auth.deleteAccount.mockRejectedValue(new AppError('wrong_password'));
    await renderScreen(<DeleteAccount />);
    await type('Sua senha', 'errada123');
    await mark();
    await press('Excluir minha conta');
    expect(await screen.findByText('A senha atual não confere. Tente de novo.')).toBeTruthy();
    expect(useSessionStore.getState().session).not.toBeNull();
  });

  it('exclui uma vez só, encerra a sessão e apaga o rascunho e o cache', async () => {
    useOnboardingStore.getState().set({ email, birthDate: '1999-03-14' });
    let finish = () => {};
    auth.deleteAccount.mockReturnValue(new Promise<void>((resolve) => { finish = resolve; }));
    const client = newClient();
    client.setQueryData(['profile', 'u1'], { displayName: 'Ana' });
    await renderScreen(<DeleteAccount />, client);
    await type('Sua senha', 'miaufeliz26');
    await mark();
    const button = screen.getByRole('button', { name: 'Excluir minha conta' });
    await act(async () => {
      void fireEvent.press(button);
      void fireEvent.press(button);
    });
    await waitFor(() => expect(auth.deleteAccount).toHaveBeenCalledWith({ email, password: 'miaufeliz26' }));
    await act(async () => finish());
    await waitFor(() => expect(useSessionStore.getState().session).toBeNull());
    expect(auth.deleteAccount).toHaveBeenCalledTimes(1);
    expect(client.getQueryCache().getAll()).toHaveLength(0);
    expect(useOnboardingStore.getState()).toMatchObject({ email: null, birthDate: null });
  });
});

describe('privacidade', () => {
  it('mostra os aceites e leva aos documentos e à exclusão', async () => {
    consents.list.mockResolvedValue([{ document: 'privacy', version: 'v1', acceptedAt: '2026-12-30T15:00:00Z' }]);
    await renderScreen(<Privacy />);
    expect(await screen.findByText('Versão v1, aceita em 30/12/2026')).toBeTruthy();
    await press('Termos de uso');
    expect(router.push).toHaveBeenCalledWith('/legal/termos');
    await press('Excluir minha conta');
    expect(router.push).toHaveBeenCalledWith('/perfil/excluir');
  });

  it('avisa quando não há aceites', async () => {
    await renderScreen(<Privacy />);
    expect(await screen.findByText('Nenhum aceite registrado.')).toBeTruthy();
  });

  it('a falha não esconde os links e permite tentar de novo', async () => {
    consents.list.mockRejectedValueOnce(new AppError('network'));
    await renderScreen(<Privacy />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(screen.getByRole('button', { name: 'Política de privacidade' })).toBeTruthy();
    expect(await screen.findByText('Nenhum aceite registrado.')).toBeTruthy();
  });
});
