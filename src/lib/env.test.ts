import { isSecretKey } from './env-keys';

/** Monta uma chave no formato antigo do Supabase: um JWT com o papel no meio. */
const jwt = (role: string) =>
  ['{"alg":"HS256"}', JSON.stringify({ iss: 'supabase', role }), 'assinatura']
    .map((part) => btoa(part).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''))
    .join('.');

describe('isSecretKey', () => {
  it.each([
    ['chave secreta nova', 'sb_secret_exemplo_de_teste'],
    ['service_role no formato antigo', jwt('service_role')],
  ])('recusa %s', (_name, key) => expect(isSecretKey(key)).toBe(true));

  it.each([
    ['chave publicável', 'sb_publishable_exemplo_de_teste'],
    ['anon no formato antigo', jwt('anon')],
    ['texto que não é uma chave', 'a.%%%.b'],
  ])('aceita %s', (_name, key) => expect(isSecretKey(key)).toBe(false));
});
