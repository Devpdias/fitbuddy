import type { ExpoConfig } from 'expo/config';

import appConfig from '../app.config';
import { expo } from '../app.json';

const build = (variant?: string) => {
  if (variant === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = variant;
  return appConfig({ config: expo as ExpoConfig } as Parameters<typeof appConfig>[0]);
};

afterEach(() => { delete process.env.APP_VARIANT; });

describe('app.config', () => {
  it.each([undefined, 'production'])('mantém a identidade oficial com APP_VARIANT=%s', (variant) => {
    expect(build(variant)).toEqual(expo);
  });

  it('dá nome, pacote e links próprios ao app de teste', () => {
    const config = build('preview');
    expect(config).toMatchObject({
      name: 'FitBuddy Teste',
      scheme: 'fitbuddy-teste',
      ios: { bundleIdentifier: 'com.fitbuddy.app.teste' },
      android: { package: 'com.fitbuddy.app.teste', allowBackup: false },
    });
    expect(config.plugins).toEqual(expo.plugins);
  });

  it('recusa uma variante desconhecida', () => {
    expect(() => build('prodution')).toThrow('APP_VARIANT');
  });
});
