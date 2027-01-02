import { authService } from '@/features/auth/services/authService';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: { rpc: jest.fn(), auth: { signInWithPassword: jest.fn(), updateUser: jest.fn(), signOut: jest.fn() } },
}));

const rpc = jest.mocked(supabase.rpc);
const auth = jest.mocked(supabase.auth);
const ok = { data: {}, error: null } as never;
const failed = (error: object) => ({ data: {}, error }) as never;

const wrongPassword = { code: 'invalid_credentials', message: 'Invalid login credentials', status: 400 };
const offline = { name: 'AuthRetryableFetchError', message: 'Network request failed', status: 0 };
const limited = { code: 'over_request_rate_limit', message: 'x', status: 429 };

beforeEach(() => {
  jest.resetAllMocks();
  auth.signInWithPassword.mockResolvedValue(ok);
  auth.updateUser.mockResolvedValue(ok);
  auth.signOut.mockResolvedValue({ error: null });
  rpc.mockResolvedValue(ok);
});

describe('changePassword', () => {
  const change = () => authService.changePassword({ email: 'a@exemplo.com', current: 'atual123', next: 'nova1234' });

  it('confere a atual, troca e encerra só as outras sessões', async () => {
    await change();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@exemplo.com', password: 'atual123' });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nova1234', current_password: 'atual123' });
    expect(auth.signOut.mock.calls).toEqual([[{ scope: 'others' }]]);
  });

  it.each([[wrongPassword, 'wrong_password'], [offline, 'network'], [limited, 'rate_limit']])(
    'sem confirmar a senha atual, nada muda: %j', async (error, code) => {
      auth.signInWithPassword.mockResolvedValue(failed(error));
      await expect(change()).rejects.toMatchObject({ code });
      expect(auth.updateUser).not.toHaveBeenCalled();
      expect(auth.signOut).not.toHaveBeenCalled();
    });

  it('queda de rede lançada como exceção também é network', async () => {
    auth.signInWithPassword.mockRejectedValue(new TypeError('Network request failed'));
    await expect(change()).rejects.toMatchObject({ code: 'network' });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it('mantém as outras sessões quando a senha nova é recusada', async () => {
    auth.updateUser.mockResolvedValue(failed({ code: 'same_password', message: 'x' }));
    await expect(change()).rejects.toMatchObject({ code: 'same_password' });
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('falha ao encerrar as outras sessões não vira erro', async () => {
    auth.signOut.mockResolvedValueOnce({ error: offline as never });
    await expect(change()).resolves.toBeUndefined();
    auth.signOut.mockRejectedValueOnce(new Error('x'));
    await expect(change()).resolves.toBeUndefined();
  });
});

describe('deleteAccount', () => {
  const remove = () => authService.deleteAccount({ email: 'a@exemplo.com', password: 'atual123' });

  it('confere a senha, apaga e sai do aparelho', async () => {
    await remove();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@exemplo.com', password: 'atual123' });
    expect(rpc.mock.calls.map(([name]) => name)).toEqual(['delete_account']);
    expect(auth.signOut.mock.calls).toEqual([[{ scope: 'local' }]]);
  });

  it.each([[wrongPassword, 'wrong_password'], [offline, 'network'], [limited, 'rate_limit']])(
    'sem confirmar a senha, nada é apagado: %j', async (error, code) => {
      auth.signInWithPassword.mockResolvedValue(failed(error));
      await expect(remove()).rejects.toMatchObject({ code });
      expect(rpc).not.toHaveBeenCalled();
      expect(auth.signOut).not.toHaveBeenCalled();
    });

  it.each([
    [{ code: '22023', message: 'reauthentication_required' }, 'reauthentication_required'],
    [{ code: '', message: 'TypeError: Network request failed' }, 'network'],
  ])('continua com a sessão quando o banco não apaga: %j', async (error, code) => {
    rpc.mockResolvedValue(failed(error));
    await expect(remove()).rejects.toMatchObject({ code });
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('falha ao sair depois de apagar não vira erro', async () => {
    auth.signOut.mockResolvedValueOnce({ error: offline as never });
    await expect(remove()).resolves.toBeUndefined();
    auth.signOut.mockRejectedValueOnce(new Error('x'));
    await expect(remove()).resolves.toBeUndefined();
  });
});
