import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { authService } from '@/features/auth/services/authService';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { AppError } from '@/lib/errors';

import SignUp from '../app/(auth)/cadastro';
import SignIn from '../app/(auth)/entrar';
import { renderScreen } from './helpers';

jest.mock('@/features/auth/services/authService', () => ({ authService: { signIn: jest.fn(), signUp: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn() },
  Link: ({ children }: { children: string }) => children,
}));

const service = jest.mocked(authService);
beforeEach(() => jest.clearAllMocks());

const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('entrar', () => {
  it('não chama o servidor com dados inválidos', async () => {
    await renderScreen(<SignIn />);
    await type('E-mail', 'joao@');
    await press('Entrar');
    expect(await screen.findByText('Esse e-mail não parece certo. Pode conferir?')).toBeTruthy();
    expect(screen.getByText('Digite sua senha.')).toBeTruthy();
    expect(service.signIn).not.toHaveBeenCalled();
  });

  it('mostra o estado "quase lá" quando a senha não bate', async () => {
    service.signIn.mockRejectedValue(new AppError('invalid_credentials'));
    await renderScreen(<SignIn />);
    await type('E-mail', 'Joao@Email.com ');
    await type('Senha', 'errada123');
    await press('Entrar');
    expect(await screen.findByText('Quase lá!')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
    expect(service.signIn).toHaveBeenCalledWith({ email: 'joao@email.com', password: 'errada123' });
  });

  it('leva à confirmação quando o e-mail está pendente', async () => {
    service.signIn.mockRejectedValue(new AppError('email_not_confirmed'));
    await renderScreen(<SignIn />);
    await type('E-mail', 'joao@email.com');
    await type('Senha', 'miaufeliz26');
    await press('Entrar');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/confirme-email', params: { email: 'joao@email.com' } }));
  });
});

describe('cadastro', () => {
  const fill = async () => {
    await type('Como podemos te chamar?', 'João');
    await type('E-mail', 'joao@email.com');
    await type('Senha', 'miaufeliz26');
    await type('Repita a senha', 'miaufeliz26');
    await type('Data de nascimento', '14031999');
  };

  it('não cria a conta de menor de 13 anos', async () => {
    await renderScreen(<SignUp />);
    await fill();
    await type('Data de nascimento', `0101${new Date().getFullYear() - 10}`);
    await fireEvent.press(screen.getByRole('checkbox'));
    await press('Criar conta');
    expect(await screen.findByText('O FitBuddy é para quem tem 13 anos ou mais.')).toBeTruthy();
    expect(service.signUp).not.toHaveBeenCalled();
  });

  it('não cria a conta quando as senhas são diferentes', async () => {
    await renderScreen(<SignUp />);
    await fill();
    await type('Repita a senha', 'miaufeliz27');
    await fireEvent.press(screen.getByRole('checkbox'));
    await press('Criar conta');
    expect(await screen.findByText('As duas senhas precisam ser iguais.')).toBeTruthy();
    expect(service.signUp).not.toHaveBeenCalled();
  });

  it('exige o aceite dos termos', async () => {
    await renderScreen(<SignUp />);
    await fill();
    await press('Criar conta');
    expect(await screen.findByText('Para criar a conta, é preciso aceitar os termos.')).toBeTruthy();
    expect(service.signUp).not.toHaveBeenCalled();
  });

  it('cria a conta e pede a confirmação do e-mail', async () => {
    service.signUp.mockResolvedValue(true);
    await renderScreen(<SignUp />);
    await fill();
    await fireEvent.press(screen.getByRole('checkbox'));
    await press('Criar conta');
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/confirme-email', params: { email: 'joao@email.com' } }));
  });

  it('leva a data de nascimento ao onboarding sem enviá-la no cadastro', async () => {
    useOnboardingStore.getState().reset();
    service.signUp.mockResolvedValue(true);
    await renderScreen(<SignUp />);
    await fill();
    await fireEvent.press(screen.getByRole('checkbox'));
    await press('Criar conta');
    await waitFor(() => expect(service.signUp).toHaveBeenCalledWith({ name: 'João', email: 'joao@email.com', password: 'miaufeliz26', teenNotice: false }));
    expect(useOnboardingStore.getState().birthDate).toBe('1999-03-14');
  });

  describe('menor de 18 anos', () => {
    const teenBirth = `0101${new Date().getFullYear() - 15}`;
    const terms = () => fireEvent.press(screen.getByRole('checkbox', { name: /Termos de uso/ }));
    const notice = () => screen.queryByRole('checkbox', { name: /meu responsável está de acordo/ });

    it('mostra o aviso e não cria a conta sem o aceite', async () => {
      await renderScreen(<SignUp />);
      await fill();
      expect(notice()).toBeNull();
      await type('Data de nascimento', teenBirth);
      expect(screen.getByText('Você tem menos de 18 anos')).toBeTruthy();
      await terms();
      await press('Criar conta');
      expect(await screen.findByText('Para continuar, leia o aviso e confirme com seu responsável.')).toBeTruthy();
      expect(service.signUp).not.toHaveBeenCalled();
    });

    it('com o aceite, cria a conta e leva o aceite ao onboarding', async () => {
      useOnboardingStore.getState().reset();
      service.signUp.mockResolvedValue(true);
      await renderScreen(<SignUp />);
      await fill();
      await type('Data de nascimento', teenBirth);
      await terms();
      await fireEvent.press(notice()!);
      await press('Criar conta');
      await waitFor(() => expect(service.signUp).toHaveBeenCalledWith(expect.objectContaining({ teenNotice: true })));
      expect(useOnboardingStore.getState().teenNotice).toBe(true);
    });

    it('corrigir a data para adulto esconde o aviso e não bloqueia', async () => {
      service.signUp.mockResolvedValue(true);
      await renderScreen(<SignUp />);
      await fill();
      await type('Data de nascimento', teenBirth);
      await fireEvent.press(notice()!);
      await type('Data de nascimento', '14031999');
      expect(notice()).toBeNull();
      await terms();
      await press('Criar conta');
      await waitFor(() => expect(service.signUp).toHaveBeenCalledWith(expect.objectContaining({ teenNotice: false })));
    });
  });
});
